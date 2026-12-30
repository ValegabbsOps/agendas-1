import type { Dictionary } from "@/lib/i18n/types";
import { MAX_LOGO_DATA_URL_LENGTH, type OnboardingFormValues, type OnboardingServiceValue } from "@/lib/validation/schemas";
import type {
  BusinessCategory,
  CurrencyCode,
  DayOfWeek,
  Locale,
  PartnerProfile,
} from "@/types/domain";

export const MAX_LOGO_FILE_BYTES = 2 * 1024 * 1024;
export const MAX_LOGO_DIMENSION_PX = 256;

export const ALLOWED_LOGO_MIME_TYPES = new Set<string>([
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/svg+xml",
]);

export const CURATED_BRAND_SWATCHES = [
  { hex: "#0F766E", labelKey: "emerald" },
  { hex: "#18181B", labelKey: "charcoal" },
  { hex: "#3730A3", labelKey: "royalIndigo" },
  { hex: "#B45309", labelKey: "terracotta" },
  { hex: "#9F1239", labelKey: "deepRose" },
  { hex: "#166534", labelKey: "forest" },
  { hex: "#1E3A8A", labelKey: "slateBlue" },
  { hex: "#57331E", labelKey: "espresso" },
] as const;

export const DURATION_OPTIONS = [15, 30, 45, 60, 75, 90, 120] as const;
export const BUFFER_OPTIONS = [0, 5, 10, 15, 30] as const;

export const BUSINESS_CATEGORIES: ReadonlyArray<BusinessCategory> = [
  "clinic",
  "salon",
  "barbershop",
  "aesthetics",
  "consultancy",
  "other",
];

export const TIMEZONE_OPTIONS: ReadonlyArray<{
  value: string;
  labelKey: keyof Dictionary["timezones"];
}> = [
  { value: "Europe/London", labelKey: "london" },
  { value: "Europe/Dublin", labelKey: "dublin" },
  { value: "Europe/Lisbon", labelKey: "lisbon" },
  { value: "Europe/Paris", labelKey: "paris" },
  { value: "Europe/Berlin", labelKey: "berlin" },
  { value: "Europe/Madrid", labelKey: "madrid" },
  { value: "America/Sao_Paulo", labelKey: "saoPaulo" },
  { value: "UTC", labelKey: "utc" },
];

/** UK/European standard week order starting on Monday. */
export const UK_WEEK_ORDER: ReadonlyArray<DayOfWeek> = [1, 2, 3, 4, 5, 6, 0];

export const SCHEDULE_TIME_OPTIONS: ReadonlyArray<string> = (() => {
  const options: string[] = [];
  for (let hour = 6; hour <= 23; hour += 1) {
    for (let minute = 0; minute < 60; minute += 15) {
      if (hour === 23 && minute > 45) continue;
      options.push(
        `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`,
      );
    }
  }
  return options;
})();

const SUGGESTED_SERVICE_SPECS: Record<
  BusinessCategory,
  ReadonlyArray<{
    durationMinutes: number;
    bufferMinutes: number;
    priceGbp: number;
    priceBrl: number;
  }>
> = {
  clinic: [
    { durationMinutes: 60, bufferMinutes: 15, priceGbp: 95, priceBrl: 320 },
    { durationMinutes: 30, bufferMinutes: 10, priceGbp: 60, priceBrl: 200 },
    { durationMinutes: 90, bufferMinutes: 15, priceGbp: 145, priceBrl: 480 },
  ],
  salon: [
    { durationMinutes: 60, bufferMinutes: 10, priceGbp: 68, priceBrl: 190 },
    { durationMinutes: 90, bufferMinutes: 15, priceGbp: 120, priceBrl: 360 },
    { durationMinutes: 45, bufferMinutes: 10, priceGbp: 55, priceBrl: 160 },
  ],
  barbershop: [
    { durationMinutes: 45, bufferMinutes: 15, priceGbp: 55, priceBrl: 110 },
    { durationMinutes: 30, bufferMinutes: 10, priceGbp: 38, priceBrl: 80 },
    { durationMinutes: 75, bufferMinutes: 15, priceGbp: 82, priceBrl: 175 },
  ],
  aesthetics: [
    { durationMinutes: 60, bufferMinutes: 15, priceGbp: 110, priceBrl: 290 },
    { durationMinutes: 75, bufferMinutes: 15, priceGbp: 135, priceBrl: 350 },
    { durationMinutes: 30, bufferMinutes: 10, priceGbp: 65, priceBrl: 170 },
  ],
  consultancy: [
    { durationMinutes: 30, bufferMinutes: 10, priceGbp: 50, priceBrl: 180 },
    { durationMinutes: 60, bufferMinutes: 15, priceGbp: 150, priceBrl: 480 },
    { durationMinutes: 90, bufferMinutes: 15, priceGbp: 220, priceBrl: 720 },
  ],
  other: [
    { durationMinutes: 45, bufferMinutes: 10, priceGbp: 55, priceBrl: 150 },
    { durationMinutes: 75, bufferMinutes: 15, priceGbp: 90, priceBrl: 260 },
    { durationMinutes: 30, bufferMinutes: 5, priceGbp: 35, priceBrl: 95 },
  ],
};

export function createClientId(prefix: string): string {
  if (typeof globalThis.crypto?.randomUUID === "function") {
    return `${prefix}-${globalThis.crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export function slugifyBusinessName(name: string): string {
  return name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48)
    .replace(/-+$/g, "");
}

export function getInitials(name: string): string {
  const words = name
    .trim()
    .split(/\s+/)
    .filter((word) => word.length > 0);
  if (words.length === 0) {
    return "AS";
  }
  if (words.length === 1) {
    return (words[0]?.slice(0, 2) ?? "AS").toUpperCase();
  }
  return `${words[0]?.[0] ?? ""}${words[1]?.[0] ?? ""}`.toUpperCase();
}

export function buildSuggestedServices(
  category: BusinessCategory,
  currency: CurrencyCode,
  t: Dictionary,
): OnboardingServiceValue[] {
  const specs = SUGGESTED_SERVICE_SPECS[category];
  const copyList = t.suggestedServices[category];
  return copyList.map((copy, index) => {
    const spec = specs[index] ?? {
      durationMinutes: 45,
      bufferMinutes: 10,
      priceGbp: 55,
      priceBrl: 150,
    };
    return {
      id: createClientId("srv"),
      name: copy.name,
      description: copy.description,
      durationMinutes: spec.durationMinutes,
      bufferMinutes: spec.bufferMinutes,
      priceAmount: currency === "BRL" ? spec.priceBrl : spec.priceGbp,
      active: true,
    };
  });
}

export function getDefaultWeeklySchedule(): OnboardingFormValues["weeklySchedule"] {
  return [
    { dayOfWeek: 0, enabled: false, blocks: [] },
    { dayOfWeek: 1, enabled: true, blocks: [{ start: "09:00", end: "18:00" }] },
    { dayOfWeek: 2, enabled: true, blocks: [{ start: "09:00", end: "18:00" }] },
    { dayOfWeek: 3, enabled: true, blocks: [{ start: "09:00", end: "18:00" }] },
    { dayOfWeek: 4, enabled: true, blocks: [{ start: "09:00", end: "18:00" }] },
    { dayOfWeek: 5, enabled: true, blocks: [{ start: "09:00", end: "18:00" }] },
    { dayOfWeek: 6, enabled: false, blocks: [] },
  ];
}

export function getDefaultOnboardingValues(
  locale: Locale,
  partner: PartnerProfile | null,
): OnboardingFormValues {
  if (partner) {
    return {
      businessName: partner.businessName,
      category: partner.category,
      description: partner.description,
      timezone: partner.timezone || "Europe/London",
      currency: partner.currency || "GBP",
      slug: partner.slug,
      brandColor: partner.brandColor || "#0F766E",
      logoUrl: partner.logoUrl ?? null,
      services: [
        {
          id: createClientId("srv"),
          name: "",
          description: "",
          durationMinutes: 45,
          bufferMinutes: 15,
          priceAmount: 60,
          active: true,
        },
      ],
      weeklySchedule: getDefaultWeeklySchedule(),
      voiceSettings: {
        enabled: partner.voiceSettings.enabled,
        syncVoiceWithUiLocale: partner.voiceSettings.syncVoiceWithUiLocale,
        voiceAgentLocale: partner.voiceSettings.voiceAgentLocale ?? locale,
        greetingOverride: partner.voiceSettings.greetingOverride ?? "",
      },
    };
  }

  return {
    businessName: "",
    category: "aesthetics",
    description: "",
    timezone: "Europe/London",
    currency: "GBP",
    slug: "",
    brandColor: "#0F766E",
    logoUrl: null,
    services: [
      {
        id: createClientId("srv"),
        name: "",
        description: "",
        durationMinutes: 45,
        bufferMinutes: 15,
        priceAmount: 60,
        active: true,
      },
    ],
    weeklySchedule: getDefaultWeeklySchedule(),
    voiceSettings: {
      enabled: true,
      syncVoiceWithUiLocale: true,
      voiceAgentLocale: locale,
      greetingOverride: "",
    },
  };
}

export function getDraftStorageKey(uid: string): string {
  return `sched_onboarding_draft_v1_${uid}`;
}

export interface OnboardingDraftPayload {
  step: number;
  maxUnlockedStep: number;
  slugManuallyEdited: boolean;
  values: OnboardingFormValues;
  updatedAt: string;
}

export function readOnboardingDraft(uid: string): OnboardingDraftPayload | null {
  if (typeof window === "undefined") {
    return null;
  }
  try {
    const raw = window.localStorage.getItem(getDraftStorageKey(uid));
    if (!raw) {
      return null;
    }
    const parsed = JSON.parse(raw) as Partial<OnboardingDraftPayload>;
    if (
      typeof parsed.step === "number" &&
      typeof parsed.maxUnlockedStep === "number" &&
      parsed.values &&
      typeof parsed.values === "object"
    ) {
      return {
        step: Math.min(Math.max(0, parsed.step), 4),
        maxUnlockedStep: Math.min(Math.max(0, parsed.maxUnlockedStep), 4),
        slugManuallyEdited: Boolean(parsed.slugManuallyEdited),
        values: parsed.values as OnboardingFormValues,
        updatedAt: typeof parsed.updatedAt === "string" ? parsed.updatedAt : "",
      };
    }
    return null;
  } catch {
    return null;
  }
}

export function writeOnboardingDraft(
  uid: string,
  payload: OnboardingDraftPayload,
): void {
  if (typeof window === "undefined") {
    return;
  }
  try {
    window.localStorage.setItem(
      getDraftStorageKey(uid),
      JSON.stringify(payload),
    );
  } catch {
    // Ignore storage quota errors safely.
  }
}

export function clearOnboardingDraft(uid: string): void {
  if (typeof window === "undefined") {
    return;
  }
  try {
    window.localStorage.removeItem(getDraftStorageKey(uid));
  } catch {
    // Ignore storage errors safely.
  }
}

export function formatTemplate(
  template: string,
  values: Record<string, string | number>,
): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) =>
    key in values ? String(values[key]) : `{${key}}`,
  );
}

export function getWeekdayLabel(day: DayOfWeek, t: Dictionary): string {
  const map: Record<DayOfWeek, string> = {
    0: t.weekdays.sunday,
    1: t.weekdays.monday,
    2: t.weekdays.tuesday,
    3: t.weekdays.wednesday,
    4: t.weekdays.thursday,
    5: t.weekdays.friday,
    6: t.weekdays.saturday,
  };
  return map[day];
}

export function translateValidationMessage(
  code: string | undefined,
  t: Dictionary,
): string | undefined {
  if (!code) {
    return undefined;
  }
  if (code in t.validation) {
    return t.validation[code as keyof Dictionary["validation"]];
  }
  return t.validation.requiredField;
}

export type LogoProcessResult =
  | { ok: true; dataUrl: string }
  | {
      ok: false;
      errorKey:
        | "logoInvalidType"
        | "logoTooLarge"
        | "logoUnsafeSvg"
        | "logoUploadFailed";
    };

function utf8ToBase64(input: string): string {
  const bytes = new TextEncoder().encode(input);
  let binary = "";
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i] ?? 0);
  }
  return btoa(binary);
}

const UNSAFE_SVG_PATTERN =
  /<\s*(?:script|foreignObject|iframe|object|embed)\b|on[a-z]+\s*=|javascript\s*:/i;

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Image decode failed"));
    img.src = src;
  });
}

/**
 * Validates and compresses partner logo images client-side to a compact Data URL
 * (max 256px for raster assets) while safely handling SVG files without relying on naturalWidth.
 */
export async function processLogoFile(file: File): Promise<LogoProcessResult> {
  if (!ALLOWED_LOGO_MIME_TYPES.has(file.type)) {
    return { ok: false, errorKey: "logoInvalidType" };
  }
  if (file.size > MAX_LOGO_FILE_BYTES) {
    return { ok: false, errorKey: "logoTooLarge" };
  }

  if (file.type === "image/svg+xml") {
    try {
      const svgText = await file.text();
      if (!svgText.includes("<svg") || UNSAFE_SVG_PATTERN.test(svgText)) {
        return { ok: false, errorKey: "logoUnsafeSvg" };
      }
      const dataUrl = `data:image/svg+xml;base64,${utf8ToBase64(svgText)}`;
      if (dataUrl.length > MAX_LOGO_DATA_URL_LENGTH) {
        return { ok: false, errorKey: "logoTooLarge" };
      }
      return { ok: true, dataUrl };
    } catch {
      return { ok: false, errorKey: "logoUploadFailed" };
    }
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await loadImage(objectUrl);
    const naturalW = img.naturalWidth || MAX_LOGO_DIMENSION_PX;
    const naturalH = img.naturalHeight || MAX_LOGO_DIMENSION_PX;
    const scale = Math.min(
      1,
      MAX_LOGO_DIMENSION_PX / Math.max(naturalW, naturalH),
    );
    const targetW = Math.max(1, Math.round(naturalW * scale));
    const targetH = Math.max(1, Math.round(naturalH * scale));

    const canvas = document.createElement("canvas");
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      return { ok: false, errorKey: "logoUploadFailed" };
    }
    ctx.clearRect(0, 0, targetW, targetH);
    ctx.drawImage(img, 0, 0, targetW, targetH);

    let dataUrl = canvas.toDataURL("image/webp", 0.86);
    if (!dataUrl.startsWith("data:image/webp")) {
      dataUrl = canvas.toDataURL("image/png");
    }
    if (dataUrl.length > MAX_LOGO_DATA_URL_LENGTH) {
      dataUrl = canvas.toDataURL("image/jpeg", 0.78);
    }
    if (dataUrl.length > MAX_LOGO_DATA_URL_LENGTH) {
      return { ok: false, errorKey: "logoTooLarge" };
    }
    return { ok: true, dataUrl };
  } catch {
    return { ok: false, errorKey: "logoUploadFailed" };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
