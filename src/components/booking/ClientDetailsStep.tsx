"use client";

import { useEffect } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, Calendar, Clock, Loader2 } from "lucide-react";
import { useForm, useWatch } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useLocale } from "@/lib/i18n/LocaleContext";
import {
  formatCurrency,
  formatDateShort,
  formatTime24h,
} from "@/lib/i18n/formatters";
import {
  formatTemplate,
  translateValidationMessage,
} from "@/lib/onboarding/helpers";
import { minutesToTime, timeToMinutes } from "@/lib/scheduling/engine";
import type { ClientDetailsDraft } from "@/lib/scheduling/publicAvailability";
import {
  publicClientDetailsSchema,
  type PublicClientDetailsValues,
} from "@/lib/validation/schemas";
import type { ServiceItem } from "@/types/domain";

export interface ClientDetailsStepProps {
  service: ServiceItem;
  date: string;
  startTime: string;
  timezone: string;
  initialDraft: ClientDetailsDraft;
  submitting: boolean;
  submitError?: string | null;
  onDraftChange: (draft: ClientDetailsDraft) => void;
  onBack: () => void;
  onSubmitDetails: (values: PublicClientDetailsValues) => Promise<void>;
}

export function ClientDetailsStep({
  service,
  date,
  startTime,
  timezone,
  initialDraft,
  submitting,
  submitError = null,
  onDraftChange,
  onBack,
  onSubmitDetails,
}: ClientDetailsStepProps) {
  const { locale, t } = useLocale();

  const endTime = minutesToTime(
    timeToMinutes(startTime) + service.durationMinutes,
  );

  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<PublicClientDetailsValues>({
    resolver: zodResolver(publicClientDetailsSchema),
    defaultValues: {
      clientName: initialDraft.clientName,
      clientEmail: initialDraft.clientEmail,
      clientNotes: initialDraft.clientNotes,
    },
    mode: "onTouched",
  });

  const watchedName = useWatch({ control, name: "clientName" }) ?? "";
  const watchedEmail = useWatch({ control, name: "clientEmail" }) ?? "";
  const watchedNotes = useWatch({ control, name: "clientNotes" }) ?? "";

  useEffect(() => {
    onDraftChange({
      clientName: watchedName,
      clientEmail: watchedEmail,
      clientNotes: watchedNotes,
    });
  }, [watchedName, watchedEmail, watchedNotes, onDraftChange]);

  async function handleFormSubmit(values: PublicClientDetailsValues): Promise<void> {
    if (submitting) {
      return;
    }
    await onSubmitDetails(values);
  }

  return (
    <section aria-labelledby="step-details-heading" className="space-y-6">
      <div className="space-y-1">
        <h2
          id="step-details-heading"
          className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl"
        >
          {t.booking.yourDetails}
        </h2>
        <p className="text-sm text-muted-foreground">
          {t.booking.yourDetailsSubtitle}
        </p>
      </div>

      {/* Flat tonal booking summary (avoids nested bordered card soup) */}
      <div
        aria-label={t.booking.bookingSummaryLabel}
        className="flex flex-col justify-between gap-3 rounded-xl bg-muted/50 px-4 py-4 sm:flex-row sm:items-center sm:px-5"
      >
        <div className="space-y-1">
          <p className="text-sm font-semibold text-foreground sm:text-base">
            {service.name}
          </p>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground tabular-nums">
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              {formatDateShort(date, locale)}
            </span>
            <span className="inline-flex items-center gap-1.5 font-mono">
              <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              {formatTime24h(startTime)} – {formatTime24h(endTime)}
            </span>
            <span>
              {formatTemplate(t.booking.durationTemplate, {
                minutes: service.durationMinutes,
              })}
            </span>
            <span>{timezone}</span>
          </div>
        </div>

        <div className="flex items-center justify-between gap-4 sm:flex-col sm:items-end sm:gap-1">
          <span className="font-mono text-sm font-semibold text-foreground tabular-nums">
            {formatCurrency(service.priceAmount, service.currency, locale)}
          </span>
          <button
            type="button"
            onClick={onBack}
            className="text-xs font-medium text-foreground underline underline-offset-4 transition-opacity hover:opacity-75 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-ring)]"
          >
            {t.booking.changeSelection}
          </button>
        </div>
      </div>

      {submitError ? (
        <div
          role="alert"
          className="rounded-lg bg-destructive/10 px-4 py-3 text-sm text-destructive"
        >
          {submitError}
        </div>
      ) : null}

      <form
        onSubmit={handleSubmit(handleFormSubmit)}
        noValidate
        className="space-y-5"
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="booking-client-name">
              {t.booking.fullNameLabel}{" "}
              <span className="text-destructive" aria-hidden="true">
                *
              </span>
            </Label>
            <Input
              id="booking-client-name"
              type="text"
              autoComplete="name"
              placeholder={t.booking.fullNamePlaceholder}
              aria-invalid={Boolean(errors.clientName)}
              disabled={submitting}
              className="min-h-11"
              {...register("clientName")}
            />
            {errors.clientName?.message ? (
              <p className="text-xs text-destructive" role="alert">
                {translateValidationMessage(errors.clientName.message, t)}
              </p>
            ) : null}
          </div>

          <div className="space-y-2">
            <Label htmlFor="booking-client-email">
              {t.booking.emailLabel}{" "}
              <span className="text-destructive" aria-hidden="true">
                *
              </span>
            </Label>
            <Input
              id="booking-client-email"
              type="email"
              autoComplete="email"
              placeholder={t.booking.emailPlaceholder}
              aria-invalid={Boolean(errors.clientEmail)}
              disabled={submitting}
              className="min-h-11"
              {...register("clientEmail")}
            />
            {errors.clientEmail?.message ? (
              <p className="text-xs text-destructive" role="alert">
                {translateValidationMessage(errors.clientEmail.message, t)}
              </p>
            ) : null}
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <Label htmlFor="booking-client-notes">
              {t.booking.notesLabel}{" "}
              <span className="text-xs font-normal text-muted-foreground">
                ({t.common.optional})
              </span>
            </Label>
            <span className="font-mono text-xs text-muted-foreground tabular-nums">
              {formatTemplate(t.booking.notesCounterTemplate, {
                count: watchedNotes.length,
              })}
            </span>
          </div>
          <Textarea
            id="booking-client-notes"
            rows={3}
            maxLength={240}
            placeholder={t.booking.notesPlaceholder}
            aria-invalid={Boolean(errors.clientNotes)}
            disabled={submitting}
            {...register("clientNotes")}
          />
          {errors.clientNotes?.message ? (
            <p className="text-xs text-destructive" role="alert">
              {translateValidationMessage(errors.clientNotes.message, t)}
            </p>
          ) : null}
        </div>

        <p className="text-xs leading-relaxed text-muted-foreground">
          {t.booking.noAccountRequired}
        </p>

        <div className="flex flex-col-reverse gap-3 border-t border-border/70 pt-5 sm:flex-row sm:items-center sm:justify-between">
          <Button
            type="button"
            variant="outline"
            disabled={submitting}
            onClick={onBack}
            className="min-h-11 w-full sm:w-auto"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            {t.common.back}
          </Button>

          <Button
            type="submit"
            disabled={submitting}
            className="min-h-11 w-full px-6 font-semibold sm:w-auto"
            style={{
              backgroundColor: "var(--brand-primary)",
              color: "var(--brand-primary-foreground)",
            }}
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                {t.booking.confirmingBooking}
              </>
            ) : (
              t.booking.confirmBooking
            )}
          </Button>
        </div>
      </form>
    </section>
  );
}
