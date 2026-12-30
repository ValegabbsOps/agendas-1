"use client";

import { Copy, Plus, Trash2 } from "lucide-react";
import { useWatch, type UseFormReturn } from "react-hook-form";
import { toast } from "sonner";
import { AnimatedCheckIcon } from "@/components/icons/AnimatedIcons";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { useLocale } from "@/lib/i18n/LocaleContext";
import {
  SCHEDULE_TIME_OPTIONS,
  UK_WEEK_ORDER,
  getWeekdayLabel,
  translateValidationMessage,
} from "@/lib/onboarding/helpers";
import type { OnboardingFormValues } from "@/lib/validation/schemas";
import type { DayOfWeek, TimeBlock } from "@/types/domain";

export interface StepWeeklyScheduleProps {
  form: UseFormReturn<OnboardingFormValues>;
}

const WEEKDAY_KEYS: ReadonlyArray<DayOfWeek> = [1, 2, 3, 4, 5];

function suggestNextBlock(existing: ReadonlyArray<TimeBlock>): TimeBlock {
  const last = existing[existing.length - 1];
  if (!last) {
    return { start: "09:00", end: "18:00" };
  }
  const [h = "13", m = "00"] = last.end.split(":");
  const endMin = Number.parseInt(h, 10) * 60 + Number.parseInt(m, 10);
  const nextStartMin = Math.min(endMin + 60, 22 * 60);
  const nextEndMin = Math.min(nextStartMin + 240, 23 * 60 + 45);
  const fmt = (total: number) =>
    `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
  return { start: fmt(nextStartMin), end: fmt(nextEndMin) };
}

export function StepWeeklySchedule({ form }: StepWeeklyScheduleProps) {
  const { t } = useLocale();
  const schedule = useWatch({ control: form.control, name: "weeklySchedule" });
  const errors = form.formState.errors;

  function findDayIndex(dayOfWeek: DayOfWeek): number {
    return schedule.findIndex((entry) => entry.dayOfWeek === dayOfWeek);
  }

  function handleToggleDay(dayOfWeek: DayOfWeek, enabled: boolean) {
    const idx = findDayIndex(dayOfWeek);
    if (idx < 0) return;
    const current = schedule[idx];
    if (!current) return;
    const nextBlocks =
      enabled && current.blocks.length === 0
        ? [{ start: "09:00", end: "18:00" }]
        : current.blocks;
    form.setValue(
      `weeklySchedule.${idx}`,
      { dayOfWeek, enabled, blocks: nextBlocks },
      { shouldDirty: true, shouldValidate: true },
    );
  }

  function handleUpdateBlock(
    dayOfWeek: DayOfWeek,
    blockIdx: number,
    edge: "start" | "end",
    value: string,
  ) {
    const idx = findDayIndex(dayOfWeek);
    if (idx < 0) return;
    const current = schedule[idx];
    if (!current) return;
    const nextBlocks = current.blocks.map((block, i) =>
      i === blockIdx ? { ...block, [edge]: value } : block,
    );
    form.setValue(
      `weeklySchedule.${idx}.blocks`,
      nextBlocks,
      { shouldDirty: true, shouldValidate: true },
    );
  }

  function handleAddBlock(dayOfWeek: DayOfWeek) {
    const idx = findDayIndex(dayOfWeek);
    if (idx < 0) return;
    const current = schedule[idx];
    if (!current) return;
    const nextBlock = suggestNextBlock(current.blocks);
    form.setValue(
      `weeklySchedule.${idx}.blocks`,
      [...current.blocks, nextBlock],
      { shouldDirty: true, shouldValidate: true },
    );
  }

  function handleRemoveBlock(dayOfWeek: DayOfWeek, blockIdx: number) {
    const idx = findDayIndex(dayOfWeek);
    if (idx < 0) return;
    const current = schedule[idx];
    if (!current || current.blocks.length <= 1) return;
    const nextBlocks = current.blocks.filter((_, i) => i !== blockIdx);
    form.setValue(
      `weeklySchedule.${idx}.blocks`,
      nextBlocks,
      { shouldDirty: true, shouldValidate: true },
    );
  }

  function handleCopyMondayToWeekdays() {
    const mondayIdx = findDayIndex(1);
    const monday = mondayIdx >= 0 ? schedule[mondayIdx] : undefined;
    if (!monday) return;

    const clonedBlocks = monday.blocks.map((block) => ({ ...block }));
    WEEKDAY_KEYS.forEach((dow) => {
      const idx = findDayIndex(dow);
      if (idx < 0 || dow === 1) return;
      form.setValue(
        `weeklySchedule.${idx}`,
        {
          dayOfWeek: dow,
          enabled: monday.enabled,
          blocks: clonedBlocks.map((b) => ({ ...b })),
        },
        { shouldDirty: true, shouldValidate: true },
      );
    });

    toast.success(t.onboarding.schedule.mondayCopiedToast, {
      icon: <AnimatedCheckIcon size={16} active />,
    });
  }

  const rootErrorMessage =
    errors.weeklySchedule && "message" in errors.weeklySchedule
      ? translateValidationMessage(
          errors.weeklySchedule.message as string | undefined,
          t,
        )
      : errors.weeklySchedule && "root" in errors.weeklySchedule
        ? translateValidationMessage(errors.weeklySchedule.root?.message, t)
        : undefined;

  return (
    <div className="space-y-7">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1.5">
          <h2 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
            {t.onboarding.schedule.heading}
          </h2>
          <p className="text-sm text-muted-foreground">
            {t.onboarding.schedule.subtitle}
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

      {rootErrorMessage ? (
        <p role="alert" className="text-xs font-medium text-destructive">
          {rootErrorMessage}
        </p>
      ) : null}

      <div className="divide-y divide-border border-y border-border">
        {UK_WEEK_ORDER.map((dayOfWeek) => {
          const dayIdx = findDayIndex(dayOfWeek);
          const dayRule = dayIdx >= 0 ? schedule[dayIdx] : undefined;
          if (!dayRule) return null;

          const dayLabel = getWeekdayLabel(dayOfWeek, t);
          const dayError = dayIdx >= 0 ? errors.weeklySchedule?.[dayIdx] : undefined;

          const blocksRootError = dayError?.blocks?.message
            ? translateValidationMessage(dayError.blocks.message, t)
            : dayError?.blocks?.root?.message
              ? translateValidationMessage(dayError.blocks.root.message, t)
              : undefined;

          const blockRangeError = Array.isArray(dayError?.blocks)
            ? dayError.blocks
                .map((entry) =>
                  translateValidationMessage(
                    entry?.end?.message ?? entry?.start?.message,
                    t,
                  ),
                )
                .find((msg): msg is string => Boolean(msg))
            : undefined;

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
                  <>
                    {dayRule.blocks.map((block, blockIdx) => (
                      <div
                        key={`${dayOfWeek}-blk-${blockIdx}`}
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
                    ))}

                    {blocksRootError || blockRangeError ? (
                      <p role="alert" className="text-xs text-destructive">
                        {blocksRootError ?? blockRangeError}
                      </p>
                    ) : null}
                  </>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
