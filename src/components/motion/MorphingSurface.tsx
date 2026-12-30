"use client";

import Link from "next/link";
import type { CSSProperties, MouseEventHandler, ReactNode } from "react";
import { motion } from "motion/react";
import { SPRING_SNAPPY } from "@/lib/motion";
import { cn } from "@/lib/utils";

export interface MorphingSurfaceProps {
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
  href?: string;
  onClick?: MouseEventHandler<HTMLButtonElement>;
  type?: "button" | "submit" | "reset";
  disabled?: boolean;
  ariaLabel?: string;
  ariaPressed?: boolean;
  interactive?: boolean;
}

const FOCUS_RING_CLASSES =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-ring)] focus-visible:ring-offset-2 focus-visible:ring-offset-background";

/**
 * Accessible tactile wrapper for clickable cards, service options, and time slots.
 * Supports Next.js Link navigation (href), button action (onClick), or static surface.
 */
export function MorphingSurface({
  children,
  className,
  style,
  href,
  onClick,
  type = "button",
  disabled = false,
  ariaLabel,
  ariaPressed,
  interactive = true,
}: MorphingSurfaceProps) {
  const hoverMotion = interactive && !disabled ? { y: -1 } : undefined;
  const tapMotion = interactive && !disabled ? { scale: 0.985 } : undefined;

  if (href && !disabled) {
    return (
      <Link
        href={href}
        aria-label={ariaLabel}
        className={cn("block rounded-lg", FOCUS_RING_CLASSES)}
      >
        <motion.div
          style={style}
          whileHover={hoverMotion}
          whileTap={tapMotion}
          transition={SPRING_SNAPPY}
          className={cn("h-full w-full", className)}
        >
          {children}
        </motion.div>
      </Link>
    );
  }

  if (onClick) {
    return (
      <motion.button
        type={type}
        onClick={onClick}
        disabled={disabled}
        aria-label={ariaLabel}
        aria-pressed={ariaPressed}
        style={style}
        whileHover={hoverMotion}
        whileTap={tapMotion}
        transition={SPRING_SNAPPY}
        className={cn(
          "text-left disabled:pointer-events-none disabled:opacity-50",
          FOCUS_RING_CLASSES,
          className,
        )}
      >
        {children}
      </motion.button>
    );
  }

  return (
    <motion.div
      style={style}
      whileHover={hoverMotion}
      whileTap={tapMotion}
      transition={SPRING_SNAPPY}
      className={className}
    >
      {children}
    </motion.div>
  );
}
