import type {
  BookingRecord,
  BookingSource,
  DateOverride,
  PartnerProfile,
  ServiceItem,
  WeeklyScheduleRule,
} from "@/types/domain";

export const DEMO_PARTNER_ID = "partner-mayfair-atelier";
export const DEMO_OWNER_UID = "demo-owner-mayfair";
export const DEMO_SLUG = "mayfair-atelier";

export interface DemoDatabaseSnapshot {
  partners: PartnerProfile[];
  services: ServiceItem[];
  weeklySchedules: Record<string, WeeklyScheduleRule[]>;
  dateOverrides: DateOverride[];
  bookings: BookingRecord[];
}

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

function formatYmd(year: number, monthIndex: number, day: number): string {
  return `${year}-${pad2(monthIndex + 1)}-${pad2(day)}`;
}

function minutesToTime(totalMinutes: number): string {
  return `${pad2(Math.floor(totalMinutes / 60))}:${pad2(totalMinutes % 60)}`;
}

function timeToMinutes(hhmm: string): number {
  const [h = "0", m = "0"] = hhmm.split(":");
  return Number.parseInt(h, 10) * 60 + Number.parseInt(m, 10);
}

/**
 * Returns deterministic open dates (Mon–Sat) in the reference month.
 */
function getOpenDatesForMonth(year: number, monthIndex: number): string[] {
  const daysInMonth = new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();
  const result: string[] = [];
  for (let day = 1; day <= daysInMonth; day += 1) {
    const dow = new Date(Date.UTC(year, monthIndex, day)).getUTCDay();
    if (dow !== 0) {
      result.push(formatYmd(year, monthIndex, day));
    }
  }
  return result;
}

/**
 * Generates deterministic seed data relative to the current YYYY-MM month
 * so the Mayfair Atelier heatmap reliably showcases all 5 occupancy levels (0..4).
 */
export function buildSeedSnapshot(referenceDate: Date = new Date()): DemoDatabaseSnapshot {
  const year = referenceDate.getUTCFullYear();
  const monthIndex = referenceDate.getUTCMonth();
  const monthKey = `${year}-${pad2(monthIndex + 1)}`;
  const isoStamp = `${monthKey}-01T08:00:00.000Z`;

  const partner: PartnerProfile = {
    id: DEMO_PARTNER_ID,
    ownerUid: DEMO_OWNER_UID,
    slug: DEMO_SLUG,
    businessName: "Mayfair Grooming & Aesthetics",
    category: "aesthetics",
    description:
      "Bespoke grooming, restorative facials, and precision styling in the heart of Mayfair, London.",
    timezone: "Europe/London",
    currency: "GBP",
    defaultLocale: "en-GB",
    brandColor: "#0F766E",
    logoUrl: null,
    voiceSettings: {
      enabled: true,
      syncVoiceWithUiLocale: true,
      voiceAgentLocale: "en-GB",
      greetingOverride:
        "Good day, welcome to Mayfair Grooming & Aesthetics. How may I organise your appointment?",
    },
    onboardingCompleted: true,
    createdAt: isoStamp,
    updatedAt: isoStamp,
  };

  const services: ServiceItem[] = [
    {
      id: "srv-mayfair-01",
      partnerId: DEMO_PARTNER_ID,
      name: "Signature Precision Cut",
      description: "Consultation, tailored haircut, hot towel finish, and styling.",
      durationMinutes: 45,
      bufferMinutes: 15,
      priceAmount: 65,
      currency: "GBP",
      active: true,
      sortOrder: 0,
    },
    {
      id: "srv-mayfair-02",
      partnerId: DEMO_PARTNER_ID,
      name: "Bespoke Beard Ritual",
      description: "Straight-razor sculpting, botanical oil steam, and cold compress.",
      durationMinutes: 30,
      bufferMinutes: 10,
      priceAmount: 42,
      currency: "GBP",
      active: true,
      sortOrder: 1,
    },
    {
      id: "srv-mayfair-03",
      partnerId: DEMO_PARTNER_ID,
      name: "Restorative Dermal Facial",
      description: "Deep cleanse, enzymatic exfoliation, LED calm therapy, and hydration.",
      durationMinutes: 60,
      bufferMinutes: 15,
      priceAmount: 115,
      currency: "GBP",
      active: true,
      sortOrder: 2,
    },
    {
      id: "srv-mayfair-04",
      partnerId: DEMO_PARTNER_ID,
      name: "Complete Mayfair Package",
      description: "Precision cut paired with beard ritual and express revitalising facial.",
      durationMinutes: 75,
      bufferMinutes: 15,
      priceAmount: 155,
      currency: "GBP",
      active: true,
      sortOrder: 3,
    },
  ];

  // Mon–Sat 09:00–18:00 (540 min/day), Sunday closed.
  const weeklySchedule: WeeklyScheduleRule[] = [
    { dayOfWeek: 0, enabled: false, blocks: [] },
    { dayOfWeek: 1, enabled: true, blocks: [{ start: "09:00", end: "18:00" }] },
    { dayOfWeek: 2, enabled: true, blocks: [{ start: "09:00", end: "18:00" }] },
    { dayOfWeek: 3, enabled: true, blocks: [{ start: "09:00", end: "18:00" }] },
    { dayOfWeek: 4, enabled: true, blocks: [{ start: "09:00", end: "18:00" }] },
    { dayOfWeek: 5, enabled: true, blocks: [{ start: "09:00", end: "18:00" }] },
    { dayOfWeek: 6, enabled: true, blocks: [{ start: "09:00", end: "18:00" }] },
  ];

  const openDates = getOpenDatesForMonth(year, monthIndex);
  const pickDate = (idx: number): string => openDates[idx] ?? openDates[0] ?? `${monthKey}-02`;

  // 1 day off in the current month.
  const dayOffDate = pickDate(18);
  const dateOverrides: DateOverride[] = [
    {
      id: `ovr-${DEMO_PARTNER_ID}-${dayOffDate}`,
      partnerId: DEMO_PARTNER_ID,
      date: dayOffDate,
      type: "day_off",
      blocks: [],
      reason: "Team training day",
      updatedAt: isoStamp,
    },
  ];

  // 16 bookings intentionally packed to produce ALL 5 heatmap levels (0..4):
  // - Most open dates stay empty (Level 0: 0%)
  // - dayA: 1 × 60m = 60/540 (~11% -> Level 1)
  // - dayB: 1 × 60m + 1 × 30m = 90/540 (~17% -> Level 1)
  // - dayC: 1 × 75m + 1 × 60m + 1 × 45m = 180/540 (~33% -> Level 2)
  // - dayD: 2 × 75m + 1 × 60m + 1 × 45m = 255/540 (~47% -> Level 2)
  // - dayE: 3 × 75m + 2 × 60m = 345/540 (~64% -> Level 3)
  // - dayF: 4 × 75m + 2 × 60m = 420/540 (~78% -> Level 4) -> wait count = 1+1+1+1+1+1+1+1+1+5+6=20?
  // Let's do exact 16 bookings covering levels 1, 2, 3, 4 on 4–5 distinct days:
  // Day 1 (idx 2): 1 booking (60m -> 11%, Level 1)
  // Day 2 (idx 4): 2 bookings (75m + 75m = 150m -> 28%, Level 2)
  // Day 3 (idx 7): 4 bookings (75m + 75m + 75m + 75m = 300m -> 56%, Level 3)
  // Day 4 (idx 10): 6 bookings (75m + 75m + 75m + 75m + 60m + 60m = 420m -> 78%, Level 4)
  // Day 5 (idx 13): 2 bookings (45m + 30m = 75m -> 14%, Level 1)
  // Day 6 (idx 15): 1 booking (60m -> 11%, Level 1)
  // Total = 1 + 2 + 4 + 6 + 2 + 1 = 16 bookings, AND remaining open days are Level 0!
  interface SeedBookingSpec {
    dayIdx: number;
    serviceIdx: number;
    startTime: string;
    clientName: string;
    clientEmail: string;
    source: BookingSource;
    clientNotes?: string;
  }

  const specs: SeedBookingSpec[] = [
    // Level 1 (~11%)
    { dayIdx: 2, serviceIdx: 2, startTime: "10:00", clientName: "Charlotte Bennett", clientEmail: "charlotte.bennett@example.co.uk", source: "manual" },
    // Level 2 (~28%)
    { dayIdx: 4, serviceIdx: 3, startTime: "09:30", clientName: "Oliver Hughes", clientEmail: "oliver.hughes@example.co.uk", source: "voice" },
    { dayIdx: 4, serviceIdx: 3, startTime: "14:00", clientName: "Amelia Clarke", clientEmail: "amelia.clarke@example.co.uk", source: "manual" },
    // Level 3 (~56%)
    { dayIdx: 7, serviceIdx: 3, startTime: "09:00", clientName: "Harry Ward", clientEmail: "harry.ward@example.co.uk", source: "manual" },
    { dayIdx: 7, serviceIdx: 3, startTime: "10:30", clientName: "Eleanor Shaw", clientEmail: "eleanor.shaw@example.co.uk", source: "voice" },
    { dayIdx: 7, serviceIdx: 3, startTime: "13:00", clientName: "George Patel", clientEmail: "george.patel@example.co.uk", source: "partner" },
    { dayIdx: 7, serviceIdx: 3, startTime: "14:30", clientName: "Isla Turner", clientEmail: "isla.turner@example.co.uk", source: "manual" },
    // Level 4 (~78%)
    { dayIdx: 10, serviceIdx: 3, startTime: "09:00", clientName: "Arthur Davies", clientEmail: "arthur.davies@example.co.uk", source: "manual" },
    { dayIdx: 10, serviceIdx: 3, startTime: "10:30", clientName: "Sophie Wright", clientEmail: "sophie.wright@example.co.uk", source: "voice" },
    { dayIdx: 10, serviceIdx: 3, startTime: "12:00", clientName: "James Robinson", clientEmail: "james.robinson@example.co.uk", source: "manual" },
    { dayIdx: 10, serviceIdx: 3, startTime: "13:30", clientName: "Freya Cooper", clientEmail: "freya.cooper@example.co.uk", source: "partner" },
    { dayIdx: 10, serviceIdx: 2, startTime: "15:00", clientName: "William Morris", clientEmail: "william.morris@example.co.uk", source: "manual" },
    { dayIdx: 10, serviceIdx: 2, startTime: "16:15", clientName: "Grace Harrison", clientEmail: "grace.harrison@example.co.uk", source: "voice" },
    // Level 1 (~14%)
    { dayIdx: 13, serviceIdx: 0, startTime: "11:00", clientName: "Leo Mitchell", clientEmail: "leo.mitchell@example.co.uk", source: "manual" },
    { dayIdx: 13, serviceIdx: 1, startTime: "15:30", clientName: "Clara Jenkins", clientEmail: "clara.jenkins@example.co.uk", source: "manual", clientNotes: "Prefer fragrance-free oil" },
    // Level 1 (~11%)
    { dayIdx: 15, serviceIdx: 2, startTime: "14:00", clientName: "Henry Foster", clientEmail: "henry.foster@example.co.uk", source: "partner" },
  ];

  const bookings: BookingRecord[] = specs.map((spec, idx) => {
    const service = services[spec.serviceIdx] ?? services[0]!;
    const date = pickDate(spec.dayIdx);
    const endMinutes = timeToMinutes(spec.startTime) + service.durationMinutes;
    const seq = String(idx + 1).padStart(3, "0");

    return {
      id: `bkg-seed-${monthKey}-${seq}`,
      partnerId: DEMO_PARTNER_ID,
      slug: DEMO_SLUG,
      serviceId: service.id,
      serviceNameSnapshot: service.name,
      durationMinutesSnapshot: service.durationMinutes,
      bufferMinutesSnapshot: service.bufferMinutes,
      priceAmountSnapshot: service.priceAmount,
      currencySnapshot: service.currency,
      date,
      startTime: spec.startTime,
      endTime: minutesToTime(endMinutes),
      timezone: partner.timezone,
      clientName: spec.clientName,
      clientEmail: spec.clientEmail,
      ...(spec.clientNotes ? { clientNotes: spec.clientNotes } : {}),
      source: spec.source,
      status: "confirmed",
      referenceCode: `MF${String(year).slice(-2)}${pad2(monthIndex + 1)}-${seq}`,
      createdAt: isoStamp,
    };
  });

  return {
    partners: [partner],
    services,
    weeklySchedules: {
      [DEMO_PARTNER_ID]: weeklySchedule,
    },
    dateOverrides,
    bookings,
  };
}
