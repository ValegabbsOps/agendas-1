import type {
  BookingRecord,
  CreateBookingInput,
  DateOverride,
  PartnerProfile,
  ServiceItem,
  TimeBlock,
  WeeklyScheduleRule,
} from "@/types/domain";
import { createBookingInputSchema } from "@/lib/validation/schemas";
import {
  buildSeedSnapshot,
  type DemoDatabaseSnapshot,
} from "@/lib/repositories/seed";
import {
  RepositoryError,
  type SchedulingRepository,
} from "@/lib/repositories/types";

const STORAGE_KEY = "sched_local_demo_db_v1";
const SERVER_DB_PATH = "/tmp/sched_local_demo_db.json";

interface NodeFsLike {
  existsSync(path: string): boolean;
  readFileSync(path: string, encoding: "utf-8"): string;
  writeFileSync(path: string, data: string, encoding: "utf-8"): void;
}

let memorySnapshot: DemoDatabaseSnapshot | null = null;
let serverFsPromise: Promise<NodeFsLike | null> | null = null;

function isServerRuntime(): boolean {
  return typeof window === "undefined";
}

function getServerFs(): Promise<NodeFsLike | null> {
  if (!isServerRuntime()) {
    return Promise.resolve(null);
  }
  if (!serverFsPromise) {
    const fsSpecifier = "node:fs";
    serverFsPromise = import(
      /* webpackIgnore: true */ /* turbopackIgnore: true */ fsSpecifier
    )
      .then((mod) => {
        const candidate = (mod as { default?: NodeFsLike }).default ?? (mod as NodeFsLike);
        if (
          typeof candidate?.existsSync === "function" &&
          typeof candidate?.readFileSync === "function" &&
          typeof candidate?.writeFileSync === "function"
        ) {
          return candidate;
        }
        return null;
      })
      .catch(() => null);
  }
  return serverFsPromise;
}

function cloneSnapshot(snapshot: DemoDatabaseSnapshot): DemoDatabaseSnapshot {
  return JSON.parse(JSON.stringify(snapshot)) as DemoDatabaseSnapshot;
}

function pad2(value: number): string {
  return String(value).padStart(2, "0");
}

function timeToMinutes(hhmm: string): number {
  const [h = "0", m = "0"] = hhmm.split(":");
  return Number.parseInt(h, 10) * 60 + Number.parseInt(m, 10);
}

function minutesToTime(total: number): string {
  return `${pad2(Math.floor(total / 60))}:${pad2(total % 60)}`;
}

function getDayOfWeekUtc(dateStr: string): number {
  const [y = 1970, m = 1, d = 1] = dateStr
    .split("-")
    .map((part) => Number.parseInt(part, 10));
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

function readDbSync(fs: NodeFsLike | null): DemoDatabaseSnapshot {
  if (!isServerRuntime()) {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as DemoDatabaseSnapshot;
        if (Array.isArray(parsed.partners) && Array.isArray(parsed.bookings)) {
          return parsed;
        }
      }
    } catch {
      // Fall through to in-memory seed if localStorage is blocked.
    }
    if (!memorySnapshot) {
      memorySnapshot = buildSeedSnapshot();
      writeDbSync(null, memorySnapshot);
    }
    return cloneSnapshot(memorySnapshot);
  }

  if (fs) {
    try {
      if (fs.existsSync(SERVER_DB_PATH)) {
        const raw = fs.readFileSync(SERVER_DB_PATH, "utf-8");
        const parsed = JSON.parse(raw) as DemoDatabaseSnapshot;
        if (Array.isArray(parsed.partners) && Array.isArray(parsed.bookings)) {
          memorySnapshot = parsed;
          return cloneSnapshot(parsed);
        }
      }
    } catch {
      // Fall through to memory snapshot/seed on parse or read failure.
    }
  }

  if (!memorySnapshot) {
    memorySnapshot = buildSeedSnapshot();
    writeDbSync(fs, memorySnapshot);
  }
  return cloneSnapshot(memorySnapshot);
}

function writeDbSync(fs: NodeFsLike | null, snapshot: DemoDatabaseSnapshot): void {
  const safeCopy = cloneSnapshot(snapshot);
  memorySnapshot = safeCopy;

  if (!isServerRuntime()) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(safeCopy));
    } catch {
      // Ignore quota/privacy errors and retain in-memory copy.
    }
    return;
  }

  if (fs) {
    try {
      fs.writeFileSync(SERVER_DB_PATH, JSON.stringify(safeCopy), "utf-8");
    } catch {
      // Ignore filesystem write issues and retain in-memory copy.
    }
  }
}

function getEffectiveBlocksForDate(
  db: DemoDatabaseSnapshot,
  partnerId: string,
  date: string,
): { closed: boolean; blocks: TimeBlock[] } {
  const override = db.dateOverrides.find(
    (entry) => entry.partnerId === partnerId && entry.date === date,
  );
  if (override) {
    if (override.type === "day_off" || override.blocks.length === 0) {
      return { closed: true, blocks: [] };
    }
    return { closed: false, blocks: override.blocks };
  }

  const rules = db.weeklySchedules[partnerId] ?? [];
  const dow = getDayOfWeekUtc(date);
  const rule = rules.find((entry) => entry.dayOfWeek === dow);
  if (!rule || !rule.enabled || rule.blocks.length === 0) {
    return { closed: true, blocks: [] };
  }
  return { closed: false, blocks: rule.blocks };
}

const REFERENCE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function generateReferenceCode(existingCodes: ReadonlySet<string>): string {
  for (let attempt = 0; attempt < 25; attempt += 1) {
    let suffix = "";
    for (let i = 0; i < 5; i += 1) {
      const idx = Math.floor(Math.random() * REFERENCE_ALPHABET.length);
      suffix += REFERENCE_ALPHABET[idx] ?? "A";
    }
    const candidate = `BK-${suffix}`;
    if (!existingCodes.has(candidate)) {
      return candidate;
    }
  }
  const fallback = Date.now().toString(36).toUpperCase().slice(-5).padStart(5, "0");
  return `BK-${fallback}`;
}

export function syncLocalDemoBooking(record: BookingRecord): void {
  if (isServerRuntime()) {
    return;
  }
  const db = readDbSync(null);
  const existingIdx = db.bookings.findIndex((b) => b.id === record.id);
  if (existingIdx >= 0) {
    db.bookings[existingIdx] = record;
  } else {
    db.bookings.push(record);
  }
  writeDbSync(null, db);
}

export async function resetLocalDemoDb(referenceDate?: Date): Promise<void> {
  const fs = await getServerFs();
  writeDbSync(fs, buildSeedSnapshot(referenceDate));
}

export const localMockRepository: SchedulingRepository = {
  async getPartnerBySlug(slug: string): Promise<PartnerProfile | null> {
    const fs = await getServerFs();
    const db = readDbSync(fs);
    const normalised = slug.trim().toLowerCase();
    return db.partners.find((p) => p.slug.toLowerCase() === normalised) ?? null;
  },

  async getPartnerByOwnerUid(uid: string): Promise<PartnerProfile | null> {
    const fs = await getServerFs();
    const db = readDbSync(fs);
    return db.partners.find((p) => p.ownerUid === uid) ?? null;
  },

  async isSlugAvailable(slug: string, excludePartnerId?: string): Promise<boolean> {
    const fs = await getServerFs();
    const db = readDbSync(fs);
    const normalised = slug.trim().toLowerCase();
    return !db.partners.some(
      (p) => p.slug.toLowerCase() === normalised && p.id !== excludePartnerId,
    );
  },

  async upsertPartner(partner: PartnerProfile): Promise<PartnerProfile> {
    const fs = await getServerFs();
    const db = readDbSync(fs);
    const normalisedSlug = partner.slug.trim().toLowerCase();
    const clash = db.partners.find(
      (p) => p.slug.toLowerCase() === normalisedSlug && p.id !== partner.id,
    );
    if (clash) {
      throw new RepositoryError("SLUG_TAKEN", `Slug "${normalisedSlug}" is already in use.`);
    }

    const updated: PartnerProfile = {
      ...partner,
      slug: normalisedSlug,
      updatedAt: new Date().toISOString(),
    };

    const existingIdx = db.partners.findIndex((p) => p.id === updated.id);
    if (existingIdx >= 0) {
      db.partners[existingIdx] = updated;
    } else {
      db.partners.push(updated);
    }

    writeDbSync(fs, db);
    return updated;
  },

  async listServices(partnerId: string): Promise<ServiceItem[]> {
    const fs = await getServerFs();
    const db = readDbSync(fs);
    return db.services
      .filter((s) => s.partnerId === partnerId)
      .sort((a, b) => a.sortOrder - b.sortOrder);
  },

  async saveServices(
    partnerId: string,
    services: ServiceItem[],
  ): Promise<ServiceItem[]> {
    const fs = await getServerFs();
    const db = readDbSync(fs);
    const others = db.services.filter((s) => s.partnerId !== partnerId);
    const normalised = services.map((s, idx) => ({
      ...s,
      partnerId,
      sortOrder: idx,
    }));
    db.services = [...others, ...normalised];
    writeDbSync(fs, db);
    return normalised;
  },

  async getWeeklySchedule(partnerId: string): Promise<WeeklyScheduleRule[]> {
    const fs = await getServerFs();
    const db = readDbSync(fs);
    return (db.weeklySchedules[partnerId] ?? []).sort(
      (a, b) => a.dayOfWeek - b.dayOfWeek,
    );
  },

  async saveWeeklySchedule(
    partnerId: string,
    rules: WeeklyScheduleRule[],
  ): Promise<WeeklyScheduleRule[]> {
    const fs = await getServerFs();
    const db = readDbSync(fs);
    const sorted = [...rules].sort((a, b) => a.dayOfWeek - b.dayOfWeek);
    db.weeklySchedules[partnerId] = sorted;
    writeDbSync(fs, db);
    return sorted;
  },

  async listDateOverrides(
    partnerId: string,
    fromDate: string,
    toDate: string,
  ): Promise<DateOverride[]> {
    const fs = await getServerFs();
    const db = readDbSync(fs);
    return db.dateOverrides
      .filter(
        (entry) =>
          entry.partnerId === partnerId &&
          entry.date >= fromDate &&
          entry.date <= toDate,
      )
      .sort((a, b) => a.date.localeCompare(b.date));
  },

  async upsertDateOverride(override: DateOverride): Promise<DateOverride> {
    const fs = await getServerFs();
    const db = readDbSync(fs);
    const updated: DateOverride = {
      ...override,
      updatedAt: new Date().toISOString(),
    };
    const idx = db.dateOverrides.findIndex(
      (entry) =>
        entry.partnerId === updated.partnerId && entry.date === updated.date,
    );
    if (idx >= 0) {
      db.dateOverrides[idx] = updated;
    } else {
      db.dateOverrides.push(updated);
    }
    writeDbSync(fs, db);
    return updated;
  },

  async deleteDateOverride(partnerId: string, date: string): Promise<void> {
    const fs = await getServerFs();
    const db = readDbSync(fs);
    db.dateOverrides = db.dateOverrides.filter(
      (entry) => !(entry.partnerId === partnerId && entry.date === date),
    );
    writeDbSync(fs, db);
  },

  async listBookingsByDateRange(
    partnerId: string,
    fromDate: string,
    toDate: string,
  ): Promise<BookingRecord[]> {
    const fs = await getServerFs();
    const db = readDbSync(fs);
    return db.bookings
      .filter(
        (booking) =>
          booking.partnerId === partnerId &&
          booking.date >= fromDate &&
          booking.date <= toDate,
      )
      .sort((a, b) => {
        const byDate = a.date.localeCompare(b.date);
        return byDate !== 0 ? byDate : a.startTime.localeCompare(b.startTime);
      });
  },

  async createBookingAtomic(input: CreateBookingInput): Promise<BookingRecord> {
    const parsed = createBookingInputSchema.safeParse(input);
    if (!parsed.success) {
      throw new RepositoryError(
        "INVALID_INPUT",
        parsed.error.issues[0]?.message ?? "invalidInput",
      );
    }
    const valid = parsed.data;

    // Await FS module handle once, then execute read -> validate -> write synchronously
    // with zero interleaving await points to guarantee atomic double-booking prevention.
    const fs = await getServerFs();
    const db = readDbSync(fs);
    const partner = valid.partnerId
      ? db.partners.find((p) => p.id === valid.partnerId)
      : db.partners.find((p) => p.slug.toLowerCase() === valid.slug.toLowerCase());

    if (!partner) {
      throw new RepositoryError("PARTNER_NOT_FOUND");
    }

    const service = db.services.find(
      (s) => s.partnerId === partner.id && s.id === valid.serviceId && s.active,
    );
    if (!service) {
      throw new RepositoryError("SERVICE_NOT_FOUND");
    }

    const availability = getEffectiveBlocksForDate(db, partner.id, valid.date);
    if (availability.closed) {
      throw new RepositoryError("DAY_OFF");
    }

    const startMin = timeToMinutes(valid.startTime);
    const endMin = startMin + service.durationMinutes;
    const occupiedEndMin = endMin + service.bufferMinutes;

    const fitsInBlock = availability.blocks.some(
      (block) =>
        startMin >= timeToMinutes(block.start) &&
        endMin <= timeToMinutes(block.end),
    );
    if (!fitsInBlock) {
      throw new RepositoryError("SLOT_CONFLICT");
    }

    const sameDayConfirmed = db.bookings.filter(
      (b) =>
        b.partnerId === partner.id &&
        b.date === valid.date &&
        b.status === "confirmed",
    );

    const hasCollision = sameDayConfirmed.some((existing) => {
      const existingService = db.services.find((s) => s.id === existing.serviceId);
      const existingBuffer =
        existing.bufferMinutesSnapshot ?? existingService?.bufferMinutes ?? 0;
      const existingStart = timeToMinutes(existing.startTime);
      const existingOccupiedEnd = timeToMinutes(existing.endTime) + existingBuffer;

      return startMin < existingOccupiedEnd && occupiedEndMin > existingStart;
    });

    if (hasCollision) {
      throw new RepositoryError("SLOT_CONFLICT");
    }

    const nowIso = new Date().toISOString();
    const id = `bkg-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const record: BookingRecord = {
      id,
      partnerId: partner.id,
      slug: partner.slug,
      serviceId: service.id,
      serviceNameSnapshot: service.name,
      durationMinutesSnapshot: service.durationMinutes,
      bufferMinutesSnapshot: service.bufferMinutes,
      priceAmountSnapshot: service.priceAmount,
      currencySnapshot: service.currency,
      date: valid.date,
      startTime: valid.startTime,
      endTime: minutesToTime(endMin),
      timezone: partner.timezone,
      clientName: valid.clientName,
      clientEmail: valid.clientEmail,
      ...(valid.clientNotes ? { clientNotes: valid.clientNotes } : {}),
      source: valid.source ?? "manual",
      status: "confirmed",
      referenceCode: generateReferenceCode(
        new Set(db.bookings.map((existing) => existing.referenceCode)),
      ),
      createdAt: nowIso,
    };

    db.bookings.push(record);
    writeDbSync(fs, db);
    return record;
  },

  async cancelBooking(
    partnerId: string,
    bookingId: string,
    reason?: string,
  ): Promise<BookingRecord> {
    const fs = await getServerFs();
    const db = readDbSync(fs);
    const idx = db.bookings.findIndex(
      (b) => b.partnerId === partnerId && b.id === bookingId,
    );
    if (idx < 0) {
      throw new RepositoryError("BOOKING_NOT_FOUND");
    }
    const existing = db.bookings[idx]!;
    const updated: BookingRecord = {
      ...existing,
      status: "cancelled",
      cancelledAt: new Date().toISOString(),
      ...(reason ? { cancellationReason: reason } : {}),
    };
    db.bookings[idx] = updated;
    writeDbSync(fs, db);
    return updated;
  },
};
