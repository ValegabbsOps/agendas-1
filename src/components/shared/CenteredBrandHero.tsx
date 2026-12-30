"use client";

import type { ReactNode } from "react";
import { motion } from "motion/react";
import { BrandMark } from "@/components/brand/BrandMark";
import { TextEffect } from "@/components/motion/TextEffect";
import { EASE_SUBTLE } from "@/lib/motion";
import { cn } from "@/lib/utils";

export interface CenteredBrandHeroProps {
  title: string;
  subtitle?: string;
  as?: "h1" | "h2";
  animated?: boolean;
  children?: ReactNode;
  className?: string;
}

/**
 * Placement 3 — centred BrandMark above heading and concise subtitle.
 * Ready for /login, /onboarding, dashboard empty states, and overview screens.
 */
export function CenteredBrandHero({
  title,
  subtitle,
  as = "h1",
  animated = true,
  children,
  className,
}: CenteredBrandHeroProps) {
  return (
    <section
      className={cn(
        "mx-auto flex w-full max-w-2xl flex-col items-center text-center",
        className,
      )}
    >
      <div className="mb-5 flex items-center justify-center">
        <BrandMark size="lg" animated={animated} />
      </div>

      <TextEffect
        as={as}
        className={cn(
          "font-semibold tracking-tight text-foreground text-balance",
          as === "h1" ? "text-3xl sm:text-4xl" : "text-2xl sm:text-3xl",
        )}
      >
        {title}
      </TextEffect>

      {subtitle ? (
        <motion.p
          initial={animated ? { opacity: 0, y: 6 } : false}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.24, delay: 0.08, ease: EASE_SUBTLE }}
          className="mt-3 max-w-xl text-sm leading-relaxed text-muted-foreground sm:text-base text-pretty"
        >
          {subtitle}
        </motion.p>
      ) : null}

      {children ? (
        <motion.div
          initial={animated ? { opacity: 0, y: 6 } : false}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.24, delay: 0.14, ease: EASE_SUBTLE }}
          className="mt-6 flex flex-wrap items-center justify-center gap-3"
        >
          {children}
        </motion.div>
      ) : null}
    </section>
  );
}
