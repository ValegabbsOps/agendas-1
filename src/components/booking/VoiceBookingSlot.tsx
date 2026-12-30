"use client";

import { ArrowLeft, Globe } from "lucide-react";
import { AnimatedMicIcon } from "@/components/icons/AnimatedIcons";
import { Button } from "@/components/ui/button";
import { useLocale } from "@/lib/i18n/LocaleContext";
import { formatTemplate } from "@/lib/onboarding/helpers";
import type { OccupiedTimeWindow } from "@/lib/scheduling/publicAvailability";
import type {
  BookingRecord,
  DateOverride,
  PartnerProfile,
  ServiceItem,
  WeeklyScheduleRule,
} from "@/types/domain";

export interface VoiceBookingSlotProps {
  partner: PartnerProfile;
  services: ReadonlyArray<ServiceItem>;
  weeklySchedule: ReadonlyArray<WeeklyScheduleRule>;
  dateOverrides: ReadonlyArray<DateOverride>;
  occupiedSlotsByDate: Record<string, OccupiedTimeWindow[]>;
  onBookingConfirmed: (booking: BookingRecord) => void;
  onSwitchToManual: () => void;
}

/**
 * Typed integration seam prepared for Stage 6 Gemini Voice Live,
 * bar-visualizer (Web Audio API), and SVG Voice Orb.
 */
export function VoiceBookingSlot({
  partner,
  services,
  onSwitchToManual,
}: VoiceBookingSlotProps) {
  const { locale, t } = useLocale();
  const activeVoiceLocale = partner.voiceSettings.syncVoiceWithUiLocale
    ? locale
    : partner.voiceSettings.voiceAgentLocale;
  const localeLabel =
    activeVoiceLocale === "pt-BR"
      ? t.common.portugueseBrLabel
      : t.common.englishUkLabel;

  return (
    <section
      aria-labelledby="voice-slot-heading"
      className="flex flex-col items-center py-8 text-center sm:py-12"
    >
      <div
        className="mb-5 flex h-14 w-14 items-center justify-center rounded-full"
        style={{
          backgroundColor: "var(--brand-soft)",
          color: "var(--brand-soft-foreground)",
        }}
      >
        <AnimatedMicIcon size={24} active={false} />
      </div>

      <h2
        id="voice-slot-heading"
        className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl"
      >
        {t.booking.voicePlaceholderHeading}
      </h2>

      <p className="mt-2.5 max-w-lg text-sm leading-relaxed text-muted-foreground sm:text-base">
        {t.booking.voicePlaceholderBody}
      </p>

      <div className="mt-6 flex flex-col items-center gap-2 border-y border-border/70 px-4 py-4 text-xs text-muted-foreground sm:flex-row sm:gap-5">
        <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
          <Globe className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          {partner.voiceSettings.syncVoiceWithUiLocale
            ? formatTemplate(t.booking.voicePlaceholderLocaleSynced, {
                locale: localeLabel,
              })
            : formatTemplate(t.booking.voicePlaceholderLocaleFixed, {
                locale: localeLabel,
              })}
        </span>
        <span className="hidden h-3.5 w-px bg-border sm:block" aria-hidden="true" />
        <span className="tabular-nums">
          {t.booking.voicePlaceholderStageNote} ({services.length})
        </span>
      </div>

      <Button
        type="button"
        onClick={onSwitchToManual}
        className="mt-7 min-h-11 px-5"
        style={{
          backgroundColor: "var(--brand-primary)",
          color: "var(--brand-primary-foreground)",
        }}
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        {t.booking.returnToManual}
      </Button>
    </section>
  );
}
