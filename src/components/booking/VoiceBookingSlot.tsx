"use client";

import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import {
  AlertCircle,
  ArrowLeft,
  Check,
  Globe,
  Mic,
  MicOff,
  PhoneOff,
  Send,
} from "lucide-react";
import { AnimatedCheckIcon, AnimatedMicIcon } from "@/components/icons/AnimatedIcons";
import { Badge } from "@/components/ui/badge";
import { BarVisualizer } from "@/components/ui/bar-visualizer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { VoiceOrb } from "@/components/voice/VoiceOrb";
import { useLocale } from "@/lib/i18n/LocaleContext";
import { formatDateShort, formatTime24h } from "@/lib/i18n/formatters";
import { formatTemplate } from "@/lib/onboarding/helpers";
import type { OccupiedTimeWindow } from "@/lib/scheduling/publicAvailability";
import { cn } from "@/lib/utils";
import { useVoiceBookingSession } from "@/lib/voice/useVoiceBookingSession";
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

export function VoiceBookingSlot({
  partner,
  services,
  onBookingConfirmed,
  onSwitchToManual,
}: VoiceBookingSlotProps) {
  const { t } = useLocale();
  const {
    status,
    mode,
    effectiveLocale,
    isSyncedWithUiLocale,
    isMuted,
    isSessionActive,
    errorMessage,
    mediaStream,
    audioLevel,
    transcript,
    draftSummary,
    availableSlots,
    confirmedBooking,
    startSession,
    stopSession,
    toggleMute,
    sendTextUtterance,
  } = useVoiceBookingSession({ partner, services });

  const [textDraft, setTextDraft] = useState("");
  const [sendingText, setSendingText] = useState(false);
  const transcriptEndRef = useRef<HTMLDivElement | null>(null);
  const handedOffIdRef = useRef<string | null>(null);

  const localeLabel =
    effectiveLocale === "pt-BR"
      ? t.common.portugueseBrLabel
      : t.common.englishUkLabel;

  const statusLabel = useMemo(() => {
    switch (status) {
      case "connecting":
        return t.voice.connecting;
      case "listening":
        return t.voice.listening;
      case "thinking":
        return t.voice.thinking;
      case "speaking":
        return t.voice.speaking;
      case "error":
        return t.voice.errorState;
      case "idle":
      default:
        return t.voice.idle;
    }
  }, [status, t]);

  useEffect(() => {
    transcriptEndRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "nearest",
    });
  }, [transcript.length]);

  useEffect(() => {
    if (!confirmedBooking || handedOffIdRef.current === confirmedBooking.id) {
      return;
    }
    const timer = window.setTimeout(() => {
      if (handedOffIdRef.current !== confirmedBooking.id) {
        handedOffIdRef.current = confirmedBooking.id;
        onBookingConfirmed(confirmedBooking);
      }
    }, 1100);
    return () => {
      window.clearTimeout(timer);
    };
  }, [confirmedBooking, onBookingConfirmed]);

  async function handleTextSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const cleaned = textDraft.trim();
    if (!cleaned || sendingText || confirmedBooking) {
      return;
    }
    setTextDraft("");
    setSendingText(true);
    try {
      await sendTextUtterance(cleaned);
    } finally {
      setSendingText(false);
    }
  }

  async function handleQuickUtterance(value: string) {
    if (sendingText || confirmedBooking) {
      return;
    }
    setSendingText(true);
    try {
      await sendTextUtterance(value);
    } finally {
      setSendingText(false);
    }
  }

  const progressChips = [
    {
      key: "service",
      label: t.voice.chipService,
      value: draftSummary.serviceName ?? null,
      mono: false,
    },
    {
      key: "date",
      label: t.voice.chipDate,
      value: draftSummary.date
        ? formatDateShort(draftSummary.date, effectiveLocale)
        : null,
      mono: true,
    },
    {
      key: "time",
      label: t.voice.chipTime,
      value: draftSummary.startTime
        ? formatTime24h(draftSummary.startTime)
        : null,
      mono: true,
    },
    {
      key: "name",
      label: t.voice.chipName,
      value: draftSummary.clientName ?? null,
      mono: false,
    },
    {
      key: "email",
      label: t.voice.chipEmail,
      value: draftSummary.clientEmail ?? null,
      mono: false,
    },
  ];

  const readyToConfirm = Boolean(
    draftSummary.serviceId &&
      draftSummary.date &&
      draftSummary.startTime &&
      draftSummary.clientName &&
      draftSummary.clientEmail &&
      !confirmedBooking,
  );

  const showSlotSuggestions = Boolean(
    !confirmedBooking &&
      draftSummary.serviceId &&
      draftSummary.date &&
      !draftSummary.startTime &&
      availableSlots.length > 0,
  );

  return (
    <section
      aria-labelledby="voice-booking-heading"
      className="flex flex-col gap-6"
    >
      {/* Header row with active voice language badge and optional Demo badge */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 space-y-1">
          <h2
            id="voice-booking-heading"
            className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl"
          >
            {t.voice.title}
          </h2>
          <p className="max-w-xl text-sm leading-relaxed text-muted-foreground">
            {t.voice.subtitle}
          </p>
        </div>

        <div
          aria-label={t.voice.voiceLocaleAria}
          className="flex flex-wrap items-center gap-2"
        >
          <Badge variant="outline" className="gap-1.5 px-2.5 py-1 text-xs font-medium">
            <Globe className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{localeLabel}</span>
            <span className="text-muted-foreground">
              ·{" "}
              {isSyncedWithUiLocale
                ? t.voice.syncedBadge
                : t.voice.fixedBadge}
            </span>
          </Badge>

          {mode === "local-demo" ? (
            <Badge
              variant="secondary"
              className="px-2.5 py-1 text-xs font-medium text-muted-foreground"
            >
              {t.voice.demoBadge}
            </Badge>
          ) : null}
        </div>
      </div>

      {/* Central Visual Stage */}
      <div className="flex flex-col items-center border-y border-border/70 px-2 py-8 text-center sm:px-6 sm:py-10">
        <VoiceOrb
          state={status}
          audioLevel={audioLevel}
          size={132}
          ariaLabel={t.voice.orbAriaLabel}
        />

        <BarVisualizer
          state={status}
          mediaStream={mediaStream}
          audioLevel={audioLevel}
          muted={isMuted}
          barCount={20}
          ariaLabel={t.voice.visualizerAriaLabel}
          className="mt-4 h-12 w-full max-w-[260px]"
        />

        <p
          aria-live="polite"
          className="mt-3 text-sm font-medium tracking-tight text-foreground"
        >
          {confirmedBooking
            ? formatTemplate(t.voice.confirmedBannerTemplate, {
                code: confirmedBooking.referenceCode,
              })
            : statusLabel}
        </p>

        <p className="mt-1 max-w-md text-xs text-muted-foreground">
          {isSyncedWithUiLocale
            ? formatTemplate(t.voice.syncedLocaleNote, {
                locale: localeLabel,
              })
            : formatTemplate(t.voice.fixedLocaleNote, {
                locale: localeLabel,
              })}
        </p>

        {/* Primary Tactile Controls */}
        <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
          {confirmedBooking ? (
            <Button
              type="button"
              onClick={() => {
                if (handedOffIdRef.current !== confirmedBooking.id) {
                  handedOffIdRef.current = confirmedBooking.id;
                  onBookingConfirmed(confirmedBooking);
                }
              }}
              className="min-h-11 px-5"
              style={{
                backgroundColor: "var(--brand-primary)",
                color: "var(--brand-primary-foreground)",
              }}
            >
              <AnimatedCheckIcon size={16} active />
              {t.voice.viewConfirmationNow}
            </Button>
          ) : !isSessionActive ? (
            <Button
              type="button"
              onClick={() => void startSession()}
              className="min-h-11 px-5"
              style={{
                backgroundColor: "var(--brand-primary)",
                color: "var(--brand-primary-foreground)",
              }}
            >
              <AnimatedMicIcon size={16} active={false} />
              {t.voice.startSession}
            </Button>
          ) : (
            <>
              <Button
                type="button"
                onClick={stopSession}
                className="min-h-11 px-5"
                style={{
                  backgroundColor: "var(--brand-primary)",
                  color: "var(--brand-primary-foreground)",
                }}
              >
                <PhoneOff className="h-4 w-4" aria-hidden="true" />
                {t.voice.stopSession}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={toggleMute}
                aria-pressed={isMuted}
                className="min-h-11 px-4"
              >
                {isMuted ? (
                  <>
                    <MicOff className="h-4 w-4" aria-hidden="true" />
                    {t.voice.unmuteMic}
                  </>
                ) : (
                  <>
                    <Mic className="h-4 w-4" aria-hidden="true" />
                    {t.voice.muteMic}
                  </>
                )}
              </Button>
            </>
          )}
        </div>

        {/* Discreet error notice preserving text & manual fallbacks */}
        {errorMessage ? (
          <div
            role="status"
            className="mt-5 flex max-w-lg items-start gap-2 rounded-lg bg-muted px-3.5 py-2.5 text-left text-xs leading-relaxed text-foreground"
          >
            <AlertCircle
              className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground"
              aria-hidden="true"
            />
            <span>{errorMessage}</span>
          </div>
        ) : mode === "local-demo" ? (
          <p className="mt-4 max-w-md text-xs leading-relaxed text-muted-foreground">
            {t.voice.demoModeNotice}
          </p>
        ) : null}
      </div>

      {/* Live Extracted Progress Chips */}
      <div className="space-y-2.5">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          {t.voice.progressHeading}
        </h3>
        <ul className="flex flex-wrap gap-2">
          {progressChips.map((chip) => {
            const captured = Boolean(chip.value);
            return (
              <li
                key={chip.key}
                className={cn(
                  "inline-flex max-w-full items-center gap-1.5 rounded-full px-3 py-1.5 text-xs transition-colors",
                  captured
                    ? "font-medium"
                    : "bg-muted/70 text-muted-foreground",
                )}
                style={
                  captured
                    ? {
                        backgroundColor: "var(--brand-soft)",
                        color: "var(--brand-soft-foreground)",
                      }
                    : undefined
                }
              >
                {captured ? (
                  <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                ) : null}
                <span className="shrink-0">{chip.label}:</span>
                <span
                  className={cn(
                    "truncate",
                    chip.mono && "font-mono tabular-nums",
                  )}
                >
                  {chip.value ?? t.voice.chipPending}
                </span>
              </li>
            );
          })}
        </ul>
      </div>

      {/* Clean Conversation Transcript + Accessible Text Input */}
      <div className="space-y-3">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          {t.voice.transcriptHeading}
        </h3>

        <ScrollArea className="h-56 w-full rounded-xl bg-muted/40 sm:h-64">
          <div className="flex min-h-full flex-col gap-3 p-4">
            {transcript.length === 0 ? (
              <p className="m-auto max-w-sm text-center text-xs leading-relaxed text-muted-foreground">
                {t.voice.transcriptEmpty}
              </p>
            ) : (
              transcript.map((entry) => {
                const isUser = entry.role === "user";
                return (
                  <div
                    key={entry.id}
                    className={cn(
                      "flex max-w-[88%] flex-col gap-1 sm:max-w-[78%]",
                      isUser ? "self-end items-end" : "self-start items-start",
                    )}
                  >
                    <span className="text-xs font-medium text-muted-foreground">
                      {isUser
                        ? t.voice.speakerUser
                        : t.voice.speakerAssistant}
                    </span>
                    <div
                      className={cn(
                        "rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed",
                        isUser
                          ? "rounded-tr-sm"
                          : "rounded-tl-sm bg-background text-foreground ring-1 ring-border/70",
                      )}
                      style={
                        isUser
                          ? {
                              backgroundColor: "var(--brand-soft)",
                              color: "var(--brand-soft-foreground)",
                            }
                          : undefined
                      }
                    >
                      {entry.text}
                    </div>
                  </div>
                );
              })
            )}
            <div ref={transcriptEndRef} />
          </div>
        </ScrollArea>

        {/* Contextual quick-reply pills for slot/confirmation accessibility */}
        {showSlotSuggestions ? (
          <div className="flex flex-wrap gap-1.5">
            {availableSlots.slice(0, 6).map((slot) => (
              <button
                key={slot}
                type="button"
                disabled={sendingText}
                onClick={() => void handleQuickUtterance(slot)}
                className="inline-flex min-h-8 items-center rounded-full bg-muted px-3 py-1 font-mono text-xs font-medium text-foreground tabular-nums transition-colors hover:bg-muted/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-ring)] disabled:opacity-50"
              >
                {formatTime24h(slot)}
              </button>
            ))}
          </div>
        ) : readyToConfirm ? (
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              size="sm"
              disabled={sendingText}
              onClick={() =>
                void handleQuickUtterance(
                  effectiveLocale === "pt-BR" ? "Sim, confirmar" : "Yes, confirm",
                )
              }
              className="min-h-9"
              style={{
                backgroundColor: "var(--brand-primary)",
                color: "var(--brand-primary-foreground)",
              }}
            >
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
              {t.voice.quickConfirmLabel}
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={sendingText}
              onClick={() =>
                void handleQuickUtterance(
                  effectiveLocale === "pt-BR" ? "Alterar dados" : "Change details",
                )
              }
              className="min-h-9"
            >
              {t.voice.quickChangeLabel}
            </Button>
          </div>
        ) : null}

        {/* Accessible Text Input Fallback Bar */}
        <form onSubmit={(e) => void handleTextSubmit(e)} className="flex gap-2">
          <label htmlFor="voice-text-input" className="sr-only">
            {t.voice.textInputLabel}
          </label>
          <Input
            id="voice-text-input"
            type="text"
            value={textDraft}
            onChange={(event) => setTextDraft(event.target.value)}
            placeholder={t.voice.textInputPlaceholder}
            disabled={sendingText || Boolean(confirmedBooking)}
            className="min-h-11 flex-1"
            autoComplete="off"
          />
          <Button
            type="submit"
            variant="outline"
            disabled={
              sendingText || !textDraft.trim() || Boolean(confirmedBooking)
            }
            aria-label={t.voice.sendUtterance}
            className="min-h-11 shrink-0 px-4"
          >
            <Send className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">{t.voice.sendUtterance}</span>
          </Button>
        </form>
      </div>

      {/* Quick Manual Fallback Link */}
      <div className="flex justify-center pt-1 sm:justify-start">
        <Button
          type="button"
          variant="ghost"
          onClick={() => {
            stopSession();
            onSwitchToManual();
          }}
          className="min-h-10 gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          {t.voice.backToManual}
        </Button>
      </div>
    </section>
  );
}
