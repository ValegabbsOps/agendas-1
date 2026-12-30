"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import {
  AlertCircle,
  Calendar,
  Copy,
  ExternalLink,
  LogOut,
  Mic,
  Palette,
  RefreshCw,
  SlidersHorizontal,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useTheme } from "next-themes";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { BrandVoiceSettingsPanel } from "@/components/dashboard/BrandVoiceSettingsPanel";
import { DayDetailsDrawer } from "@/components/dashboard/DayDetailsDrawer";
import {
  HeatmapCalendar,
  type CalendarViewMode,
} from "@/components/dashboard/HeatmapCalendar";
import { ServicesSchedulePanel } from "@/components/dashboard/ServicesSchedulePanel";
import { AnimatedCheckIcon } from "@/components/icons/AnimatedIcons";
import { AnimatedTabs } from "@/components/motion/AnimatedTabs";
import { PartnerBrandHeader } from "@/components/shared/PartnerBrandHeader";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/lib/auth/AuthContext";
import { useLocale } from "@/lib/i18n/LocaleContext";
import { EASE_SUBTLE } from "@/lib/motion";
import { formatTemplate } from "@/lib/onboarding/helpers";
import { getRepository } from "@/lib/repositories";
import {
  addCalendarDays,
  buildMonthGridDates,
  buildWeekDates,
  computeDayOccupancy,
  formatIsoDateLocal,
} from "@/lib/scheduling/engine";
import {
  buildPartnerStyleObject,
  type ThemeMode,
} from "@/lib/theme";
import type {
  BookingRecord,
  DateOverride,
  ServiceItem,
  WeeklyScheduleRule,
} from "@/types/domain";

type DashboardTab = "schedule" | "services" | "brand";

const emptySubscribe = () => () => {};

function getTodayIsoLocal(): string {
  return formatIsoDateLocal(new Date());
}

export function DashboardView() {
  const router = useRouter();
  const { partner, authMode, signOut, refreshPartner } = useAuth();
  const { t } = useLocale();
  const { resolvedTheme } = useTheme();
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );

  const activeMode: ThemeMode =
    mounted && resolvedTheme === "dark" ? "dark" : "light";

  const todayStr = useMemo(() => getTodayIsoLocal(), []);
  const [activeTab, setActiveTab] = useState<DashboardTab>("schedule");
  const [viewMode, setViewMode] = useState<CalendarViewMode>("month");
  const [anchorDate, setAnchorDate] = useState<string>(todayStr);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const [services, setServices] = useState<ServiceItem[]>([]);
  const [weeklySchedule, setWeeklySchedule] = useState<WeeklyScheduleRule[]>([]);
  const [dateOverrides, setDateOverrides] = useState<DateOverride[]>([]);
  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [loadedKey, setLoadedKey] = useState<string | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [manualReloadToken, setManualReloadToken] = useState(0);

  const [previewBrandColor, setPreviewBrandColor] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);
  const copyTimerRef = useRef<number | null>(null);
  const requestSeqRef = useRef(0);

  const visiblePeriodDates = useMemo(() => {
    if (viewMode === "month") {
      return buildMonthGridDates(anchorDate)
        .filter((cell) => cell.inCurrentMonth)
        .map((cell) => cell.date);
    }
    return buildWeekDates(anchorDate);
  }, [viewMode, anchorDate]);

  const fetchRange = useMemo(() => {
    const gridDates =
      viewMode === "month"
        ? buildMonthGridDates(anchorDate).map((cell) => cell.date)
        : buildWeekDates(anchorDate);
    const rangeStart = gridDates[0] ?? anchorDate;
    const rangeEnd = gridDates[gridDates.length - 1] ?? anchorDate;
    const paddedStart = addCalendarDays(rangeStart, -7);
    const paddedEnd = addCalendarDays(rangeEnd, 7);

    // Ensure today is always included so the "Today" KPI stays accurate across navigation.
    const fromDate = todayStr < paddedStart ? todayStr : paddedStart;
    const toDate = todayStr > paddedEnd ? todayStr : paddedEnd;
    return { fromDate, toDate };
  }, [viewMode, anchorDate, todayStr]);

  const activeFetchKey = partner
    ? `${partner.id}|${fetchRange.fromDate}|${fetchRange.toDate}|${manualReloadToken}`
    : null;
  const loadingData = Boolean(activeFetchKey) && loadedKey !== activeFetchKey;

  const fetchSnapshot = useCallback(
    async (
      partnerId: string,
      fromDate: string,
      toDate: string,
      key: string,
    ) => {
      const reqId = requestSeqRef.current + 1;
      requestSeqRef.current = reqId;

      try {
        const repo = getRepository();
        const [nextServices, nextSchedule, nextOverrides, nextBookings] =
          await Promise.all([
            repo.listServices(partnerId),
            repo.getWeeklySchedule(partnerId),
            repo.listDateOverrides(partnerId, fromDate, toDate),
            repo.listBookingsByDateRange(partnerId, fromDate, toDate),
          ]);

        if (requestSeqRef.current !== reqId) return;
        setServices(nextServices);
        setWeeklySchedule(nextSchedule);
        setDateOverrides(nextOverrides);
        setBookings(nextBookings);
        setLoadError(false);
        setLoadedKey(key);
      } catch {
        if (requestSeqRef.current !== reqId) return;
        setLoadError(true);
        setLoadedKey(key);
      }
    },
    [],
  );

  const loadDashboardData = useCallback(async () => {
    if (!partner) return;
    const key = `${partner.id}|${fetchRange.fromDate}|${fetchRange.toDate}|${manualReloadToken}`;
    await fetchSnapshot(partner.id, fetchRange.fromDate, fetchRange.toDate, key);
  }, [partner, fetchRange.fromDate, fetchRange.toDate, manualReloadToken, fetchSnapshot]);

  useEffect(() => {
    if (!partner || !activeFetchKey) return;
    let active = true;
    const partnerId = partner.id;
    const { fromDate, toDate } = fetchRange;
    const reqId = requestSeqRef.current + 1;
    requestSeqRef.current = reqId;

    const repo = getRepository();
    void Promise.all([
      repo.listServices(partnerId),
      repo.getWeeklySchedule(partnerId),
      repo.listDateOverrides(partnerId, fromDate, toDate),
      repo.listBookingsByDateRange(partnerId, fromDate, toDate),
    ])
      .then(([nextServices, nextSchedule, nextOverrides, nextBookings]) => {
        if (!active || requestSeqRef.current !== reqId) return;
        setServices(nextServices);
        setWeeklySchedule(nextSchedule);
        setDateOverrides(nextOverrides);
        setBookings(nextBookings);
        setLoadError(false);
        setLoadedKey(activeFetchKey);
      })
      .catch(() => {
        if (!active || requestSeqRef.current !== reqId) return;
        setLoadError(true);
        setLoadedKey(activeFetchKey);
      });

    return () => {
      active = false;
    };
  }, [partner, activeFetchKey, fetchRange]);

  const handleRetryLoad = useCallback(() => {
    setManualReloadToken((prev) => prev + 1);
  }, []);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const effectiveBrandColor =
    previewBrandColor ?? partner?.brandColor ?? "#0F766E";

  const partnerStyle = useMemo(
    () => buildPartnerStyleObject(effectiveBrandColor, activeMode),
    [effectiveBrandColor, activeMode],
  );

  const kpis = useMemo(() => {
    let todayConfirmed = 0;
    let periodConfirmed = 0;
    let voiceCount = 0;
    let manualCount = 0;
    let partnerCount = 0;

    const periodSet = new Set(visiblePeriodDates);

    for (const booking of bookings) {
      if (booking.status !== "confirmed") continue;
      if (booking.date === todayStr) {
        todayConfirmed += 1;
      }
      if (periodSet.has(booking.date)) {
        periodConfirmed += 1;
        if (booking.source === "voice") {
          voiceCount += 1;
        } else if (booking.source === "partner") {
          partnerCount += 1;
        } else {
          manualCount += 1;
        }
      }
    }

    let workingDays = 0;
    let occupancySum = 0;

    for (const dateStr of visiblePeriodDates) {
      const occ = computeDayOccupancy(
        dateStr,
        weeklySchedule,
        dateOverrides,
        bookings,
      );
      if (!occ.isDayOff && occ.effectiveBlocks.length > 0) {
        workingDays += 1;
        occupancySum += occ.occupancyPercent;
      }
    }

    const avgOccupancy =
      workingDays > 0 ? Math.round(occupancySum / workingDays) : 0;

    return {
      todayConfirmed,
      periodConfirmed,
      avgOccupancy,
      workingDays,
      voiceCount,
      manualCount,
      partnerCount,
    };
  }, [bookings, visiblePeriodDates, todayStr, weeklySchedule, dateOverrides]);

  async function handleCopyPublicLink() {
    if (!partner) return;
    const publicPath = `/${partner.slug}`;
    const fullUrl =
      typeof window !== "undefined"
        ? `${window.location.origin}${publicPath}`
        : publicPath;

    try {
      await navigator.clipboard.writeText(fullUrl);
      setCopiedLink(true);
      toast.success(t.common.linkCopied, {
        icon: <AnimatedCheckIcon size={16} active />,
      });
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => {
        setCopiedLink(false);
      }, 2200);
    } catch {
      toast.error(t.errors.generic);
    }
  }

  async function handleSignOut() {
    await signOut();
    toast(t.auth.signedOutToast);
    router.replace("/login");
  }

  function handleSelectDate(dateStr: string) {
    setSelectedDate(dateStr);
    setDrawerOpen(true);
  }

  if (!partner) {
    return null;
  }

  const copySlugLabel = formatTemplate(t.dashboard.copySlugTemplate, {
    slug: partner.slug,
  });

  const dashboardTabs = [
    {
      value: "schedule" as const,
      label: t.dashboard.tabSchedule,
      icon: <Calendar className="h-3.5 w-3.5" aria-hidden="true" />,
    },
    {
      value: "services" as const,
      label: t.dashboard.tabServices,
      icon: <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />,
    },
    {
      value: "brand" as const,
      label: t.dashboard.tabBrand,
      icon: <Palette className="h-3.5 w-3.5" aria-hidden="true" />,
    },
  ];

  const desktopHeaderActions = (
    <div className="hidden items-center gap-1.5 md:flex">
      <button
        type="button"
        onClick={handleCopyPublicLink}
        className="inline-flex h-9 items-center gap-1.5 rounded-full border border-border bg-card px-3 text-xs font-medium text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-ring)]"
      >
        {copiedLink ? (
          <AnimatedCheckIcon size={14} active />
        ) : (
          <Copy className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
        )}
        <span className="max-w-[160px] truncate font-mono">{copySlugLabel}</span>
      </button>

      <a
        href={`/${partner.slug}`}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={t.dashboard.openPublicPage}
        title={t.dashboard.openPublicPage}
        className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-border bg-card text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-ring)]"
      >
        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
      </a>

      <button
        type="button"
        onClick={handleSignOut}
        aria-label={t.nav.signOut}
        title={t.nav.signOut}
        className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-border bg-card text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-ring)]"
      >
        <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
    </div>
  );

  return (
    <div
      style={partnerStyle}
      className="flex min-h-screen flex-col bg-background text-foreground"
    >
      <PartnerBrandHeader
        brandName={partner.businessName}
        logoUrl={partner.logoUrl}
        homeHref="/dashboard"
        showBrandMarkWithLogo
        actions={desktopHeaderActions}
      />

      {/* Mobile compact quick actions strip */}
      <div className="border-b border-border/80 bg-background md:hidden">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-2 px-4 py-2">
          <div className="flex min-w-0 items-center gap-1.5">
            <button
              type="button"
              onClick={handleCopyPublicLink}
              className="inline-flex h-8 min-w-0 items-center gap-1.5 rounded-full border border-border bg-card px-3 text-xs font-medium text-foreground"
            >
              {copiedLink ? (
                <AnimatedCheckIcon size={13} active />
              ) : (
                <Copy
                  className="h-3.5 w-3.5 shrink-0 text-muted-foreground"
                  aria-hidden="true"
                />
              )}
              <span className="truncate font-mono">{copySlugLabel}</span>
            </button>

            <a
              href={`/${partner.slug}`}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={t.dashboard.openPublicPage}
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-border bg-card text-muted-foreground hover:text-foreground"
            >
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </div>

          <button
            type="button"
            onClick={handleSignOut}
            aria-label={t.nav.signOut}
            className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border border-border bg-card px-2.5 text-xs font-medium text-muted-foreground hover:text-foreground"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t.nav.signOut}</span>
          </button>
        </div>
      </div>

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 py-6 sm:gap-8 sm:px-6 sm:py-8">
        {/* Heading + Demo badge + Navigation Tabs */}
        <div className="flex flex-col gap-5 border-b border-border pb-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="truncate text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
                  {t.dashboard.title}
                </h1>
                {authMode === "local-demo" ? (
                  <span className="inline-flex items-center rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium text-muted-foreground">
                    {t.common.dataModeLocalDemo}
                  </span>
                ) : null}
              </div>
              <p className="text-sm text-muted-foreground">
                {t.dashboard.subtitle}
              </p>
            </div>

            {authMode === "local-demo" ? (
              <p className="max-w-xs text-xs text-muted-foreground sm:text-right">
                {t.dashboard.demoWorkspaceNotice}
              </p>
            ) : null}
          </div>

          <div className="no-scrollbar overflow-x-auto pb-0.5">
            <AnimatedTabs<DashboardTab>
              items={dashboardTabs}
              value={activeTab}
              onValueChange={setActiveTab}
              layoutId="dashboard-primary-tabs"
              ariaLabel={t.dashboard.tabsAria}
              idPrefix="dashboard"
            />
          </div>
        </div>

        {loadError ? (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-destructive/10 px-4 py-3 text-sm text-foreground"
          >
            <div className="flex items-center gap-2">
              <AlertCircle
                className="h-4 w-4 shrink-0 text-destructive"
                aria-hidden="true"
              />
              <span>{t.dashboard.loadError}</span>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleRetryLoad}
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t.dashboard.retryAction}</span>
            </Button>
          </div>
        ) : null}

        <AnimatePresence mode="wait" initial={false}>
          {activeTab === "schedule" ? (
            <motion.div
              key="panel-schedule"
              id="dashboard-panel-schedule"
              role="tabpanel"
              aria-labelledby="dashboard-tab-schedule"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.2, ease: EASE_SUBTLE }}
              className="space-y-8"
            >
              {/* 4 Compact Operational KPIs — 2x2 mobile / 4-col desktop */}
              <section aria-label={t.dashboard.bookingsCountLabel}>
                <div className="grid grid-cols-2 gap-x-4 gap-y-5 border-b border-border pb-6 lg:grid-cols-4 lg:gap-x-6">
                  <div className="space-y-1">
                    <p className="text-xs font-medium text-muted-foreground">
                      {t.dashboard.kpiTodayTitle}
                    </p>
                    {loadingData && bookings.length === 0 ? (
                      <Skeleton className="h-8 w-14" />
                    ) : (
                      <p className="font-mono text-2xl font-semibold tracking-tight tabular-nums text-foreground sm:text-3xl">
                        {kpis.todayConfirmed}
                      </p>
                    )}
                    <p className="text-xs text-muted-foreground">
                      {t.dashboard.kpiTodayHint}
                    </p>
                  </div>

                  <div className="space-y-1">
                    <p className="text-xs font-medium text-muted-foreground">
                      {viewMode === "month"
                        ? t.dashboard.kpiPeriodMonthTitle
                        : t.dashboard.kpiPeriodWeekTitle}
                    </p>
                    {loadingData && bookings.length === 0 ? (
                      <Skeleton className="h-8 w-14" />
                    ) : (
                      <p className="font-mono text-2xl font-semibold tracking-tight tabular-nums text-foreground sm:text-3xl">
                        {kpis.periodConfirmed}
                      </p>
                    )}
                    <p className="text-xs text-muted-foreground">
                      {t.dashboard.kpiPeriodHint}
                    </p>
                  </div>

                  <div className="space-y-1">
                    <p className="text-xs font-medium text-muted-foreground">
                      {t.dashboard.kpiOccupancyTitle}
                    </p>
                    {loadingData && weeklySchedule.length === 0 ? (
                      <Skeleton className="h-8 w-16" />
                    ) : (
                      <p className="font-mono text-2xl font-semibold tracking-tight tabular-nums text-foreground sm:text-3xl">
                        {kpis.avgOccupancy}%
                      </p>
                    )}
                    <p className="text-xs tabular-nums text-muted-foreground">
                      {formatTemplate(t.dashboard.kpiActiveDaysTemplate, {
                        count: kpis.workingDays,
                      })}
                    </p>
                  </div>

                  <div className="space-y-1">
                    <p className="text-xs font-medium text-muted-foreground">
                      {t.dashboard.kpiChannelTitle}
                    </p>
                    {loadingData && bookings.length === 0 ? (
                      <Skeleton className="h-8 w-24" />
                    ) : (
                      <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5 pt-0.5">
                        <span className="inline-flex items-center gap-1 font-mono text-lg font-semibold tabular-nums text-foreground sm:text-xl">
                          <Mic
                            className="h-4 w-4 text-[var(--brand-primary)]"
                            aria-hidden="true"
                          />
                          {kpis.voiceCount}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {t.dashboard.kpiVoiceLabel}
                        </span>
                      </div>
                    )}
                    <p className="font-mono text-xs tabular-nums text-muted-foreground">
                      {t.dashboard.kpiManualLabel}: {kpis.manualCount} ·{" "}
                      {t.dashboard.kpiPartnerLabel}: {kpis.partnerCount}
                    </p>
                  </div>
                </div>
              </section>

              {/* 5-Level Oklab Heatmap Calendar */}
              <HeatmapCalendar
                viewMode={viewMode}
                onViewModeChange={setViewMode}
                anchorDate={anchorDate}
                onAnchorDateChange={setAnchorDate}
                todayStr={todayStr}
                weeklySchedule={weeklySchedule}
                dateOverrides={dateOverrides}
                bookings={bookings}
                selectedDate={drawerOpen ? selectedDate : null}
                onSelectDate={handleSelectDate}
                onCopyLink={() => void handleCopyPublicLink()}
                loading={loadingData}
              />
            </motion.div>
          ) : activeTab === "services" ? (
            <motion.div
              key="panel-services"
              id="dashboard-panel-services"
              role="tabpanel"
              aria-labelledby="dashboard-tab-services"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.2, ease: EASE_SUBTLE }}
            >
              <ServicesSchedulePanel
                partner={partner}
                services={services}
                weeklySchedule={weeklySchedule}
                onDataChanged={loadDashboardData}
              />
            </motion.div>
          ) : (
            <motion.div
              key="panel-brand"
              id="dashboard-panel-brand"
              role="tabpanel"
              aria-labelledby="dashboard-tab-brand"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.2, ease: EASE_SUBTLE }}
            >
              <BrandVoiceSettingsPanel
                partner={partner}
                activeMode={activeMode}
                onBrandColorPreview={setPreviewBrandColor}
                onSaved={async () => {
                  await refreshPartner();
                  await loadDashboardData();
                }}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      <DayDetailsDrawer
        open={drawerOpen}
        onOpenChange={setDrawerOpen}
        dateStr={selectedDate}
        partner={partner}
        partnerStyle={partnerStyle}
        services={services}
        weeklySchedule={weeklySchedule}
        dateOverrides={dateOverrides}
        bookings={bookings}
        onDataChanged={loadDashboardData}
      />
    </div>
  );
}
