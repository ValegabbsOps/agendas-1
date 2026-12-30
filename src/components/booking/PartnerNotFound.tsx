"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Compass } from "lucide-react";
import { BrandSplash } from "@/components/brand/BrandSplash";
import { PublicBookingExperience } from "@/components/booking/PublicBookingExperience";
import { CenteredBrandHero } from "@/components/shared/CenteredBrandHero";
import { LocaleSwitcher } from "@/components/shared/LocaleSwitcher";
import { PoweredByFooter } from "@/components/shared/PoweredByFooter";
import { ThemeToggle } from "@/components/shared/ThemeToggle";
import { Button } from "@/components/ui/button";
import { useLocale } from "@/lib/i18n/LocaleContext";
import { formatTemplate } from "@/lib/onboarding/helpers";
import { getRepository, type DataMode } from "@/lib/repositories";
import { addCalendarDays } from "@/lib/scheduling/engine";
import {
  formatIsoDateInTimezone,
  toOccupiedWindows,
  type OccupiedTimeWindow,
} from "@/lib/scheduling/publicAvailability";
import type {
  DateOverride,
  PartnerProfile,
  ServiceItem,
  WeeklyScheduleRule,
} from "@/types/domain";

interface LocalResolvedStudio {
  partner: PartnerProfile;
  services: ServiceItem[];
  weeklySchedule: WeeklyScheduleRule[];
  dateOverrides: DateOverride[];
  occupiedWindows: OccupiedTimeWindow[];
  todayStr: string;
}

export interface PartnerNotFoundProps {
  slug: string;
  dataMode: DataMode;
}

/**
 * 404 screen for unknown partner slugs using official Placement 3 <CenteredBrandHero />.
 * In local-demo mode, checks browser localStorage first so newly onboarded studios resolve cleanly.
 */
export function PartnerNotFound({ slug, dataMode }: PartnerNotFoundProps) {
  const { t } = useLocale();
  const [status, setStatus] = useState<"checking" | "found" | "missing">(
    dataMode === "local-demo" ? "checking" : "missing",
  );
  const [localStudio, setLocalStudio] = useState<LocalResolvedStudio | null>(
    null,
  );

  useEffect(() => {
    if (dataMode !== "local-demo") {
      return;
    }

    let cancelled = false;
    (async () => {
      try {
        const repo = getRepository();
        const partner = await repo.getPartnerBySlug(slug);
        if (!partner) {
          if (!cancelled) {
            setStatus("missing");
          }
          return;
        }
        const todayStr = formatIsoDateInTimezone(new Date(), partner.timezone);
        const horizonEnd = addCalendarDays(todayStr, 60);
        const [services, weeklySchedule, dateOverrides, rawBookings] =
          await Promise.all([
            repo.listServices(partner.id),
            repo.getWeeklySchedule(partner.id),
            repo.listDateOverrides(partner.id, todayStr, horizonEnd),
            repo.listBookingsByDateRange(partner.id, todayStr, horizonEnd),
          ]);
        if (cancelled) {
          return;
        }
        setLocalStudio({
          partner,
          services: services
            .filter((item) => item.active)
            .sort((a, b) => a.sortOrder - b.sortOrder),
          weeklySchedule,
          dateOverrides,
          occupiedWindows: toOccupiedWindows(rawBookings),
          todayStr,
        });
        setStatus("found");
      } catch {
        if (!cancelled) {
          setStatus("missing");
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [slug, dataMode]);

  if (status === "checking") {
    return <BrandSplash caption={t.booking.loadingStudio} />;
  }

  if (status === "found" && localStudio) {
    return (
      <PublicBookingExperience
        initialPartner={localStudio.partner}
        initialServices={localStudio.services}
        initialWeeklySchedule={localStudio.weeklySchedule}
        initialDateOverrides={localStudio.dateOverrides}
        initialOccupiedWindows={localStudio.occupiedWindows}
        initialTodayStr={localStudio.todayStr}
        dataMode={dataMode}
      />
    );
  }

  return (
    <div className="flex min-h-dvh w-full flex-col bg-background text-foreground">
      <div className="mx-auto flex w-full max-w-4xl items-center justify-end gap-2 px-4 pt-5 sm:px-6">
        <LocaleSwitcher />
        <ThemeToggle />
      </div>

      <main className="mx-auto flex w-full max-w-2xl flex-1 items-center justify-center px-4 py-16 sm:px-6">
        <CenteredBrandHero
          as="h1"
          title={t.booking.notFoundTitle}
          subtitle={formatTemplate(t.booking.notFoundSubtitleTemplate, {
            slug,
          })}
        >
          <Button asChild variant="outline" className="min-h-11 px-5">
            <Link href="/">
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              {t.booking.notFoundBackHome}
            </Link>
          </Button>

          <Button asChild className="min-h-11 px-5">
            <Link href="/mayfair-atelier">
              <Compass className="h-4 w-4" aria-hidden="true" />
              {t.booking.notFoundTryDemo}
            </Link>
          </Button>
        </CenteredBrandHero>
      </main>

      <PoweredByFooter showNoPaymentNote />
    </div>
  );
}
