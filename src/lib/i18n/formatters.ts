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
