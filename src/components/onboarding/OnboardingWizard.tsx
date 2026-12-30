"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, ArrowRight, Check, Loader2, LogOut } from "lucide-react";
import { useTheme } from "next-themes";
import { useForm, useWatch, type FieldPath } from "react-hook-form";
import { toast } from "sonner";
import { AnimatedCheckIcon } from "@/components/icons/AnimatedIcons";
import { TransitionPanel } from "@/components/motion/TransitionPanel";
import {
  StepBusinessIdentity,
  type SlugAvailabilityStatus,
} from "@/components/onboarding/StepBusinessIdentity";
import { StepBranding } from "@/components/onboarding/StepBranding";
import { StepServices } from "@/components/onboarding/StepServices";
import { StepVoiceAndReview } from "@/components/onboarding/StepVoiceAndReview";
import { StepWeeklySchedule } from "@/components/onboarding/StepWeeklySchedule";
import { PartnerBrandHeader } from "@/components/shared/PartnerBrandHeader";
import { PoweredByFooter } from "@/components/shared/PoweredByFooter";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth/AuthContext";
import { useLocale } from "@/lib/i18n/LocaleContext";
import {
  clearOnboardingDraft,
  createClientId,
  formatTemplate,
  getDefaultOnboardingValues,
  readOnboardingDraft,
  writeOnboardingDraft,
} from "@/lib/onboarding/helpers";
import { RepositoryError, getRepository } from "@/lib/repositories";
import {
  sanitizeBusinessName,
  sanitizeDescription,
  sanitizeSingleLine,
} from "@/lib/security/sanitize";
import {
  DEFAULT_BRAND_COLOR,
  buildPartnerStyleObject,
  normalizeHex,
  type ThemeMode,
} from "@/lib/theme";
import { cn } from "@/lib/utils";
import {
  onboardingFormSchema,
  type OnboardingFormValues,
} from "@/lib/validation/schemas";
import type { PartnerProfile, ServiceItem, WeeklyScheduleRule } from "@/types/domain";

const TOTAL_STEPS = 5;
const emptySubscribe = () => () => {};

const STEP_FIELDS: ReadonlyArray<ReadonlyArray<FieldPath<OnboardingFormValues>>> = [
  ["businessName", "category", "description", "timezone", "currency", "slug"],
  ["brandColor", "logoUrl"],
  ["services"],
  ["weeklySchedule"],
  ["voiceSettings"],
];

export function OnboardingWizard() {
  const router = useRouter();
  const { locale, t } = useLocale();
  const { resolvedTheme } = useTheme();
  const { user, partner, signOut, refreshPartner } = useAuth();
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );

  const [currentStep, setCurrentStep] = useState(0);
  const [maxUnlockedStep, setMaxUnlockedStep] = useState(0);
  const [direction, setDirection] = useState<1 | -1>(1);
  const [slugManuallyEdited, setSlugManuallyEdited] = useState(false);
  const [slugStatus, setSlugStatus] = useState<SlugAvailabilityStatus>("idle");
  const [draftHydrated, setDraftHydrated] = useState(false);
  const [draftNotice, setDraftNotice] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const hydratedForUidRef = useRef<string | null>(null);

  const form = useForm<OnboardingFormValues>({
    resolver: zodResolver(onboardingFormSchema),
    mode: "onChange",
    defaultValues: getDefaultOnboardingValues(locale, partner),
  });

  const watchedValues = useWatch({ control: form.control });
  const watchedBrandColor = watchedValues.brandColor ?? DEFAULT_BRAND_COLOR;

  const activeMode: ThemeMode =
    mounted && resolvedTheme === "dark" ? "dark" : "light";

  const partnerStyle = useMemo(
    () =>
      buildPartnerStyleObject(
        normalizeHex(watchedBrandColor, DEFAULT_BRAND_COLOR),
        activeMode,
      ),
    [watchedBrandColor, activeMode],
  );

  // Hydrate persisted draft once per authenticated uid.
  useEffect(() => {
    if (!user || hydratedForUidRef.current === user.uid) {
      return;
    }
    hydratedForUidRef.current = user.uid;

    const draft = readOnboardingDraft(user.uid);
    queueMicrotask(() => {
      if (draft) {
        form.reset(draft.values);
        setCurrentStep(draft.step);
        setMaxUnlockedStep(draft.maxUnlockedStep);
        setSlugManuallyEdited(draft.slugManuallyEdited);
        setDraftNotice(t.onboarding.draftRestored);
      } else {
        form.reset(getDefaultOnboardingValues(locale, partner));
        if (partner?.slug) {
          setSlugManuallyEdited(true);
        }
      }
      setDraftHydrated(true);
    });
  }, [user, partner, locale, form, t.onboarding.draftRestored]);

  // Debounced auto-save draft to localStorage per user.uid.
  useEffect(() => {
    if (!user || !draftHydrated || saving) {
      return;
    }
    const timer = window.setTimeout(() => {
      const currentValues = form.getValues();
      writeOnboardingDraft(user.uid, {
        step: currentStep,
        maxUnlockedStep,
        slugManuallyEdited,
        values: currentValues,
        updatedAt: new Date().toISOString(),
      });
      setDraftNotice(t.onboarding.draftSaved);
    }, 500);

    return () => {
      window.clearTimeout(timer);
    };
  }, [
    user,
    draftHydrated,
    saving,
    currentStep,
    maxUnlockedStep,
    slugManuallyEdited,
    watchedValues,
    form,
    t.onboarding.draftSaved,
  ]);

  const stepLabels: ReadonlyArray<string> = [
    t.onboarding.stepIdentity,
    t.onboarding.stepBrand,
    t.onboarding.stepServices,
    t.onboarding.stepSchedule,
    t.onboarding.stepVoice,
  ];

  async function validateStep(stepIndex: number): Promise<boolean> {
    const fields = STEP_FIELDS[stepIndex] ?? [];
    const valid = await form.trigger(fields as FieldPath<OnboardingFormValues>[]);
    if (!valid) {
      return false;
    }

    if (stepIndex === 0) {
      const slugValue = form.getValues("slug").trim().toLowerCase();
      if (slugStatus === "reserved") {
        form.setError("slug", { type: "manual", message: "reservedSlug" });
        return false;
      }
      if (slugStatus === "invalid") {
        form.setError("slug", { type: "manual", message: "invalidSlug" });
        return false;
      }
      const available = await getRepository().isSlugAvailable(
        slugValue,
        partner?.id,
      );
      setSlugStatus(available ? "available" : "taken");
      if (!available) {
        form.setError("slug", { type: "manual", message: "slugTaken" });
        return false;
      }
    }

    return true;
  }

  async function handleNextStep() {
    setSubmitError(null);
    const isValid = await validateStep(currentStep);
    if (!isValid) {
      return;
    }
    const next = Math.min(currentStep + 1, TOTAL_STEPS - 1);
    setDirection(1);
    setCurrentStep(next);
    setMaxUnlockedStep((prev) => Math.max(prev, next));
  }

  function handleBackStep() {
    setSubmitError(null);
    const prev = Math.max(currentStep - 1, 0);
    setDirection(-1);
    setCurrentStep(prev);
  }

  function handleJumpToStep(targetIndex: number) {
    if (targetIndex > maxUnlockedStep || targetIndex === currentStep) {
      return;
    }
    setSubmitError(null);
    setDirection(targetIndex > currentStep ? 1 : -1);
    setCurrentStep(targetIndex);
  }

  async function handleComplete(values: OnboardingFormValues) {
    if (!user) {
      return;
    }
    setSubmitError(null);
    setSaving(true);
    try {
      const repo = getRepository();
      const nowIso = new Date().toISOString();
      const cleanSlug = values.slug.trim().toLowerCase();

      const available = await repo.isSlugAvailable(cleanSlug, partner?.id);
      if (!available) {
        form.setError("slug", { type: "manual", message: "slugTaken" });
        setSlugStatus("taken");
        setDirection(-1);
        setCurrentStep(0);
        setSaving(false);
        return;
      }

      const partnerId = partner?.id ?? createClientId("partner");
      const cleanGreeting = values.voiceSettings.greetingOverride
        ? sanitizeSingleLine(values.voiceSettings.greetingOverride, 240)
        : "";

      const profile: PartnerProfile = {
        id: partnerId,
        ownerUid: user.uid,
        slug: cleanSlug,
        businessName: sanitizeBusinessName(values.businessName),
        category: values.category,
        description: sanitizeDescription(values.description, 240),
        timezone: values.timezone,
        currency: values.currency,
        defaultLocale: locale,
        brandColor: normalizeHex(values.brandColor, DEFAULT_BRAND_COLOR),
        logoUrl: values.logoUrl?.trim() ? values.logoUrl.trim() : null,
        voiceSettings: {
          enabled: values.voiceSettings.enabled,
          syncVoiceWithUiLocale: values.voiceSettings.syncVoiceWithUiLocale,
          voiceAgentLocale: values.voiceSettings.voiceAgentLocale,
          ...(cleanGreeting ? { greetingOverride: cleanGreeting } : {}),
        },
        onboardingCompleted: true,
        createdAt: partner?.createdAt ?? nowIso,
        updatedAt: nowIso,
      };

      const services: ServiceItem[] = values.services.map((item, idx) => ({
        id: item.id || createClientId("srv"),
        partnerId,
        name: sanitizeSingleLine(item.name, 80),
        description: sanitizeDescription(item.description, 240),
        durationMinutes: item.durationMinutes,
        bufferMinutes: item.bufferMinutes,
        priceAmount: item.priceAmount,
        currency: values.currency,
        active: item.active,
        sortOrder: idx,
      }));

      const rules: WeeklyScheduleRule[] = values.weeklySchedule.map((day) => ({
        dayOfWeek: day.dayOfWeek,
        enabled: day.enabled,
        blocks: day.enabled
          ? day.blocks.map((block) => ({
              start: block.start,
              end: block.end,
            }))
          : [],
      }));

      await repo.upsertPartner(profile);
      await repo.saveServices(partnerId, services);
      await repo.saveWeeklySchedule(partnerId, rules);

      clearOnboardingDraft(user.uid);
      await refreshPartner();

      toast.success(t.onboarding.setupCompleteToast, {
        icon: <AnimatedCheckIcon size={16} active />,
      });
      router.push("/dashboard");
    } catch (error) {
      if (error instanceof RepositoryError && error.code === "SLUG_TAKEN") {
        form.setError("slug", { type: "manual", message: "slugTaken" });
        setSlugStatus("taken");
        setDirection(-1);
        setCurrentStep(0);
        setSubmitError(t.errors.slugTaken);
      } else {
        setSubmitError(t.errors.generic);
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleSignOut() {
    await signOut();
    toast(t.auth.signedOutToast);
    router.replace("/login");
  }

  return (
    <div
      style={partnerStyle}
      className="flex min-h-dvh flex-col bg-background text-foreground"
    >
      <PartnerBrandHeader
        homeHref="/"
        actions={
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={handleSignOut}
            className="text-muted-foreground hover:text-foreground"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">{t.nav.signOut}</span>
          </Button>
        }
      />

      <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col px-4 py-8 sm:px-6 sm:py-12">
        <div className="mb-8 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono text-xs font-medium tabular-nums text-muted-foreground">
              {formatTemplate(t.onboarding.stepCounterTemplate, {
                current: currentStep + 1,
                total: TOTAL_STEPS,
              })}
            </span>
            {draftNotice ? (
              <span className="text-xs text-muted-foreground">{draftNotice}</span>
            ) : null}
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            {t.onboarding.title}
          </h1>
          <p className="max-w-2xl text-sm text-muted-foreground">
            {t.onboarding.subtitle}
          </p>
        </div>

        <nav
          aria-label={t.onboarding.progressAria}
          className="mb-9 border-b border-border pb-6"
        >
          <ol className="grid grid-cols-5 gap-2 sm:gap-3">
            {stepLabels.map((label, idx) => {
              const isActive = idx === currentStep;
              const isCompleted = idx < maxUnlockedStep && idx !== currentStep;
              const isUnlocked = idx <= maxUnlockedStep;
              return (
                <li key={label} className="min-w-0">
                  <button
                    type="button"
                    disabled={!isUnlocked}
                    aria-current={isActive ? "step" : undefined}
                    onClick={() => handleJumpToStep(idx)}
                    className={cn(
                      "flex w-full flex-col gap-2 text-left transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-ring)] rounded-sm",
                      isUnlocked ? "cursor-pointer" : "cursor-not-allowed opacity-50",
                    )}
                  >
                    <span
                      style={
                        isActive || isCompleted
                          ? { backgroundColor: "var(--brand-primary)" }
                          : undefined
                      }
                      className={cn(
                        "block h-1.5 w-full rounded-full transition-colors",
                        !isActive && !isCompleted && "bg-border",
                      )}
                      aria-hidden="true"
                    />
                    <span className="flex items-center gap-1.5 truncate text-xs font-medium">
                      {isCompleted ? (
                        <Check
                          className="h-3.5 w-3.5 shrink-0 text-[var(--brand-primary)]"
                          aria-label={t.onboarding.stepCompletedAria}
                        />
                      ) : (
                        <span
                          className={cn(
                            "font-mono tabular-nums",
                            isActive
                              ? "text-foreground"
                              : "text-muted-foreground",
                          )}
                        >
                          {idx + 1}.
                        </span>
                      )}
                      <span
                        className={cn(
                          "hidden truncate sm:inline",
                          isActive ? "text-foreground" : "text-muted-foreground",
                        )}
                      >
                        {label}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        </nav>

        <form
          onSubmit={(event) => {
            if (currentStep < TOTAL_STEPS - 1) {
              event.preventDefault();
              void handleNextStep();
              return;
            }
            void form.handleSubmit(handleComplete)(event);
          }}
          noValidate
          className="flex flex-1 flex-col"
        >
          {submitError ? (
            <div
              role="alert"
              className="mb-6 rounded-lg bg-destructive/10 px-4 py-3 text-xs font-medium text-destructive"
            >
              {submitError}
            </div>
          ) : null}

          <div className="flex-1">
            <TransitionPanel
              activeKey={currentStep}
              direction={direction}
              contentClassName="pb-2"
            >
              {currentStep === 0 ? (
                <StepBusinessIdentity
                  form={form}
                  excludePartnerId={partner?.id}
                  slugManuallyEdited={slugManuallyEdited}
                  onSlugManuallyEditedChange={setSlugManuallyEdited}
                  slugStatus={slugStatus}
                  onSlugStatusChange={setSlugStatus}
                />
              ) : currentStep === 1 ? (
                <StepBranding form={form} />
              ) : currentStep === 2 ? (
                <StepServices form={form} />
              ) : currentStep === 3 ? (
                <StepWeeklySchedule form={form} />
              ) : (
                <StepVoiceAndReview form={form} />
              )}
            </TransitionPanel>
          </div>

          <div className="mt-10 flex items-center justify-between gap-4 border-t border-border pt-6">
            {currentStep > 0 ? (
              <Button
                type="button"
                variant="outline"
                disabled={saving}
                onClick={handleBackStep}
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                <span>{t.common.back}</span>
              </Button>
            ) : (
              <span aria-hidden="true" />
            )}

            {currentStep < TOTAL_STEPS - 1 ? (
              <Button
                type="button"
                disabled={saving}
                onClick={handleNextStep}
                style={{
                  backgroundColor: "var(--brand-primary)",
                  color: "var(--brand-primary-foreground)",
                }}
              >
                <span>{t.onboarding.continueAction}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            ) : (
              <Button
                type="submit"
                disabled={saving}
                style={{
                  backgroundColor: "var(--brand-primary)",
                  color: "var(--brand-primary-foreground)",
                }}
              >
                {saving ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    <span>{t.onboarding.savingProgress}</span>
                  </>
                ) : (
                  <>
                    <span>{t.onboarding.finishSetup}</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </>
                )}
              </Button>
            )}
          </div>
        </form>
      </main>

      <PoweredByFooter />
    </div>
  );
}
