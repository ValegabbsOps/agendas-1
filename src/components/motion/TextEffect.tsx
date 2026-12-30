"use client";

import type { ReactNode } from "react";
import { motion } from "motion/react";
import { EASE_SUBTLE } from "@/lib/motion";

export type TextEffectTag = "p" | "span" | "h1" | "h2" | "h3" | "div";

export interface TextEffectProps {
  children: ReactNode;
  as?: TextEffectTag;
  delay?: number;
  className?: string;
}

const MOTION_TAGS = {
  p: motion.p,
  span: motion.span,
  h1: motion.h1,
  h2: motion.h2,
  h3: motion.h3,
  div: motion.div,
} as const;

/**
 * Clean editorial entrance (opacity 0, y 6, blur 4px -> crisp in 220ms).
 * Subordinated to <MotionConfig reducedMotion="user">.
 */
export function TextEffect({
  children,
  as = "p",
  delay = 0,
  className,
}: TextEffectProps) {
  const Component = MOTION_TAGS[as];

  return (
    <Component
      initial={{ opacity: 0, y: 6, filter: "blur(4px)" }}
      animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      transition={{ duration: 0.22, delay, ease: EASE_SUBTLE }}
      className={className}
    >
      {children}
    </Component>
  );
}
