"use client";

import { useMemo, useState, type CSSProperties, type FormEvent } from "react";
import {
  AlertTriangle,
  CalendarOff,
  ChevronDown,
  ChevronUp,
  Clock,
  Loader2,
  Mail,
  Mic,
  Plus,
  RotateCcw,
  Trash2,
  UserPlus,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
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
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import { useLocale } from "@/lib/i18n/LocaleContext";
import {
  formatCurrency,
  formatDateLong,
  formatTime24h,
} from "@/lib/i18n/formatters";
import { EASE_SUBTLE } from "@/lib/motion";
import {
  SCHEDULE_TIME_OPTIONS,
  formatTemplate,
  translateValidationMessage,
} from "@/lib/onboarding/helpers";
import { getRepository, RepositoryError } from "@/lib/repositories";
import {
  sanitizeClientName,
  sanitizeClientNotes,
  sanitizeEmail,
  sanitizeSingleLine,
} from "@/lib/security/sanitize";
import {
  blocksHaveOverlap,
  computeAvailableSlots,
  computeDayOccupancy,
  timeToMinutes,
} from "@/lib/scheduling/engine";
import { cn } from "@/lib/utils";
import { createBookingInputSchema } from "@/lib/validation/schemas";
import type {
  BookingRecord,
  BookingSource,
  DateOverride,
  PartnerProfile,
  ServiceItem,
  TimeBlock,
  WeeklyScheduleRule,
} from "@/types/domain";

export interface DayDetailsDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  dateStr: string | null;
  partner: PartnerProfile;
  partnerStyle: CSSProperties;
  services: ReadonlyArray<ServiceItem>;
  weeklySchedule: ReadonlyArray<WeeklyScheduleRule>;
  dateOverrides: ReadonlyArray<DateOverride>;
  bookings: ReadonlyArray<BookingRecord>;
  onDataChanged: () => Promise<void>;
}

function getSourceLabelKey(
  source: BookingSource,
): "sourceVoice" | "sourceManual" | "sourcePartner" {
  if (source === "voice") return "sourceVoice";
  if (source === "partner") return "sourcePartner";
  return "sourceManual";
}

function formatBlockRange(blocks: ReadonlyArray<TimeBlock>): string {
  return blocks
    .map((block) => `${formatTime24h(block.start)} – ${formatTime24h(block.end)}`)
    .join(", ");
}

function suggestNextOverrideBlock(blocks: ReadonlyArray<TimeBlock>): TimeBlock {
  const last = blocks[blocks.length - 1];
  if (!last) {
    return { start: "09:00", end: "17:00" };
  }
  const endMin = timeToMinutes(last.end);
  const startMin = Math.min(endMin + 60, 22 * 60);
  const nextEndMin = Math.min(startMin + 180, 23 * 60 + 45);
  const fmt = (total: number) =>
    `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
  return { start: fmt(startMin), end: fmt(nextEndMin) };
}

interface DrawerBodyProps {
  dateStr: string;
  partner: PartnerProfile;
  services: ReadonlyArray<ServiceItem>;
  weeklySchedule: ReadonlyArray<WeeklyScheduleRule>;
  dateOverrides: ReadonlyArray<DateOverride>;
  bookings: ReadonlyArray<BookingRecord>;
  onDataChanged: () => Promise<void>;
}

function DrawerBody({
  dateStr,
  partner,
  services,
  weeklySchedule,
  dateOverrides,
  bookings,
  onDataChanged,
}: DrawerBodyProps) {
  const { locale, t } = useLocale();

  const existingOverride = useMemo(
    () => dateOverrides.find((entry) => entry.date === dateStr) ?? null,
    [dateOverrides, dateStr],
  );

  const occupancy = useMemo(
    () => computeDayOccupancy(dateStr, weeklySchedule, dateOverrides, bookings),
    [dateStr, weeklySchedule, dateOverrides, bookings],
  );

  const dayBookings = useMemo(
    () =>
      bookings
        .filter((booking) => booking.date === dateStr)
        .sort((a, b) => a.startTime.localeCompare(b.startTime)),
    [bookings, dateStr],
  );

  const confirmedBookings = useMemo(
    () => dayBookings.filter((booking) => booking.status === "confirmed"),
    [dayBookings],
  );
  const cancelledBookings = useMemo(
    () => dayBookings.filter((booking) => booking.status === "cancelled"),
    [dayBookings],
  );

  const activeServices = useMemo(
    () => services.filter((service) => service.active),
    [services],
  );

  // Availability control state
  const [busyOverride, setBusyOverride] = useState(false);
  const [customHoursOpen, setCustomHoursOpen] = useState(false);
  const [customBlocks, setCustomBlocks] = useState<TimeBlock[]>(() =>
    existingOverride?.type === "custom_hours" && existingOverride.blocks.length > 0
      ? existingOverride.blocks.map((b) => ({ ...b }))
      : occupancy.effectiveBlocks.length > 0
        ? occupancy.effectiveBlocks.map((b) => ({ ...b }))
        : [{ start: "09:00", end: "17:00" }],
  );
  const [customReason, setCustomReason] = useState(
    existingOverride?.type === "custom_hours" ? existingOverride.reason ?? "" : "",
  );
  const [customError, setCustomError] = useState<string | null>(null);

  // Booking list & cancel state
  const [showCancelled, setShowCancelled] = useState(false);
  const [cancelTargetId, setCancelTargetId] = useState<string | null>(null);
  const [cancelReason, setCancelReason] = useState("");
  const [busyCancelId, setBusyCancelId] = useState<string | null>(null);

  // Walk-in booking state
  const [walkInOpen, setWalkInOpen] = useState(false);
  const [selectedServiceId, setSelectedServiceId] = useState<string>(
    () => activeServices[0]?.id ?? "",
  );
  const [selectedSlot, setSelectedSlot] = useState<string>("");
  const [clientName, setClientName] = useState("");
  const [clientEmail, setClientEmail] = useState("");
  const [clientNotes, setClientNotes] = useState("");
  const [walkInError, setWalkInError] = useState<string | null>(null);
  const [busyWalkIn, setBusyWalkIn] = useState(false);

  const selectedService = useMemo(
    () =>
      activeServices.find((service) => service.id === selectedServiceId) ??
      activeServices[0] ??
      null,
    [activeServices, selectedServiceId],
  );

  const availableSlots = useMemo(() => {
    if (!selectedService) return [];
    return computeAvailableSlots(
      dateStr,
      selectedService,
      weeklySchedule,
      dateOverrides,
      bookings,
      15,
    );
  }, [dateStr, selectedService, weeklySchedule, dateOverrides, bookings]);

  const effectiveSelectedSlot = availableSlots.includes(selectedSlot)
    ? selectedSlot
    : "";

  const statusLabel = occupancy.isDayOff
    ? t.drawer.statusDayOff
    : occupancy.isCustomHours
      ? t.drawer.statusCustomHours
      : t.drawer.statusStandardHours;

  const summaryText = formatTemplate(
    occupancy.confirmedCount === 1
      ? t.drawer.summarySingularTemplate
      : t.drawer.summaryTemplate,
    {
      count: occupancy.confirmedCount,
      percent: occupancy.occupancyPercent,
    },
  );

  async function handleToggleDayOff() {
    setBusyOverride(true);
    try {
      const repo = getRepository();
      if (occupancy.isDayOff) {
        await repo.deleteDateOverride(partner.id, dateStr);
        toast.success(t.drawer.restoreDefaultSuccess, {
          icon: <AnimatedCheckIcon size={16} active />,
        });
      } else {
        await repo.upsertDateOverride({
          id: `ovr-${partner.id}-${dateStr}`,
          partnerId: partner.id,
          date: dateStr,
          type: "day_off",
          blocks: [],
          updatedAt: new Date().toISOString(),
        });
        toast.success(t.drawer.dayOffSavedToast, {
          icon: <AnimatedCheckIcon size={16} active />,
        });
      }
      setCustomHoursOpen(false);
      await onDataChanged();
    } catch {
      toast.error(t.errors.generic);
    } finally {
      setBusyOverride(false);
    }
  }

  async function handleRestoreWeeklyDefault() {
    setBusyOverride(true);
    try {
      await getRepository().deleteDateOverride(partner.id, dateStr);
      setCustomHoursOpen(false);
      setCustomError(null);
      toast.success(t.drawer.restoreDefaultSuccess, {
        icon: <AnimatedCheckIcon size={16} active />,
      });
      await onDataChanged();
    } catch {
      toast.error(t.errors.generic);
    } finally {
      setBusyOverride(false);
    }
  }

  function handleOpenCustomHours() {
    if (!customHoursOpen) {
      setCustomBlocks(
        existingOverride?.type === "custom_hours" &&
          existingOverride.blocks.length > 0
          ? existingOverride.blocks.map((b) => ({ ...b }))
          : occupancy.effectiveBlocks.length > 0
            ? occupancy.effectiveBlocks.map((b) => ({ ...b }))
            : [{ start: "09:00", end: "17:00" }],
      );
      setCustomReason(
        existingOverride?.type === "custom_hours"
          ? existingOverride.reason ?? ""
          : "",
      );
      setCustomError(null);
    }
    setCustomHoursOpen((prev) => !prev);
  }

  async function handleSaveCustomHours(event: FormEvent) {
    event.preventDefault();
    setCustomError(null);

    if (customBlocks.length === 0) {
      setCustomError(t.validation.scheduleBlockRequired);
      return;
    }

    const hasInvalidRange = customBlocks.some(
      (block) => timeToMinutes(block.end) <= timeToMinutes(block.start),
    );
    if (hasInvalidRange) {
      setCustomError(t.validation.invalidTimeRange);
      return;
    }

    if (blocksHaveOverlap(customBlocks)) {
      setCustomError(t.validation.overlappingTimeBlocks);
      return;
    }

    const cleanedCustomReason = sanitizeSingleLine(customReason, 180);

    setBusyOverride(true);
    try {
      await getRepository().upsertDateOverride({
        id: `ovr-${partner.id}-${dateStr}`,
        partnerId: partner.id,
        date: dateStr,
        type: "custom_hours",
        blocks: customBlocks.map((b) => ({ ...b })),
        ...(cleanedCustomReason ? { reason: cleanedCustomReason } : {}),
        updatedAt: new Date().toISOString(),
      });
      setCustomHoursOpen(false);
      toast.success(t.drawer.customHoursSavedToast, {
        icon: <AnimatedCheckIcon size={16} active />,
      });
      await onDataChanged();
    } catch {
      toast.error(t.errors.generic);
    } finally {
      setBusyOverride(false);
    }
  }

  async function handleConfirmCancel(bookingId: string) {
    setBusyCancelId(bookingId);
    const cleanedReason = sanitizeSingleLine(cancelReason, 180);
    try {
      await getRepository().cancelBooking(
        partner.id,
        bookingId,
        cleanedReason || undefined,
      );
      setCancelTargetId(null);
      setCancelReason("");
      toast.success(t.drawer.bookingCancelledToast, {
        icon: <AnimatedCheckIcon size={16} active />,
      });
      await onDataChanged();
    } catch (error) {
      if (error instanceof RepositoryError && error.code === "BOOKING_NOT_FOUND") {
        toast.error(t.errors.bookingNotFound);
      } else {
        toast.error(t.errors.generic);
      }
    } finally {
      setBusyCancelId(null);
    }
  }

  async function handleCreateWalkIn(event: FormEvent) {
    event.preventDefault();
    setWalkInError(null);

    if (!selectedService) {
      setWalkInError(t.drawer.walkInNoServices);
      return;
    }

    if (!effectiveSelectedSlot) {
      setWalkInError(t.drawer.selectSlotRequired);
      return;
    }

    const cleanedNotes = sanitizeClientNotes(clientNotes);

    const parsed = createBookingInputSchema.safeParse({
      partnerId: partner.id,
      slug: partner.slug,
      serviceId: selectedService.id,
      date: dateStr,
      startTime: effectiveSelectedSlot,
      clientName: sanitizeClientName(clientName),
      clientEmail: sanitizeEmail(clientEmail),
      ...(cleanedNotes ? { clientNotes: cleanedNotes } : {}),
      source: "partner",
    });

    if (!parsed.success) {
      const code = parsed.error.issues[0]?.message;
      setWalkInError(
        translateValidationMessage(code, t) ?? t.validation.requiredField,
      );
      return;
    }

    setBusyWalkIn(true);
    try {
      await getRepository().createBookingAtomic(parsed.data);
      setClientName("");
      setClientEmail("");
      setClientNotes("");
      setSelectedSlot("");
      setWalkInOpen(false);
      toast.success(t.drawer.walkInSuccessToast, {
        icon: <AnimatedCheckIcon size={16} active />,
      });
      await onDataChanged();
    } catch (error) {
      if (error instanceof RepositoryError) {
        if (error.code === "SLOT_CONFLICT") {
          setWalkInError(t.errors.slotConflict);
        } else if (error.code === "DAY_OFF") {
          setWalkInError(t.errors.dayOff);
        } else {
          setWalkInError(t.errors.generic);
        }
      } else {
        setWalkInError(t.errors.generic);
      }
    } finally {
      setBusyWalkIn(false);
    }
  }

  const visibleBookings = showCancelled ? dayBookings : confirmedBookings;
  const formattedHours =
    occupancy.isDayOff || occupancy.effectiveBlocks.length === 0
      ? t.drawer.closedHoursLabel
      : formatBlockRange(occupancy.effectiveBlocks);

  return (
    <>
      <SheetHeader className="border-b border-border px-5 pt-5 pb-4 pr-12">
        <div className="flex items-center gap-2.5">
          <span
            aria-hidden="true"
            style={{
              backgroundColor: occupancy.isDayOff
                ? undefined
                : `var(--heat-${occupancy.heatLevel})`,
            }}
            className={cn(
              "inline-flex h-3 w-3 shrink-0 rounded-full border border-border/50",
              occupancy.isDayOff && "bg-muted",
            )}
          />
          <span className="inline-flex items-center rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium text-foreground">
            {statusLabel}
          </span>
        </div>

        <SheetTitle className="pt-1 text-lg font-semibold tracking-tight capitalize text-foreground">
          {formatDateLong(dateStr, locale)}
        </SheetTitle>

        <SheetDescription className="flex flex-col gap-0.5 text-xs text-muted-foreground">
          <span className="tabular-nums">
            {t.drawer.hoursPrefix}: {formattedHours}
          </span>
          <span className="font-mono tabular-nums text-foreground">
            {summaryText}
          </span>
          {occupancy.reason ? (
            <span className="pt-0.5 text-xs italic text-muted-foreground">
              {occupancy.reason}
            </span>
          ) : null}
        </SheetDescription>
      </SheetHeader>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        <div className="space-y-6 px-5 py-5">
          {/* Quick Availability Controls */}
          <div className="space-y-3 border-b border-border pb-5">
            {!occupancy.isDayOff && confirmedBookings.length > 0 ? (
              <div
                role="note"
                className="flex items-start gap-2.5 rounded-lg bg-amber-500/10 p-3 text-xs leading-relaxed text-amber-900 dark:text-amber-200"
              >
                <AlertTriangle
                  className="mt-0.5 h-4 w-4 shrink-0"
                  aria-hidden="true"
                />
                <span>{t.drawer.blockDayOffWarning}</span>
              </div>
            ) : null}

            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant={occupancy.isDayOff ? "default" : "outline"}
                size="sm"
                disabled={busyOverride}
                onClick={handleToggleDayOff}
                style={
                  occupancy.isDayOff
                    ? {
                        backgroundColor: "var(--brand-primary)",
                        color: "var(--brand-primary-foreground)",
                      }
                    : undefined
                }
              >
                {busyOverride ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <CalendarOff className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span>
                  {occupancy.isDayOff ? t.drawer.reopenDay : t.drawer.markDayOff}
                </span>
              </Button>

              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={busyOverride}
                onClick={handleOpenCustomHours}
              >
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t.drawer.overrideHours}</span>
                {customHoursOpen ? (
                  <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                )}
              </Button>

              {existingOverride ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={busyOverride}
                  onClick={handleRestoreWeeklyDefault}
                  className="text-muted-foreground hover:text-foreground"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t.drawer.restoreSchedule}</span>
                </Button>
              ) : null}
            </div>

            <AnimatePresence initial={false}>
              {customHoursOpen ? (
                <motion.form
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.2, ease: EASE_SUBTLE }}
                  onSubmit={handleSaveCustomHours}
                  className="overflow-hidden"
                >
                  <div className="mt-2 space-y-3 rounded-lg bg-muted/50 p-3.5">
                    <div className="space-y-0.5">
                      <h3 className="text-xs font-semibold text-foreground">
                        {t.drawer.customHoursHeading}
                      </h3>
                      <p className="text-xs text-muted-foreground">
                        {t.drawer.customHoursDescription}
                      </p>
                    </div>

                    <div className="space-y-2">
                      {customBlocks.map((block, idx) => (
                        <div
                          key={`ovr-blk-${idx}`}
                          className="flex flex-wrap items-center gap-2"
                        >
                          <Select
                            value={block.start}
                            onValueChange={(value) =>
                              setCustomBlocks((prev) =>
                                prev.map((entry, i) =>
                                  i === idx ? { ...entry, start: value } : entry,
                                ),
                              )
                            }
                          >
                            <SelectTrigger
                              aria-label={t.onboarding.schedule.blockStartLabel}
                              className="w-24 bg-background font-mono tabular-nums"
                            >
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent className="max-h-56">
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
                              setCustomBlocks((prev) =>
                                prev.map((entry, i) =>
                                  i === idx ? { ...entry, end: value } : entry,
                                ),
                              )
                            }
                          >
                            <SelectTrigger
                              aria-label={t.onboarding.schedule.blockEndLabel}
                              className="w-24 bg-background font-mono tabular-nums"
                            >
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent className="max-h-56">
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

                          {customBlocks.length > 1 ? (
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon-sm"
                              aria-label={t.drawer.removeTimeBlock}
                              onClick={() =>
                                setCustomBlocks((prev) =>
                                  prev.filter((_, i) => i !== idx),
                                )
                              }
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            </Button>
                          ) : null}
                        </div>
                      ))}

                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() =>
                          setCustomBlocks((prev) => [
                            ...prev,
                            suggestNextOverrideBlock(prev),
                          ])
                        }
                        className="h-7 px-2 text-xs"
                      >
                        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{t.drawer.addTimeBlock}</span>
                      </Button>
                    </div>

                    <div className="space-y-1.5">
                      <Label
                        htmlFor="ovr-reason"
                        className="text-xs font-medium"
                      >
                        {t.drawer.customHoursReasonLabel}
                      </Label>
                      <Input
                        id="ovr-reason"
                        value={customReason}
                        onChange={(event) => setCustomReason(event.target.value)}
                        placeholder={t.drawer.customHoursReasonPlaceholder}
                        maxLength={180}
                        className="h-8 bg-background text-xs"
                      />
                    </div>

                    {customError ? (
                      <p role="alert" className="text-xs text-destructive">
                        {customError}
                      </p>
                    ) : null}

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <Button
                        type="submit"
                        size="sm"
                        disabled={busyOverride}
                        style={{
                          backgroundColor: "var(--brand-primary)",
                          color: "var(--brand-primary-foreground)",
                        }}
                      >
                        {busyOverride ? (
                          <Loader2
                            className="h-3.5 w-3.5 animate-spin"
                            aria-hidden="true"
                          />
                        ) : null}
                        <span>{t.drawer.saveCustomHours}</span>
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => setCustomHoursOpen(false)}
                      >
                        {t.common.cancel}
                      </Button>
                    </div>
                  </div>
                </motion.form>
              ) : null}
            </AnimatePresence>
          </div>

          {/* Partner Walk-In Booking */}
          <div className="space-y-3 border-b border-border pb-5">
            <Button
              type="button"
              variant={walkInOpen ? "secondary" : "default"}
              size="sm"
              onClick={() => {
                setWalkInOpen((prev) => !prev);
                setWalkInError(null);
              }}
              style={
                !walkInOpen
                  ? {
                      backgroundColor: "var(--brand-primary)",
                      color: "var(--brand-primary-foreground)",
                    }
                  : undefined
              }
            >
              <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t.drawer.addManualBooking}</span>
              {walkInOpen ? (
                <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
              )}
            </Button>

            <AnimatePresence initial={false}>
              {walkInOpen ? (
                <motion.form
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.2, ease: EASE_SUBTLE }}
                  onSubmit={handleCreateWalkIn}
                  className="overflow-hidden"
                >
                  <div className="mt-2 space-y-3.5 rounded-lg bg-muted/50 p-4">
                    <div className="space-y-0.5">
                      <h3 className="text-xs font-semibold text-foreground">
                        {t.drawer.walkInHeading}
                      </h3>
                      <p className="text-xs text-muted-foreground">
                        {t.drawer.walkInDescription}
                      </p>
                    </div>

                    {activeServices.length === 0 ? (
                      <p className="text-xs text-muted-foreground">
                        {t.drawer.walkInNoServices}
                      </p>
                    ) : occupancy.isDayOff ||
                      occupancy.effectiveBlocks.length === 0 ? (
                      <p className="text-xs text-muted-foreground">
                        {t.drawer.walkInDayClosed}
                      </p>
                    ) : (
                      <>
                        <div className="space-y-1.5">
                          <Label htmlFor="walkin-service" className="text-xs">
                            {t.drawer.walkInServiceLabel}
                          </Label>
                          <Select
                            value={selectedService?.id ?? ""}
                            onValueChange={(value) => {
                              setSelectedServiceId(value);
                              setSelectedSlot("");
                              setWalkInError(null);
                            }}
                          >
                            <SelectTrigger
                              id="walkin-service"
                              className="w-full bg-background text-xs"
                            >
                              <SelectValue
                                placeholder={
                                  t.drawer.walkInSelectServicePlaceholder
                                }
                              />
                            </SelectTrigger>
                            <SelectContent>
                              {activeServices.map((service) => (
                                <SelectItem
                                  key={service.id}
                                  value={service.id}
                                  className="text-xs"
                                >
                                  {service.name} ({service.durationMinutes}{" "}
                                  {t.common.minutesUnit} ·{" "}
                                  {formatCurrency(
                                    service.priceAmount,
                                    service.currency,
                                    locale,
                                  )}
                                  )
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>

                        <div className="space-y-1.5">
                          <span className="text-xs font-medium text-foreground">
                            {t.drawer.walkInSlotLabel}
                          </span>
                          {availableSlots.length === 0 ? (
                            <p className="text-xs text-muted-foreground">
                              {t.drawer.walkInNoSlots}
                            </p>
                          ) : (
                            <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-5">
                              {availableSlots.map((slot) => {
                                const isPicked = effectiveSelectedSlot === slot;
                                return (
                                  <button
                                    key={slot}
                                    type="button"
                                    aria-pressed={isPicked}
                                    onClick={() => {
                                      setSelectedSlot(slot);
                                      setWalkInError(null);
                                    }}
                                    style={
                                      isPicked
                                        ? {
                                            backgroundColor: "var(--brand-primary)",
                                            color: "var(--brand-primary-foreground)",
                                          }
                                        : undefined
                                    }
                                    className={cn(
                                      "h-8 rounded-md font-mono text-xs font-medium tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-ring)]",
                                      isPicked
                                        ? "shadow-xs"
                                        : "bg-background text-foreground hover:bg-muted",
                                    )}
                                  >
                                    {slot}
                                  </button>
                                );
                              })}
                            </div>
                          )}
                        </div>

                        <div className="grid gap-3 sm:grid-cols-2">
                          <div className="space-y-1.5">
                            <Label htmlFor="walkin-name" className="text-xs">
                              {t.drawer.walkInNameLabel}
                            </Label>
                            <Input
                              id="walkin-name"
                              value={clientName}
                              onChange={(e) => setClientName(e.target.value)}
                              placeholder={t.drawer.walkInNamePlaceholder}
                              className="h-9 bg-background text-xs"
                              required
                            />
                          </div>
                          <div className="space-y-1.5">
                            <Label htmlFor="walkin-email" className="text-xs">
                              {t.drawer.walkInEmailLabel}
                            </Label>
                            <Input
                              id="walkin-email"
                              type="email"
                              value={clientEmail}
                              onChange={(e) => setClientEmail(e.target.value)}
                              placeholder={t.drawer.walkInEmailPlaceholder}
                              className="h-9 bg-background text-xs"
                              required
                            />
                          </div>
                        </div>

                        <div className="space-y-1.5">
                          <Label htmlFor="walkin-notes" className="text-xs">
                            {t.drawer.walkInNotesLabel}{" "}
                            <span className="font-normal text-muted-foreground">
                              ({t.common.optional})
                            </span>
                          </Label>
                          <Textarea
                            id="walkin-notes"
                            value={clientNotes}
                            onChange={(e) => setClientNotes(e.target.value)}
                            placeholder={t.drawer.walkInNotesPlaceholder}
                            rows={2}
                            maxLength={300}
                            className="bg-background text-xs"
                          />
                        </div>

                        {walkInError ? (
                          <p role="alert" className="text-xs text-destructive">
                            {walkInError}
                          </p>
                        ) : null}

                        <div className="flex flex-wrap items-center gap-2 pt-1">
                          <Button
                            type="submit"
                            size="sm"
                            disabled={busyWalkIn || availableSlots.length === 0}
                            style={{
                              backgroundColor: "var(--brand-primary)",
                              color: "var(--brand-primary-foreground)",
                            }}
                          >
                            {busyWalkIn ? (
                              <Loader2
                                className="h-3.5 w-3.5 animate-spin"
                                aria-hidden="true"
                              />
                            ) : null}
                            <span>
                              {busyWalkIn
                                ? t.drawer.walkInSubmitting
                                : t.drawer.walkInSubmit}
                            </span>
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => setWalkInOpen(false)}
                          >
                            {t.common.cancel}
                          </Button>
                        </div>
                      </>
                    )}
                  </div>
                </motion.form>
              ) : null}
            </AnimatePresence>
          </div>

          {/* Chronological Bookings List */}
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-foreground">
                {t.drawer.bookingsListHeading}
              </h3>
              <span className="font-mono text-xs tabular-nums text-muted-foreground">
                {confirmedBookings.length}
              </span>
            </div>

            {visibleBookings.length === 0 ? (
              <p className="rounded-lg bg-muted/40 px-4 py-6 text-center text-xs text-muted-foreground">
                {t.drawer.noBookings}
              </p>
            ) : (
              <div className="divide-y divide-border border-y border-border">
                {visibleBookings.map((booking) => {
                  const isCancelled = booking.status === "cancelled";
                  const isConfirmingCancel = cancelTargetId === booking.id;
                  const isCancelling = busyCancelId === booking.id;

                  return (
                    <article
                      key={booking.id}
                      className={cn(
                        "space-y-2.5 py-4",
                        isCancelled && "opacity-65",
                      )}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="space-y-0.5">
                          <p className="font-mono text-sm font-semibold tabular-nums text-foreground">
                            {formatTime24h(booking.startTime)} –{" "}
                            {formatTime24h(booking.endTime)}
                          </p>
                          <p className="text-sm font-medium text-foreground">
                            {booking.serviceNameSnapshot}{" "}
                            <span className="font-normal text-xs text-muted-foreground tabular-nums">
                              · {booking.durationMinutesSnapshot}{" "}
                              {t.common.minutesUnit}
                            </span>
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-foreground">
                            {booking.source === "voice" ? (
                              <Mic className="h-3 w-3" aria-hidden="true" />
                            ) : null}
                            {t.drawer[getSourceLabelKey(booking.source)]}
                          </span>
                          <span
                            className={cn(
                              "inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium",
                              isCancelled
                                ? "bg-muted text-muted-foreground"
                                : "bg-[var(--brand-soft)] text-[var(--brand-soft-foreground)]",
                            )}
                          >
                            {isCancelled
                              ? t.drawer.statusCancelled
                              : t.drawer.statusConfirmed}
                          </span>
                        </div>
                      </div>

                      <div className="space-y-1 text-xs">
                        <p className="font-medium text-foreground">
                          {booking.clientName}
                        </p>
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-muted-foreground">
                          <a
                            href={`mailto:${booking.clientEmail}`}
                            aria-label={formatTemplate(t.drawer.emailClientAria, {
                              email: booking.clientEmail,
                            })}
                            className="inline-flex items-center gap-1 break-all underline decoration-border underline-offset-2 transition-colors hover:text-foreground"
                          >
                            <Mail className="h-3 w-3 shrink-0" aria-hidden="true" />
                            <span>{booking.clientEmail}</span>
                          </a>
                          <span className="font-mono text-xs tabular-nums">
                            {t.drawer.referencePrefix}: {booking.referenceCode}
                          </span>
                        </div>

                        {booking.clientNotes ? (
                          <p className="pt-1 text-xs text-muted-foreground">
                            <span className="font-medium text-foreground">
                              {t.drawer.notesLabel}:
                            </span>{" "}
                            {booking.clientNotes}
                          </p>
                        ) : null}

                        {isCancelled && booking.cancellationReason ? (
                          <p className="text-xs text-muted-foreground">
                            <span className="font-medium">
                              {t.drawer.cancelledReasonPrefix}:
                            </span>{" "}
                            {booking.cancellationReason}
                          </p>
                        ) : null}
                      </div>

                      {!isCancelled ? (
                        isConfirmingCancel ? (
                          <div className="space-y-2.5 rounded-lg bg-destructive/10 p-3">
                            <p className="text-xs font-medium text-foreground">
                              {t.drawer.cancelConfirmPrompt}
                            </p>
                            <div className="space-y-1">
                              <Label
                                htmlFor={`cancel-reason-${booking.id}`}
                                className="text-xs"
                              >
                                {t.drawer.cancelReasonLabel}{" "}
                                <span className="font-normal text-muted-foreground">
                                  ({t.common.optional})
                                </span>
                              </Label>
                              <Input
                                id={`cancel-reason-${booking.id}`}
                                value={cancelReason}
                                onChange={(e) => setCancelReason(e.target.value)}
                                placeholder={t.drawer.cancelReasonPlaceholder}
                                maxLength={180}
                                className="h-8 bg-background text-xs"
                              />
                            </div>
                            <div className="flex flex-wrap gap-2">
                              <Button
                                type="button"
                                variant="destructive"
                                size="sm"
                                disabled={isCancelling}
                                onClick={() => handleConfirmCancel(booking.id)}
                              >
                                {isCancelling ? (
                                  <Loader2
                                    className="h-3.5 w-3.5 animate-spin"
                                    aria-hidden="true"
                                  />
                                ) : null}
                                <span>{t.drawer.confirmCancelAction}</span>
                              </Button>
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                disabled={isCancelling}
                                onClick={() => {
                                  setCancelTargetId(null);
                                  setCancelReason("");
                                }}
                              >
                                {t.drawer.keepBookingAction}
                              </Button>
                            </div>
                          </div>
                        ) : (
                          <div className="pt-0.5">
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => {
                                setCancelTargetId(booking.id);
                                setCancelReason("");
                              }}
                              className="h-7 px-2 text-xs text-muted-foreground hover:text-destructive"
                            >
                              {t.drawer.cancelBooking}
                            </Button>
                          </div>
                        )
                      ) : null}
                    </article>
                  );
                })}
              </div>
            )}

            {cancelledBookings.length > 0 ? (
              <div className="pt-1">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowCancelled((prev) => !prev)}
                  className="h-8 px-2 text-xs text-muted-foreground hover:text-foreground"
                >
                  {showCancelled
                    ? formatTemplate(t.drawer.hideCancelledTemplate, {
                        count: cancelledBookings.length,
                      })
                    : formatTemplate(t.drawer.showCancelledTemplate, {
                        count: cancelledBookings.length,
                      })}
                </Button>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </>
  );
}

export function DayDetailsDrawer({
  open,
  onOpenChange,
  dateStr,
  partner,
  partnerStyle,
  services,
  weeklySchedule,
  dateOverrides,
  bookings,
  onDataChanged,
}: DayDetailsDrawerProps) {
  return (
    <Sheet open={open && Boolean(dateStr)} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        style={partnerStyle}
        className="flex w-full flex-col gap-0 overflow-hidden p-0 sm:max-w-lg"
      >
        {dateStr ? (
          <DrawerBody
            key={dateStr}
            dateStr={dateStr}
            partner={partner}
            services={services}
            weeklySchedule={weeklySchedule}
            dateOverrides={dateOverrides}
            bookings={bookings}
            onDataChanged={onDataChanged}
          />
        ) : null}
      </SheetContent>
    </Sheet>
  );
}
