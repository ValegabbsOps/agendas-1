"use client";

import { useMemo, useState, type FormEvent } from "react";
import { Copy, Loader2, Plus, Sparkles, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { AnimatedCheckIcon } from "@/components/icons/AnimatedIcons";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { useLocale } from "@/lib/i18n/LocaleContext";
import { formatCurrency } from "@/lib/i18n/formatters";
import {
  BUFFER_OPTIONS,
  DURATION_OPTIONS,
  SCHEDULE_TIME_OPTIONS,
  UK_WEEK_ORDER,
  buildSuggestedServices,
  createClientId,
  getWeekdayLabel,
  translateValidationMessage,
} from "@/lib/onboarding/helpers";
import { getRepository } from "@/lib/repositories";
import {
  blocksHaveOverlap,
  timeToMinutes,
} from "@/lib/scheduling/engine";
import {
  sanitizeDescription,
  sanitizeSingleLine,
} from "@/lib/security/sanitize";
import { serviceItemSchema, weeklyScheduleSchema } from "@/lib/validation/schemas";
import type {
  DayOfWeek,
  PartnerProfile,
  ServiceItem,
  TimeBlock,
  WeeklyScheduleRule,
} from "@/types/domain";

export interface ServicesSchedulePanelProps {
  partner: PartnerProfile;
  services: ReadonlyArray<ServiceItem>;
  weeklySchedule: ReadonlyArray<WeeklyScheduleRule>;
  onDataChanged: () => Promise<void>;
}

const WEEKDAY_KEYS: ReadonlyArray<DayOfWeek> = [1, 2, 3, 4, 5];

function suggestNextBlock(existing: ReadonlyArray<TimeBlock>): TimeBlock {
  const last = existing[existing.length - 1];
  if (!last) {
    return { start: "09:00", end: "18:00" };
  }
  const endMin = timeToMinutes(last.end);
  const nextStartMin = Math.min(endMin + 60, 22 * 60);
  const nextEndMin = Math.min(nextStartMin + 240, 23 * 60 + 45);
  const fmt = (total: number) =>
    `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
  return { start: fmt(nextStartMin), end: fmt(nextEndMin) };
}

function buildCompleteWeek(
  rules: ReadonlyArray<WeeklyScheduleRule>,
): WeeklyScheduleRule[] {
  return UK_WEEK_ORDER.map((dow) => {
    const existing = rules.find((entry) => entry.dayOfWeek === dow);
    if (existing) {
      return {
        dayOfWeek: dow,
        enabled: existing.enabled,
        blocks: existing.blocks.map((block) => ({ ...block })),
      };
    }
    return {
      dayOfWeek: dow,
      enabled: dow >= 1 && dow <= 5,
      blocks: dow >= 1 && dow <= 5 ? [{ start: "09:00", end: "18:00" }] : [],
    };
  });
}

export function ServicesSchedulePanel({
  partner,
  services,
  weeklySchedule,
  onDataChanged,
}: ServicesSchedulePanelProps) {
  const { locale, t } = useLocale();

  const [draftServices, setDraftServices] = useState<ServiceItem[]>(() =>
    services.map((service) => ({ ...service })),
  );
  const [servicesError, setServicesError] = useState<string | null>(null);
  const [savingServices, setSavingServices] = useState(false);

  const [draftSchedule, setDraftSchedule] = useState<WeeklyScheduleRule[]>(() =>
    buildCompleteWeek(weeklySchedule),
  );
  const [scheduleError, setScheduleError] = useState<string | null>(null);
  const [savingSchedule, setSavingSchedule] = useState(false);

  const currencySymbol = partner.currency === "BRL" ? "R$" : "£";

  const servicesDirty = useMemo(
    () => JSON.stringify(draftServices) !== JSON.stringify(services),
    [draftServices, services],
  );

  const normalizedOriginalWeek = useMemo(
    () => buildCompleteWeek(weeklySchedule),
    [weeklySchedule],
  );

  const scheduleDirty = useMemo(
    () => JSON.stringify(draftSchedule) !== JSON.stringify(normalizedOriginalWeek),
    [draftSchedule, normalizedOriginalWeek],
  );

  function handleAddService() {
    setDraftServices((prev) => [
      ...prev,
      {
        id: createClientId("srv"),
        partnerId: partner.id,
        name: "",
        description: "",
        durationMinutes: 45,
        bufferMinutes: 10,
        priceAmount: partner.currency === "BRL" ? 150 : 55,
        currency: partner.currency,
        active: true,
        sortOrder: prev.length,
      },
    ]);
    setServicesError(null);
  }

  function handleLoadSuggested() {
    const suggested = buildSuggestedServices(
      partner.category,
      partner.currency,
      t,
    );
    setDraftServices(
      suggested.map((item, idx) => ({
        ...item,
        partnerId: partner.id,
        currency: partner.currency,
        sortOrder: idx,
      })),
    );
    setServicesError(null);
    toast.success(t.onboarding.services.suggestedLoadedToast, {
      icon: <AnimatedCheckIcon size={16} active />,
    });
  }

  function handleUpdateService(
    id: string,
    patch: Partial<ServiceItem>,
  ) {
    setDraftServices((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    );
    setServicesError(null);
  }

  function handleRemoveService(id: string) {
    setDraftServices((prev) => (prev.length <= 1 ? prev : prev.filter((s) => s.id !== id)));
    setServicesError(null);
  }

  async function handleSaveServices(event: FormEvent) {
    event.preventDefault();
    setServicesError(null);

    if (draftServices.length === 0 || !draftServices.some((s) => s.active)) {
      setServicesError(t.validation.atLeastOneActiveService);
      return;
    }

    const normalised: ServiceItem[] = [];
    for (let i = 0; i < draftServices.length; i += 1) {
      const candidate = draftServices[i]!;
      const parsed = serviceItemSchema.safeParse({
        ...candidate,
        name: sanitizeSingleLine(candidate.name, 80),
        description: sanitizeDescription(candidate.description, 280),
        partnerId: partner.id,
        currency: partner.currency,
        sortOrder: i,
        priceAmount: Number.isFinite(candidate.priceAmount)
          ? candidate.priceAmount
          : -1,
      });
      if (!parsed.success) {
        const code = parsed.error.issues[0]?.message;
        setServicesError(
          translateValidationMessage(code, t) ?? t.validation.requiredField,
        );
        return;
      }
      normalised.push(parsed.data);
    }

    setSavingServices(true);
    try {
      await getRepository().saveServices(partner.id, normalised);
      toast.success(t.settings.servicesSavedToast, {
        icon: <AnimatedCheckIcon size={16} active />,
      });
      await onDataChanged();
    } catch {
      toast.error(t.errors.generic);
    } finally {
      setSavingServices(false);
    }
  }

  function handleToggleDay(dayOfWeek: DayOfWeek, enabled: boolean) {
    setDraftSchedule((prev) =>
      prev.map((day) => {
        if (day.dayOfWeek !== dayOfWeek) return day;
        return {
          ...day,
          enabled,
          blocks:
            enabled && day.blocks.length === 0
              ? [{ start: "09:00", end: "18:00" }]
              : day.blocks,
        };
      }),
    );
    setScheduleError(null);
  }

  function handleUpdateBlock(
    dayOfWeek: DayOfWeek,
    blockIdx: number,
    edge: "start" | "end",
    value: string,
  ) {
    setDraftSchedule((prev) =>
      prev.map((day) => {
        if (day.dayOfWeek !== dayOfWeek) return day;
        return {
          ...day,
          blocks: day.blocks.map((block, idx) =>
            idx === blockIdx ? { ...block, [edge]: value } : block,
          ),
        };
      }),
    );
    setScheduleError(null);
  }

  function handleAddBlock(dayOfWeek: DayOfWeek) {
    setDraftSchedule((prev) =>
      prev.map((day) => {
        if (day.dayOfWeek !== dayOfWeek) return day;
        return {
          ...day,
          blocks: [...day.blocks, suggestNextBlock(day.blocks)],
        };
      }),
    );
    setScheduleError(null);
  }

  function handleRemoveBlock(dayOfWeek: DayOfWeek, blockIdx: number) {
    setDraftSchedule((prev) =>
      prev.map((day) => {
        if (day.dayOfWeek !== dayOfWeek || day.blocks.length <= 1) return day;
        return {
          ...day,
          blocks: day.blocks.filter((_, idx) => idx !== blockIdx),
        };
      }),
    );
    setScheduleError(null);
  }

  function handleCopyMondayToWeekdays() {
    const monday = draftSchedule.find((d) => d.dayOfWeek === 1);
    if (!monday) return;
    setDraftSchedule((prev) =>
      prev.map((day) =>
        WEEKDAY_KEYS.includes(day.dayOfWeek) && day.dayOfWeek !== 1
          ? {
              dayOfWeek: day.dayOfWeek,
              enabled: monday.enabled,
              blocks: monday.blocks.map((b) => ({ ...b })),
            }
          : day,
      ),
    );
    setScheduleError(null);
    toast.success(t.onboarding.schedule.mondayCopiedToast, {
      icon: <AnimatedCheckIcon size={16} active />,
    });
  }

  async function handleSaveSchedule(event: FormEvent) {
    event.preventDefault();
    setScheduleError(null);

    if (!draftSchedule.some((day) => day.enabled)) {
      setScheduleError(t.validation.atLeastOneOpenDay);
      return;
    }

    for (const day of draftSchedule) {
      if (!day.enabled) continue;
      if (day.blocks.length === 0) {
        setScheduleError(t.validation.scheduleBlockRequired);
        return;
      }
      if (
        day.blocks.some(
          (block) => timeToMinutes(block.end) <= timeToMinutes(block.start),
        )
      ) {
        setScheduleError(t.validation.invalidTimeRange);
        return;
      }
      if (blocksHaveOverlap(day.blocks)) {
        setScheduleError(t.validation.overlappingTimeBlocks);
        return;
      }
    }

    const parsed = weeklyScheduleSchema.safeParse(draftSchedule);
    if (!parsed.success) {
      const code = parsed.error.issues[0]?.message;
      setScheduleError(
        translateValidationMessage(code, t) ?? t.validation.invalidTimeRange,
      );
      return;
    }

    setSavingSchedule(true);
    try {
      await getRepository().saveWeeklySchedule(partner.id, parsed.data);
      toast.success(t.settings.scheduleSavedToast, {
        icon: <AnimatedCheckIcon size={16} active />,
      });
      await onDataChanged();
    } catch {
      toast.error(t.errors.generic);
    } finally {
      setSavingSchedule(false);
    }
  }

  return (
    <div className="space-y-12">
      {/* Services Catalogue */}
      <form onSubmit={handleSaveServices} className="space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-2xl space-y-1">
            <h2 className="text-xl font-semibold tracking-tight text-foreground">
              {t.settings.servicesSectionHeading}
            </h2>
            <p className="text-sm text-muted-foreground">
              {t.settings.servicesSectionSubtitle}
            </p>
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleLoadSuggested}
          >
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t.onboarding.services.loadSuggested}</span>
          </Button>
        </div>

        <div className="rounded-lg bg-muted/55 px-4 py-3 text-xs leading-relaxed text-muted-foreground">
          {t.onboarding.services.zeroPaymentNote}
        </div>

        {servicesError ? (
          <p role="alert" className="text-xs font-medium text-destructive">
            {servicesError}
          </p>
        ) : null}

        <div className="divide-y divide-border border-y border-border">
          {draftServices.map((service, index) => {
            const canRemove = draftServices.length > 1;
            const safePrice = Number.isFinite(service.priceAmount)
              ? Math.max(0, service.priceAmount)
              : 0;

            return (
              <div key={service.id} className="space-y-4 py-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-xs font-medium tabular-nums text-muted-foreground">
                      {t.onboarding.services.serviceRowLabel}{" "}
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-muted-foreground">
                      <Switch
                        checked={service.active}
                        onCheckedChange={(checked) =>
                          handleUpdateService(service.id, { active: checked })
                        }
                        aria-label={t.onboarding.services.activeLabel}
                      />
                      <span>
                        {service.active
                          ? t.onboarding.services.activeLabel
                          : t.onboarding.services.inactiveLabel}
                      </span>
                    </label>
                  </div>

                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    disabled={!canRemove}
                    title={
                      canRemove
                        ? t.onboarding.services.removeService
                        : t.onboarding.services.removeServiceDisabledHint
                    }
                    onClick={() => handleRemoveService(service.id)}
                    className="text-muted-foreground hover:text-destructive"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{t.common.delete}</span>
                  </Button>
                </div>

                <div
                  className={
                    service.active
                      ? "grid gap-4 sm:grid-cols-2"
                      : "grid gap-4 opacity-60 sm:grid-cols-2"
                  }
                >
                  <div className="space-y-1.5 sm:col-span-2">
                    <Label htmlFor={`dash-srv-name-${service.id}`}>
                      {t.onboarding.services.nameLabel}
                    </Label>
                    <Input
                      id={`dash-srv-name-${service.id}`}
                      value={service.name}
                      onChange={(e) =>
                        handleUpdateService(service.id, { name: e.target.value })
                      }
                      placeholder={t.onboarding.services.namePlaceholder}
                      maxLength={80}
                    />
                  </div>

                  <div className="space-y-1.5 sm:col-span-2">
                    <div className="flex items-center justify-between gap-2">
                      <Label htmlFor={`dash-srv-desc-${service.id}`}>
                        {t.onboarding.services.descriptionLabel}
                      </Label>
                      <span className="text-xs text-muted-foreground">
                        {t.common.optional}
                      </span>
                    </div>
                    <Input
                      id={`dash-srv-desc-${service.id}`}
                      value={service.description}
                      onChange={(e) =>
                        handleUpdateService(service.id, {
                          description: e.target.value,
                        })
                      }
                      placeholder={t.onboarding.services.descriptionPlaceholder}
                      maxLength={280}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3 sm:col-span-2 sm:grid-cols-3">
                    <div className="space-y-1.5">
                      <Label htmlFor={`dash-srv-dur-${service.id}`}>
                        {t.onboarding.services.durationLabel}
                      </Label>
                      <Select
                        value={String(service.durationMinutes)}
                        onValueChange={(value) =>
                          handleUpdateService(service.id, {
                            durationMinutes: Number.parseInt(value, 10),
                          })
                        }
                      >
                        <SelectTrigger
                          id={`dash-srv-dur-${service.id}`}
                          className="w-full tabular-nums"
                        >
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {DURATION_OPTIONS.map((minutes) => (
                            <SelectItem
                              key={minutes}
                              value={String(minutes)}
                              className="tabular-nums"
                            >
                              {minutes} {t.common.minutesUnit}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor={`dash-srv-buf-${service.id}`}>
                        {t.onboarding.services.bufferLabel}
                      </Label>
                      <Select
                        value={String(service.bufferMinutes)}
                        onValueChange={(value) =>
                          handleUpdateService(service.id, {
                            bufferMinutes: Number.parseInt(value, 10),
                          })
                        }
                      >
                        <SelectTrigger
                          id={`dash-srv-buf-${service.id}`}
                          className="w-full tabular-nums"
                        >
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {BUFFER_OPTIONS.map((minutes) => (
                            <SelectItem
                              key={minutes}
                              value={String(minutes)}
                              className="tabular-nums"
                            >
                              {minutes === 0
                                ? t.onboarding.services.noBuffer
                                : `${minutes} ${t.common.minutesUnit}`}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="col-span-2 space-y-1.5 sm:col-span-1">
                      <Label htmlFor={`dash-srv-price-${service.id}`}>
                        {t.onboarding.services.priceLabel}
                      </Label>
                      <div className="flex items-center rounded-md border border-input bg-background focus-within:border-[var(--brand-primary)] focus-within:ring-2 focus-within:ring-[var(--brand-ring)]/30">
                        <span className="select-none border-r border-border bg-muted/50 px-2.5 py-2 font-mono text-xs text-muted-foreground">
                          {currencySymbol}
                        </span>
                        <input
                          id={`dash-srv-price-${service.id}`}
                          type="number"
                          min={0}
                          step="0.5"
                          inputMode="decimal"
                          value={Number.isFinite(service.priceAmount) ? service.priceAmount : ""}
                          onChange={(e) => {
                            const raw = e.target.value;
                            handleUpdateService(service.id, {
                              priceAmount: raw === "" ? 0 : Number.parseFloat(raw),
                            });
                          }}
                          className="h-9 w-full bg-transparent px-3 font-mono text-sm tabular-nums text-foreground outline-none"
                        />
                      </div>
                      <p className="font-mono text-xs tabular-nums text-muted-foreground">
                        {t.onboarding.services.pricePreviewPrefix}{" "}
                        {formatCurrency(safePrice, partner.currency, locale)}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <Button type="button" variant="outline" onClick={handleAddService}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>{t.onboarding.services.addService}</span>
          </Button>

          <div className="flex flex-wrap items-center gap-2">
            {servicesDirty ? (
              <>
                <span className="text-xs text-muted-foreground">
                  {t.settings.unsavedChangesHint}
                </span>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setDraftServices(services.map((s) => ({ ...s })));
                    setServicesError(null);
                  }}
                >
                  {t.settings.discardChanges}
                </Button>
              </>
            ) : null}
            <Button
              type="submit"
              disabled={savingServices}
              style={{
                backgroundColor: "var(--brand-primary)",
                color: "var(--brand-primary-foreground)",
              }}
            >
              {savingServices ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : null}
              <span>
                {savingServices
                  ? t.settings.savingServices
                  : t.settings.saveServices}
              </span>
            </Button>
          </div>
        </div>
      </form>

      {/* Weekly Opening Hours */}
      <form
        onSubmit={handleSaveSchedule}
        className="space-y-6 border-t border-border pt-10"
      >
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-2xl space-y-1">
            <h2 className="text-xl font-semibold tracking-tight text-foreground">
              {t.settings.scheduleSectionHeading}
            </h2>
            <p className="text-sm text-muted-foreground">
              {t.settings.scheduleSectionSubtitle}
            </p>
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleCopyMondayToWeekdays}
          >
            <Copy className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t.onboarding.schedule.copyMondayToWeekdays}</span>
          </Button>
        </div>

        {scheduleError ? (
          <p role="alert" className="text-xs font-medium text-destructive">
            {scheduleError}
          </p>
        ) : null}

        <div className="divide-y divide-border border-y border-border">
          {UK_WEEK_ORDER.map((dayOfWeek) => {
            const dayRule = draftSchedule.find(
              (entry) => entry.dayOfWeek === dayOfWeek,
            );
            if (!dayRule) return null;
            const dayLabel = getWeekdayLabel(dayOfWeek, t);

            return (
              <div
                key={dayOfWeek}
                className="flex flex-col gap-3 py-4 sm:flex-row sm:items-start sm:justify-between sm:gap-6"
              >
                <div className="flex w-44 shrink-0 items-center gap-3 pt-1">
                  <Switch
                    checked={dayRule.enabled}
                    onCheckedChange={(checked) =>
                      handleToggleDay(dayOfWeek, checked)
                    }
                    aria-label={`${t.onboarding.schedule.dayToggleAria} ${dayLabel}`}
                  />
                  <span className="text-sm font-medium text-foreground">
                    {dayLabel}
                  </span>
                </div>

                <div className="flex flex-1 flex-col gap-2.5">
                  {!dayRule.enabled ? (
                    <p className="pt-1 text-sm text-muted-foreground">
                      {t.onboarding.schedule.closedLabel}
                    </p>
                  ) : (
                    dayRule.blocks.map((block, blockIdx) => (
                      <div
                        key={`dash-wk-${dayOfWeek}-${blockIdx}`}
                        className="flex flex-wrap items-center gap-2"
                      >
                        <Select
                          value={block.start}
                          onValueChange={(value) =>
                            handleUpdateBlock(dayOfWeek, blockIdx, "start", value)
                          }
                        >
                          <SelectTrigger
                            aria-label={`${dayLabel} ${t.onboarding.schedule.blockStartLabel}`}
                            className="w-24 font-mono tabular-nums"
                          >
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent className="max-h-60">
                            {SCHEDULE_TIME_OPTIONS.map((time) => (
                              <SelectItem
                                key={time}
                                value={time}
                                className="font-mono tabular-nums"
                              >
                                {time}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>

                        <span className="text-xs text-muted-foreground">
                          {t.onboarding.schedule.toSeparator}
                        </span>

                        <Select
                          value={block.end}
                          onValueChange={(value) =>
                            handleUpdateBlock(dayOfWeek, blockIdx, "end", value)
                          }
                        >
                          <SelectTrigger
                            aria-label={`${dayLabel} ${t.onboarding.schedule.blockEndLabel}`}
                            className="w-24 font-mono tabular-nums"
                          >
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent className="max-h-60">
                            {SCHEDULE_TIME_OPTIONS.map((time) => (
                              <SelectItem
                                key={time}
                                value={time}
                                className="font-mono tabular-nums"
                              >
                                {time}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>

                        {blockIdx === 0 ? (
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-sm"
                            aria-label={t.onboarding.schedule.addBlock}
                            title={t.onboarding.schedule.addBlock}
                            onClick={() => handleAddBlock(dayOfWeek)}
                          >
                            <Plus className="h-4 w-4" aria-hidden="true" />
                          </Button>
                        ) : (
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-sm"
                            aria-label={t.onboarding.schedule.removeBlock}
                            title={t.onboarding.schedule.removeBlock}
                            onClick={() => handleRemoveBlock(dayOfWeek, blockIdx)}
                            className="text-muted-foreground hover:text-destructive"
                          >
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                          </Button>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2">
          {scheduleDirty ? (
            <>
              <span className="text-xs text-muted-foreground">
                {t.settings.unsavedChangesHint}
              </span>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  setDraftSchedule(buildCompleteWeek(weeklySchedule));
                  setScheduleError(null);
                }}
              >
                {t.settings.discardChanges}
              </Button>
            </>
          ) : null}
          <Button
            type="submit"
            disabled={savingSchedule}
            style={{
              backgroundColor: "var(--brand-primary)",
              color: "var(--brand-primary-foreground)",
            }}
          >
            {savingSchedule ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : null}
            <span>
              {savingSchedule
                ? t.settings.savingSchedule
                : t.settings.saveSchedule}
            </span>
          </Button>
        </div>
      </form>
    </div>
  );
}
