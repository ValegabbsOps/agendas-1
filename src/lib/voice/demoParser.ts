import { addCalendarDays, getDayOfWeekSafe, timeToMinutes } from "@/lib/scheduling/engine";
import type { Locale, ServiceItem } from "@/types/domain";

function stripDiacritics(input: string): string {
  return input
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

function pad2(value: number): string {
  return String(value).padStart(2, "0");
}

const STOP_WORDS = new Set([
  "a",
  "an",
  "the",
  "for",
  "to",
  "i",
  "would",
  "like",
  "want",
  "book",
  "please",
  "with",
  "and",
  "or",
  "um",
  "uma",
  "o",
  "os",
  "as",
  "de",
  "do",
  "da",
  "dos",
  "das",
  "para",
  "por",
  "quero",
  "gostaria",
  "marcar",
  "agendar",
  "favor",
]);

const ORDINALS: Array<{ match: RegExp; index: number }> = [
  { match: /\b(1|first|one|primeiro|primeira|um|uma)\b/, index: 0 },
  { match: /\b(2|second|two|segundo|segunda|dois|duas)\b/, index: 1 },
  { match: /\b(3|third|three|terceiro|terceira|tres)\b/, index: 2 },
  { match: /\b(4|fourth|four|quarto|quarta|quatro)\b/, index: 3 },
  { match: /\b(5|fifth|five|quinto|quinta|cinco)\b/, index: 4 },
  { match: /\b(6|sixth|six|sexto|sexta|seis)\b/, index: 5 },
];

export interface PublicVoiceService {
  id: string;
  name: string;
  description: string;
  durationMinutes: number;
  bufferMinutes?: number;
  priceAmount: number;
  currency: ServiceItem["currency"];
}

export function isPaymentQuestion(text: string): boolean {
  const clean = stripDiacritics(text);
  return /\b(pay|payment|paid|card|credit|debit|stripe|deposit|charge|checkout|billing|pix|boleto|pagamento|pagar|cartao|cobranca|taxa)\b/.test(
    clean,
  );
}

export function parseServiceFromUtterance(
  text: string,
  services: ReadonlyArray<PublicVoiceService>,
): PublicVoiceService | null {
  if (services.length === 0) {
    return null;
  }
  const clean = stripDiacritics(text).trim();
  if (!clean) {
    return null;
  }

  // Exact or substring service name match (longest name first).
  const byLength = [...services].sort((a, b) => b.name.length - a.name.length);
  for (const service of byLength) {
    const cleanName = stripDiacritics(service.name);
    if (cleanName && clean.includes(cleanName)) {
      return service;
    }
  }

  // Token overlap fuzzy matching.
  const utteranceTokens = clean
    .split(/[^a-z0-9]+/)
    .filter((token) => token.length >= 3 && !STOP_WORDS.has(token));

  let bestService: PublicVoiceService | null = null;
  let bestScore = 0;

  for (const service of services) {
    const serviceTokens = stripDiacritics(service.name)
      .split(/[^a-z0-9]+/)
      .filter((token) => token.length >= 3 && !STOP_WORDS.has(token));
    if (serviceTokens.length === 0) {
      continue;
    }
    let score = 0;
    for (const token of utteranceTokens) {
      if (
        serviceTokens.some(
          (st) => st === token || st.startsWith(token) || token.startsWith(st),
        )
      ) {
        score += 1;
      }
    }
    if (score > bestScore) {
      bestScore = score;
      bestService = service;
    }
  }

  if (bestService && bestScore >= 1) {
    return bestService;
  }

  // Explicit numeric / ordinal pick ("1", "option 2", "primeiro").
  const exactNum = /^\s*(?:option|opcao|numero|number|#)?\s*(\d{1,2})\s*[.)]?\s*$/.exec(
    clean,
  );
  if (exactNum?.[1]) {
    const idx = Number.parseInt(exactNum[1], 10) - 1;
    if (idx >= 0 && idx < services.length) {
      return services[idx] ?? null;
    }
  }

  if (utteranceTokens.length <= 3) {
    for (const entry of ORDINALS) {
      if (entry.match.test(clean) && entry.index < services.length) {
        return services[entry.index] ?? null;
      }
    }
  }

  return null;
}

const WEEKDAY_PATTERNS: Array<{ dayOfWeek: number; pattern: RegExp }> = [
  { dayOfWeek: 0, pattern: /\b(sunday|sun|domingo|dom)\b/ },
  { dayOfWeek: 1, pattern: /\b(monday|mon|segunda(?:-feira)?|seg)\b/ },
  { dayOfWeek: 2, pattern: /\b(tuesday|tue|tues|terca(?:-feira)?|ter)\b/ },
  { dayOfWeek: 3, pattern: /\b(wednesday|wed|quarta(?:-feira)?|qua)\b/ },
  { dayOfWeek: 4, pattern: /\b(thursday|thu|thur|thurs|quinta(?:-feira)?|qui)\b/ },
  { dayOfWeek: 5, pattern: /\b(friday|fri|sexta(?:-feira)?|sex)\b/ },
  { dayOfWeek: 6, pattern: /\b(saturday|sat|sabado|sab)\b/ },
];

const MONTH_MAP: Record<string, number> = {
  january: 1,
  jan: 1,
  janeiro: 1,
  february: 2,
  feb: 2,
  fevereiro: 2,
  fev: 2,
  march: 3,
  mar: 3,
  marco: 3,
  april: 4,
  apr: 4,
  abril: 4,
  abr: 4,
  may: 5,
  maio: 5,
  mai: 5,
  june: 6,
  jun: 6,
  junho: 6,
  july: 7,
  jul: 7,
  julho: 7,
  august: 8,
  aug: 8,
  agosto: 8,
  ago: 8,
  september: 9,
  sep: 9,
  sept: 9,
  setembro: 9,
  set: 9,
  october: 10,
  oct: 10,
  outubro: 10,
  out: 10,
  november: 11,
  nov: 11,
  novembro: 11,
  december: 12,
  dec: 12,
  dezembro: 12,
  dez: 12,
};

function isValidCalendarDate(year: number, month: number, day: number): boolean {
  if (month < 1 || month > 12 || day < 1 || day > 31) {
    return false;
  }
  const probe = new Date(Date.UTC(year, month - 1, day));
  return (
    probe.getUTCFullYear() === year &&
    probe.getUTCMonth() === month - 1 &&
    probe.getUTCDate() === day
  );
}

export function parseDateFromUtterance(
  text: string,
  todayIso: string,
  _locale: Locale,
): string | null {
  void _locale;
  const clean = stripDiacritics(text).trim();
  if (!clean) {
    return null;
  }

  // ISO YYYY-MM-DD
  const isoMatch = /\b(\d{4})-(\d{2})-(\d{2})\b/.exec(clean);
  if (isoMatch?.[1] && isoMatch[2] && isoMatch[3]) {
    const y = Number.parseInt(isoMatch[1], 10);
    const m = Number.parseInt(isoMatch[2], 10);
    const d = Number.parseInt(isoMatch[3], 10);
    if (isValidCalendarDate(y, m, d)) {
      return `${y}-${pad2(m)}-${pad2(d)}`;
    }
  }

  // Day after tomorrow / depois de amanha (check before tomorrow!)
  if (/\b(day after tomorrow|depois de amanha)\b/.test(clean)) {
    return addCalendarDays(todayIso, 2);
  }
  if (/\b(tomorrow|amanha)\b/.test(clean)) {
    return addCalendarDays(todayIso, 1);
  }
  if (/\b(today|hoje)\b/.test(clean)) {
    return todayIso;
  }

  const todayYear = Number.parseInt(todayIso.slice(0, 4), 10) || 2026;
  const maxDate = addCalendarDays(todayIso, 60);

  // DD/MM/YYYY or DD-MM-YYYY
  const dmyFull = /\b(\d{1,2})[/-](\d{1,2})[/-](\d{4})\b/.exec(clean);
  if (dmyFull?.[1] && dmyFull[2] && dmyFull[3]) {
    const d = Number.parseInt(dmyFull[1], 10);
    const m = Number.parseInt(dmyFull[2], 10);
    const y = Number.parseInt(dmyFull[3], 10);
    if (isValidCalendarDate(y, m, d)) {
      return `${y}-${pad2(m)}-${pad2(d)}`;
    }
  }

  // DD/MM or DD-MM
  const dmyShort = /\b(\d{1,2})[/-](\d{1,2})\b/.exec(clean);
  if (dmyShort?.[1] && dmyShort[2]) {
    const d = Number.parseInt(dmyShort[1], 10);
    const m = Number.parseInt(dmyShort[2], 10);
    if (isValidCalendarDate(todayYear, m, d)) {
      let candidate = `${todayYear}-${pad2(m)}-${pad2(d)}`;
      if (candidate < todayIso) {
        candidate = `${todayYear + 1}-${pad2(m)}-${pad2(d)}`;
      }
      if (candidate >= todayIso && candidate <= maxDate) {
        return candidate;
      }
      return candidate;
    }
  }

  // Natural month name: "15 January", "15th jan", "15 de janeiro"
  const monthRegex =
    /\b(\d{1,2})(?:st|nd|rd|th)?\s+(?:of\s+|de\s+)?([a-z]{3,10})\b/;
  const naturalMatch = monthRegex.exec(clean);
  if (naturalMatch?.[1] && naturalMatch[2]) {
    const d = Number.parseInt(naturalMatch[1], 10);
    const month = MONTH_MAP[naturalMatch[2]];
    if (month && isValidCalendarDate(todayYear, month, d)) {
      let candidate = `${todayYear}-${pad2(month)}-${pad2(d)}`;
      if (candidate < todayIso) {
        candidate = `${todayYear + 1}-${pad2(month)}-${pad2(d)}`;
      }
      return candidate;
    }
  }

  // Weekday names
  const todayDow = getDayOfWeekSafe(todayIso);
  for (const entry of WEEKDAY_PATTERNS) {
    if (entry.pattern.test(clean)) {
      let diff = (entry.dayOfWeek - todayDow + 7) % 7;
      if (diff === 0 || /\b(next|proxima|proximo)\b/.test(clean)) {
        if (diff === 0) {
          diff = 7;
        }
      }
      return addCalendarDays(todayIso, diff);
    }
  }

  return null;
}

export function parseTimeFromUtterance(
  text: string,
  availableSlots: ReadonlyArray<string>,
): string | null {
  const clean = stripDiacritics(text).trim();
  if (!clean) {
    return null;
  }

  // HH:mm or HHhmm (e.g. 14:15, 10h30, 9:00)
  const colonOrH = /\b(\d{1,2})(?::|h)(\d{2})\b/.exec(clean);
  if (colonOrH?.[1] && colonOrH[2]) {
    let h = Number.parseInt(colonOrH[1], 10);
    const m = Number.parseInt(colonOrH[2], 10);
    const suffix = clean.slice(colonOrH.index + colonOrH[0].length, colonOrH.index + colonOrH[0].length + 5);
    if (/\bpm\b/.test(suffix) && h < 12) {
      h += 12;
    } else if (/\bam\b/.test(suffix) && h === 12) {
      h = 0;
    }
    if (h >= 0 && h <= 23 && m >= 0 && m <= 59) {
      return `${pad2(h)}:${pad2(m)}`;
    }
  }

  // "14h", "10 am", "2 pm", "at 11", "as 15"
  const hourWithMarker =
    /\b(?:at|as|for|para)?\s*(\d{1,2})\s*(h|hr|hrs|horas|am|pm|o'clock)\b/.exec(
      clean,
    );
  if (hourWithMarker?.[1] && hourWithMarker[2]) {
    let h = Number.parseInt(hourWithMarker[1], 10);
    const marker = hourWithMarker[2];
    if (marker === "pm" && h < 12) {
      h += 12;
    } else if (marker === "am" && h === 12) {
      h = 0;
    }
    if (h >= 0 && h <= 23) {
      return `${pad2(h)}:00`;
    }
  }

  // Bare hour ("10", "14") when short utterance or exact phrase
  const bareHour = /\b(\d{1,2})\b/.exec(clean);
  if (bareHour?.[1]) {
    const h = Number.parseInt(bareHour[1], 10);
    if (h >= 6 && h <= 23) {
      const exact = `${pad2(h)}:00`;
      if (availableSlots.includes(exact)) {
        return exact;
      }
      const sameHour = availableSlots.find(
        (slot) => Math.floor(timeToMinutes(slot) / 60) === h,
      );
      if (sameHour) {
        return sameHour;
      }
      // Return bare hour only when utterance looks like a time answer
      if (clean.length <= 12) {
        return exact;
      }
    }
  }

  // Check if utterance says morning/afternoon/evening
  if (/\b(morning|manha)\b/.test(clean) && availableSlots.length > 0) {
    return availableSlots.find((s) => timeToMinutes(s) < 12 * 60) ?? null;
  }
  if (/\b(afternoon|tarde)\b/.test(clean) && availableSlots.length > 0) {
    return (
      availableSlots.find(
        (s) => timeToMinutes(s) >= 12 * 60 && timeToMinutes(s) < 17 * 60,
      ) ?? null
    );
  }
  if (/\b(evening|noite)\b/.test(clean) && availableSlots.length > 0) {
    return availableSlots.find((s) => timeToMinutes(s) >= 17 * 60) ?? null;
  }

  return null;
}

export function parseEmailFromUtterance(text: string): string | null {
  const trimmed = text.trim();
  const direct = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/.exec(trimmed);
  if (direct?.[0]) {
    return direct[0].toLowerCase();
  }

  // Normalise spoken forms ("jane at example dot co dot uk" / "ana arroba exemplo ponto com ponto br").
  const normalised = stripDiacritics(trimmed)
    .replace(/\s+(?:at|arroba)\s+/g, "@")
    .replace(/\s+(?:dot|ponto)\s+/g, ".")
    .replace(/\s+(?:underscore|underline)\s+/g, "_")
    .replace(/\s+(?:dash|hyphen|traco|hifen)\s+/g, "-")
    .replace(/\s*@\s*/g, "@")
    .replace(/\s*\.\s*/g, ".");

  const spokenMatch = /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/.exec(normalised);
  if (spokenMatch?.[0]) {
    return spokenMatch[0].toLowerCase();
  }

  return null;
}

export function parseNameFromUtterance(text: string): string | null {
  let cleaned = text
    .trim()
    .replace(
      /^(?:my\s+name\s+is|i\s+am|i'm|it's|this\s+is|call\s+me|meu\s+nome\s+[eé]|me\s+chamo|eu\s+sou|sou\s+o|sou\s+a|pode\s+colocar)\s+/i,
      "",
    )
    .replace(/[.!?,;:]+$/g, "")
    .trim();

  // Strip email tail if user provided both name and email in one sentence.
  cleaned = cleaned.replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/, "").trim();
  cleaned = cleaned.replace(/\s+(?:and|e)\s+(?:my\s+email|email|meu\s+e-?mail).*$/i, "").trim();

  if (cleaned.length < 2 || cleaned.length > 80) {
    return null;
  }

  // Ensure it contains letters and isn't purely a confirmation word or digits.
  if (!/[A-Za-zÀ-ÿ]{2,}/.test(cleaned)) {
    return null;
  }
  if (/^\d+$/.test(cleaned)) {
    return null;
  }

  return cleaned
    .split(/\s+/)
    .map((part) => {
      if (part.length === 0) return "";
      if (["de", "da", "do", "dos", "das", "van", "von"].includes(part.toLowerCase())) {
        return part.toLowerCase();
      }
      return part.charAt(0).toUpperCase() + part.slice(1);
    })
    .join(" ");
}

export function parseConfirmationIntent(
  text: string,
): "confirm" | "change" | "unknown" {
  const clean = stripDiacritics(text).trim();
  if (!clean) {
    return "unknown";
  }

  if (
    /\b(no|nope|cancel|change|wrong|edit|modify|different|nao|alterar|mudar|cancelar|errado|corrigir|trocar)\b/.test(
      clean,
    )
  ) {
    return "change";
  }

  if (
    /\b(yes|yeah|yep|sure|confirm|confirmed|book it|go ahead|sounds good|correct|please do|sim|claro|confirmar|confirmo|pode marcar|pode confirmar|isso|correto|perfeito|fechado)\b/.test(
      clean,
    )
  ) {
    return "confirm";
  }

  return "unknown";
}

export function detectChangeTarget(
  text: string,
): "service" | "date" | "time" | "name" | "email" | null {
  const clean = stripDiacritics(text);
  if (/\b(service|treatment|servico|atendimento|corte)\b/.test(clean)) {
    return "service";
  }
  if (/\b(date|day|data|dia)\b/.test(clean)) {
    return "date";
  }
  if (/\b(time|hour|slot|horario|hora)\b/.test(clean)) {
    return "time";
  }
  if (/\b(name|nome)\b/.test(clean)) {
    return "name";
  }
  if (/\b(email|e-mail|mail)\b/.test(clean)) {
    return "email";
  }
  return null;
}
