"use client";

import { useMemo } from "react";
import {
  CalendarOff,
  ChevronLeft,
  ChevronRight,
  Clock,
  Mic,
  Plus,
} from "lucide-react";
import { motion } from "motion/react";
import { AnimatedTabs } from "@/components/motion/AnimatedTabs";
import { Button } from "@/components/ui/button";
import { useLocale } from "@/lib/i18n/LocaleContext";
import {
  formatDateShort,
  formatMonthYear,
  formatTime24h,
  formatWeekRange,
} from "@/lib/i18n/formatters";
import { EASE_SUBTLE } from "@/lib/motion";
import { formatTemplate } from "@/lib/onboarding/helpers";
import {
  addCalendarDays,
  addCalendarMonths,
  buildMonthGridDates,
  buildWeekDates,
  computeDayOccupancy,
  type DayOccupancy,
} from "@/lib/scheduling/engine";
import { cn } from "@/lib/utils";
import type {
  BookingRecord,
  BookingSource,
  DateOverride,
  WeeklyScheduleRule,
} from "@/types/domain";

export type CalendarViewMode = "month" | "week";

export interface HeatmapCalendarProps {
  viewMode: CalendarViewMode;
  onViewModeChange: (mode: CalendarViewMode) => void;
  anchorDate: string;
  onAnchorDateChange: (nextDate: string) => void;
  todayStr: string;
  weeklySchedule: ReadonlyArray<WeeklyScheduleRule>;
  dateOverrides: ReadonlyArray<DateOverride>;
  bookings: ReadonlyArray<BookingRecord>;
  selectedDate: string | null;
  onSelectDate: (date: string) => void;
  onCopyLink?: () => void;
  loading?: boolean;
}

function getSourceLabelKey(
  source: BookingSource,
): "sourceVoice" | "sourceManual" | "sourcePartner" {
  if (source === "voice") return "sourceVoice";
  if (source === "partner") return "sourcePartner";
  return "sourceManual";
}

export function HeatmapCalendar({
  viewMode,
  onViewModeChange,
  anchorDate,
  onAnchorDateChange,
  todayStr,
  weeklySchedule,
  dateOverrides,
  bookings,
  selectedDate,
  onSelectDate,
  onCopyLink,
  loading = false,
}: HeatmapCalendarProps) {
  const { locale, t } = useLocale();

  const weekdayShortLabels = useMemo(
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
    () => buildMonthGridDates(anchorDate),
    [anchorDate],
  );

  const weekDates = useMemo(() => buildWeekDates(anchorDate), [anchorDate]);

  const occupancyByDate = useMemo(() => {
    const map = new Map<string, DayOccupancy>();
    const targetDates =
      viewMode === "month" ? monthCells.map((cell) => cell.date) : weekDates;
    for (const dateStr of targetDates) {
      map.set(
        dateStr,
        computeDayOccupancy(dateStr, weeklySchedule, dateOverrides, bookings),
      );
    }
    return map;
  }, [viewMode, monthCells, weekDates, weeklySchedule, dateOverrides, bookings]);

  const confirmedBookingsByDate = useMemo(() => {
    const map = new Map<string, BookingRecord[]>();
    for (const booking of bookings) {
      if (booking.status !== "confirmed") continue;
      const list = map.get(booking.date) ?? [];
      list.push(booking);
      map.set(booking.date, list);
    }
    for (const list of map.values()) {
      list.sort((a, b) => a.startTime.localeCompare(b.startTime));
    }
    return map;
  }, [bookings]);

  const periodConfirmedCount = useMemo(() => {
    let total = 0;
    const dates =
      viewMode === "month"
        ? monthCells.filter((c) => c.inCurrentMonth).map((c) => c.date)
        : weekDates;
    for (const dateStr of dates) {
      total += occupancyByDate.get(dateStr)?.confirmedCount ?? 0;
    }
    return total;
  }, [viewMode, monthCells, weekDates, occupancyByDate]);

  const periodTitle = useMemo(() => {
    if (viewMode === "month") {
      return formatMonthYear(anchorDate, locale);
    }
    const start = weekDates[0] ?? anchorDate;
    const end = weekDates[6] ?? anchorDate;
    return formatWeekRange(start, end, locale);
  }, [viewMode, anchorDate, weekDates, locale]);

  function handlePrev() {
    onAnchorDateChange(
      viewMode === "month"
        ? addCalendarMonths(anchorDate, -1)
        : addCalendarDays(anchorDate, -7),
    );
  }

  function handleNext() {
    onAnchorDateChange(
      viewMode === "month"
        ? addCalendarMonths(anchorDate, 1)
        : addCalendarDays(anchorDate, 7),
    );
  }

  function handleToday() {
    onAnchorDateChange(todayStr);
  }

  const legendItems = [
    { level: 0, label: t.heatmap.level0 },
    { level: 1, label: t.heatmap.level1 },
    { level: 2, label: t.heatmap.level2 },
    { level: 3, label: t.heatmap.level3 },
    { level: 4, label: t.heatmap.level4 },
  ] as const;

  const viewTabs = [
    { value: "month" as const, label: t.dashboard.monthView },
    { value: "week" as const, label: t.dashboard.weekView },
  ];

  function buildDayAriaLabel(dateStr: string, occ: DayOccupancy): string {
    const formattedDate = formatDateShort(dateStr, locale);
    const summary = occ.isDayOff
      ? t.heatmap.dayOffBadge
      : occ.effectiveBlocks.length === 0
        ? t.heatmap.closedLabel
        : formatTemplate(
            occ.confirmedCount === 1
              ? t.drawer.summarySingularTemplate
              : t.drawer.summaryTemplate,
            { count: occ.confirmedCount, percent: occ.occupancyPercent },
          );
    return formatTemplate(t.heatmap.openDayAriaTemplate, {
      date: formattedDate,
      summary,
    });
  }

  return (
    <section
      aria-label={periodTitle}
      className={cn("space-y-5 transition-opacity", loading && "opacity-75")}
    >
      {/* Control Bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-1 rounded-full border border-border bg-card p-1">
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              onClick={handlePrev}
              aria-label={t.dashboard.previousPeriod}
              title={t.dashboard.previousPeriod}
              className="rounded-full"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleToday}
              className="h-7 rounded-full px-3 text-xs font-medium"
            >
              {t.dashboard.goToToday}
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              onClick={handleNext}
              aria-label={t.dashboard.nextPeriod}
              title={t.dashboard.nextPeriod}
              className="rounded-full"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          </div>

          <h2 className="pl-1 text-lg font-semibold tracking-tight capitalize text-foreground sm:text-xl">
            {periodTitle}
          </h2>
        </div>

        <AnimatedTabs<CalendarViewMode>
          items={viewTabs}
          value={viewMode}
          onValueChange={onViewModeChange}
          layoutId="dashboard-calendar-view"
          ariaLabel={t.dashboard.viewModeAria}
          size="sm"
          className="self-start sm:self-auto"
        />
      </div>

      {/* Calendar Body */}
      <motion.div
        key={`${viewMode}-${viewMode === "month" ? anchorDate.slice(0, 7) : weekDates[0] ?? anchorDate}`}
        initial={{ opacity: 0.4, y: 4 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2, ease: EASE_SUBTLE }}
      >
        {viewMode === "month" ? (
          <div className="space-y-1.5">
            {/* Weekday header row (Monday–Sunday UK standard) */}
            <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
              {weekdayShortLabels.map((label) => (
                <div
                  key={label}
                  className="py-1.5 text-center text-xs font-medium text-muted-foreground"
                >
                  {label}
                </div>
              ))}
            </div>

            {/* 7-column Heatmap Grid */}
            <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
              {monthCells.map((cell) => {
                const occ =
                  occupancyByDate.get(cell.date) ??
                  computeDayOccupancy(
                    cell.date,
                    weeklySchedule,
                    dateOverrides,
                    bookings,
                  );
                const isToday = cell.date === todayStr;
                const isSelected = selectedDate === cell.date;
                const isWeeklyClosed =
                  !occ.isDayOff && occ.effectiveBlocks.length === 0;

                const bookingText =
                  occ.confirmedCount === 1
                    ? formatTemplate(t.heatmap.bookingShortSingularTemplate, {
                        count: occ.confirmedCount,
                      })
                    : formatTemplate(t.heatmap.bookingsShortTemplate, {
                        count: occ.confirmedCount,
                      });

                const tileStyle = cell.inCurrentMonth
                  ? isWeeklyClosed
                    ? undefined
                    : {
                        backgroundColor: `var(--heat-${occ.heatLevel})`,
                        color: `var(--heat-${occ.heatLevel}-fg)`,
                      }
                  : undefined;

                return (
                  <button
                    key={cell.date}
                    type="button"
                    onClick={() => onSelectDate(cell.date)}
                    aria-label={buildDayAriaLabel(cell.date, occ)}
                    aria-pressed={isSelected}
                    style={tileStyle}
                    className={cn(
                      "group relative flex min-h-[54px] flex-col justify-between rounded-md p-1.5 text-left transition-transform duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-ring)] focus-visible:ring-offset-2 focus-visible:ring-offset-background active:scale-[0.98] sm:min-h-[84px] sm:p-2.5",
                      !cell.inCurrentMonth &&
                        "bg-muted/30 text-muted-foreground opacity-45 hover:opacity-75",
                      cell.inCurrentMonth &&
                        isWeeklyClosed &&
                        "bg-muted/45 text-muted-foreground hover:bg-muted/70",
                      cell.inCurrentMonth &&
                        !isWeeklyClosed &&
                        "hover:brightness-95 dark:hover:brightness-110",
                      isToday &&
                        "ring-2 ring-[var(--brand-ring)] ring-offset-1 ring-offset-background sm:ring-offset-2",
                      isSelected && !isToday && "ring-2 ring-foreground/60",
                      occ.isDayOff &&
                        cell.inCurrentMonth &&
                        "bg-muted/60 text-muted-foreground",
                    )}
                  >
                    <div className="flex w-full items-start justify-between gap-1">
                      <span
                        className={cn(
                          "font-mono text-xs tabular-nums sm:text-sm",
                          isToday ? "font-bold" : "font-semibold",
                        )}
                      >
                        {cell.dayNumber}
                      </span>

                      {cell.inCurrentMonth && occ.isDayOff ? (
                        <CalendarOff
                          className="h-3 w-3 shrink-0 opacity-80 sm:h-3.5 sm:w-3.5"
                          aria-hidden="true"
                        />
                      ) : cell.inCurrentMonth && occ.isCustomHours ? (
                        <Clock
                          className="h-3 w-3 shrink-0 opacity-85 sm:h-3.5 sm:w-3.5"
                          aria-hidden="true"
                        />
                      ) : null}
                    </div>

                    {cell.inCurrentMonth ? (
                      <div className="mt-1 flex w-full items-end justify-between gap-1">
                        {occ.isDayOff ? (
                          <span className="hidden truncate text-xs font-medium sm:inline">
                            {t.heatmap.dayOffBadge}
                          </span>
                        ) : isWeeklyClosed ? (
                          <span className="hidden truncate text-xs sm:inline">
                            {t.heatmap.closedLabel}
                          </span>
                        ) : (
                          <>
                            <span className="hidden truncate text-xs font-medium sm:inline">
                              {occ.confirmedCount > 0 ? bookingText : ""}
                            </span>
                            <span className="font-mono text-xs font-medium tabular-nums opacity-90">
                              {occ.occupancyPercent > 0
                                ? `${occ.occupancyPercent}%`
                                : ""}
                            </span>
                          </>
                        )}
                      </div>
                    ) : null}
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          /* Week View — Monday–Sunday responsive grid (horizontal scroll safe on narrow screens) */
          <div className="overflow-x-auto pb-2">
            <div className="grid min-w-[960px] grid-cols-7 gap-2 lg:min-w-0">
              {weekDates.map((dateStr, idx) => {
                const occ =
                  occupancyByDate.get(dateStr) ??
                  computeDayOccupancy(
                    dateStr,
                    weeklySchedule,
                    dateOverrides,
                    bookings,
                  );
                const dayBookings = confirmedBookingsByDate.get(dateStr) ?? [];
                const isToday = dateStr === todayStr;
                const isWeeklyClosed =
                  !occ.isDayOff && occ.effectiveBlocks.length === 0;
                const dayNumber = dateStr.slice(8, 10).replace(/^0/, "");

                return (
                  <div
                    key={dateStr}
                    className={cn(
                      "flex min-h-[260px] flex-col rounded-lg bg-card",
                      isToday
                        ? "ring-2 ring-[var(--brand-ring)]"
                        : "border border-border/80",
                    )}
                  >
                    <button
                      type="button"
                      onClick={() => onSelectDate(dateStr)}
                      aria-label={buildDayAriaLabel(dateStr, occ)}
                      style={
                        isWeeklyClosed || occ.isDayOff
                          ? undefined
                          : {
                              backgroundColor: `var(--heat-${occ.heatLevel})`,
                              color: `var(--heat-${occ.heatLevel}-fg)`,
                            }
                      }
                      className={cn(
                        "flex w-full items-center justify-between gap-2 rounded-t-lg px-3 py-2.5 text-left transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-ring)]",
                        (isWeeklyClosed || occ.isDayOff) &&
                          "bg-muted/60 text-muted-foreground",
                      )}
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-medium opacity-85">
                          {weekdayShortLabels[idx]}
                        </p>
                        <p className="font-mono text-base font-semibold tabular-nums">
                          {dayNumber}
                        </p>
                      </div>

                      <div className="flex flex-col items-end gap-0.5 text-right">
                        {occ.isDayOff ? (
                          <CalendarOff className="h-3.5 w-3.5" aria-hidden="true" />
                        ) : occ.isCustomHours ? (
                          <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                        ) : null}
                        <span className="font-mono text-xs font-semibold tabular-nums">
                          {occ.isDayOff
                            ? t.heatmap.dayOffBadge
                            : isWeeklyClosed
                              ? t.heatmap.closedLabel
                              : `${occ.occupancyPercent}%`}
                        </span>
                      </div>
                    </button>

                    <div className="flex flex-1 flex-col gap-1.5 p-2">
                      {dayBookings.length === 0 ? (
                        <p className="px-1 py-4 text-center text-xs text-muted-foreground">
                          {occ.isDayOff
                            ? t.heatmap.dayOffBadge
                            : isWeeklyClosed
                              ? t.heatmap.closedLabel
                              : t.heatmap.noConfirmedBookings}
                        </p>
                      ) : (
                        dayBookings.map((booking) => (
                          <button
                            key={booking.id}
                            type="button"
                            onClick={() => onSelectDate(dateStr)}
                            className="flex flex-col gap-1 rounded-md bg-muted/50 px-2.5 py-2 text-left transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-ring)]"
                          >
                            <div className="flex items-center justify-between gap-1">
                              <span className="font-mono text-xs font-semibold tabular-nums text-foreground">
                                {formatTime24h(booking.startTime)}
                              </span>
                              <span className="inline-flex items-center gap-0.5 rounded-full bg-background/80 px-1.5 py-0.5 text-xs font-medium text-muted-foreground">
                                {booking.source === "voice" ? (
                                  <Mic className="h-3 w-3" aria-hidden="true" />
                                ) : null}
                                {t.drawer[getSourceLabelKey(booking.source)]}
                              </span>
                            </div>
                            <p className="truncate text-xs font-medium text-foreground">
                              {booking.clientName}
                            </p>
                            <p className="truncate text-xs text-muted-foreground">
                              {booking.serviceNameSnapshot}
                            </p>
                          </button>
                        ))
                      )}

                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => onSelectDate(dateStr)}
                        className="mt-auto h-8 w-full justify-center text-xs text-muted-foreground hover:text-foreground"
                      >
                        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{t.heatmap.viewDayDetails}</span>
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </motion.div>

      {/* Legend + subtle empty period hint */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-t border-border pt-4 text-xs text-muted-foreground">
        <div className="flex flex-wrap items-center gap-3">
          <span className="font-medium text-foreground">
            {t.heatmap.legendLabel}
          </span>
          <div className="flex flex-wrap items-center gap-2">
            {legendItems.map((item) => (
              <div key={item.level} className="inline-flex items-center gap-1.5">
                <span
                  aria-hidden="true"
                  style={{
                    backgroundColor: `var(--heat-${item.level})`,
                    color: `var(--heat-${item.level}-fg)`,
                  }}
                  className="inline-flex h-4 w-4 items-center justify-center rounded-sm border border-border/40"
                />
                <span className="tabular-nums">{item.label}</span>
              </div>
            ))}
          </div>
          <span className="hidden h-3.5 w-px bg-border sm:inline-block" aria-hidden="true" />
          <div className="inline-flex items-center gap-1.5">
            <CalendarOff className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t.heatmap.dayOffBadge}</span>
          </div>
          <div className="inline-flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t.heatmap.customHoursBadge}</span>
          </div>
        </div>

        {periodConfirmedCount === 0 && !loading ? (
          <div className="flex flex-wrap items-center gap-2">
            <span>{t.dashboard.emptyPeriodHint}</span>
            {onCopyLink ? (
              <button
                type="button"
                onClick={onCopyLink}
                className="font-medium text-foreground underline underline-offset-4 hover:opacity-80"
              >
                {t.dashboard.quickCopyPublicUrl}
              </button>
            ) : null}
          </div>
        ) : null}
      </div>
    </section>
  );
}
