import type {
  BookingRecord,
  CreateBookingInput,
  DateOverride,
  PartnerProfile,
  ServiceItem,
  WeeklyScheduleRule,
} from "@/types/domain";

export type RepositoryErrorCode =
  | "SLOT_CONFLICT"
  | "DAY_OFF"
  | "SERVICE_NOT_FOUND"
  | "PARTNER_NOT_FOUND"
  | "BOOKING_NOT_FOUND"
  | "SLUG_TAKEN"
  | "INVALID_INPUT";

export class RepositoryError extends Error {
  public readonly code: RepositoryErrorCode;

  constructor(code: RepositoryErrorCode, message?: string) {
    super(message ?? code);
    this.name = "RepositoryError";
    this.code = code;
  }
}

export interface SchedulingRepository {
  getPartnerBySlug(slug: string): Promise<PartnerProfile | null>;
  getPartnerByOwnerUid(uid: string): Promise<PartnerProfile | null>;
  isSlugAvailable(slug: string, excludePartnerId?: string): Promise<boolean>;
  upsertPartner(partner: PartnerProfile): Promise<PartnerProfile>;
  listServices(partnerId: string): Promise<ServiceItem[]>;
  saveServices(partnerId: string, services: ServiceItem[]): Promise<ServiceItem[]>;
  getWeeklySchedule(partnerId: string): Promise<WeeklyScheduleRule[]>;
  saveWeeklySchedule(
    partnerId: string,
    rules: WeeklyScheduleRule[],
  ): Promise<WeeklyScheduleRule[]>;
  listDateOverrides(
    partnerId: string,
    fromDate: string,
    toDate: string,
  ): Promise<DateOverride[]>;
  upsertDateOverride(override: DateOverride): Promise<DateOverride>;
  deleteDateOverride(partnerId: string, date: string): Promise<void>;
  listBookingsByDateRange(
    partnerId: string,
    fromDate: string,
    toDate: string,
  ): Promise<BookingRecord[]>;
  createBookingAtomic(input: CreateBookingInput): Promise<BookingRecord>;
  cancelBooking(
    partnerId: string,
    bookingId: string,
    reason?: string,
  ): Promise<BookingRecord>;
}
