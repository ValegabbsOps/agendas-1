import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { getRepository, RepositoryError } from "@/lib/repositories";
import {
  addCalendarDays,
  computeAvailableSlots,
  getEffectiveDayRule,
  timeToMinutes,
} from "@/lib/scheduling/engine";
import {
  filterFutureSlotsForDate,
  formatIsoDateInTimezone,
  toOccupiedWindows,
} from "@/lib/scheduling/publicAvailability";
import {
  createBookingInputSchema,
  isoDateSchema,
  slugSchema,
  timeStringSchema,
} from "@/lib/validation/schemas";

export const dynamic = "force-dynamic";

const NO_STORE_HEADERS = {
  "Cache-Control": "no-store, max-age=0",
};

function sanitiseInlineText(value: string): string {
  return value.replace(/[\u0000-\u001F\u007F]/g, "").replace(/\s+/g, " ").trim();
}

function sanitiseMultilineText(value: string): string {
  return value
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .trim();
}

const listServicesToolSchema = z.object({
  tool: z.literal("list_services"),
  args: z.object({
    slug: slugSchema,
  }),
});

const checkAvailabilityToolSchema = z.object({
  tool: z.literal("check_availability"),
  args: z.object({
    slug: slugSchema,
    serviceId: z.string().trim().min(1, { message: "requiredField" }),
    date: isoDateSchema,
  }),
});

const createBookingToolSchema = z.object({
  tool: z.literal("create_booking"),
  args: z.object({
    slug: slugSchema,
    serviceId: z.string().trim().min(1, { message: "requiredField" }),
    date: isoDateSchema,
    startTime: timeStringSchema,
    clientName: z.string().trim().min(2, { message: "nameTooShort" }).max(100),
    clientEmail: z.string().trim().email({ message: "invalidEmail" }),
    clientNotes: z.string().trim().max(300).optional(),
  }),
});

const voiceToolPayloadSchema = z.discriminatedUnion("tool", [
  listServicesToolSchema,
  checkAvailabilityToolSchema,
  createBookingToolSchema,
]);

function pickClosestAlternatives(
  freeSlots: ReadonlyArray<string>,
  requestedStartTime: string,
  limit = 6,
): string[] {
  const target = timeToMinutes(requestedStartTime);
  return [...freeSlots]
    .sort((a, b) => {
      const diffA = Math.abs(timeToMinutes(a) - target);
      const diffB = Math.abs(timeToMinutes(b) - target);
      if (diffA !== diffB) {
        return diffA - diffB;
      }
      return a.localeCompare(b);
    })
    .slice(0, limit)
    .sort((a, b) => a.localeCompare(b));
}

export async function POST(request: NextRequest): Promise<NextResponse> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: "INVALID_INPUT", message: "invalidJson" },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  // Normalise slug casing safely before Zod regex checks.
  if (body && typeof body === "object" && !Array.isArray(body)) {
    const record = body as Record<string, unknown>;
    if (record.args && typeof record.args === "object" && !Array.isArray(record.args)) {
      const args = { ...(record.args as Record<string, unknown>) };
      if (typeof args.slug === "string") {
        args.slug = args.slug.trim().toLowerCase();
      }
      if (typeof args.clientName === "string") {
        args.clientName = sanitiseInlineText(args.clientName);
      }
      if (typeof args.clientEmail === "string") {
        args.clientEmail = sanitiseInlineText(args.clientEmail).toLowerCase();
      }
      if (typeof args.clientNotes === "string") {
        const cleanedNotes = sanitiseMultilineText(args.clientNotes);
        if (cleanedNotes) {
          args.clientNotes = cleanedNotes;
        } else {
          delete args.clientNotes;
        }
      }
      body = { ...record, args };
    }
  }

  const parsed = voiceToolPayloadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        error: "INVALID_INPUT",
        message: parsed.error.issues[0]?.message ?? "invalidInput",
      },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  const repo = getRepository();
  const payload = parsed.data;
  const partner = await repo.getPartnerBySlug(payload.args.slug);

  if (!partner) {
    return NextResponse.json(
      { ok: false, tool: payload.tool, error: "PARTNER_NOT_FOUND" },
      { status: 404, headers: NO_STORE_HEADERS },
    );
  }

  if (payload.tool === "list_services") {
    const services = await repo.listServices(partner.id);
    const activeServices = services
      .filter((item) => item.active)
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map((item) => ({
        id: item.id,
        name: item.name,
        description: item.description,
        durationMinutes: item.durationMinutes,
        priceAmount: item.priceAmount,
        currency: item.currency,
      }));

    return NextResponse.json(
      {
        ok: true,
        tool: "list_services" as const,
        services: activeServices,
      },
      { status: 200, headers: NO_STORE_HEADERS },
    );
  }

  if (payload.tool === "check_availability") {
    const [services, weeklySchedule, dateOverrides, rawBookings] =
      await Promise.all([
        repo.listServices(partner.id),
        repo.getWeeklySchedule(partner.id),
        repo.listDateOverrides(partner.id, payload.args.date, payload.args.date),
        repo.listBookingsByDateRange(
          partner.id,
          payload.args.date,
          payload.args.date,
        ),
      ]);

    const service = services.find(
      (item) => item.id === payload.args.serviceId && item.active,
    );
    if (!service) {
      return NextResponse.json(
        {
          ok: false,
          tool: "check_availability" as const,
          error: "SERVICE_NOT_FOUND",
        },
        { status: 404, headers: NO_STORE_HEADERS },
      );
    }

    // Strip all client PII before running slot availability logic.
    const occupiedWindows = toOccupiedWindows(rawBookings);
    const effective = getEffectiveDayRule(
      payload.args.date,
      weeklySchedule,
      dateOverrides,
    );
    const isDayOff = effective.isDayOff || effective.blocks.length === 0;
    const rawSlots = isDayOff
      ? []
      : computeAvailableSlots(
          payload.args.date,
          service,
          weeklySchedule,
          dateOverrides,
          occupiedWindows,
        );
    const availableSlots = filterFutureSlotsForDate(
      payload.args.date,
      rawSlots,
      partner.timezone,
    );

    return NextResponse.json(
      {
        ok: true,
        tool: "check_availability" as const,
        date: payload.args.date,
        timezone: partner.timezone,
        isDayOff,
        availableSlots,
      },
      { status: 200, headers: NO_STORE_HEADERS },
    );
  }

  // create_booking
  const bookingValidation = createBookingInputSchema.safeParse({
    partnerId: partner.id,
    slug: partner.slug,
    serviceId: payload.args.serviceId,
    date: payload.args.date,
    startTime: payload.args.startTime,
    clientName: payload.args.clientName,
    clientEmail: payload.args.clientEmail,
    ...(payload.args.clientNotes
      ? { clientNotes: payload.args.clientNotes }
      : {}),
    source: "voice" as const,
  });

  if (!bookingValidation.success) {
    return NextResponse.json(
      {
        ok: false,
        tool: "create_booking" as const,
        error: "INVALID_INPUT",
        message: bookingValidation.error.issues[0]?.message ?? "invalidInput",
      },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  const todayInTz = formatIsoDateInTimezone(new Date(), partner.timezone);
  const maxBookableDate = addCalendarDays(todayInTz, 60);
  if (
    bookingValidation.data.date < todayInTz ||
    bookingValidation.data.date > maxBookableDate
  ) {
    return NextResponse.json(
      {
        ok: false,
        tool: "create_booking" as const,
        error: "INVALID_INPUT",
        message: "invalidDateFormat",
      },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  try {
    const booking = await repo.createBookingAtomic({
      ...bookingValidation.data,
      partnerId: partner.id,
      slug: partner.slug,
      source: "voice",
    });

    return NextResponse.json(
      {
        ok: true,
        tool: "create_booking" as const,
        booking,
      },
      { status: 200, headers: NO_STORE_HEADERS },
    );
  } catch (error) {
    if (error instanceof RepositoryError) {
      if (error.code === "SLOT_CONFLICT") {
        const [services, weeklySchedule, dateOverrides, rawBookings] =
          await Promise.all([
            repo.listServices(partner.id),
            repo.getWeeklySchedule(partner.id),
            repo.listDateOverrides(
              partner.id,
              bookingValidation.data.date,
              bookingValidation.data.date,
            ),
            repo.listBookingsByDateRange(
              partner.id,
              bookingValidation.data.date,
              bookingValidation.data.date,
            ),
          ]);
        const service = services.find(
          (item) => item.id === bookingValidation.data.serviceId && item.active,
        );
        const occupiedWindows = toOccupiedWindows(rawBookings);
        const freeSlots = service
          ? filterFutureSlotsForDate(
              bookingValidation.data.date,
              computeAvailableSlots(
                bookingValidation.data.date,
                service,
                weeklySchedule,
                dateOverrides,
                occupiedWindows,
              ),
              partner.timezone,
            )
          : [];
        const suggestedSlots = pickClosestAlternatives(
          freeSlots,
          bookingValidation.data.startTime,
        );

        return NextResponse.json(
          {
            ok: false,
            tool: "create_booking" as const,
            error: "SLOT_CONFLICT",
            suggestedSlots,
          },
          { status: 409, headers: NO_STORE_HEADERS },
        );
      }

      if (error.code === "DAY_OFF") {
        return NextResponse.json(
          {
            ok: false,
            tool: "create_booking" as const,
            error: "DAY_OFF",
            suggestedSlots: [],
          },
          { status: 409, headers: NO_STORE_HEADERS },
        );
      }

      if (
        error.code === "PARTNER_NOT_FOUND" ||
        error.code === "SERVICE_NOT_FOUND"
      ) {
        return NextResponse.json(
          {
            ok: false,
            tool: "create_booking" as const,
            error: error.code,
          },
          { status: 404, headers: NO_STORE_HEADERS },
        );
      }

      return NextResponse.json(
        {
          ok: false,
          tool: "create_booking" as const,
          error: error.code,
          message: error.message,
        },
        { status: 400, headers: NO_STORE_HEADERS },
      );
    }

    return NextResponse.json(
      {
        ok: false,
        tool: "create_booking" as const,
        error: "INTERNAL_ERROR",
      },
      { status: 500, headers: NO_STORE_HEADERS },
    );
  }
}
