import type { Metadata } from "next";
import { PartnerNotFound } from "@/components/booking/PartnerNotFound";
import { PublicBookingExperience } from "@/components/booking/PublicBookingExperience";
import { getDataMode, getRepository } from "@/lib/repositories";
import { addCalendarDays } from "@/lib/scheduling/engine";
import {
  formatIsoDateInTimezone,
  toOccupiedWindows,
} from "@/lib/scheduling/publicAvailability";
import { slugSchema } from "@/lib/validation/schemas";

export const dynamic = "force-dynamic";

interface PublicBookingPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({
  params,
}: PublicBookingPageProps): Promise<Metadata> {
  const { slug: rawSlug } = await params;
  const normalised = rawSlug.trim().toLowerCase();
  const parsed = slugSchema.safeParse(normalised);
  if (!parsed.success) {
    return {
      title: "Studio not found — Agenda Studio",
    };
  }

  try {
    const partner = await getRepository().getPartnerBySlug(parsed.data);
    if (!partner) {
      return {
        title: "Studio not found — Agenda Studio",
      };
    }
    return {
      title: `${partner.businessName} — Book online`,
      description:
        partner.description ||
        `Book an appointment with ${partner.businessName}. Zero account required.`,
    };
  } catch {
    return {
      title: "Book online — Agenda Studio",
    };
  }
}

export default async function PublicBookingPage({
  params,
}: PublicBookingPageProps) {
  const { slug: rawSlug } = await params;
  const normalisedSlug = rawSlug.trim().toLowerCase();
  const dataMode = getDataMode();

  const parsedSlug = slugSchema.safeParse(normalisedSlug);
  if (!parsedSlug.success) {
    return <PartnerNotFound slug={normalisedSlug} dataMode={dataMode} />;
  }

  let partner = null;
  try {
    partner = await getRepository().getPartnerBySlug(parsedSlug.data);
  } catch {
    return <PartnerNotFound slug={parsedSlug.data} dataMode={dataMode} />;
  }

  if (!partner) {
    return <PartnerNotFound slug={parsedSlug.data} dataMode={dataMode} />;
  }

  const todayStr = formatIsoDateInTimezone(new Date(), partner.timezone);
  const horizonEnd = addCalendarDays(todayStr, 60);
  const repo = getRepository();

  const [rawServices, weeklySchedule, dateOverrides, rawBookings] =
    await Promise.all([
      repo.listServices(partner.id),
      repo.getWeeklySchedule(partner.id),
      repo.listDateOverrides(partner.id, todayStr, horizonEnd),
      repo.listBookingsByDateRange(partner.id, todayStr, horizonEnd),
    ]);

  const activeServices = rawServices
    .filter((item) => item.active)
    .sort((a, b) => a.sortOrder - b.sortOrder);

  // Zero-PII invariant: only occupied time windows reach the client bundle.
  const initialOccupiedWindows = toOccupiedWindows(rawBookings);

  return (
    <PublicBookingExperience
      initialPartner={partner}
      initialServices={activeServices}
      initialWeeklySchedule={weeklySchedule}
      initialDateOverrides={dateOverrides}
      initialOccupiedWindows={initialOccupiedWindows}
      initialTodayStr={todayStr}
      dataMode={dataMode}
    />
  );
}
