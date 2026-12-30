"use client";

import { motion } from "motion/react";
import { EASE_SUBTLE, SPRING_SNAPPY } from "@/lib/motion";
import { cn } from "@/lib/utils";

export interface AnimatedIconProps {
  className?: string;
  size?: number;
  active?: boolean;
  ariaHidden?: boolean;
}

const SVG_BASE = {
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.75,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
};

export function AnimatedCalendarIcon({
  className,
  size = 18,
  active = false,
  ariaHidden = true,
}: AnimatedIconProps) {
  return (
    <motion.svg
      width={size}
      height={size}
      className={cn("shrink-0", className)}
      aria-hidden={ariaHidden || undefined}
      animate={active ? { y: [0, -1.5, 0] } : { y: 0 }}
      transition={SPRING_SNAPPY}
      {...SVG_BASE}
    >
      <rect x="3" y="4" width="18" height="17" rx="2" />
      <line x1="16" y1="2" x2="16" y2="6" />
      <line x1="8" y1="2" x2="8" y2="6" />
      <line x1="3" y1="10" x2="21" y2="10" />
      <motion.rect
        x="8"
        y="13.5"
        width="3.5"
        height="3.5"
        rx="0.75"
        fill="currentColor"
        stroke="none"
        animate={active ? { opacity: 1, scale: 1 } : { opacity: 0.45, scale: 0.9 }}
        style={{ transformOrigin: "9.75px 15.25px" }}
        transition={{ duration: 0.22, ease: EASE_SUBTLE }}
      />
    </motion.svg>
  );
}

export function AnimatedCheckIcon({
  className,
  size = 18,
  active = true,
  ariaHidden = true,
}: AnimatedIconProps) {
  return (
    <svg
      width={size}
      height={size}
      className={cn("shrink-0", className)}
      aria-hidden={ariaHidden || undefined}
      {...SVG_BASE}
    >
      <motion.circle
        cx="12"
        cy="12"
        r="9"
        initial={false}
        animate={active ? { opacity: 0.35 } : { opacity: 0.2 }}
        transition={{ duration: 0.2, ease: EASE_SUBTLE }}
      />
      <motion.path
        d="M8.5 12.2 L10.9 14.6 L15.8 9.6"
        initial={false}
        animate={
          active
            ? { pathLength: 1, opacity: 1 }
            : { pathLength: 0.15, opacity: 0.45 }
        }
        transition={{ duration: 0.34, ease: EASE_SUBTLE }}
      />
    </svg>
  );
}

export function AnimatedClockIcon({
  className,
  size = 18,
  active = false,
  ariaHidden = true,
}: AnimatedIconProps) {
  return (
    <svg
      width={size}
      height={size}
      className={cn("shrink-0", className)}
      aria-hidden={ariaHidden || undefined}
      {...SVG_BASE}
    >
      <circle cx="12" cy="12" r="9" />
      <motion.line
        x1="12"
        y1="12"
        x2="12"
        y2="7"
        animate={active ? { rotate: 360 } : { rotate: 0 }}
        transition={{ duration: 0.65, ease: EASE_SUBTLE }}
        style={{ transformOrigin: "12px 12px" }}
      />
      <motion.line
        x1="12"
        y1="12"
        x2="15.5"
        y2="13.5"
        animate={active ? { rotate: 30 } : { rotate: 0 }}
        transition={SPRING_SNAPPY}
        style={{ transformOrigin: "12px 12px" }}
      />
    </svg>
  );
}

export function AnimatedMicIcon({
  className,
  size = 18,
  active = false,
  ariaHidden = true,
}: AnimatedIconProps) {
  return (
    <svg
      width={size}
      height={size}
      className={cn("shrink-0", className)}
      aria-hidden={ariaHidden || undefined}
      {...SVG_BASE}
    >
      {active ? (
        <motion.circle
          cx="12"
          cy="10"
          r="9"
          strokeWidth={1.25}
          initial={{ opacity: 0.5, scale: 0.72 }}
          animate={{ opacity: [0.45, 0.08, 0.45], scale: [0.85, 1.15, 0.85] }}
          transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}
          style={{ transformOrigin: "12px 10px" }}
        />
      ) : null}
      <rect x="9" y="3" width="6" height="10" rx="3" />
      <path d="M5.5 10.5 A6.5 6.5 0 0 0 18.5 10.5" />
      <line x1="12" y1="17" x2="12" y2="21" />
      <line x1="9" y1="21" x2="15" y2="21" />
    </svg>
  );
}

export function AnimatedSparklesIcon({
  className,
  size = 18,
  active = false,
  ariaHidden = true,
}: AnimatedIconProps) {
  return (
    <svg
      width={size}
      height={size}
      className={cn("shrink-0", className)}
      aria-hidden={ariaHidden || undefined}
      {...SVG_BASE}
    >
      <motion.path
        d="M12 3 L13.8 8.2 L19 10 L13.8 11.8 L12 17 L10.2 11.8 L5 10 L10.2 8.2 Z"
        animate={active ? { scale: [1, 1.08, 1], rotate: [0, 8, 0] } : { scale: 1, rotate: 0 }}
        transition={{ duration: 0.48, ease: EASE_SUBTLE }}
        style={{ transformOrigin: "12px 10px" }}
      />
      <motion.path
        d="M18.5 16 L19.2 18 L21 18.7 L19.2 19.4 L18.5 21.2 L17.8 19.4 L16 18.7 L17.8 18 Z"
        animate={active ? { opacity: 1, scale: 1.12 } : { opacity: 0.65, scale: 1 }}
        transition={SPRING_SNAPPY}
        style={{ transformOrigin: "18.5px 18.6px" }}
      />
    </svg>
  );
}

export function AnimatedSunMoonIcon({
  className,
  size = 18,
  active = false,
  ariaHidden = true,
}: AnimatedIconProps) {
  return (
    <motion.svg
      width={size}
      height={size}
      className={cn("shrink-0", className)}
      aria-hidden={ariaHidden || undefined}
      animate={{ rotate: active ? 180 : 0 }}
      transition={SPRING_SNAPPY}
      {...SVG_BASE}
    >
      <circle cx="12" cy="12" r="4" />
      <line x1="12" y1="3" x2="12" y2="5" />
      <line x1="12" y1="19" x2="12" y2="21" />
      <line x1="3" y1="12" x2="5" y2="12" />
      <line x1="19" y1="12" x2="21" y2="12" />
      <line x1="5.6" y1="5.6" x2="7" y2="7" />
      <line x1="17" y1="17" x2="18.4" y2="18.4" />
      <line x1="18.4" y1="5.6" x2="17" y2="7" />
      <line x1="7" y1="17" x2="5.6" y2="18.4" />
    </motion.svg>
  );
}

export function AnimatedGlobeIcon({
  className,
  size = 18,
  active = false,
  ariaHidden = true,
}: AnimatedIconProps) {
  return (
    <svg
      width={size}
      height={size}
      className={cn("shrink-0", className)}
      aria-hidden={ariaHidden || undefined}
      {...SVG_BASE}
    >
      <circle cx="12" cy="12" r="9" />
      <line x1="3" y1="12" x2="21" y2="12" />
      <motion.ellipse
        cx="12"
        cy="12"
        rx="4"
        ry="9"
        animate={active ? { rx: 5.8 } : { rx: 4 }}
        transition={SPRING_SNAPPY}
      />
    </svg>
  );
}
