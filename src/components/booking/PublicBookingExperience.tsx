"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { Calendar, Check, Clock } from "lucide-react";
import { useTheme } from "next-themes";
import { toast } from "sonner";
import { BookingConfirmationCard } from "@/components/booking/BookingConfirmationCard";
import { ClientDetailsStep } from "@/components/booking/ClientDetailsStep";
import { DateTimeSelectionStep } from "@/components/booking/DateTimeSelectionStep";
import { ServiceSelectionStep } from "@/components/booking/ServiceSelectionStep";
import { VoiceBookingSlot } from "@/components/booking/VoiceBookingSlot";
import { AnimatedMicIcon } from "@/components/icons/AnimatedIcons";
import {
  AnimatedTabs,
  type AnimatedTabItem,
} from "@/components/motion/AnimatedTabs";
import { TransitionPanel } from "@/components/motion/TransitionPanel";
import { LocaleSwitcher } from "@/components/shared/LocaleSwitcher";
import { PoweredByFooter } from "@/components/shared/PoweredByFooter";
import { ThemeToggle } from "@/components/shared/ThemeToggle";
import { useLocale } from "@/lib/i18n/LocaleContext";
import { formatTemplate, getInitials } from "@/lib/onboarding/helpers";
import {
  getRepository,
  RepositoryError,
  type DataMode,
} from "@/lib/repositories";
import { syncLocalDemoBooking } from "@/lib/repositories/localMockRepository";
import {
  addCalendarDays,
  minutesToTime,
  timeToMinutes,
} from "@/lib/scheduling/engine";
import {
  formatIsoDateInTimezone,
  groupOccupiedWindowsByDate,
  mergeOccupiedWindows,
  toOccupiedWindows,
  type ClientDetailsDraft,
  type OccupiedTimeWindow,
  type PublicAvailabilityResponse,
} from "@/lib/scheduling/publicAvailability";
import { buildPartnerStyleObject, type ThemeMode } from "@/lib/theme";
import { cn } from "@/lib/utils";
import type { PublicClientDetailsValues } from "@/lib/validation/schemas";
import type {
  BookingRecord,
  DateOverride,
  PartnerProfile,
  ServiceItem,
  WeeklyScheduleRule,
} from "@/types/domain";

type ChannelMode = "manual" | "voice";
type ManualStep = 0 | 1 | 2;

const emptySubscribe = () => () => {};

const EMPTY_CLIENT_DRAFT: ClientDetailsDraft = {
  clientName: "",
  clientEmail: "",
  clientNotes: "",
};

export interface PublicBookingExperienceProps {
  initialPartner: PartnerProfile;
  initialServices: ReadonlyArray<ServiceItem>;
  initialWeeklySchedule: ReadonlyArray<WeeklyScheduleRule>;
  initialDateOverrides: ReadonlyArray<DateOverride>;
  initialOccupiedWindows: ReadonlyArray<OccupiedTimeWindow>;
  initialTodayStr: string;
  dataMode: DataMode;
}

export function PublicBookingExperience({
  initialPartner,
  initialServices,
  initialWeeklySchedule,
  initialDateOverrides,
  initialOccupiedWindows,
  initialTodayStr,
  dataMode,
}: PublicBookingExperienceProps) {
  const { t } = useLocale();
  const { resolvedTheme } = useTheme();
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );
  const activeMode: ThemeMode =
    mounted && resolvedTheme === "dark" ? "dark" : "light";

  const [partner, setPartner] = useState<PartnerProfile>(initialPartner);
  const [services, setServices] = useState<ServiceItem[]>(() =>
    [...initialServices]
      .filter((s) => s.active)
      .sort((a, b) => a.sortOrder - b.sortOrder),
  );
  const [weeklySchedule, setWeeklySchedule] = useState<WeeklyScheduleRule[]>(
    () => [...initialWeeklySchedule],
  );
  const [dateOverrides, setDateOverrides] = useState<DateOverride[]>(() => [
    ...initialDateOverrides,
  ]);
  const [occupiedWindows, setOccupiedWindows] = useState<OccupiedTimeWindow[]>(
    () => [...initialOccupiedWindows],
  );
  const [todayStr, setTodayStr] = useState<string>(initialTodayStr);
  const [logoFailed, setLogoFailed] = useState(false);

  const [channel, setChannel] = useState<ChannelMode>("manual");
  const [step, setStep] = useState<ManualStep>(0);
  const [direction, setDirection] = useState<1 | -1>(1);

  const [selectedServiceId, setSelectedServiceId] = useState<string | null>(
    null,
  );
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [selectedTime, setSelectedTime] = useState<string | null>(null);
  const [clientDraft, setClientDraft] =
    useState<ClientDetailsDraft>(EMPTY_CLIENT_DRAFT);

  const [loadingSlots, setLoadingSlots] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [conflictMessage, setConflictMessage] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [confirmedBooking, setConfirmedBooking] =
    useState<BookingRecord | null>(null);

  const scrollAnchorRef = useRef<HTMLDivElement | null>(null);
  const submitLockRef = useRef(false);

  // In local-demo mode, merge browser localStorage updates (e.g. edits made in /dashboard)
  // while keeping only sanitised occupied windows in component state (zero PII).
  useEffect(() => {
    if (dataMode !== "local-demo") {
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        const repo = getRepository();
        const localPartner = await repo.getPartnerBySlug(initialPartner.slug);
        if (!localPartner || cancelled) {
          return;
        }
        const nextToday = formatIsoDateInTimezone(
          new Date(),
          localPartner.timezone,
        );
        const horizonEnd = addCalendarDays(nextToday, 60);
        const [localServices, localSchedule, localOverrides, localBookings] =
          await Promise.all([
            repo.listServices(localPartner.id),
            repo.getWeeklySchedule(localPartner.id),
            repo.listDateOverrides(localPartner.id, nextToday, horizonEnd),
            repo.listBookingsByDateRange(localPartner.id, nextToday, horizonEnd),
          ]);
        if (cancelled) {
          return;
        }
        setPartner(localPartner);
        setLogoFailed(false);
        setTodayStr(nextToday);
        setServices(
          localServices
            .filter((item) => item.active)
            .sort((a, b) => a.sortOrder - b.sortOrder),
        );
        setWeeklySchedule(localSchedule);
        setDateOverrides(localOverrides);
        setOccupiedWindows((prev) =>
          mergeOccupiedWindows(prev, toOccupiedWindows(localBookings)),
        );
      } catch {
        // Keep server-rendered snapshot if browser storage is unavailable.
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [dataMode, initialPartner.slug]);

  const partnerStyle = useMemo(
    () => buildPartnerStyleObject(partner.brandColor, activeMode),
    [partner.brandColor, activeMode],
  );

  const selectedService = useMemo(
    () => services.find((item) => item.id === selectedServiceId) ?? null,
    [services, selectedServiceId],
  );

  const occupiedSlotsByDate = useMemo(
    () => groupOccupiedWindowsByDate(occupiedWindows),
    [occupiedWindows],
  );

  const categoryLabel = t.categories[partner.category];
  const initials = getInitials(partner.businessName);
  const showLogo = Boolean(partner.logoUrl) && !logoFailed;

  const channelItems: ReadonlyArray<AnimatedTabItem<ChannelMode>> = useMemo(
    () => [
      {
        value: "manual",
        label: t.booking.channelManual,
        icon: <Calendar className="h-3.5 w-3.5" aria-hidden="true" />,
      },
      {
        value: "voice",
        label: t.booking.channelVoice,
        icon: <AnimatedMicIcon size={14} active={channel === "voice"} />,
      },
    ],
    [t, channel],
  );

  const progressSteps: ReadonlyArray<{
    index: ManualStep;
    label: string;
    unlocked: boolean;
  }> = useMemo(
    () => [
      {
        index: 0,
        label: t.booking.stepServiceShort,
        unlocked: true,
      },
      {
        index: 1,
        label: t.booking.stepDateTimeShort,
        unlocked: Boolean(selectedService),
      },
      {
        index: 2,
        label: t.booking.stepDetailsShort,
        unlocked: Boolean(selectedService && selectedDate && selectedTime),
      },
    ],
    [t, selectedService, selectedDate, selectedTime],
  );

  function goToStep(nextStep: ManualStep): void {
    if (nextStep === step) {
      return;
    }
    setDirection(nextStep > step ? 1 : -1);
    setStep(nextStep);
    setSubmitError(null);
    if (nextStep !== 1) {
      setConflictMessage(null);
    }
    scrollAnchorRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "nearest",
    });
  }

  function handleSelectService(serviceId: string): void {
    if (serviceId !== selectedServiceId) {
      setSelectedServiceId(serviceId);
      setSelectedTime(null);
      setConflictMessage(null);
    }
    setDirection(1);
    setStep(1);
    setSubmitError(null);
  }

  function handleSelectDate(date: string): void {
    if (date !== selectedDate) {
      setSelectedDate(date);
      setSelectedTime(null);
      setConflictMessage(null);
    }
  }

  const handleDraftChange = useCallback((nextDraft: ClientDetailsDraft) => {
    setClientDraft((prev) => {
      if (
        prev.clientName === nextDraft.clientName &&
        prev.clientEmail === nextDraft.clientEmail &&
        prev.clientNotes === nextDraft.clientNotes
      ) {
        return prev;
      }
      return nextDraft;
    });
  }, []);

  const refreshAvailabilityAfterConflict = useCallback(
    async (
      dateStr: string,
      serviceItem: ServiceItem,
      conflictStartTime: string,
      code: "SLOT_CONFLICT" | "DAY_OFF",
    ) => {
      setLoadingSlots(true);
      try {
        if (code === "DAY_OFF") {
          setDateOverrides((prev) => {
            const others = prev.filter((entry) => entry.date !== dateStr);
            return [
              ...others,
              {
                id: `ovr-live-${partner.id}-${dateStr}`,
                partnerId: partner.id,
                date: dateStr,
                type: "day_off",
                blocks: [],
                updatedAt: new Date().toISOString(),
              },
            ];
          });
        } else {
          const conflictWindow: OccupiedTimeWindow = {
            date: dateStr,
            startTime: conflictStartTime,
            endTime: minutesToTime(
              timeToMinutes(conflictStartTime) + serviceItem.durationMinutes,
            ),
            bufferMinutesSnapshot: serviceItem.bufferMinutes,
            status: "confirmed",
          };
          setOccupiedWindows((prev) =>
            mergeOccupiedWindows(prev, [conflictWindow]),
          );
        }

        const params = new URLSearchParams({
          date: dateStr,
          serviceId: serviceItem.id,
        });
        const response = await fetch(
          `/api/public/${encodeURIComponent(partner.slug)}/bookings?${params.toString()}`,
          { cache: "no-store" },
        );

        if (response.ok) {
          const data = (await response.json()) as PublicAvailabilityResponse;
          if (data.isDayOff) {
            setDateOverrides((prev) => {
              const others = prev.filter((entry) => entry.date !== dateStr);
              return [
                ...others,
                {
                  id: `ovr-live-${partner.id}-${dateStr}`,
                  partnerId: partner.id,
                  date: dateStr,
                  type: "day_off",
                  blocks: [],
                  updatedAt: new Date().toISOString(),
                },
              ];
            });
          }
        }

        if (dataMode === "local-demo") {
          const repo = getRepository();
          const horizonEnd = addCalendarDays(todayStr, 60);
          const [localOverrides, localBookings] = await Promise.all([
            repo.listDateOverrides(partner.id, todayStr, horizonEnd),
            repo.listBookingsByDateRange(partner.id, todayStr, horizonEnd),
          ]);
          setDateOverrides(localOverrides);
          setOccupiedWindows((prev) =>
            mergeOccupiedWindows(prev, toOccupiedWindows(localBookings)),
          );
        }
      } catch {
        // Optimistic conflict window already blocks the conflicting slot locally.
      } finally {
        setLoadingSlots(false);
      }
    },
    [dataMode, partner.id, partner.slug, todayStr],
  );

  const handleBookingConfirmed = useCallback((record: BookingRecord) => {
    const newWindow: OccupiedTimeWindow = {
      date: record.date,
      startTime: record.startTime,
      endTime: record.endTime,
      bufferMinutesSnapshot: Math.max(0, record.bufferMinutesSnapshot ?? 0),
      status: "confirmed",
    };
    setOccupiedWindows((prev) => mergeOccupiedWindows(prev, [newWindow]));
    setConfirmedBooking(record);
    setConflictMessage(null);
    setSubmitError(null);
    setClientDraft(EMPTY_CLIENT_DRAFT);
  }, []);

  async function handleSubmitDetails(
    values: PublicClientDetailsValues,
  ): Promise<void> {
    if (
      !selectedService ||
      !selectedDate ||
      !selectedTime ||
      submitting ||
      submitLockRef.current
    ) {
      return;
    }
    submitLockRef.current = true;

    const trimmedNotes = values.clientNotes?.trim();
    const payload = {
      slug: partner.slug,
      serviceId: selectedService.id,
      date: selectedDate,
      startTime: selectedTime,
      clientName: values.clientName.trim(),
      clientEmail: values.clientEmail.trim().toLowerCase(),
      ...(trimmedNotes ? { clientNotes: trimmedNotes } : {}),
      source: "manual" as const,
    };

    // Preserve typed details in parent state before attempting submission.
    setClientDraft({
      clientName: payload.clientName,
      clientEmail: payload.clientEmail,
      clientNotes: trimmedNotes ?? "",
    });
    setSubmitting(true);
    setSubmitError(null);

    try {
      const response = await fetch(
        `/api/public/${encodeURIComponent(partner.slug)}/bookings`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        },
      );

      if (response.status === 201) {
        const created = (await response.json()) as BookingRecord;
        if (dataMode === "local-demo") {
          syncLocalDemoBooking(created);
        }
        handleBookingConfirmed(created);
        return;
      }

      const errorBody = (await response.json().catch(() => null)) as {
        error?: string;
        message?: string;
      } | null;

      if (response.status === 409) {
        const code =
          errorBody?.error === "DAY_OFF" ? "DAY_OFF" : "SLOT_CONFLICT";
        const message =
          code === "DAY_OFF"
            ? t.booking.dayOffConflictBody
            : t.booking.conflictBannerBody;
        setConflictMessage(message);
        setSelectedTime(null);
        if (code === "DAY_OFF") {
          setSelectedDate(null);
        }
        toast.warning(t.booking.conflictBannerTitle);
        setDirection(-1);
        setStep(1);
        await refreshAvailabilityAfterConflict(
          selectedDate,
          selectedService,
          selectedTime,
          code,
        );
        return;
      }

      // Support studios newly created strictly inside browser localStorage in local-demo mode.
      if (response.status === 404 && dataMode === "local-demo") {
        try {
          const created = await getRepository().createBookingAtomic({
            ...payload,
            partnerId: partner.id,
          });
          handleBookingConfirmed(created);
          return;
        } catch (localErr) {
          if (
            localErr instanceof RepositoryError &&
            (localErr.code === "SLOT_CONFLICT" || localErr.code === "DAY_OFF")
          ) {
            const message =
              localErr.code === "DAY_OFF"
                ? t.booking.dayOffConflictBody
                : t.booking.conflictBannerBody;
            setConflictMessage(message);
            setSelectedTime(null);
            if (localErr.code === "DAY_OFF") {
              setSelectedDate(null);
            }
            toast.warning(t.booking.conflictBannerTitle);
            setDirection(-1);
            setStep(1);
            await refreshAvailabilityAfterConflict(
              selectedDate,
              selectedService,
              selectedTime,
              localErr.code,
            );
            return;
          }
          setSubmitError(t.errors.serviceNotFound);
          return;
        }
      }

      if (response.status === 404) {
        setSubmitError(
          errorBody?.error === "SERVICE_NOT_FOUND"
            ? t.errors.serviceNotFound
            : t.errors.partnerNotFound,
        );
        return;
      }

      if (response.status === 400) {
        const messageKey = errorBody?.message;
        const translated =
          messageKey && messageKey in t.validation
            ? t.validation[messageKey as keyof typeof t.validation]
            : t.errors.generic;
        setSubmitError(translated);
        return;
      }

      setSubmitError(t.errors.generic);
    } catch {
      setSubmitError(t.errors.networkError);
    } finally {
      submitLockRef.current = false;
      setSubmitting(false);
    }
  }

  function handleBookAnother(): void {
    setConfirmedBooking(null);
    setSelectedServiceId(null);
    setSelectedDate(null);
    setSelectedTime(null);
    setConflictMessage(null);
    setSubmitError(null);
    setDirection(-1);
    setStep(0);
    setChannel("manual");
  }

  const effectiveVoiceEnabled = partner.voiceSettings.enabled;

  return (
    <div
      style={partnerStyle}
      className="flex min-h-dvh w-full flex-col bg-background text-foreground"
    >
      {/* Partner-first header with LocaleSwitcher & ThemeToggle */}
      <header className="w-full border-b border-border/70 bg-background">
        <div className="mx-auto flex w-full max-w-4xl flex-col gap-5 px-4 pb-6 pt-5 sm:px-6 sm:pb-8 sm:pt-6">
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-2">
              {dataMode === "local-demo" ? (
                <span className="inline-flex items-center rounded-full bg-muted px-2.5 py-1 text-xs font-medium text-muted-foreground">
                  {t.common.dataModeLocalDemo}
                </span>
              ) : (
                <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  {categoryLabel}
                </span>
              )}
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <LocaleSwitcher />
              <ThemeToggle />
            </div>
          </div>

          <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:gap-5">
            {showLogo && partner.logoUrl ? (
              <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-card p-2 ring-1 ring-border sm:h-20 sm:w-20">
                {/* eslint-disable-next-line @next/next/no-img-element -- arbitrary tenant logos across multi-tenant domains */}
                <img
                  src={partner.logoUrl}
                  alt={partner.businessName}
                  onError={() => setLogoFailed(true)}
                  className="h-full w-full object-contain"
                />
              </div>
            ) : (
              <div
                aria-hidden="true"
                className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl text-xl font-semibold tracking-tight sm:h-20 sm:w-20 sm:text-2xl"
                style={{
                  backgroundColor: "var(--brand-primary)",
                  color: "var(--brand-primary-foreground)",
                }}
              >
                {initials}
              </div>
            )}

            <div className="min-w-0 flex-1 space-y-1.5">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
                  {partner.businessName}
                </h1>
              </div>

              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-medium text-muted-foreground">
                <span>{categoryLabel}</span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 font-mono">
                  <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  {partner.timezone}
                </span>
              </div>

              {partner.description ? (
                <p className="max-w-2xl pt-0.5 text-sm leading-relaxed text-muted-foreground sm:text-base">
                  {partner.description}
                </p>
              ) : null}
            </div>
          </div>
        </div>
      </header>

      {/* Main Booking Canvas */}
      <main
        ref={scrollAnchorRef}
        className="mx-auto w-full max-w-4xl flex-1 px-4 py-6 sm:px-6 sm:py-10"
      >
        {confirmedBooking ? (
          <BookingConfirmationCard
            booking={confirmedBooking}
            partner={partner}
            onBookAnother={handleBookAnother}
          />
        ) : (
          <div className="space-y-7">
            {/* Channel Switcher (Manual vs Voice AI) */}
            {effectiveVoiceEnabled ? (
              <div className="flex justify-center sm:justify-start">
                <AnimatedTabs<ChannelMode>
                  items={channelItems}
                  value={channel}
                  onValueChange={setChannel}
                  layoutId="public-booking-channel-tabs"
                  ariaLabel={t.booking.channelTabsAria}
                  idPrefix="booking-channel"
                  fullWidth={false}
                  className="max-w-full"
                />
              </div>
            ) : null}

            {channel === "voice" && effectiveVoiceEnabled ? (
              <VoiceBookingSlot
                partner={partner}
                services={services}
                weeklySchedule={weeklySchedule}
                dateOverrides={dateOverrides}
                occupiedSlotsByDate={occupiedSlotsByDate}
                onBookingConfirmed={handleBookingConfirmed}
                onSwitchToManual={() => setChannel("manual")}
              />
            ) : (
              <div className="space-y-7">
                {/* Compact Progress Stepper */}
                <nav aria-label={t.booking.stepsProgressAria} className="space-y-2">
                  <div className="flex items-center justify-between text-xs font-medium text-muted-foreground sm:hidden">
                    <span className="tabular-nums">
                      {formatTemplate(t.booking.stepCounterTemplate, {
                        current: step + 1,
                      })}
                    </span>
                    <span className="text-foreground">
                      {progressSteps[step]?.label}
                    </span>
                  </div>

                  <ol className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-1 sm:gap-3">
                    {progressSteps.map((item, idx) => {
                      const isCurrent = item.index === step;
                      const isCompleted = item.index < step;
                      return (
                        <li
                          key={item.index}
                          className="flex shrink-0 items-center gap-2 sm:gap-3"
                        >
                          <button
                            type="button"
                            disabled={!item.unlocked}
                            aria-current={isCurrent ? "step" : undefined}
                            onClick={() => goToStep(item.index)}
                            className={cn(
                              "inline-flex min-h-9 items-center gap-2 rounded-full px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-ring)] disabled:pointer-events-none disabled:opacity-45 sm:text-sm",
                              isCurrent
                                ? "bg-foreground text-background"
                                : isCompleted
                                  ? "bg-muted text-foreground hover:bg-muted/80"
                                  : "text-muted-foreground",
                            )}
                          >
                            <span className="flex h-5 w-5 items-center justify-center rounded-full text-xs font-semibold tabular-nums">
                              {isCompleted ? (
                                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                              ) : (
                                item.index + 1
                              )}
                            </span>
                            <span>{item.label}</span>
                          </button>
                          {idx < progressSteps.length - 1 ? (
                            <span
                              aria-hidden="true"
                              className="h-px w-4 shrink-0 bg-border sm:w-6"
                            />
                          ) : null}
                        </li>
                      );
                    })}
                  </ol>
                </nav>

                {/* Directional Height-Measured Step Panel */}
                <TransitionPanel
                  activeKey={step}
                  direction={direction}
                  contentClassName="pb-1"
                >
                  {step === 0 ? (
                    <ServiceSelectionStep
                      services={services}
                      selectedServiceId={selectedServiceId}
                      onSelectService={handleSelectService}
                    />
                  ) : step === 1 && selectedService ? (
                    <DateTimeSelectionStep
                      service={selectedService}
                      timezone={partner.timezone}
                      todayStr={todayStr}
                      weeklySchedule={weeklySchedule}
                      dateOverrides={dateOverrides}
                      occupiedWindows={occupiedWindows}
                      selectedDate={selectedDate}
                      selectedTime={selectedTime}
                      loadingSlots={loadingSlots}
                      conflictMessage={conflictMessage}
                      onSelectDate={handleSelectDate}
                      onSelectTime={(time) => {
                        setSelectedTime(time);
                        setConflictMessage(null);
                      }}
                      onBack={() => goToStep(0)}
                      onContinue={() => goToStep(2)}
                    />
                  ) : step === 2 &&
                    selectedService &&
                    selectedDate &&
                    selectedTime ? (
                    <ClientDetailsStep
                      service={selectedService}
                      date={selectedDate}
                      startTime={selectedTime}
                      timezone={partner.timezone}
                      initialDraft={clientDraft}
                      submitting={submitting}
                      submitError={submitError}
                      onDraftChange={handleDraftChange}
                      onBack={() => goToStep(1)}
                      onSubmitDetails={handleSubmitDetails}
                    />
                  ) : null}
                </TransitionPanel>
              </div>
            )}
          </div>
        )}
      </main>

      <PoweredByFooter showNoPaymentNote />
    </div>
  );
}
