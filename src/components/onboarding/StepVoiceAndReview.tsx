"use client";

import { AnimatePresence, motion } from "motion/react";
import { Controller, useWatch, type UseFormReturn } from "react-hook-form";
import { AnimatedMicIcon } from "@/components/icons/AnimatedIcons";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { useLocale } from "@/lib/i18n/LocaleContext";
import { EASE_SUBTLE } from "@/lib/motion";
import { formatTemplate, getInitials } from "@/lib/onboarding/helpers";
import { DEFAULT_BRAND_COLOR, normalizeHex } from "@/lib/theme";
import type { OnboardingFormValues } from "@/lib/validation/schemas";

export interface StepVoiceAndReviewProps {
  form: UseFormReturn<OnboardingFormValues>;
}

export function StepVoiceAndReview({ form }: StepVoiceAndReviewProps) {
  const { t } = useLocale();

  const values = useWatch({ control: form.control });
  const voiceEnabled = values.voiceSettings?.enabled ?? true;
  const syncVoiceWithUiLocale =
    values.voiceSettings?.syncVoiceWithUiLocale ?? true;
  const greetingOverride = values.voiceSettings?.greetingOverride ?? "";
  const voiceAgentLocale = values.voiceSettings?.voiceAgentLocale ?? "en-GB";

  const services = values.services ?? [];
  const activeServicesCount = services.filter((item) => item.active).length;
  const schedule = values.weeklySchedule ?? [];
  const openDaysCount = schedule.filter((day) => day.enabled).length;
  const businessName =
    values.businessName?.trim() || t.onboarding.identity.businessNamePlaceholder;
  const slug = values.slug?.trim() || t.onboarding.identity.slugPlaceholder;
  const category = values.category ?? "aesthetics";
  const brandColor = normalizeHex(
    values.brandColor ?? DEFAULT_BRAND_COLOR,
    DEFAULT_BRAND_COLOR,
  );
  const logoUrl = values.logoUrl ?? null;
  const initials = getInitials(businessName);

  return (
    <div className="space-y-8">
      <div className="space-y-1.5">
        <h2 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
          {t.onboarding.voice.heading}
        </h2>
        <p className="text-sm text-muted-foreground">
          {t.onboarding.voice.subtitle}
        </p>
      </div>

      <div className="divide-y divide-border border-y border-border">
        <div className="flex items-start justify-between gap-4 py-5">
          <div className="flex items-start gap-3">
            <div className="mt-0.5 text-foreground">
              <AnimatedMicIcon active={voiceEnabled} size={18} />
            </div>
            <div className="space-y-1">
              <Label htmlFor="onb-voice-enabled" className="text-sm font-medium">
                {t.onboarding.voice.enableLabel}
              </Label>
              <p className="text-xs leading-relaxed text-muted-foreground">
                {t.onboarding.voice.enableDescription}
              </p>
            </div>
          </div>
          <Controller
            control={form.control}
            name="voiceSettings.enabled"
            render={({ field }) => (
              <Switch
                id="onb-voice-enabled"
                checked={field.value}
                onCheckedChange={field.onChange}
              />
            )}
          />
        </div>

        <div
          className={
            voiceEnabled
              ? "space-y-4 py-5"
              : "space-y-4 py-5 opacity-55"
          }
        >
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-1">
              <Label htmlFor="onb-voice-sync" className="text-sm font-medium">
                {t.onboarding.voice.syncLabel}
              </Label>
              <p className="text-xs leading-relaxed text-muted-foreground">
                {t.onboarding.voice.syncDescription}
              </p>
            </div>
            <Controller
              control={form.control}
              name="voiceSettings.syncVoiceWithUiLocale"
              render={({ field }) => (
                <Switch
                  id="onb-voice-sync"
                  disabled={!voiceEnabled}
                  checked={field.value}
                  onCheckedChange={field.onChange}
                />
              )}
            />
          </div>

          <AnimatePresence initial={false}>
            {voiceEnabled && !syncVoiceWithUiLocale ? (
              <motion.div
                key="voice-locale-selector"
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.22, ease: EASE_SUBTLE }}
                className="overflow-hidden"
              >
                <div className="space-y-1.5 pt-2">
                  <Label htmlFor="onb-voice-locale">
                    {t.onboarding.voice.fixedLocaleLabel}
                  </Label>
                  <Controller
                    control={form.control}
                    name="voiceSettings.voiceAgentLocale"
                    render={({ field }) => (
                      <Select value={field.value} onValueChange={field.onChange}>
                        <SelectTrigger id="onb-voice-locale" className="w-full sm:w-64">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="en-GB">
                            {t.common.englishUkLabel}
                          </SelectItem>
                          <SelectItem value="pt-BR">
                            {t.common.portugueseBrLabel}
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    )}
                  />
                </div>
              </motion.div>
            ) : voiceEnabled ? (
              <p className="text-xs text-muted-foreground">
                {t.onboarding.voice.fixedLocaleSyncedNote}
              </p>
            ) : null}
          </AnimatePresence>
        </div>

        <div className={voiceEnabled ? "space-y-2 py-5" : "space-y-2 py-5 opacity-55"}>
          <div className="flex items-center justify-between gap-2">
            <Label htmlFor="onb-voice-greeting">
              {t.onboarding.voice.greetingLabel}
            </Label>
            <span className="font-mono text-xs tabular-nums text-muted-foreground">
              {formatTemplate(t.onboarding.voice.charCounterTemplate, {
                count: greetingOverride.length,
                max: 240,
              })}
            </span>
          </div>
          <Textarea
            id="onb-voice-greeting"
            rows={2}
            maxLength={240}
            disabled={!voiceEnabled}
            placeholder={t.onboarding.voice.greetingPlaceholder}
            {...form.register("voiceSettings.greetingOverride")}
          />
        </div>
      </div>

      <section
        aria-label={t.onboarding.voice.reviewHeading}
        className="rounded-xl bg-muted/50 p-5 sm:p-6"
      >
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
          <div className="space-y-0.5">
            <h3 className="text-base font-semibold text-foreground">
              {t.onboarding.voice.reviewHeading}
            </h3>
            <p className="text-xs text-muted-foreground">
              {t.onboarding.voice.reviewSubtitle}
            </p>
          </div>
          <div className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-lg bg-[var(--brand-primary)] text-xs font-semibold text-[var(--brand-primary-foreground)]">
            {logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element -- client-resized Data URL / tenant logo
              <img
                src={logoUrl}
                alt={businessName}
                className="h-full w-full bg-card object-contain p-0.5"
              />
            ) : (
              <span>{initials}</span>
            )}
          </div>
        </div>

        <dl className="grid gap-x-6 gap-y-4 text-sm sm:grid-cols-2">
          <div className="space-y-0.5">
            <dt className="text-xs text-muted-foreground">
              {t.onboarding.voice.reviewBusiness}
            </dt>
            <dd className="font-medium text-foreground">{businessName}</dd>
          </div>

          <div className="space-y-0.5">
            <dt className="text-xs text-muted-foreground">
              {t.onboarding.voice.reviewCategory}
            </dt>
            <dd className="font-medium text-foreground">
              {t.categories[category]}
            </dd>
          </div>

          <div className="space-y-0.5">
            <dt className="text-xs text-muted-foreground">
              {t.onboarding.voice.reviewUrl}
            </dt>
            <dd className="font-mono text-xs font-medium text-foreground">
              /{slug}
            </dd>
          </div>

          <div className="space-y-0.5">
            <dt className="text-xs text-muted-foreground">
              {t.onboarding.voice.reviewBrand}
            </dt>
            <dd className="flex items-center gap-2 font-mono text-xs text-foreground">
              <span
                style={{ backgroundColor: brandColor }}
                className="inline-block h-3.5 w-3.5 rounded-sm border border-border"
                aria-hidden="true"
              />
              <span>{brandColor}</span>
              <span className="font-sans text-muted-foreground">
                ·{" "}
                {logoUrl
                  ? t.onboarding.voice.reviewLogoCustom
                  : t.onboarding.voice.reviewLogoInitials}
              </span>
            </dd>
          </div>

          <div className="space-y-0.5">
            <dt className="text-xs text-muted-foreground">
              {t.onboarding.voice.reviewServices}
            </dt>
            <dd className="font-medium tabular-nums text-foreground">
              {formatTemplate(t.onboarding.voice.reviewServicesCountTemplate, {
                active: activeServicesCount,
                total: services.length,
              })}
            </dd>
          </div>

          <div className="space-y-0.5">
            <dt className="text-xs text-muted-foreground">
              {t.onboarding.voice.reviewSchedule}
            </dt>
            <dd className="font-medium tabular-nums text-foreground">
              {formatTemplate(t.onboarding.voice.reviewOpenDaysTemplate, {
                count: openDaysCount,
              })}
            </dd>
          </div>

          <div className="space-y-0.5">
            <dt className="text-xs text-muted-foreground">
              {t.onboarding.voice.reviewTimezone}
            </dt>
            <dd className="font-mono text-xs text-foreground">
              {values.timezone ?? "Europe/London"} ·{" "}
              {values.currency === "BRL"
                ? t.common.currencyBrl
                : t.common.currencyGbp}
            </dd>
          </div>

          <div className="space-y-0.5">
            <dt className="text-xs text-muted-foreground">
              {t.onboarding.voice.reviewVoice}
            </dt>
            <dd className="flex flex-wrap items-center gap-2">
              <Badge variant={voiceEnabled ? "default" : "secondary"}>
                {voiceEnabled
                  ? t.onboarding.voice.reviewVoiceEnabled
                  : t.onboarding.voice.reviewVoiceDisabled}
              </Badge>
              {voiceEnabled ? (
                <span className="font-mono text-xs text-muted-foreground">
                  {syncVoiceWithUiLocale
                    ? `${t.common.shortLocaleEn} / ${t.common.shortLocalePt}`
                    : voiceAgentLocale}
                </span>
              ) : null}
            </dd>
          </div>
        </dl>
      </section>
    </div>
  );
}
