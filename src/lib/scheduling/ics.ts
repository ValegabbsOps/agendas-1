import type { BookingRecord, PartnerProfile } from "@/types/domain";

const ICS_PRODID = "-//Agenda Studio//Multi-Tenant Scheduling SaaS//EN";

function pad2(value: number): string {
  return String(value).padStart(2, "0");
}

function getTimezoneOffsetMs(utcDate: Date, timezone: string): number {
  const formatter = new Intl.DateTimeFormat("en-GB", {
    timeZone: timezone || "Europe/London",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });

  const parts = formatter.formatToParts(utcDate);
  const year = Number.parseInt(parts.find((p) => p.type === "year")?.value ?? "1970", 10);
  const month = Number.parseInt(parts.find((p) => p.type === "month")?.value ?? "1", 10);
  const day = Number.parseInt(parts.find((p) => p.type === "day")?.value ?? "1", 10);
  const hourRaw = Number.parseInt(parts.find((p) => p.type === "hour")?.value ?? "0", 10);
  const hour = hourRaw === 24 ? 0 : hourRaw;
  const minute = Number.parseInt(parts.find((p) => p.type === "minute")?.value ?? "0", 10);
  const second = Number.parseInt(parts.find((p) => p.type === "second")?.value ?? "0", 10);

  const asUtcMs = Date.UTC(year, month - 1, day, hour, minute, second);
  return asUtcMs - utcDate.getTime();
}

/**
 * Converts a wall-clock YYYY-MM-DD + HH:mm in the given IANA timezone to a UTC Date.
 * Uses a two-pass offset resolution so DST boundaries (e.g. Europe/London GMT/BST) resolve accurately.
 */
export function zonedLocalToUtc(
  dateStr: string,
  timeStr: string,
  timezone: string,
): Date {
  const [y = 1970, m = 1, d = 1] = dateStr
    .trim()
    .split("-")
    .map((part) => Number.parseInt(part, 10));
  const [hh = 0, mm = 0] = timeStr
    .trim()
    .split(":")
    .map((part) => Number.parseInt(part, 10));

  const nominalUtcMs = Date.UTC(y, m - 1, d, hh, mm, 0);
  try {
    const safeTz = timezone || "Europe/London";
    const firstOffset = getTimezoneOffsetMs(new Date(nominalUtcMs), safeTz);
    const firstPass = new Date(nominalUtcMs - firstOffset);
    const secondOffset = getTimezoneOffsetMs(firstPass, safeTz);
    return new Date(nominalUtcMs - secondOffset);
  } catch {
    return new Date(nominalUtcMs);
  }
}

/**
 * Formats a Date into RFC 5545 UTC timestamp: YYYYMMDDTHHMMSSZ.
 */
export function formatIcsUtcStamp(date: Date): string {
  return (
    `${date.getUTCFullYear()}` +
    `${pad2(date.getUTCMonth() + 1)}` +
    `${pad2(date.getUTCDate())}T` +
    `${pad2(date.getUTCHours())}` +
    `${pad2(date.getUTCMinutes())}` +
    `${pad2(date.getUTCSeconds())}Z`
  );
}

/**
 * Escapes special RFC 5545 TEXT characters (backslash, semicolon, comma, newlines).
 */
export function escapeIcsText(value: string): string {
  return value
    .replaceAll("\\", "\\\\")
    .replaceAll(";", "\\;")
    .replaceAll(",", "\\,")
    .replaceAll("\r\n", "\\n")
    .replaceAll("\n", "\\n")
    .replaceAll("\r", "\\n");
}

/**
 * Folds a single RFC 5545 content line so no line exceeds 75 UTF-8 octets.
 */
export function foldIcsLine(line: string): string {
  const maxBytes = 75;
  const encoder = new TextEncoder();
  if (encoder.encode(line).length <= maxBytes) {
    return line;
  }

  const parts: string[] = [];
  let current = "";
  let currentBytes = 0;

  for (const char of line) {
    const charBytes = encoder.encode(char).length;
    const limit = parts.length === 0 ? maxBytes : maxBytes - 1;
    if (currentBytes + charBytes > limit && current.length > 0) {
      parts.push(current);
      current = char;
      currentBytes = charBytes;
    } else {
      current += char;
      currentBytes += charBytes;
    }
  }

  if (current.length > 0) {
    parts.push(current);
  }

  return parts.join("\r\n ");
}

function buildBookingDescriptionText(
  booking: BookingRecord,
  partner: PartnerProfile,
): string {
  const lines = [
    `Reference: ${booking.referenceCode}`,
    `Service: ${booking.serviceNameSnapshot}`,
    `Duration: ${booking.durationMinutesSnapshot} min`,
    `Time zone: ${booking.timezone || partner.timezone}`,
    `Studio: ${partner.businessName}`,
  ];
  if (booking.clientNotes?.trim()) {
    lines.push(`Notes: ${booking.clientNotes.trim()}`);
  }
  lines.push("Payment is settled directly at the venue. No online charge was made.");
  return lines.join("\n");
}

function buildOrganiserEmail(partner: PartnerProfile): string {
  const safeSlug = partner.slug.replace(/[^a-z0-9-]/gi, "").toLowerCase() || "studio";
  return `bookings@${safeSlug}.agendastudio.local`;
}

/**
 * Generates an RFC 5545 compliant .ics calendar invite string with CRLF line endings.
 */
export function generateBookingIcs(
  booking: BookingRecord,
  partner: PartnerProfile,
): string {
  const tz = booking.timezone || partner.timezone || "Europe/London";
  const startUtc = zonedLocalToUtc(booking.date, booking.startTime, tz);
  const endUtc = zonedLocalToUtc(booking.date, booking.endTime, tz);
  const dtStamp = formatIcsUtcStamp(
    booking.createdAt ? new Date(booking.createdAt) : new Date(),
  );

  const summary = `${booking.serviceNameSnapshot} — ${partner.businessName}`;
  const description = buildBookingDescriptionText(booking, partner);
  const organiserName = escapeIcsText(partner.businessName).replaceAll('"', "");
  const organiserEmail = buildOrganiserEmail(partner);
  const uid = `${booking.referenceCode.replace(/[^A-Za-z0-9-]/g, "")}-${booking.id.replace(/[^A-Za-z0-9-]/g, "")}@agendastudio.local`;

  const rawLines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    `PRODID:${ICS_PRODID}`,
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${uid}`,
    `DTSTAMP:${dtStamp}`,
    `DTSTART:${formatIcsUtcStamp(startUtc)}`,
    `DTEND:${formatIcsUtcStamp(endUtc)}`,
    `SUMMARY:${escapeIcsText(summary)}`,
    `DESCRIPTION:${escapeIcsText(description)}`,
    `ORGANIZER;CN="${organiserName}":mailto:${organiserEmail}`,
    "STATUS:CONFIRMED",
    "END:VEVENT",
    "END:VCALENDAR",
  ];

  return `${rawLines.map(foldIcsLine).join("\r\n")}\r\n`;
}

/**
 * Triggers a browser download of an RFC 5545 .ics invite file and releases its object URL.
 */
export function downloadIcsFile(filename: string, content: string): void {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return;
  }
  const safeName = filename.endsWith(".ics") ? filename : `${filename}.ics`;
  const blob = new Blob([content], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = safeName;
  link.rel = "noopener";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 1000);
}

/**
 * Builds a Google Calendar "Add Event" deep link pre-filled with UTC timestamps and partner timezone.
 */
export function buildGoogleCalendarUrl(
  booking: BookingRecord,
  partner: PartnerProfile,
): string {
  const tz = booking.timezone || partner.timezone || "Europe/London";
  const startUtc = zonedLocalToUtc(booking.date, booking.startTime, tz);
  const endUtc = zonedLocalToUtc(booking.date, booking.endTime, tz);
  const summary = `${booking.serviceNameSnapshot} - ${partner.businessName}`;
  const description = buildBookingDescriptionText(booking, partner);

  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: summary,
    dates: `${formatIcsUtcStamp(startUtc)}/${formatIcsUtcStamp(endUtc)}`,
    details: description,
    ctz: tz,
  });

  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}
