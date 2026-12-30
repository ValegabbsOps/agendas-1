import { format, isValid, parseISO } from "date-fns";
import { enGB as dateFnsEnGB, ptBR as dateFnsPtBR } from "date-fns/locale";
import type { CurrencyCode, Locale } from "@/types/domain";

export function getDateFnsLocale(locale: Locale) {
  return locale === "pt-BR" ? dateFnsPtBR : dateFnsEnGB;
}

function toValidDate(input: Date | string): Date {
  if (input instanceof Date) {
    return input;
  }
  const parsed = parseISO(input);
  if (isValid(parsed)) {
    return parsed;
  }
  const fallback = new Date(input);
  return isValid(fallback) ? fallback : new Date(0);
}

/**
 * Formats date strictly as DD/MM/YYYY in both en-GB and pt-BR.
 */
export function formatDateShort(date: Date | string, locale: Locale): string {
  const safeDate = toValidDate(date);
  return format(safeDate, "dd/MM/yyyy", { locale: getDateFnsLocale(locale) });
}

/**
 * Formats date in natural long form, e.g.
 * en-GB: "Wednesday, 30 December 2026"
 * pt-BR: "quarta-feira, 30 de dezembro de 2026"
 */
export function formatDateLong(date: Date | string, locale: Locale): string {
  const safeDate = toValidDate(date);
  if (locale === "pt-BR") {
    return format(safeDate, "EEEE, d 'de' MMMM 'de' yyyy", {
      locale: dateFnsPtBR,
    });
  }
  return format(safeDate, "EEEE, d MMMM yyyy", {
    locale: dateFnsEnGB,
  });
}

/**
 * Ensures 24-hour HH:mm representation.
 */
export function formatTime24h(time: string): string {
  const trimmed = time.trim();
  const match = /^(\d{1,2}):(\d{2})$/.exec(trimmed);
  if (!match?.[1] || !match[2]) {
    return trimmed;
  }
  const hours = Number.parseInt(match[1], 10);
  const minutes = Number.parseInt(match[2], 10);
  if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) {
    return trimmed;
  }
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
}

/**
 * Informative price formatting only — zero in-app payments are collected.
 */
export function formatCurrency(
  amount: number,
  currency: CurrencyCode,
  locale: Locale,
): string {
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    minimumFractionDigits: amount % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

/**
 * Formats a calendar month heading, e.g.:
 * en-GB: "December 2026"
 * pt-BR: "dezembro de 2026"
 */
export function formatMonthYear(date: Date | string, locale: Locale): string {
  const safeDate = toValidDate(date);
  if (locale === "pt-BR") {
    return format(safeDate, "MMMM 'de' yyyy", { locale: dateFnsPtBR });
  }
  return format(safeDate, "MMMM yyyy", { locale: dateFnsEnGB });
}

/**
 * Formats compact weekday + day, e.g. "Mon 28" or "seg 28".
 */
export function formatDayMonthShort(date: Date | string, locale: Locale): string {
  const safeDate = toValidDate(date);
  return format(safeDate, "d MMM", { locale: getDateFnsLocale(locale) });
}

/**
 * Formats a 7-day week range cleanly using locale conventions.
 */
export function formatWeekRange(
  startDate: Date | string,
  endDate: Date | string,
  locale: Locale,
): string {
  const start = toValidDate(startDate);
  const end = toValidDate(endDate);
  const dfLocale = getDateFnsLocale(locale);
  const sameMonth =
    start.getFullYear() === end.getFullYear() &&
    start.getMonth() === end.getMonth();
  const sameYear = start.getFullYear() === end.getFullYear();

  if (locale === "pt-BR") {
    if (sameMonth) {
      return `${format(start, "d", { locale: dfLocale })} – ${format(end, "d 'de' MMMM 'de' yyyy", { locale: dfLocale })}`;
    }
    if (sameYear) {
      return `${format(start, "d 'de' MMM", { locale: dfLocale })} – ${format(end, "d 'de' MMM 'de' yyyy", { locale: dfLocale })}`;
    }
    return `${format(start, "d 'de' MMM 'de' yyyy", { locale: dfLocale })} – ${format(end, "d 'de' MMM 'de' yyyy", { locale: dfLocale })}`;
  }

  if (sameMonth) {
    return `${format(start, "d", { locale: dfLocale })} – ${format(end, "d MMMM yyyy", { locale: dfLocale })}`;
  }
  if (sameYear) {
    return `${format(start, "d MMM", { locale: dfLocale })} – ${format(end, "d MMM yyyy", { locale: dfLocale })}`;
  }
  return `${format(start, "d MMM yyyy", { locale: dfLocale })} – ${format(end, "d MMM yyyy", { locale: dfLocale })}`;
}

