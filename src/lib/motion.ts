import type { Variants } from "motion/react";

/**
 * Calibrated motion physics inspired by Apple / Linear / Cal.com.
 * Tactile, crisp, and restrained — always subordinated to <MotionConfig reducedMotion="user">.
 */
export const SPRING_SNAPPY = {
  type: "spring" as const,
  stiffness: 420,
  damping: 32,
  mass: 0.8,
};

export const SPRING_SMOOTH = {
  type: "spring" as const,
  stiffness: 260,
  damping: 28,
  mass: 1,
};

export const EASE_SUBTLE = [0.22, 1, 0.36, 1] as const;

export const STAGGER_FAST = 0.035;
export const STAGGER_DEFAULT = 0.05;

export const fadeUpVariants: Variants = {
  initial: { opacity: 0, y: 8 },
  animate: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.24, ease: EASE_SUBTLE },
  },
  exit: {
    opacity: 0,
    y: -6,
    transition: { duration: 0.16, ease: EASE_SUBTLE },
  },
};

export const scaleInVariants: Variants = {
  initial: { opacity: 0, scale: 0.96 },
  animate: {
    opacity: 1,
    scale: 1,
    transition: SPRING_SNAPPY,
  },
  exit: {
    opacity: 0,
    scale: 0.96,
    transition: { duration: 0.15, ease: EASE_SUBTLE },
  },
};

export function directionalStepVariants(direction: 1 | -1): Variants {
  return {
    initial: (custom?: 1 | -1) => ({
      opacity: 0,
      x: (custom ?? direction) * 24,
    }),
    animate: {
      opacity: 1,
      x: 0,
      transition: SPRING_SMOOTH,
    },
    exit: (custom?: 1 | -1) => ({
      opacity: 0,
      x: (custom ?? direction) * -24,
      transition: { duration: 0.18, ease: EASE_SUBTLE },
    }),
  };
}

export const listContainerVariants: Variants = {
  initial: { opacity: 0 },
  animate: {
    opacity: 1,
    transition: {
      staggerChildren: STAGGER_DEFAULT,
      delayChildren: 0.02,
    },
  },
  exit: {
    opacity: 0,
    transition: { duration: 0.14, ease: EASE_SUBTLE },
  },
};

export const listItemVariants: Variants = {
  initial: { opacity: 0, y: 6 },
  animate: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.22, ease: EASE_SUBTLE },
  },
  exit: {
    opacity: 0,
    y: -4,
    transition: { duration: 0.12, ease: EASE_SUBTLE },
  },
};
