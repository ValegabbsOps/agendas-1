"use client";

import { motion } from "motion/react";
import { useLocale } from "@/lib/i18n/LocaleContext";
import { EASE_SUBTLE } from "@/lib/motion";
import { cn } from "@/lib/utils";

export type BrandMarkSize = "xs" | "sm" | "md" | "lg" | "xl";

const SIZE_MAP: Record<BrandMarkSize, number> = {
  xs: 16,
  sm: 20,
  md: 28,
  lg: 40,
  xl: 56,
};

/**
 * Original tapered organic arch inverted 180° (pointing downward like a poised V/cradle).
 * Strictly monochromatic via currentColor (black/graphite in Light, white in Dark).
 */
const INVERTED_ARCH_PATH =
  "M 6.5 16.4 C 6.0 14.4 8.4 13.3 10.3 14.9 C 16.8 21.8 22.6 39.0 32 39.0 C 41.4 39.0 47.2 21.8 53.7 14.9 C 55.6 13.3 58.0 14.4 57.5 16.4 C 52.8 32.8 43.2 48.2 32 48.2 C 20.8 48.2 11.2 32.8 6.5 16.4 Z";

export interface BrandMarkProps {
  size?: BrandMarkSize;
  animated?: boolean;
  className?: string;
  decorative?: boolean;
}

export function BrandMark({
  size = "md",
  animated = false,
  className,
  decorative = false,
}: BrandMarkProps) {
  const { t } = useLocale();
  const dimension = SIZE_MAP[size];

  const a11yProps = decorative
    ? { "aria-hidden": true as const }
    : { role: "img" as const, "aria-label": t.brand.markAria };

  if (animated) {
    return (
      <motion.svg
        width={dimension}
        height={dimension}
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={cn("shrink-0 text-foreground", className)}
        initial={{ opacity: 0, y: 4, scale: 0.92 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.36, ease: EASE_SUBTLE }}
        {...a11yProps}
      >
        <motion.path
          d={INVERTED_ARCH_PATH}
          fill="currentColor"
          initial={{ opacity: 0.4, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.42, ease: EASE_SUBTLE }}
          style={{ transformOrigin: "32px 32px" }}
        />
      </motion.svg>
    );
  }

  return (
    <svg
      width={dimension}
      height={dimension}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn("shrink-0 text-foreground", className)}
      {...a11yProps}
    >
      <path d={INVERTED_ARCH_PATH} fill="currentColor" />
    </svg>
  );
}
