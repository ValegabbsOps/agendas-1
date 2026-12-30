export type Locale = "en-GB" | "pt-BR";

export type BusinessCategory =
  | "clinic"
  | "salon"
  | "barbershop"
  | "aesthetics"
  | "consultancy"
  | "other";

export type CurrencyCode = "GBP" | "BRL";

export type DayOfWeek = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export interface TimeBlock {
  start: string; // HH:mm (24h)
  end: string; // HH:mm (24h)
}

export interface VoiceSettings {
  enabled: boolean;
  syncVoiceWithUiLocale: boolean;
  voiceAgentLocale: Locale;
  greetingOverride?: string;
}

export interface PartnerProfile {
  id: string;
  ownerUid: string;
  slug: string;
  businessName: string;
  category: BusinessCategory;
  description: string;
  timezone: string; // IANA timezone, default 'Europe/London'
  currency: CurrencyCode;
  defaultLocale: Locale;
  brandColor: string; // normalised #RRGGBB
  logoUrl: string | null;
  voiceSettings: VoiceSettings;
  onboardingCompleted: boolean;
  createdAt: string; // ISO-8601
  updatedAt: string; // ISO-8601
}

export interface ServiceItem {
  id: string;
  partnerId: string;
  name: string;
  description: string;
  durationMinutes: number; // 15..240
  bufferMinutes: number; // 0..60
  priceAmount: number; // >= 0, purely informative (zero in-app payments)
  currency: CurrencyCode;
  active: boolean;
  sortOrder: number;
}

export interface WeeklyScheduleRule {
  dayOfWeek: DayOfWeek;
  enabled: boolean;
  blocks: TimeBlock[];
}

export type DateOverrideType = "day_off" | "custom_hours";

export interface DateOverride {
  id: string;
  partnerId: string;
  date: string; // YYYY-MM-DD
  type: DateOverrideType;
  blocks: TimeBlock[];
  reason?: string;
  updatedAt: string; // ISO-8601
}

export type BookingSource = "manual" | "voice" | "partner";

export type BookingStatus = "confirmed" | "cancelled";

export interface BookingRecord {
  id: string;
  partnerId: string;
  slug: string;
  serviceId: string;
  serviceNameSnapshot: string;
  durationMinutesSnapshot: number;
  bufferMinutesSnapshot: number;
  priceAmountSnapshot: number;
  currencySnapshot: CurrencyCode;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  timezone: string;
  clientName: string;
  clientEmail: string;
  clientNotes?: string;
  source: BookingSource;
  status: BookingStatus;
  referenceCode: string;
  createdAt: string; // ISO-8601
  cancelledAt?: string;
  cancellationReason?: string;
}

export interface CreateBookingInput {
  partnerId?: string;
  slug: string;
  serviceId: string;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  clientName: string;
  clientEmail: string;
  clientNotes?: string;
  source?: BookingSource;
}
