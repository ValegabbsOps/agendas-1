import { NextResponse, type NextRequest } from "next/server";
import { getRepository, RepositoryError } from "@/lib/repositories";
import {
  addCalendarDays,
  computeAvailableSlots,
  getEffectiveDayRule,
} from "@/lib/scheduling/engine";
import {
  filterFutureSlotsForDate,
  formatIsoDateInTimezone,
  toOccupiedWindows,
  toPublicPartnerSummary,
} from "@/lib/scheduling/publicAvailability";
import {
  checkRateLimit,
  getClientIp,
  rateLimitExceededResponse,
} from "@/lib/security/rateLimit";
import {
  sanitizeClientName,
  sanitizeClientNotes,
  sanitizeEmail,
  sanitizeSingleLine,
} from "@/lib/security/sanitize";
import {
  createBookingInputSchema,
  isoDateSchema,
  slugSchema,
} from "@/lib/validation/schemas";

export const dynamic = "force-dynamic";

const NO_STORE_HEADERS = {
  "Cache-Control": "no-store, max-age=0",
};

const PUBLIC_BOOKING_RATE_LIMIT = {
  limit: 20,
  windowMs: 60_000,
};

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> },
): Promise<NextResponse> {
  const { slug: rawSlug } = await context.params;
  const parsedSlug = slugSchema.safeParse(rawSlug.trim().toLowerCase());
  if (!parsedSlug.success) {
    return NextResponse.json(
      { error: "INVALID_INPUT", message: "invalidSlug" },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  const { searchParams } = request.nextUrl;
  const rawDate = searchParams.get("date") ?? "";
  const rawServiceId = (searchParams.get("serviceId") ?? "").trim();

  const parsedDate = isoDateSchema.safeParse(rawDate);
  if (!parsedDate.success || !rawServiceId) {
    return NextResponse.json(
      { error: "INVALID_INPUT", message: "invalidDateFormat" },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  const repo = getRepository();
  const partner = await repo.getPartnerBySlug(parsedSlug.data);
  if (!partner) {
    return NextResponse.json(
      { error: "PARTNER_NOT_FOUND", message: "partnerNotFound" },
      { status: 404, headers: NO_STORE_HEADERS },
    );
  }

  const [services, weeklySchedule, dateOverrides, rawBookings] = await Promise.all([
    repo.listServices(partner.id),
    repo.getWeeklySchedule(partner.id),
    repo.listDateOverrides(partner.id, parsedDate.data, parsedDate.data),
    repo.listBookingsByDateRange(partner.id, parsedDate.data, parsedDate.data),
  ]);

  const service = services.find((item) => item.id === rawServiceId && item.active);
  if (!service) {
    return NextResponse.json(
      { error: "SERVICE_NOT_FOUND", message: "serviceNotFound" },
      { status: 404, headers: NO_STORE_HEADERS },
    );
  }

  // Strip all client PII before running slot availability logic.
  const occupiedWindows = toOccupiedWindows(rawBookings);
  const effective = getEffectiveDayRule(
    parsedDate.data,
    weeklySchedule,
    dateOverrides,
  );

  const isDayOff = effective.isDayOff || effective.blocks.length === 0;
  const rawSlots = isDayOff
    ? []
    : computeAvailableSlots(
        parsedDate.data,
        service,
        weeklySchedule,
        dateOverrides,
        occupiedWindows,
      );

  const availableSlots = filterFutureSlotsForDate(
    parsedDate.data,
    rawSlots,
    partner.timezone,
  );

  return NextResponse.json(
    {
      partnerSummary: toPublicPartnerSummary(partner),
      date: parsedDate.data,
      isDayOff,
      availableSlots,
    },
    { status: 200, headers: NO_STORE_HEADERS },
  );
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> },
): Promise<NextResponse> {
  const { slug: rawSlug } = await context.params;
  const parsedSlug = slugSchema.safeParse(rawSlug.trim().toLowerCase());
  if (!parsedSlug.success) {
    return NextResponse.json(
      { error: "INVALID_INPUT", message: "invalidSlug" },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  const clientIp = getClientIp(request);
  const rateCheck = checkRateLimit({
    key: `public-booking:${clientIp}:${parsedSlug.data}`,
    limit: PUBLIC_BOOKING_RATE_LIMIT.limit,
    windowMs: PUBLIC_BOOKING_RATE_LIMIT.windowMs,
  });
  if (!rateCheck.allowed) {
    return rateLimitExceededResponse(rateCheck.retryAfterSeconds);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "INVALID_INPUT", message: "invalidJson" },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json(
      { error: "INVALID_INPUT", message: "invalidPayload" },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  const rawRecord = body as Record<string, unknown>;
  if (
    typeof rawRecord.slug === "string" &&
    rawRecord.slug.trim().toLowerCase() !== parsedSlug.data
  ) {
    return NextResponse.json(
      { error: "INVALID_INPUT", message: "slugMismatch" },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  const sanitisedNotes =
    typeof rawRecord.clientNotes === "string"
      ? sanitizeClientNotes(rawRecord.clientNotes)
      : undefined;

  const candidate = {
    slug: parsedSlug.data,
    serviceId:
      typeof rawRecord.serviceId === "string"
        ? sanitizeSingleLine(rawRecord.serviceId, 80)
        : "",
    date:
      typeof rawRecord.date === "string"
        ? sanitizeSingleLine(rawRecord.date, 16)
        : "",
    startTime:
      typeof rawRecord.startTime === "string"
        ? sanitizeSingleLine(rawRecord.startTime, 10)
        : "",
    clientName:
      typeof rawRecord.clientName === "string"
        ? sanitizeClientName(rawRecord.clientName)
        : "",
    clientEmail:
      typeof rawRecord.clientEmail === "string"
        ? sanitizeEmail(rawRecord.clientEmail)
        : "",
    ...(sanitisedNotes ? { clientNotes: sanitisedNotes } : {}),
    source: "manual" as const,
  };

  const parsed = createBookingInputSchema.safeParse(candidate);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "INVALID_INPUT",
        message: parsed.error.issues[0]?.message ?? "invalidInput",
        issues: parsed.error.issues.map((issue) => ({
          path: issue.path.join("."),
          message: issue.message,
        })),
      },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  const repo = getRepository();
  const partner = await repo.getPartnerBySlug(parsedSlug.data);
  if (!partner) {
    return NextResponse.json(
      { error: "PARTNER_NOT_FOUND", message: "partnerNotFound" },
      { status: 404, headers: NO_STORE_HEADERS },
    );
  }

  const todayInTz = formatIsoDateInTimezone(new Date(), partner.timezone);
  const maxBookableDate = addCalendarDays(todayInTz, 60);
  if (parsed.data.date < todayInTz || parsed.data.date > maxBookableDate) {
    return NextResponse.json(
      { error: "INVALID_INPUT", message: "invalidDateFormat" },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  try {
    const created = await repo.createBookingAtomic({
      ...parsed.data,
      partnerId: partner.id,
      slug: partner.slug,
      source: "manual",
    });
    return NextResponse.json(created, {
      status: 201,
      headers: NO_STORE_HEADERS,
    });
  } catch (error) {
    if (error instanceof RepositoryError) {
      if (error.code === "SLOT_CONFLICT" || error.code === "DAY_OFF") {
        return NextResponse.json(
          { error: error.code, message: error.message },
          { status: 409, headers: NO_STORE_HEADERS },
        );
      }
      if (
        error.code === "PARTNER_NOT_FOUND" ||
        error.code === "SERVICE_NOT_FOUND"
      ) {
        return NextResponse.json(
          { error: error.code, message: error.message },
          { status: 404, headers: NO_STORE_HEADERS },
        );
      }
      return NextResponse.json(
        { error: error.code, message: error.message },
        { status: 400, headers: NO_STORE_HEADERS },
      );
    }

    return NextResponse.json(
      { error: "INTERNAL_ERROR", message: "generic" },
      { status: 500, headers: NO_STORE_HEADERS },
    );
  }
}
