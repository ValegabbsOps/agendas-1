"use client";

import type { ReactNode } from "react";
import { motion } from "motion/react";
import { BrandMark } from "@/components/brand/BrandMark";
import { TextEffect } from "@/components/motion/TextEffect";
import { useLocale } from "@/lib/i18n/LocaleContext";
import { cn } from "@/lib/utils";

export interface BrandSplashProps {
  caption?: string;
  showCaption?: boolean;
  action?: ReactNode;
  className?: string;
}

/**
 * Placement 1 — full-viewport calm splash/loading screen with breathing inverted BrandMark.
 * Uses semantic background/foreground tokens from globals.css to avoid wrong-theme flashes.
 */
export function BrandSplash({
  caption,
  showCaption = true,
  action,
  className,
}: BrandSplashProps) {
  const { t } = useLocale();
  const label = caption ?? t.brand.splashCaption;

  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        "flex min-h-dvh w-full flex-col items-center justify-center gap-6 bg-background px-6 text-foreground",
        className,
      )}
    >
      <motion.div
        animate={{ scale: [1, 1.045, 1], opacity: [0.88, 1, 0.88] }}
        transition={{
          duration: 3.2,
          repeat: Infinity,
          ease: "easeInOut",
        }}
        className="flex items-center justify-center"
      >
        <BrandMark size="xl" animated />
      </motion.div>

      {showCaption ? (
        <TextEffect
          as="p"
          delay={0.1}
          className="text-sm font-medium tracking-tight text-muted-foreground"
        >
          {label}
        </TextEffect>
      ) : null}

      {action ? <div className="pt-2">{action}</div> : null}
    </div>
  );
}
