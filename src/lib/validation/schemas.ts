import { z } from "zod";

export const RESERVED_SLUGS = new Set<string>([
  "login",
  "onboarding",
  "dashboard",
  "api",
  "settings",
  "admin",
  "signup",
  "register",
  "auth",
  "voice",
  "health",
  "static",
  "assets",
  "favicon",
  "robots",
  "sitemap",
  "_next",
]);

export const localeSchema = z.enum(["en-GB", "pt-BR"]);
export const currencyCodeSchema = z.enum(["GBP", "BRL"]);
export const businessCategorySchema = z.enum([
  "clinic",
  "salon",
  "barbershop",
  "aesthetics",
  "consultancy",
  "other",
]);
export const bookingSourceSchema = z.enum(["manual", "voice", "partner"]);
export const bookingStatusSchema = z.enum(["confirmed", "cancelled"]);
export const dayOfWeekSchema = z.union([
  z.literal(0),
  z.literal(1),
  z.literal(2),
  z.literal(3),
  z.literal(4),
  z.literal(5),
  z.literal(6),
]);

const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const HEX_COLOR_RE = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;
const TIME_RE = /^(?:[01]\d|2[0-3]):[0-5]\d$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function timeToMinutes(hhmm: string): number {
  const parts = hhmm.split(":");
  const h = Number.parseInt(parts[0] ?? "0", 10);
  const m = Number.parseInt(parts[1] ?? "0", 10);
  return h * 60 + m;
}

export const slugSchema = z
  .string()
  .trim()
  .min(3, { message: "invalidSlug" })
  .max(48, { message: "invalidSlug" })
  .regex(SLUG_RE, { message: "invalidSlug" })
  .refine((slug) => !RESERVED_SLUGS.has(slug), {
    message: "reservedSlug",
  });

export const hexColorSchema = z
  .string()
  .trim()
  .regex(HEX_COLOR_RE, { message: "invalidHexColour" });

export const timeStringSchema = z
  .string()
  .trim()
  .regex(TIME_RE, { message: "invalidTimeFormat" });

export const isoDateSchema = z
  .string()
  .trim()
  .regex(DATE_RE, { message: "invalidDateFormat" })
  .refine((value) => {
    const [y, m, d] = value.split("-").map((part) => Number.parseInt(part, 10));
    if (!y || !m || !d) return false;
    const probe = new Date(Date.UTC(y, m - 1, d));
    return (
      probe.getUTCFullYear() === y &&
      probe.getUTCMonth() === m - 1 &&
      probe.getUTCDate() === d
    );
  }, { message: "invalidDateFormat" });

export const timeBlockSchema = z
  .object({
    start: timeStringSchema,
    end: timeStringSchema,
  })
  .refine((block) => timeToMinutes(block.end) > timeToMinutes(block.start), {
    message: "invalidTimeRange",
    path: ["end"],
  });

export const voiceSettingsSchema = z.object({
  enabled: z.boolean(),
  syncVoiceWithUiLocale: z.boolean(),
  voiceAgentLocale: localeSchema,
  greetingOverride: z.string().trim().max(240, { message: "descriptionTooLong" }).optional(),
});

const SAFE_DATA_IMAGE_RE =
  /^data:image\/(?:png|jpeg|webp|svg\+xml);base64,[A-Za-z0-9+/=]+$/;

export const MAX_LOGO_DATA_URL_LENGTH = 400_000;

export const optionalLogoUrlSchema = z
  .string()
  .trim()
  .refine(
    (value) => {
      if (!value) return true;
      if (value.startsWith("data:")) {
        if (value.length > MAX_LOGO_DATA_URL_LENGTH) return false;
        return SAFE_DATA_IMAGE_RE.test(value);
      }
      try {
        const parsed = new URL(value);
        return parsed.protocol === "https:" || parsed.protocol === "http:";
      } catch {
        return false;
      }
    },
    { message: "invalidLogoUrl" },
  )
  .nullable();

export const partnerProfileSchema = z.object({
  id: z.string().trim().min(1, { message: "requiredField" }),
  ownerUid: z.string().trim().min(1, { message: "requiredField" }),
  slug: slugSchema,
  businessName: z
    .string()
    .trim()
    .min(2, { message: "nameTooShort" })
    .max(80, { message: "descriptionTooLong" }),
  category: businessCategorySchema,
  description: z.string().trim().max(400, { message: "descriptionTooLong" }),
  timezone: z.string().trim().min(2, { message: "requiredField" }),
  currency: currencyCodeSchema,
  defaultLocale: localeSchema,
  brandColor: hexColorSchema,
  logoUrl: optionalLogoUrlSchema,
  voiceSettings: voiceSettingsSchema,
  onboardingCompleted: z.boolean(),
  createdAt: z.string().min(1),
  updatedAt: z.string().min(1),
});

export const serviceItemSchema = z.object({
  id: z.string().trim().min(1, { message: "requiredField" }),
  partnerId: z.string().trim().min(1, { message: "requiredField" }),
  name: z
    .string()
    .trim()
    .min(2, { message: "nameTooShort" })
    .max(80, { message: "descriptionTooLong" }),
  description: z.string().trim().max(280, { message: "descriptionTooLong" }),
  durationMinutes: z
    .number()
    .int()
    .min(15, { message: "durationOutOfRange" })
    .max(240, { message: "durationOutOfRange" }),
  bufferMinutes: z
    .number()
    .int()
    .min(0, { message: "bufferOutOfRange" })
    .max(60, { message: "bufferOutOfRange" }),
  priceAmount: z.number().min(0, { message: "priceNegative" }),
  currency: currencyCodeSchema,
  active: z.boolean(),
  sortOrder: z.number().int().min(0),
});

export const weeklyScheduleRuleSchema = z.object({
  dayOfWeek: dayOfWeekSchema,
  enabled: z.boolean(),
  blocks: z.array(timeBlockSchema),
});

export const weeklyScheduleSchema = z.array(weeklyScheduleRuleSchema).length(7);

export const dateOverrideSchema = z.object({
  id: z.string().trim().min(1, { message: "requiredField" }),
  partnerId: z.string().trim().min(1, { message: "requiredField" }),
  date: isoDateSchema,
  type: z.enum(["day_off", "custom_hours"]),
  blocks: z.array(timeBlockSchema),
  reason: z.string().trim().max(180, { message: "descriptionTooLong" }).optional(),
  updatedAt: z.string().min(1),
});

export const createBookingInputSchema = z.object({
  partnerId: z.string().trim().min(1).optional(),
  slug: slugSchema,
  serviceId: z.string().trim().min(1, { message: "requiredField" }),
  date: isoDateSchema,
  startTime: timeStringSchema,
  clientName: z
    .string()
    .trim()
    .min(2, { message: "nameTooShort" })
    .max(100, { message: "descriptionTooLong" }),
  clientEmail: z.string().trim().email({ message: "invalidEmail" }),
  clientNotes: z.string().trim().max(300, { message: "descriptionTooLong" }).optional(),
  source: bookingSourceSchema.optional(),
});

export const publicClientDetailsSchema = z.object({
  clientName: z
    .string()
    .trim()
    .min(2, { message: "nameTooShort" })
    .max(100, { message: "descriptionTooLong" }),
  clientEmail: z.string().trim().email({ message: "invalidEmail" }),
  clientNotes: z
    .string()
    .trim()
    .max(240, { message: "descriptionTooLong" })
    .optional(),
});

export type ValidatedCreateBookingInput = z.infer<typeof createBookingInputSchema>;
export type PublicClientDetailsValues = z.infer<typeof publicClientDetailsSchema>;

export function hasTimeBlockOverlap(
  blocks: ReadonlyArray<{ start: string; end: string }>,
): boolean {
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
    if (timeToMinutes(curr.start) < timeToMinutes(prev.end)) {
      return true;
    }
  }
  return false;
}

export const authSignInSchema = z.object({
  email: z.string().trim().email({ message: "invalidEmail" }),
  password: z.string().min(6, { message: "passwordTooShort" }),
});

export const authSignUpSchema = z
  .object({
    displayName: z.string().trim().max(80, { message: "descriptionTooLong" }).optional(),
    email: z.string().trim().email({ message: "invalidEmail" }),
    password: z.string().min(6, { message: "passwordTooShort" }),
    confirmPassword: z.string().min(6, { message: "passwordTooShort" }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "passwordsDoNotMatch",
    path: ["confirmPassword"],
  });

export const onboardingServiceItemSchema = z.object({
  id: z.string().trim().min(1),
  name: z
    .string()
    .trim()
    .min(2, { message: "nameTooShort" })
    .max(80, { message: "descriptionTooLong" }),
  description: z.string().trim().max(240, { message: "descriptionTooLong" }),
  durationMinutes: z
    .number()
    .int()
    .min(15, { message: "durationOutOfRange" })
    .max(240, { message: "durationOutOfRange" }),
  bufferMinutes: z
    .number()
    .int()
    .min(0, { message: "bufferOutOfRange" })
    .max(60, { message: "bufferOutOfRange" }),
  priceAmount: z.number().min(0, { message: "priceNegative" }),
  active: z.boolean(),
});

export const onboardingScheduleDaySchema = z
  .object({
    dayOfWeek: dayOfWeekSchema,
    enabled: z.boolean(),
    blocks: z.array(timeBlockSchema),
  })
  .superRefine((day, ctx) => {
    if (!day.enabled) {
      return;
    }
    if (day.blocks.length === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "scheduleBlockRequired",
        path: ["blocks"],
      });
      return;
    }
    if (hasTimeBlockOverlap(day.blocks)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "overlappingTimeBlocks",
        path: ["blocks"],
      });
    }
  });

export const onboardingFormSchema = z.object({
  businessName: z
    .string()
    .trim()
    .min(2, { message: "nameTooShort" })
    .max(80, { message: "descriptionTooLong" }),
  category: businessCategorySchema,
  description: z.string().trim().max(240, { message: "descriptionTooLong" }),
  timezone: z.string().trim().min(2, { message: "requiredField" }),
  currency: currencyCodeSchema,
  slug: slugSchema,
  brandColor: hexColorSchema,
  logoUrl: optionalLogoUrlSchema,
  services: z
    .array(onboardingServiceItemSchema)
    .min(1, { message: "atLeastOneActiveService" })
    .refine((items) => items.some((item) => item.active), {
      message: "atLeastOneActiveService",
    }),
  weeklySchedule: z
    .array(onboardingScheduleDaySchema)
    .length(7)
    .refine((days) => days.some((day) => day.enabled), {
      message: "atLeastOneOpenDay",
    }),
  voiceSettings: voiceSettingsSchema,
});

export type AuthSignInValues = z.infer<typeof authSignInSchema>;
export type AuthSignUpValues = z.infer<typeof authSignUpSchema>;
export type OnboardingServiceValue = z.infer<typeof onboardingServiceItemSchema>;
export type OnboardingScheduleDayValue = z.infer<typeof onboardingScheduleDaySchema>;
export type OnboardingFormValues = z.infer<typeof onboardingFormSchema>;
