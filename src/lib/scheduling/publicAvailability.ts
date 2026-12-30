import type {
  BookingRecord,
  BusinessCategory,
  CurrencyCode,
  Locale,
  PartnerProfile,
} from "@/types/domain";
import { formatIsoDateLocal, timeToMinutes } from "@/lib/scheduling/engine";

/**
 * Sanitised occupied interval exposed on public routes and availability APIs.
 * Contains zero client PII (no name, email, notes, or reference code).
 */
export interface OccupiedTimeWindow {
  date: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  bufferMinutesSnapshot: number;
  status: "confirmed";
}

export interface PublicPartnerSummary {
  id: string;
  slug: string;
  businessName: string;
  category: BusinessCategory;
  description: string;
  timezone: string;
  currency: CurrencyCode;
  defaultLocale: Locale;
  brandColor: string;
  logoUrl: string | null;
  voiceEnabled: boolean;
}

export interface PublicAvailabilityResponse {
  partnerSummary: PublicPartnerSummary;
  date: string;
  isDayOff: boolean;
  availableSlots: string[];
}

export interface ClientDetailsDraft {
  clientName: string;
  clientEmail: string;
  clientNotes: string;
}

/**
 * Strips all client PII and cancelled bookings before passing availability to public clients.
 */
export function toOccupiedWindows(
  bookings: ReadonlyArray<BookingRecord>,
): OccupiedTimeWindow[] {
  return bookings
    .filter((booking) => booking.status === "confirmed")
    .map((booking) => ({
      date: booking.date,
      startTime: booking.startTime,
      endTime: booking.endTime,
      bufferMinutesSnapshot: Math.max(0, booking.bufferMinutesSnapshot ?? 0),
      status: "confirmed" as const,
    }));
}

/**
 * Indexes sanitised occupied windows by YYYY-MM-DD date key.
 */
export function groupOccupiedWindowsByDate(
  windows: ReadonlyArray<OccupiedTimeWindow>,
): Record<string, OccupiedTimeWindow[]> {
  const grouped: Record<string, OccupiedTimeWindow[]> = {};
  for (const window of windows) {
    const bucket = grouped[window.date];
    if (bucket) {
      bucket.push(window);
    } else {
      grouped[window.date] = [window];
    }
  }
  return grouped;
}

/**
 * Extracts strictly public non-sensitive partner metadata for API responses.
 */
export function toPublicPartnerSummary(
  partner: PartnerProfile,
): PublicPartnerSummary {
  return {
    id: partner.id,
    slug: partner.slug,
    businessName: partner.businessName,
    category: partner.category,
    description: partner.description,
    timezone: partner.timezone,
    currency: partner.currency,
    defaultLocale: partner.defaultLocale,
    brandColor: partner.brandColor,
    logoUrl: partner.logoUrl,
    voiceEnabled: partner.voiceSettings.enabled,
  };
}

/**
 * Returns the current YYYY-MM-DD date formatted in the partner's IANA time zone.
 */
export function formatIsoDateInTimezone(
  date: Date,
  timezone: string,
): string {
  try {
    const formatter = new Intl.DateTimeFormat("en-CA", {
      timeZone: timezone || "Europe/London",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    });
    const parts = formatter.formatToParts(date);
    const year = parts.find((part) => part.type === "year")?.value;
    const month = parts.find((part) => part.type === "month")?.value;
    const day = parts.find((part) => part.type === "day")?.value;
    if (year && month && day) {
      return `${year}-${month}-${day}`;
    }
  } catch {
    // Fall back to local calendar formatting if an invalid timezone slips through.
  }
  return formatIsoDateLocal(date);
}

/**
 * Returns the current wall-clock minute offset (0..1439) in the partner's IANA time zone.
 */
export function getCurrentMinutesInTimezone(
  date: Date,
  timezone: string,
): number {
  try {
    const formatter = new Intl.DateTimeFormat("en-GB", {
      timeZone: timezone || "Europe/London",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    });
    const parts = formatter.formatToParts(date);
    const hourRaw = parts.find((part) => part.type === "hour")?.value ?? "0";
    const minuteRaw = parts.find((part) => part.type === "minute")?.value ?? "0";
    const hour = Number.parseInt(hourRaw, 10) % 24;
    const minute = Number.parseInt(minuteRaw, 10);
    if (!Number.isNaN(hour) && !Number.isNaN(minute)) {
      return hour * 60 + minute;
    }
  } catch {
    // Fall back to runtime local minutes if timezone formatting fails.
  }
  return date.getHours() * 60 + date.getMinutes();
}

/**
 * Filters out start times that have already passed when the selected date is today in partner timezone.
 */
export function filterFutureSlotsForDate(
  dateStr: string,
  slots: ReadonlyArray<string>,
  timezone: string,
  now: Date = new Date(),
  leadMinutes = 0,
): string[] {
  const todayInTz = formatIsoDateInTimezone(now, timezone);
  if (dateStr < todayInTz) {
    return [];
  }
  if (dateStr > todayInTz) {
    return [...slots];
  }
  const threshold = getCurrentMinutesInTimezone(now, timezone) + Math.max(0, leadMinutes);
  return slots.filter((slot) => timeToMinutes(slot) > threshold);
}

/**
 * Deduplicates occupied intervals across server and browser local-demo snapshots.
 */
export function mergeOccupiedWindows(
  primary: ReadonlyArray<OccupiedTimeWindow>,
  secondary: ReadonlyArray<OccupiedTimeWindow>,
): OccupiedTimeWindow[] {
  const seen = new Set<string>();
  const merged: OccupiedTimeWindow[] = [];
  for (const item of [...primary, ...secondary]) {
    const key = `${item.date}|${item.startTime}|${item.endTime}|${item.bufferMinutesSnapshot}`;
    if (seen.has(key)) {
      continue;
    }
    seen.add(key);
    merged.push(item);
  }
  return merged;
}
