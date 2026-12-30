import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  runTransaction,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Firestore,
} from "firebase/firestore";
import { getFirebaseAuth, getFirebaseDb } from "@/lib/firebase/config";
import { createBookingInputSchema } from "@/lib/validation/schemas";
import type {
  BookingRecord,
  CreateBookingInput,
  DateOverride,
  PartnerProfile,
  ServiceItem,
  TimeBlock,
  WeeklyScheduleRule,
} from "@/types/domain";
import {
  RepositoryError,
  type SchedulingRepository,
} from "@/lib/repositories/types";

interface SlotLockDoc {
  bookingId?: string;
  date: string;
  startTime: string;
  endTime: string;
  bufferMinutes?: number;
  status?: string;
  updatedAt?: string;
}

function slotLockToSanitisedBooking(
  partnerId: string,
  lockId: string,
  lock: SlotLockDoc,
): BookingRecord {
  const startMin = timeToMinutes(lock.startTime);
  const endMin = timeToMinutes(lock.endTime);
  return {
    id: lock.bookingId ?? lockId,
    partnerId,
    slug: "",
    serviceId: "",
    serviceNameSnapshot: "",
    durationMinutesSnapshot: Math.max(0, endMin - startMin),
    bufferMinutesSnapshot: lock.bufferMinutes ?? 0,
    priceAmountSnapshot: 0,
    currencySnapshot: "GBP",
    date: lock.date,
    startTime: lock.startTime,
    endTime: lock.endTime,
    timezone: "Europe/London",
    clientName: "",
    clientEmail: "",
    source: "manual",
    status: "confirmed",
    referenceCode: "",
    createdAt: lock.updatedAt ?? "",
  };
}

function requireDb(): Firestore {
  const db = getFirebaseDb();
  if (!db) {
    throw new RepositoryError(
      "PARTNER_NOT_FOUND",
      "Firebase Firestore is not configured.",
    );
  }
  return db;
}

function pad2(n: number): string {
  return String(n).padStart(2, "0");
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

const REFERENCE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function makeReferenceCode(): string {
  let suffix = "";
  for (let i = 0; i < 5; i += 1) {
    const idx = Math.floor(Math.random() * REFERENCE_ALPHABET.length);
    suffix += REFERENCE_ALPHABET[idx] ?? "A";
  }
  return `BK-${suffix}`;
}

export const firebaseRepository: SchedulingRepository = {
  async getPartnerBySlug(slug: string): Promise<PartnerProfile | null> {
    const db = requireDb();
    const normalised = slug.trim().toLowerCase();
    const slugSnap = await getDoc(doc(db, "slugs", normalised));
    if (!slugSnap.exists()) {
      return null;
    }
    const partnerId = slugSnap.data().partnerId as string | undefined;
    if (!partnerId) {
      return null;
    }
    const partnerSnap = await getDoc(doc(db, "partners", partnerId));
    return partnerSnap.exists() ? (partnerSnap.data() as PartnerProfile) : null;
  },

  async getPartnerByOwnerUid(uid: string): Promise<PartnerProfile | null> {
    const db = requireDb();
    const q = query(collection(db, "partners"), where("ownerUid", "==", uid));
    const snap = await getDocs(q);
    const first = snap.docs[0];
    return first ? (first.data() as PartnerProfile) : null;
  },

  async isSlugAvailable(slug: string, excludePartnerId?: string): Promise<boolean> {
    const db = requireDb();
    const normalised = slug.trim().toLowerCase();
    const slugSnap = await getDoc(doc(db, "slugs", normalised));
    if (!slugSnap.exists()) {
      return true;
    }
    const ownerPartnerId = slugSnap.data().partnerId as string | undefined;
    return Boolean(excludePartnerId && ownerPartnerId === excludePartnerId);
  },

  async upsertPartner(partner: PartnerProfile): Promise<PartnerProfile> {
    const db = requireDb();
    const normalisedSlug = partner.slug.trim().toLowerCase();
    const updated: PartnerProfile = {
      ...partner,
      slug: normalisedSlug,
      updatedAt: new Date().toISOString(),
    };

    await runTransaction(db, async (tx) => {
      const slugRef = doc(db, "slugs", normalisedSlug);
      const slugSnap = await tx.get(slugRef);
      if (slugSnap.exists()) {
        const existingPartnerId = slugSnap.data().partnerId as string | undefined;
        if (existingPartnerId && existingPartnerId !== updated.id) {
          throw new RepositoryError("SLUG_TAKEN");
        }
      }

      const partnerRef = doc(db, "partners", updated.id);
      const currentSnap = await tx.get(partnerRef);
      if (currentSnap.exists()) {
        const prevSlug = (currentSnap.data() as PartnerProfile).slug;
        if (prevSlug && prevSlug !== normalisedSlug) {
          tx.delete(doc(db, "slugs", prevSlug));
        }
      }

      tx.set(partnerRef, updated, { merge: true });
      tx.set(slugRef, { partnerId: updated.id, slug: normalisedSlug });
    });

    return updated;
  },

  async listServices(partnerId: string): Promise<ServiceItem[]> {
    const db = requireDb();
    const snap = await getDocs(collection(db, "partners", partnerId, "services"));
    return snap.docs
      .map((entry) => entry.data() as ServiceItem)
      .sort((a, b) => a.sortOrder - b.sortOrder);
  },

  async saveServices(
    partnerId: string,
    services: ServiceItem[],
  ): Promise<ServiceItem[]> {
    const db = requireDb();
    const servicesCol = collection(db, "partners", partnerId, "services");
    const existingSnap = await getDocs(servicesCol);
    const keepIds = new Set(services.map((s) => s.id));
    const batch = writeBatch(db);

    for (const existing of existingSnap.docs) {
      if (!keepIds.has(existing.id)) {
        batch.delete(existing.ref);
      }
    }

    const normalised = services.map((service, index) => {
      const item: ServiceItem = {
        ...service,
        partnerId,
        sortOrder: index,
      };
      batch.set(doc(servicesCol, item.id), item);
      return item;
    });

    await batch.commit();
    return normalised;
  },

  async getWeeklySchedule(partnerId: string): Promise<WeeklyScheduleRule[]> {
    const db = requireDb();
    const snap = await getDocs(
      collection(db, "partners", partnerId, "weeklySchedule"),
    );
    return snap.docs
      .map((entry) => entry.data() as WeeklyScheduleRule)
      .sort((a, b) => a.dayOfWeek - b.dayOfWeek);
  },

  async saveWeeklySchedule(
    partnerId: string,
    rules: WeeklyScheduleRule[],
  ): Promise<WeeklyScheduleRule[]> {
    const db = requireDb();
    const batch = writeBatch(db);
    const sorted = [...rules].sort((a, b) => a.dayOfWeek - b.dayOfWeek);
    for (const rule of sorted) {
      batch.set(
        doc(db, "partners", partnerId, "weeklySchedule", String(rule.dayOfWeek)),
        rule,
      );
    }
    await batch.commit();
    return sorted;
  },

  async listDateOverrides(
    partnerId: string,
    fromDate: string,
    toDate: string,
  ): Promise<DateOverride[]> {
    const db = requireDb();
    const q = query(
      collection(db, "partners", partnerId, "dateOverrides"),
      where("date", ">=", fromDate),
      where("date", "<=", toDate),
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((entry) => entry.data() as DateOverride)
      .sort((a, b) => a.date.localeCompare(b.date));
  },

  async upsertDateOverride(override: DateOverride): Promise<DateOverride> {
    const db = requireDb();
    const updated: DateOverride = {
      ...override,
      updatedAt: new Date().toISOString(),
    };
    await setDoc(
      doc(db, "partners", updated.partnerId, "dateOverrides", updated.date),
      updated,
    );
    return updated;
  },

  async deleteDateOverride(partnerId: string, date: string): Promise<void> {
    const db = requireDb();
    await deleteDoc(doc(db, "partners", partnerId, "dateOverrides", date));
  },

  async listBookingsByDateRange(
    partnerId: string,
    fromDate: string,
    toDate: string,
  ): Promise<BookingRecord[]> {
    const db = requireDb();
    const currentUser = getFirebaseAuth()?.currentUser ?? null;

    if (!currentUser) {
      // Public SSR and unauthenticated API routes read strictly non-PII slotLocks.
      const locksQuery = query(
        collection(db, "partners", partnerId, "slotLocks"),
        where("date", ">=", fromDate),
        where("date", "<=", toDate),
      );
      const lockSnap = await getDocs(locksQuery);
      return lockSnap.docs
        .map((entry) => ({
          id: entry.id,
          data: entry.data() as SlotLockDoc,
        }))
        .filter((entry) => entry.data.status === "confirmed")
        .map((entry) => slotLockToSanitisedBooking(partnerId, entry.id, entry.data))
        .sort((a, b) => {
          const byDate = a.date.localeCompare(b.date);
          return byDate !== 0 ? byDate : a.startTime.localeCompare(b.startTime);
        });
    }

    const q = query(
      collection(db, "partners", partnerId, "bookings"),
      where("date", ">=", fromDate),
      where("date", "<=", toDate),
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((entry) => entry.data() as BookingRecord)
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
    const db = requireDb();

    let partnerId = valid.partnerId;
    if (!partnerId) {
      const slugSnap = await getDoc(doc(db, "slugs", valid.slug.toLowerCase()));
      if (!slugSnap.exists()) {
        throw new RepositoryError("PARTNER_NOT_FOUND");
      }
      partnerId = slugSnap.data().partnerId as string | undefined;
    }
    if (!partnerId) {
      throw new RepositoryError("PARTNER_NOT_FOUND");
    }

    const resolvedPartnerId = partnerId;
    // Read non-PII slotLocks for same-day overlap check (works unauthenticated and authenticated).
    const dayLocksQuery = query(
      collection(db, "partners", resolvedPartnerId, "slotLocks"),
      where("date", "==", valid.date),
    );
    const existingSnap = await getDocs(dayLocksQuery);
    const existingBookings = existingSnap.docs
      .map((entry) => ({
        id: entry.id,
        data: entry.data() as SlotLockDoc,
      }))
      .filter((entry) => entry.data.status === "confirmed")
      .map((entry) =>
        slotLockToSanitisedBooking(resolvedPartnerId, entry.id, entry.data),
      );

    const slotLockId = `${valid.date}_${valid.startTime.replace(":", "")}`;

    return runTransaction(db, async (tx) => {
      const partnerRef = doc(db, "partners", resolvedPartnerId);
      const serviceRef = doc(db, "partners", resolvedPartnerId, "services", valid.serviceId);
      const overrideRef = doc(db, "partners", resolvedPartnerId, "dateOverrides", valid.date);
      const dow = getDayOfWeekUtc(valid.date);
      const ruleRef = doc(db, "partners", resolvedPartnerId, "weeklySchedule", String(dow));
      const lockRef = doc(db, "partners", resolvedPartnerId, "slotLocks", slotLockId);

      const [partnerSnap, serviceSnap, overrideSnap, ruleSnap, lockSnap] =
        await Promise.all([
          tx.get(partnerRef),
          tx.get(serviceRef),
          tx.get(overrideRef),
          tx.get(ruleRef),
          tx.get(lockRef),
        ]);

      if (!partnerSnap.exists()) {
        throw new RepositoryError("PARTNER_NOT_FOUND");
      }
      const partner = partnerSnap.data() as PartnerProfile;

      if (!serviceSnap.exists()) {
        throw new RepositoryError("SERVICE_NOT_FOUND");
      }
      const service = serviceSnap.data() as ServiceItem;
      if (!service.active) {
        throw new RepositoryError("SERVICE_NOT_FOUND");
      }

      let blocks: TimeBlock[] = [];
      if (overrideSnap.exists()) {
        const ovr = overrideSnap.data() as DateOverride;
        if (ovr.type === "day_off" || ovr.blocks.length === 0) {
          throw new RepositoryError("DAY_OFF");
        }
        blocks = ovr.blocks;
      } else if (ruleSnap.exists()) {
        const rule = ruleSnap.data() as WeeklyScheduleRule;
        if (!rule.enabled || rule.blocks.length === 0) {
          throw new RepositoryError("DAY_OFF");
        }
        blocks = rule.blocks;
      } else {
        throw new RepositoryError("DAY_OFF");
      }

      const startMin = timeToMinutes(valid.startTime);
      const endMin = startMin + service.durationMinutes;
      const occupiedEndMin = endMin + service.bufferMinutes;

      const fitsInBlock = blocks.some(
        (b) => startMin >= timeToMinutes(b.start) && endMin <= timeToMinutes(b.end),
      );
      if (!fitsInBlock) {
        throw new RepositoryError("SLOT_CONFLICT");
      }

      if (lockSnap.exists()) {
        const lockData = lockSnap.data() as { status?: string };
        if (lockData.status === "confirmed") {
          throw new RepositoryError("SLOT_CONFLICT");
        }
      }

      const hasOverlap = existingBookings.some((existing) => {
        const existingStart = timeToMinutes(existing.startTime);
        const existingOccupiedEnd =
          timeToMinutes(existing.endTime) + (existing.bufferMinutesSnapshot ?? 0);
        return startMin < existingOccupiedEnd && occupiedEndMin > existingStart;
      });
      if (hasOverlap) {
        throw new RepositoryError("SLOT_CONFLICT");
      }

      const bookingRef = doc(collection(db, "partners", resolvedPartnerId, "bookings"));
      const record: BookingRecord = {
        id: bookingRef.id,
        partnerId: resolvedPartnerId,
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
        referenceCode: makeReferenceCode(),
        createdAt: new Date().toISOString(),
      };

      tx.set(bookingRef, record);
      tx.set(lockRef, {
        bookingId: record.id,
        date: valid.date,
        startTime: valid.startTime,
        endTime: record.endTime,
        bufferMinutes: service.bufferMinutes,
        status: "confirmed",
        updatedAt: record.createdAt,
      });

      return record;
    });
  },

  async cancelBooking(
    partnerId: string,
    bookingId: string,
    reason?: string,
  ): Promise<BookingRecord> {
    const db = requireDb();
    const bookingRef = doc(db, "partners", partnerId, "bookings", bookingId);
    const snap = await getDoc(bookingRef);
    if (!snap.exists()) {
      throw new RepositoryError("BOOKING_NOT_FOUND");
    }
    const existing = snap.data() as BookingRecord;
    const cancelledAt = new Date().toISOString();

    await updateDoc(bookingRef, {
      status: "cancelled",
      cancelledAt,
      ...(reason ? { cancellationReason: reason } : {}),
    });

    const lockId = `${existing.date}_${existing.startTime.replace(":", "")}`;
    await deleteDoc(doc(db, "partners", partnerId, "slotLocks", lockId)).catch(
      () => undefined,
    );

    return {
      ...existing,
      status: "cancelled",
      cancelledAt,
      ...(reason ? { cancellationReason: reason } : {}),
    };
  },
};
