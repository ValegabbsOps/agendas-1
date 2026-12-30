import type {
  BookingRecord,
  DateOverride,
  DayOfWeek,
  ServiceItem,
  TimeBlock,
  WeeklyScheduleRule,
} from "@/types/domain";

export type HeatLevel = 0 | 1 | 2 | 3 | 4;

export interface EffectiveDayRule {
  isDayOff: boolean;
  isCustomHours: boolean;
  blocks: TimeBlock[];
  reason?: string;
}

export interface DayOccupancy {
  date: string;
  heatLevel: HeatLevel;
  occupancyPercent: number;
  confirmedCount: number;
  cancelledCount: number;
  isDayOff: boolean;
  isCustomHours: boolean;
  effectiveBlocks: TimeBlock[];
  reason?: string;
}

export interface MonthGridCell {
  date: string;
  dayNumber: number;
  inCurrentMonth: boolean;
}

function pad2(value: number): string {
  return String(value).padStart(2, "0");
}

/**
 * Converts HH:mm (24h) string to total minutes from midnight (0..1439).
 */
export function timeToMinutes(hhmm: string): number {
  const match = /^(\d{1,2}):(\d{2})$/.exec(hhmm.trim());
  if (!match?.[1] || !match[2]) {
    return 0;
  }
  const hours = Number.parseInt(match[1], 10);
  const minutes = Number.parseInt(match[2], 10);
  if (Number.isNaN(hours) || Number.isNaN(minutes)) {
    return 0;
  }
  return hours * 60 + minutes;
}

/**
 * Converts total minutes from midnight to HH:mm (24h) string.
 */
export function minutesToTime(totalMinutes: number): string {
  const safe = Math.max(0, Math.round(totalMinutes));
  const hours = Math.floor(safe / 60) % 24;
  const minutes = safe % 60;
  return `${pad2(hours)}:${pad2(minutes)}`;
}

/**
 * Returns true when half-open intervals [aStart, aEnd) and [bStart, bEnd) overlap.
 */
export function rangesOverlap(
  aStart: number,
  aEnd: number,
  bStart: number,
  bEnd: number,
): boolean {
  return aStart < bEnd && aEnd > bStart;
}

/**
 * Parses YYYY-MM-DD as a local calendar Date (no UTC midnight shift).
 */
export function parseLocalDate(dateStr: string): Date {
  const [y = 1970, m = 1, d = 1] = dateStr
    .trim()
    .split("-")
    .map((part) => Number.parseInt(part, 10));
  return new Date(y, m - 1, d);
}

/**
 * Formats a Date into YYYY-MM-DD using its local calendar fields.
 */
export function formatIsoDateLocal(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

/**
 * Returns the 0..6 weekday (Sunday = 0) of a YYYY-MM-DD calendar date safely.
 */
export function getDayOfWeekSafe(dateStr: string): DayOfWeek {
  return parseLocalDate(dateStr).getDay() as DayOfWeek;
}

/**
 * Adds a signed number of calendar days to a YYYY-MM-DD date string.
 */
export function addCalendarDays(dateStr: string, deltaDays: number): string {
  const d = parseLocalDate(dateStr);
  d.setDate(d.getDate() + deltaDays);
  return formatIsoDateLocal(d);
}

/**
 * Shifts a YYYY-MM-DD date string by deltaMonths, clamping day to end of target month.
 */
export function addCalendarMonths(dateStr: string, deltaMonths: number): string {
  const d = parseLocalDate(dateStr);
  const year = d.getFullYear();
  const month = d.getMonth() + deltaMonths;
  const targetDay = d.getDate();
  const firstOfTarget = new Date(year, month, 1);
  const maxDay = new Date(
    firstOfTarget.getFullYear(),
    firstOfTarget.getMonth() + 1,
    0,
  ).getDate();
  return formatIsoDateLocal(
    new Date(
      firstOfTarget.getFullYear(),
      firstOfTarget.getMonth(),
      Math.min(targetDay, maxDay),
    ),
  );
}

/**
 * Normalises blocks by keeping valid start < end entries sorted chronologically.
 */
function normaliseBlocks(blocks: ReadonlyArray<TimeBlock>): TimeBlock[] {
  return [...blocks]
    .filter((block) => timeToMinutes(block.end) > timeToMinutes(block.start))
    .sort((a, b) => timeToMinutes(a.start) - timeToMinutes(b.start));
}

/**
 * Resolves total open minutes across time blocks (merges overlapping intervals safely).
 */
export function sumBlockMinutes(blocks: ReadonlyArray<TimeBlock>): number {
  const sorted = normaliseBlocks(blocks);
  if (sorted.length === 0) {
    return 0;
  }

  let total = 0;
  let curStart = timeToMinutes(sorted[0]!.start);
  let curEnd = timeToMinutes(sorted[0]!.end);

  for (let i = 1; i < sorted.length; i += 1) {
    const block = sorted[i]!;
    const start = timeToMinutes(block.start);
    const end = timeToMinutes(block.end);
    if (start <= curEnd) {
      curEnd = Math.max(curEnd, end);
    } else {
      total += curEnd - curStart;
      curStart = start;
      curEnd = end;
    }
  }

  total += curEnd - curStart;
  return Math.max(0, total);
}

/**
 * Checks whether any two blocks in the list overlap.
 */
export function blocksHaveOverlap(blocks: ReadonlyArray<TimeBlock>): boolean {
  if (blocks.length < 2) {
    return false;
  }
  const sorted = [...blocks].sort(
    (a, b) => timeToMinutes(a.start) - timeToMinutes(b.start),
  );
  for (let i = 1; i < sorted.length; i += 1) {
    const prev = sorted[i - 1];
    const curr = sorted[i];
    if (!prev || !curr) continue;
    if (
      rangesOverlap(
        timeToMinutes(prev.start),
        timeToMinutes(prev.end),
        timeToMinutes(curr.start),
        timeToMinutes(curr.end),
      )
    ) {
      return true;
    }
  }
  return false;
}

/**
 * Resolves effective opening rule for a date:
 * 1. DateOverride day_off
 * 2. DateOverride custom_hours
 * 3. Matching weeklySchedule rule by local calendar dayOfWeek
 */
export function getEffectiveDayRule(
  dateStr: string,
  weeklySchedule: ReadonlyArray<WeeklyScheduleRule>,
  dateOverrides: ReadonlyArray<DateOverride>,
): EffectiveDayRule {
  const override = dateOverrides.find((entry) => entry.date === dateStr);

  if (override) {
    if (override.type === "day_off") {
      return {
        isDayOff: true,
        isCustomHours: false,
        blocks: [],
        ...(override.reason ? { reason: override.reason } : {}),
      };
    }

    return {
      isDayOff: false,
      isCustomHours: true,
      blocks: normaliseBlocks(override.blocks),
      ...(override.reason ? { reason: override.reason } : {}),
    };
  }

  const dayOfWeek = getDayOfWeekSafe(dateStr);
  const weeklyRule = weeklySchedule.find((rule) => rule.dayOfWeek === dayOfWeek);

  if (!weeklyRule || !weeklyRule.enabled) {
    return {
      isDayOff: false,
      isCustomHours: false,
      blocks: [],
    };
  }

  return {
    isDayOff: false,
    isCustomHours: false,
    blocks: normaliseBlocks(weeklyRule.blocks),
  };
}

/**
 * Maps occupancy ratio (0..1) into discrete heatmap quartile levels (0..4).
 */
export function ratioToHeatLevel(
  occupancyRatio: number,
  hasAvailableTime: boolean,
): HeatLevel {
  if (!hasAvailableTime || occupancyRatio <= 0) {
    return 0;
  }
  if (occupancyRatio <= 0.25) {
    return 1;
  }
  if (occupancyRatio <= 0.5) {
    return 2;
  }
  if (occupancyRatio <= 0.75) {
    return 3;
  }
  return 4;
}

/**
 * Computes day occupancy metrics and heatmap level from schedule rules, overrides, and bookings.
 * Counts only `status === 'confirmed'` towards booked minutes and heatLevel.
 */
export function computeDayOccupancy(
  dateStr: string,
  weeklySchedule: ReadonlyArray<WeeklyScheduleRule>,
  dateOverrides: ReadonlyArray<DateOverride>,
  bookings: ReadonlyArray<BookingRecord>,
): DayOccupancy {
  const effective = getEffectiveDayRule(dateStr, weeklySchedule, dateOverrides);
  const totalAvailableMinutes = sumBlockMinutes(effective.blocks);

  let confirmedCount = 0;
  let cancelledCount = 0;
  let bookedMinutes = 0;

  for (const booking of bookings) {
    if (booking.date !== dateStr) {
      continue;
    }
    if (booking.status === "confirmed") {
      confirmedCount += 1;
      bookedMinutes += Math.max(0, booking.durationMinutesSnapshot);
    } else if (booking.status === "cancelled") {
      cancelledCount += 1;
    }
  }

  const occupancyRatio =
    totalAvailableMinutes > 0
      ? Math.min(1, bookedMinutes / totalAvailableMinutes)
      : 0;

  const heatLevel: HeatLevel = effective.isDayOff
    ? 0
    : ratioToHeatLevel(occupancyRatio, totalAvailableMinutes > 0);

  return {
    date: dateStr,
    heatLevel,
    occupancyPercent: Math.round(occupancyRatio * 100),
    confirmedCount,
    cancelledCount,
    isDayOff: effective.isDayOff,
    isCustomHours: effective.isCustomHours,
    effectiveBlocks: effective.blocks,
    ...(effective.reason ? { reason: effective.reason } : {}),
  };
}

/**
 * Generates collision-free start times (HH:mm) within effective blocks for a service.
 * Ensures:
 * - [slotStart, slotStart + durationMinutes] fits strictly within the opening block
 * - [slotStart, slotStart + durationMinutes + bufferMinutes] does not overlap any
 *   confirmed booking's [existingStart, existingEnd + (existing.bufferMinutesSnapshot ?? 0)].
 */
export function computeAvailableSlots(
  dateStr: string,
  service: Pick<ServiceItem, "durationMinutes" | "bufferMinutes">,
  weeklySchedule: ReadonlyArray<WeeklyScheduleRule>,
  dateOverrides: ReadonlyArray<DateOverride>,
  bookings: ReadonlyArray<
    Pick<
      BookingRecord,
      "date" | "status" | "startTime" | "endTime" | "bufferMinutesSnapshot"
    >
  >,
  stepMinutes = 15,
): string[] {
  const duration = Math.max(0, service.durationMinutes);
  const buffer = Math.max(0, service.bufferMinutes);
  const step = stepMinutes > 0 ? stepMinutes : 15;

  if (duration <= 0) {
    return [];
  }

  const effective = getEffectiveDayRule(dateStr, weeklySchedule, dateOverrides);
  if (effective.isDayOff || effective.blocks.length === 0) {
    return [];
  }

  const occupiedIntervals = bookings
    .filter((booking) => booking.date === dateStr && booking.status === "confirmed")
    .map((booking) => {
      const start = timeToMinutes(booking.startTime);
      const end = timeToMinutes(booking.endTime);
      const existingBuffer = Math.max(0, booking.bufferMinutesSnapshot ?? 0);
      return {
        start,
        occupiedEnd: end + existingBuffer,
      };
    });

  const validStarts = new Set<number>();

  for (const block of effective.blocks) {
    const blockStart = timeToMinutes(block.start);
    const blockEnd = timeToMinutes(block.end);

    for (
      let slotStart = blockStart;
      slotStart + duration <= blockEnd;
      slotStart += step
    ) {
      const candidateOccupiedEnd = slotStart + duration + buffer;
      const collides = occupiedIntervals.some((existing) =>
        rangesOverlap(
          slotStart,
          candidateOccupiedEnd,
          existing.start,
          existing.occupiedEnd,
        ),
      );
      if (!collides) {
        validStarts.add(slotStart);
      }
    }
  }

  return Array.from(validStarts)
    .sort((a, b) => a - b)
    .map(minutesToTime);
}

/**
 * Returns the Monday (UK week start) of the week containing dateStr.
 */
export function getWeekStartMonday(dateStr: string): string {
  const dow = getDayOfWeekSafe(dateStr); // 0=Sun..6=Sat
  const offsetToMonday = dow === 0 ? -6 : 1 - dow;
  return addCalendarDays(dateStr, offsetToMonday);
}

/**
 * Builds 7 consecutive YYYY-MM-DD dates from Monday through Sunday for the week containing dateStr.
 */
export function buildWeekDates(dateStr: string): string[] {
  const monday = getWeekStartMonday(dateStr);
  return Array.from({ length: 7 }, (_, index) => addCalendarDays(monday, index));
}

/**
 * Builds the 7-column Monday–Sunday calendar grid covering the full month of anchorDateStr,
 * padded with leading/trailing adjacent-month dates so every row has 7 cells.
 */
export function buildMonthGridDates(anchorDateStr: string): MonthGridCell[] {
  const anchor = parseLocalDate(anchorDateStr);
  const year = anchor.getFullYear();
  const monthIndex = anchor.getMonth();

  const firstOfMonthStr = formatIsoDateLocal(new Date(year, monthIndex, 1));
  const lastOfMonth = new Date(year, monthIndex + 1, 0);
  const lastOfMonthStr = formatIsoDateLocal(lastOfMonth);

  const gridStart = getWeekStartMonday(firstOfMonthStr);
  const lastDow = lastOfMonth.getDay(); // 0=Sun..6=Sat
  const trailingDays = lastDow === 0 ? 0 : 7 - lastDow;
  const gridEnd = addCalendarDays(lastOfMonthStr, trailingDays);

  const cells: MonthGridCell[] = [];
  let cursor = gridStart;

  // Hard cap at 42 cells (6 weeks) to guard against any unexpected input.
  for (let i = 0; i < 42; i += 1) {
    const parsed = parseLocalDate(cursor);
    cells.push({
      date: cursor,
      dayNumber: parsed.getDate(),
      inCurrentMonth:
        parsed.getFullYear() === year && parsed.getMonth() === monthIndex,
    });
    if (cursor >= gridEnd) {
      break;
    }
    cursor = addCalendarDays(cursor, 1);
  }

  return cells;
}
