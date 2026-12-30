"use client";

import { useState } from "react";
import { motion } from "motion/react";
import { toast } from "sonner";
import { enGB } from "@/lib/i18n/dictionaries/en-GB";
import { ptBR } from "@/lib/i18n/dictionaries/pt-BR";
import { useLocale } from "@/lib/i18n/LocaleContext";
import type { Locale } from "@/lib/i18n/types";
import { SPRING_SNAPPY } from "@/lib/motion";
import { cn } from "@/lib/utils";

export interface LocaleSwitcherProps {
  className?: string;
}

const LOCALE_FEEDBACK: Record<Locale, string> = {
  "en-GB": enGB.common.localeSwitchedToEnglish,
  "pt-BR": ptBR.common.localeSwitchedToPortuguese,
};

export function LocaleSwitcher({ className }: LocaleSwitcherProps) {
  const { locale, setLocale, t } = useLocale();
  const [announcement, setAnnouncement] = useState("");

  function handleSelect(next: Locale): void {
    if (next === locale) {
      return;
    }
    setLocale(next);
    const feedback = LOCALE_FEEDBACK[next];
    setAnnouncement(feedback);
    toast(feedback, { id: "global-locale-feedback", duration: 1800 });
  }

  const options: ReadonlyArray<{
    value: Locale;
    short: string;
    tooltip: string;
    ariaLabel: string;
  }> = [
    {
      value: "en-GB",
      short: t.common.shortLocaleEn,
      tooltip: t.common.englishUkLabel,
      ariaLabel: t.common.switchToEnglish,
    },
    {
      value: "pt-BR",
      short: t.common.shortLocalePt,
      tooltip: t.common.portugueseBrLabel,
      ariaLabel: t.common.switchToPortuguese,
    },
  ];

  return (
    <div
      role="group"
      aria-label={t.common.languageLabel}
      className={cn(
        "inline-flex h-9 shrink-0 items-center gap-0.5 rounded-full border border-border bg-card p-1",
        className,
      )}
    >
      {options.map((option) => {
        const isActive = locale === option.value;
        return (
          <button
            key={option.value}
            type="button"
            onClick={() => handleSelect(option.value)}
            aria-label={option.ariaLabel}
            aria-pressed={isActive}
            title={option.tooltip}
            className={cn(
              "relative flex h-7 min-w-8 items-center justify-center rounded-full px-2 font-mono text-xs font-medium tracking-tight transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-ring)]",
              isActive
                ? "text-background"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {isActive ? (
              <motion.span
                layoutId="global-locale-indicator"
                transition={SPRING_SNAPPY}
                className="absolute inset-0 rounded-full bg-foreground"
                aria-hidden="true"
              />
            ) : null}
            <span className="relative z-10">{option.short}</span>
          </button>
        );
      })}
      <span className="sr-only" aria-live="polite">
        {announcement}
      </span>
    </div>
  );
}
