"use client";

import { BrandMark } from "@/components/brand/BrandMark";
import { useLocale } from "@/lib/i18n/LocaleContext";
import { cn } from "@/lib/utils";

export interface PoweredByFooterProps {
  showNoPaymentNote?: boolean;
  className?: string;
}

/**
 * Discreet refined footer featuring <BrandMark size="xs" decorative /> and translated
 * "Powered by" copy, keeping partner branding dominant on /[slug].
 */
export function PoweredByFooter({
  showNoPaymentNote = false,
  className,
}: PoweredByFooterProps) {
  const { t } = useLocale();

  return (
    <footer
      className={cn(
        "mt-auto w-full border-t border-border/70 bg-background",
        className,
      )}
    >
      <div className="mx-auto flex w-full max-w-6xl flex-col items-center justify-between gap-2 px-4 py-6 text-xs text-muted-foreground sm:flex-row sm:px-6">
        <div className="inline-flex items-center gap-2 font-medium text-foreground/80">
          <BrandMark size="xs" decorative className="text-foreground/80" />
          <span>{t.brand.poweredByLine}</span>
        </div>

        {showNoPaymentNote ? (
          <p className="text-center text-xs text-muted-foreground sm:text-right">
            {t.common.noPaymentCollected}
          </p>
        ) : null}
      </div>
    </footer>
  );
}
