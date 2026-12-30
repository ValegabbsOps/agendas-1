"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import { BrandMark } from "@/components/brand/BrandMark";
import { LocaleSwitcher } from "@/components/shared/LocaleSwitcher";
import { ThemeToggle } from "@/components/shared/ThemeToggle";
import { useLocale } from "@/lib/i18n/LocaleContext";
import { cn } from "@/lib/utils";

export interface PartnerBrandHeaderProps {
  brandName?: string;
  logoUrl?: string | null;
  homeHref?: string;
  showBrandMarkWithLogo?: boolean;
  actions?: ReactNode;
  className?: string;
}

/**
 * Placement 2 — compact top-left BrandMark (with optional partner logo thumbnail)
 * beside workspace/business name, with global pill controls (LocaleSwitcher, ThemeToggle) on the right.
 */
export function PartnerBrandHeader({
  brandName,
  logoUrl,
  homeHref = "/",
  showBrandMarkWithLogo = false,
  actions,
  className,
}: PartnerBrandHeaderProps) {
  const { t } = useLocale();
  const [logoFailed, setLogoFailed] = useState(false);

  const displayName = brandName ?? t.common.appName;
  const showPartnerLogo = Boolean(logoUrl) && !logoFailed;

  return (
    <header
      className={cn(
        "sticky top-0 z-30 w-full border-b border-border/80 bg-background/90 backdrop-blur-sm",
        className,
      )}
    >
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-2 px-4 sm:px-6">
        <Link
          href={homeHref}
          aria-label={t.brand.goHomeAria}
          className="flex min-w-0 items-center gap-2.5 rounded-md py-1 text-foreground transition-opacity hover:opacity-85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-ring)]"
        >
          {showBrandMarkWithLogo || !showPartnerLogo ? (
            <BrandMark size="md" decorative />
          ) : null}
          {showBrandMarkWithLogo && showPartnerLogo ? (
            <span className="h-5 w-px shrink-0 bg-border" aria-hidden="true" />
          ) : null}
          {showPartnerLogo && logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element -- arbitrary tenant logo URLs across multi-tenant domains
            <img
              src={logoUrl}
              alt={displayName}
              onError={() => setLogoFailed(true)}
              className="h-7 w-7 shrink-0 rounded-md object-contain"
            />
          ) : null}
          <span className="truncate text-sm font-semibold tracking-tight sm:text-base">
            {displayName}
          </span>
        </Link>

        <div className="flex shrink-0 items-center gap-2">
          {actions}
          <LocaleSwitcher />
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
