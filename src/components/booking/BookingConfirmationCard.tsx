"use client";

import { useState } from "react";
import Link from "next/link";
import {
  CalendarPlus,
  Copy,
  ExternalLink,
  RotateCcw,
  UserPlus,
  X,
} from "lucide-react";
import { motion } from "motion/react";
import { toast } from "sonner";
import { AnimatedCheckIcon } from "@/components/icons/AnimatedIcons";
import { TextEffect } from "@/components/motion/TextEffect";
import { Button } from "@/components/ui/button";
import { useLocale } from "@/lib/i18n/LocaleContext";
import {
  formatCurrency,
  formatDateLong,
  formatTime24h,
} from "@/lib/i18n/formatters";
import { EASE_SUBTLE, SPRING_SNAPPY } from "@/lib/motion";
import { formatTemplate } from "@/lib/onboarding/helpers";
import {
  buildGoogleCalendarUrl,
  downloadIcsFile,
  generateBookingIcs,
} from "@/lib/scheduling/ics";
import type { BookingRecord, PartnerProfile } from "@/types/domain";

export interface BookingConfirmationCardProps {
  booking: BookingRecord;
  partner: PartnerProfile;
  onBookAnother: () => void;
}

export function BookingConfirmationCard({
  booking,
  partner,
  onBookAnother,
}: BookingConfirmationCardProps) {
  const { locale, t } = useLocale();
  const [copiedRef, setCopiedRef] = useState(false);
  const [inviteDismissed, setInviteDismissed] = useState(false);

  const googleCalendarUrl = buildGoogleCalendarUrl(booking, partner);

  function handleDownloadIcs(): void {
    const ics = generateBookingIcs(booking, partner);
    const safeSlug = partner.slug.replace(/[^a-z0-9-]/gi, "").toLowerCase();
    downloadIcsFile(`${safeSlug}-${booking.referenceCode.toLowerCase()}.ics`, ics);
    toast.success(t.booking.icsDownloadedToast);
  }

  async function handleCopyReference(): Promise<void> {
    try {
      await navigator.clipboard.writeText(booking.referenceCode);
      setCopiedRef(true);
      toast.success(t.booking.referenceCopied);
      window.setTimeout(() => setCopiedRef(false), 1800);
    } catch {
      toast.error(t.errors.generic);
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, ease: EASE_SUBTLE }}
      className="space-y-6"
    >
      {/* Confirmation Header */}
      <div className="flex flex-col items-center pt-2 text-center">
        <motion.div
          initial={{ scale: 0.88, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={SPRING_SNAPPY}
          className="mb-4 flex h-14 w-14 items-center justify-center rounded-full"
          style={{
            backgroundColor: "var(--brand-soft)",
            color: "var(--brand-soft-foreground)",
          }}
        >
          <AnimatedCheckIcon size={30} active />
        </motion.div>

        <TextEffect
          as="h2"
          className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl"
        >
          {t.booking.confirmedTitle}
        </TextEffect>

        <p className="mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
          {t.booking.confirmedSubtitle}
        </p>

        {/* Reference Code Strip */}
        <div className="mt-5 inline-flex items-center gap-3 rounded-full bg-muted/60 py-1.5 pl-4 pr-2">
          <span className="text-xs font-medium text-muted-foreground">
            {t.booking.referenceCodeLabel}
          </span>
          <span className="font-mono text-sm font-semibold tracking-wide text-foreground tabular-nums">
            {booking.referenceCode}
          </span>
          <button
            type="button"
            onClick={handleCopyReference}
            aria-label={formatTemplate(t.booking.copyReferenceAria, {
              code: booking.referenceCode,
            })}
            className="flex h-7 w-7 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-background hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-ring)]"
          >
            {copiedRef ? (
              <AnimatedCheckIcon size={14} active />
            ) : (
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Receipt Table (editorial dividers, zero nested card borders) */}
      <dl className="divide-y divide-border/70 border-y border-border/80 text-sm">
        <div className="flex items-start justify-between gap-4 py-3">
          <dt className="text-muted-foreground">{t.booking.receiptServiceLabel}</dt>
          <dd className="text-right font-medium text-foreground">
            {booking.serviceNameSnapshot}
          </dd>
        </div>

        <div className="flex items-start justify-between gap-4 py-3">
          <dt className="text-muted-foreground">{t.booking.receiptDateLabel}</dt>
          <dd className="text-right font-medium capitalize text-foreground">
            {formatDateLong(booking.date, locale)}
          </dd>
        </div>

        <div className="flex items-start justify-between gap-4 py-3">
          <dt className="text-muted-foreground">{t.booking.receiptTimeLabel}</dt>
          <dd className="text-right font-mono font-medium text-foreground tabular-nums">
            {formatTime24h(booking.startTime)} – {formatTime24h(booking.endTime)}
          </dd>
        </div>

        <div className="flex items-start justify-between gap-4 py-3">
          <dt className="text-muted-foreground">{t.booking.receiptTimezoneLabel}</dt>
          <dd className="text-right text-foreground">{booking.timezone}</dd>
        </div>

        <div className="flex items-start justify-between gap-4 py-3">
          <dt className="text-muted-foreground">{t.booking.receiptClientLabel}</dt>
          <dd className="min-w-0 text-right">
            <span className="block font-medium text-foreground">
              {booking.clientName}
            </span>
            <span className="block break-all text-xs text-muted-foreground">
              {booking.clientEmail}
            </span>
          </dd>
        </div>

        {booking.clientNotes ? (
          <div className="flex items-start justify-between gap-4 py-3">
            <dt className="text-muted-foreground">{t.booking.receiptNotesLabel}</dt>
            <dd className="max-w-xs text-right text-foreground">
              {booking.clientNotes}
            </dd>
          </div>
        ) : null}

        <div className="flex items-start justify-between gap-4 py-3">
          <dt className="text-muted-foreground">{t.booking.receiptPriceLabel}</dt>
          <dd className="text-right">
            <span className="font-mono font-semibold text-foreground tabular-nums">
              {formatCurrency(
                booking.priceAmountSnapshot,
                booking.currencySnapshot,
                locale,
              )}
            </span>
            <span className="block text-xs text-muted-foreground">
              {t.booking.paymentOutsideNote}
            </span>
          </dd>
        </div>
      </dl>

      {/* Primary Actions */}
      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-center">
        <Button
          type="button"
          onClick={handleDownloadIcs}
          className="min-h-11 px-5 font-semibold"
          style={{
            backgroundColor: "var(--brand-primary)",
            color: "var(--brand-primary-foreground)",
          }}
        >
          <CalendarPlus className="h-4 w-4" aria-hidden="true" />
          {t.booking.addToCalendarIcs}
        </Button>

        <Button
          type="button"
          variant="outline"
          asChild
          className="min-h-11 px-5"
        >
          <a href={googleCalendarUrl} target="_blank" rel="noopener noreferrer">
            <ExternalLink className="h-4 w-4" aria-hidden="true" />
            {t.booking.openGoogleCalendar}
          </a>
        </Button>

        <Button
          type="button"
          variant="ghost"
          onClick={onBookAnother}
          className="min-h-11 px-4"
        >
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          {t.booking.bookAnother}
        </Button>
      </div>

      {/* Passive, non-blocking optional post-booking account invitation */}
      {!inviteDismissed ? (
        <aside
          aria-labelledby="passive-account-invite-heading"
          className="flex flex-col gap-3 rounded-xl bg-muted/45 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5"
        >
          <div className="space-y-1">
            <h3
              id="passive-account-invite-heading"
              className="text-sm font-semibold text-foreground"
            >
              {t.booking.optionalAccountHeading}
            </h3>
            <p className="text-xs leading-relaxed text-muted-foreground">
              {t.booking.optionalAccountBody}{" "}
              <span className="font-mono text-foreground/85">
                {formatTemplate(t.booking.optionalAccountEmailTemplate, {
                  email: booking.clientEmail,
                })}
              </span>
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              asChild
              className="min-h-9"
            >
              <Link href="/login">
                <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
                {t.booking.optionalAccountCta}
              </Link>
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setInviteDismissed(true)}
              aria-label={t.booking.dismissInvitation}
              className="min-h-9 px-2.5 text-muted-foreground"
            >
              <X className="h-4 w-4" aria-hidden="true" />
              <span className="sm:sr-only">{t.booking.dismissInvitation}</span>
            </Button>
          </div>
        </aside>
      ) : null}
    </motion.div>
  );
}
