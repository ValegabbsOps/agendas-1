"use client";

import { useMemo, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Clock,
  Loader2,
} from "lucide-react";
import { motion } from "motion/react";
import { Button } from "@/components/ui/button";
import { useLocale } from "@/lib/i18n/LocaleContext";
import {
  formatDateLong,
  formatMonthYear,
  formatTime24h,
} from "@/lib/i18n/formatters";
import { EASE_SUBTLE, SPRING_SNAPPY } from "@/lib/motion";
import { formatTemplate } from "@/lib/onboarding/helpers";
import {
  addCalendarDays,
  addCalendarMonths,
  buildMonthGridDates,
  computeAvailableSlots,
  getEffectiveDayRule,
  minutesToTime,
  timeToMinutes,
} from "@/lib/scheduling/engine";
import {
  filterFutureSlotsForDate,
  type OccupiedTimeWindow,
} from "@/lib/scheduling/publicAvailability";
import { cn } from "@/lib/utils";
import type {
  DateOverride,
  ServiceItem,
  WeeklyScheduleRule,
} from "@/types/domain";

export interface DateTimeSelectionStepProps {
  service: ServiceItem;
  timezone: string;
  todayStr: string;
  weeklySchedule: ReadonlyArray<WeeklyScheduleRule>;
  dateOverrides: ReadonlyArray<DateOverride>;
  occupiedWindows: ReadonlyArray<OccupiedTimeWindow>;
  selectedDate: string | null;
  selectedTime: string | null;
  loadingSlots?: boolean;
  conflictMessage?: string | null;
  onSelectDate: (date: string) => void;
  onSelectTime: (time: string) => void;
  onBack: () => void;
  onContinue: () => void;
}

interface SlotGroup {
  key: "morning" | "afternoon" | "evening";
  label: string;
  slots: string[];
}

function groupSlotsByPeriod(
  slots: ReadonlyArray<string>,
  morningLabel: string,
  afternoonLabel: string,
  eveningLabel: string,
): SlotGroup[] {
  const morning: string[] = [];
  const afternoon: string[] = [];
  const evening: string[] = [];

  for (const slot of slots) {
    const minutes = timeToMinutes(slot);
    if (minutes < 12 * 60) {
      morning.push(slot);
    } else if (minutes < 18 * 60) {
      afternoon.push(slot);
    } else {
      evening.push(slot);
    }
  }

  const groups: SlotGroup[] = [];
  if (morning.length > 0) {
    groups.push({ key: "morning", label: morningLabel, slots: morning });
  }
  if (afternoon.length > 0) {
    groups.push({ key: "afternoon", label: afternoonLabel, slots: afternoon });
  }
  if (evening.length > 0) {
    groups.push({ key: "evening", label: eveningLabel, slots: evening });
  }
  return groups;
}

export function DateTimeSelectionStep({
  service,
  timezone,
  todayStr,
  weeklySchedule,
  dateOverrides,
  occupiedWindows,
  selectedDate,
  selectedTime,
  loadingSlots = false,
  conflictMessage = null,
  onSelectDate,
  onSelectTime,
  onBack,
  onContinue,
}: DateTimeSelectionStepProps) {
  const { locale, t } = useLocale();
  const maxDate = useMemo(() => addCalendarDays(todayStr, 60), [todayStr]);
  const [anchorMonthDate, setAnchorMonthDate] = useState<string>(
    selectedDate ?? todayStr,
  );

  const minMonthKey = todayStr.slice(0, 7);
  const maxMonthKey = maxDate.slice(0, 7);
  const currentMonthKey = anchorMonthDate.slice(0, 7);
  const canGoPrev = currentMonthKey > minMonthKey;
  const canGoNext = currentMonthKey < maxMonthKey;

  const weekdayLabels = useMemo(
    () => [
      t.weekdays.monShort,
      t.weekdays.tueShort,
      t.weekdays.wedShort,
      t.weekdays.thuShort,
      t.weekdays.friShort,
      t.weekdays.satShort,
      t.weekdays.sunShort,
    ],
    [t],
  );

  const monthCells = useMemo(
    () => buildMonthGridDates(anchorMonthDate),
    [anchorMonthDate],
  );

  const availabilityMap = useMemo(() => {
    const map = new Map<
      string,
      { selectable: boolean; isDayOff: boolean; slotCount: number; slots: string[] }
    >();
    const now = new Date();

    for (const cell of monthCells) {
      if (cell.date < todayStr || cell.date > maxDate) {
        map.set(cell.date, {
          selectable: false,
          isDayOff: false,
          slotCount: 0,
          slots: [],
        });
        continue;
      }

      const effective = getEffectiveDayRule(
        cell.date,
        weeklySchedule,
        dateOverrides,
      );
      if (effective.isDayOff || effective.blocks.length === 0) {
        map.set(cell.date, {
          selectable: false,
          isDayOff: effective.isDayOff,
          slotCount: 0,
          slots: [],
        });
        continue;
      }

      const rawSlots = computeAvailableSlots(
        cell.date,
        service,
        weeklySchedule,
        dateOverrides,
        occupiedWindows,
      );
      const futureSlots = filterFutureSlotsForDate(
        cell.date,
        rawSlots,
        timezone,
        now,
      );
      map.set(cell.date, {
        selectable: futureSlots.length > 0,
        isDayOff: false,
        slotCount: futureSlots.length,
        slots: futureSlots,
      });
    }

    return map;
  }, [
    monthCells,
    todayStr,
    maxDate,
    weeklySchedule,
    dateOverrides,
    service,
    occupiedWindows,
    timezone,
  ]);

  const selectedDateSlots = useMemo(() => {
    if (!selectedDate) {
      return [];
    }
    const cached = availabilityMap.get(selectedDate);
    if (cached) {
      return cached.slots;
    }
    const rawSlots = computeAvailableSlots(
      selectedDate,
      service,
      weeklySchedule,
      dateOverrides,
      occupiedWindows,
    );
    return filterFutureSlotsForDate(selectedDate, rawSlots, timezone);
  }, [
    selectedDate,
    availabilityMap,
    service,
    weeklySchedule,
    dateOverrides,
    occupiedWindows,
    timezone,
  ]);

  const selectedDateIsClosed = useMemo(() => {
    if (!selectedDate) {
      return false;
    }
    const effective = getEffectiveDayRule(
      selectedDate,
      weeklySchedule,
      dateOverrides,
    );
    return effective.isDayOff || effective.blocks.length === 0;
  }, [selectedDate, weeklySchedule, dateOverrides]);

  const slotGroups = useMemo(
    () =>
      groupSlotsByPeriod(
        selectedDateSlots,
        t.booking.dayPeriodMorning,
        t.booking.dayPeriodAfternoon,
        t.booking.dayPeriodEvening,
      ),
    [selectedDateSlots, t],
  );

  const selectedEndTime = selectedTime
    ? minutesToTime(timeToMinutes(selectedTime) + service.durationMinutes)
    : null;

  return (
    <section aria-labelledby="step-datetime-heading" className="space-y-6">
      <div className="space-y-1">
        <h2
          id="step-datetime-heading"
          className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl"
        >
          {t.booking.selectDate}
        </h2>
        <p className="text-sm text-muted-foreground">
          {t.booking.selectDateSubtitle}
        </p>
      </div>

      {conflictMessage ? (
        <motion.div
          role="alert"
          initial={{ opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2, ease: EASE_SUBTLE }}
          className="flex items-start gap-3 rounded-lg bg-destructive/10 px-4 py-3 text-sm text-foreground"
        >
          <AlertCircle
            className="mt-0.5 h-4 w-4 shrink-0 text-destructive"
            aria-hidden="true"
          />
          <div className="space-y-0.5">
            <p className="font-semibold">{t.booking.conflictBannerTitle}</p>
            <p className="text-xs leading-relaxed text-muted-foreground">
              {conflictMessage}
            </p>
          </div>
        </motion.div>
      ) : null}

      <div className="grid grid-cols-1 gap-8 md:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
        {/* Mini Calendar (Mon-Sun UK Standard) */}
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm font-semibold capitalize text-foreground">
              {formatMonthYear(`${currentMonthKey}-01`, locale)}
            </p>
            <div className="flex items-center gap-1">
              <Button
                type="button"
                variant="outline"
                size="icon-sm"
                disabled={!canGoPrev}
                aria-label={t.booking.previousMonthAria}
                onClick={() =>
                  setAnchorMonthDate((prev) => addCalendarMonths(prev, -1))
                }
                className="min-h-9 min-w-9"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              </Button>
              <Button
                type="button"
                variant="outline"
                size="icon-sm"
                disabled={!canGoNext}
                aria-label={t.booking.nextMonthAria}
                onClick={() =>
                  setAnchorMonthDate((prev) => addCalendarMonths(prev, 1))
                }
                className="min-h-9 min-w-9"
              >
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            </div>
          </div>

          <div
            role="grid"
            aria-label={formatMonthYear(`${currentMonthKey}-01`, locale)}
            className="grid grid-cols-7 gap-1"
          >
            {weekdayLabels.map((label) => (
              <div
                key={label}
                className="pb-1.5 text-center text-xs font-medium text-muted-foreground"
              >
                {label}
              </div>
            ))}

            {monthCells.map((cell) => {
              const info = availabilityMap.get(cell.date);
              const isSelected = cell.date === selectedDate;
              const isToday = cell.date === todayStr;
              const isSelectable = Boolean(
                cell.inCurrentMonth && info?.selectable,
              );

              if (!cell.inCurrentMonth) {
                return (
                  <div
                    key={cell.date}
                    aria-hidden="true"
                    className="flex h-10 items-center justify-center text-xs text-muted-foreground/30 tabular-nums sm:h-11"
                  >
                    {cell.dayNumber}
                  </div>
                );
              }

              const ariaLabel = isSelectable
                ? formatTemplate(t.booking.slotAvailableAriaTemplate, {
                    date: formatDateLong(cell.date, locale),
                  })
                : formatTemplate(t.booking.dayUnavailableAriaTemplate, {
                    date: formatDateLong(cell.date, locale),
                  });

              return (
                <button
                  key={cell.date}
                  type="button"
                  disabled={!isSelectable}
                  aria-label={ariaLabel}
                  aria-pressed={isSelected}
                  onClick={() => onSelectDate(cell.date)}
                  style={
                    isSelected
                      ? {
                          backgroundColor: "var(--brand-primary)",
                          color: "var(--brand-primary-foreground)",
                        }
                      : undefined
                  }
                  className={cn(
                    "relative flex h-10 w-full flex-col items-center justify-center rounded-lg text-sm font-medium tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-ring)] sm:h-11",
                    isSelected
                      ? "font-semibold"
                      : isSelectable
                        ? "bg-muted/55 text-foreground hover:bg-[var(--brand-soft)] hover:text-[var(--brand-soft-foreground)]"
                        : "cursor-not-allowed text-muted-foreground/45 line-through decoration-muted-foreground/25",
                    isToday &&
                      !isSelected &&
                      "ring-1 ring-inset ring-[var(--brand-primary)]",
                  )}
                >
                  <span>{cell.dayNumber}</span>
                </button>
              );
            })}
          </div>

          <p className="text-xs text-muted-foreground">
            {t.booking.horizonNote}
          </p>
        </div>

        {/* Available Time Slots */}
        <div className="space-y-4 border-t border-border/70 pt-6 md:border-l md:border-t-0 md:pl-8 md:pt-0">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-base font-semibold text-foreground">
                {t.booking.selectTime}
              </h3>
              {selectedDate && !loadingSlots && selectedDateSlots.length > 0 ? (
                <span className="text-xs font-medium text-muted-foreground tabular-nums">
                  {selectedDateSlots.length === 1
                    ? formatTemplate(t.booking.slotCountSingularTemplate, {
                        count: 1,
                      })
                    : formatTemplate(t.booking.slotsCountTemplate, {
                        count: selectedDateSlots.length,
                      })}
                </span>
              ) : null}
            </div>

            <p className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
              <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>
                {formatTemplate(t.booking.timezoneNoticeTemplate, { timezone })}
              </span>
            </p>
          </div>

          {!selectedDate ? (
            <div className="bg-muted/35 rounded-lg px-4 py-8 text-center text-sm text-muted-foreground">
              {t.booking.pickDateFirst}
            </div>
          ) : loadingSlots ? (
            <div className="flex items-center justify-center gap-2 py-10 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              <span>{t.booking.loadingSlots}</span>
            </div>
          ) : selectedDateIsClosed ? (
            <div className="bg-muted/35 rounded-lg px-4 py-8 text-center text-sm text-muted-foreground">
              {t.booking.dayClosedMessage}
            </div>
          ) : slotGroups.length === 0 ? (
            <div className="bg-muted/35 rounded-lg px-4 py-8 text-center text-sm text-muted-foreground">
              {t.booking.noSlotsAvailable}
            </div>
          ) : (
            <div className="space-y-5">
              <p className="text-xs font-medium capitalize text-foreground">
                {formatDateLong(selectedDate, locale)}
              </p>

              {slotGroups.map((group) => (
                <div key={group.key} className="space-y-2">
                  <h3 className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                    {group.label}
                  </h3>
                  <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                    {group.slots.map((slot) => {
                      const isActive = slot === selectedTime;
                      return (
                        <motion.button
                          key={slot}
                          type="button"
                          whileTap={{ scale: 0.96 }}
                          transition={SPRING_SNAPPY}
                          aria-pressed={isActive}
                          onClick={() => onSelectTime(slot)}
                          style={
                            isActive
                              ? {
                                  backgroundColor: "var(--brand-primary)",
                                  color: "var(--brand-primary-foreground)",
                                  borderColor: "var(--brand-primary)",
                                }
                              : undefined
                          }
                          className={cn(
                            "flex min-h-11 items-center justify-center rounded-lg border px-2 font-mono text-sm font-medium tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-ring)]",
                            isActive
                              ? "font-semibold"
                              : "border-border bg-card text-foreground hover:bg-muted/60",
                          )}
                        >
                          {formatTime24h(slot)}
                        </motion.button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Step Footer Actions */}
      <div className="flex flex-col-reverse gap-3 border-t border-border/70 pt-5 sm:flex-row sm:items-center sm:justify-between">
        <Button
          type="button"
          variant="outline"
          onClick={onBack}
          className="min-h-11 w-full sm:w-auto"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          {t.common.back}
        </Button>

        <div className="flex flex-col items-stretch gap-2 sm:flex-row sm:items-center sm:gap-4">
          {selectedDate && selectedTime && selectedEndTime ? (
            <span className="text-center font-mono text-xs text-muted-foreground tabular-nums sm:text-right">
              {formatTemplate(t.booking.selectedSlotSummaryTemplate, {
                date: selectedDate.split("-").reverse().join("/"),
                start: formatTime24h(selectedTime),
                end: formatTime24h(selectedEndTime),
              })}
            </span>
          ) : null}

          <Button
            type="button"
            disabled={!selectedDate || !selectedTime}
            onClick={onContinue}
            className="min-h-11 w-full px-6 sm:w-auto"
            style={
              selectedDate && selectedTime
                ? {
                    backgroundColor: "var(--brand-primary)",
                    color: "var(--brand-primary-foreground)",
                  }
                : undefined
            }
          >
            {t.common.next}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Button>
        </div>
      </div>
    </section>
  );
}
