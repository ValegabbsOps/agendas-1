"use client";

import { motion, useReducedMotion } from "motion/react";
import { EASE_SUBTLE, SPRING_SMOOTH } from "@/lib/motion";
import { cn } from "@/lib/utils";

export type VoiceOrbState =
  | "idle"
  | "connecting"
  | "listening"
  | "thinking"
  | "speaking"
  | "error";

export interface VoiceOrbProps {
  state: VoiceOrbState;
  audioLevel: number;
  size?: number;
  className?: string;
  ariaLabel?: string;
}

/**
 * Lightweight inline SVG Voice Orb driven purely by `motion/react` and
 * `--brand-primary` / `--brand-soft` tokens. Crisp in Light and Dark themes.
 * Zero Three.js, zero WebGL, zero Lottie.
 */
export function VoiceOrb({
  state,
  audioLevel,
  size = 132,
  className,
  ariaLabel,
}: VoiceOrbProps) {
  const prefersReducedMotion = useReducedMotion();
  const level = Math.max(0, Math.min(1, Number.isFinite(audioLevel) ? audioLevel : 0));

  const outerScale =
    state === "listening"
      ? 1 + level * 0.14
      : state === "speaking"
        ? 1.03 + level * 0.16
        : state === "thinking"
          ? 1.02
          : state === "error"
            ? 0.96
            : 1;

  const coreScale =
    state === "listening"
      ? 1 + level * 0.12
      : state === "speaking"
        ? 1.04 + level * 0.14
        : state === "error"
          ? 0.9
          : 1;

  const primaryStroke =
    state === "error" ? "var(--muted-foreground)" : "var(--brand-primary)";
  const softFill = state === "error" ? "var(--muted)" : "var(--brand-soft)";
  const ringOpacity = state === "error" ? 0.35 : 1;

  return (
    <div
      role={ariaLabel ? "img" : undefined}
      aria-label={ariaLabel}
      aria-hidden={ariaLabel ? undefined : true}
      className={cn(
        "relative flex shrink-0 items-center justify-center select-none",
        className,
      )}
      style={{ width: size, height: size }}
    >
      <svg
        width={size}
        height={size}
        viewBox="0 0 140 140"
        fill="none"
        className="overflow-visible"
      >
        {/* Outer atmospheric soft ring */}
        <motion.circle
          cx="70"
          cy="70"
          r="58"
          fill={softFill}
          initial={false}
          animate={
            prefersReducedMotion
              ? { scale: 1, opacity: state === "error" ? 0.45 : 0.72 }
              : state === "idle"
                ? { scale: [1, 1.04, 1], opacity: [0.52, 0.72, 0.52] }
                : state === "speaking"
                  ? { scale: outerScale, opacity: 0.75 + level * 0.2 }
                  : state === "listening"
                    ? { scale: outerScale, opacity: 0.65 + level * 0.25 }
                    : state === "thinking"
                      ? { scale: [0.98, 1.045, 0.98], opacity: [0.55, 0.78, 0.55] }
                      : state === "connecting"
                        ? { scale: [0.97, 1.02, 0.97], opacity: [0.48, 0.68, 0.48] }
                        : { scale: 0.96, opacity: 0.42 }
          }
          transition={
            prefersReducedMotion
              ? { duration: 0.2, ease: EASE_SUBTLE }
              : state === "idle"
                ? { duration: 4.4, repeat: Infinity, ease: "easeInOut" }
                : state === "thinking"
                  ? { duration: 2.2, repeat: Infinity, ease: "easeInOut" }
                  : state === "connecting"
                    ? { duration: 1.8, repeat: Infinity, ease: "easeInOut" }
                    : { duration: 0.14, ease: EASE_SUBTLE }
          }
          style={{ transformOrigin: "70px 70px" }}
        />

        {/* Subtle geometric hairline guide circle */}
        <motion.circle
          cx="70"
          cy="70"
          r="50"
          stroke={primaryStroke}
          strokeWidth="1"
          initial={false}
          animate={{ opacity: state === "error" ? 0.22 : 0.24 }}
          transition={{ duration: 0.24, ease: EASE_SUBTLE }}
        />

        {/* Rotating orbital arc layer (connecting / thinking / speaking) */}
        <motion.g
          style={{ transformOrigin: "70px 70px" }}
          animate={
            prefersReducedMotion
              ? { rotate: 0, opacity: ringOpacity * 0.4 }
              : state === "connecting"
                ? { rotate: 360, opacity: 0.78 }
                : state === "thinking"
                  ? { rotate: 360, opacity: 0.72 }
                  : state === "speaking"
                    ? { rotate: -360, opacity: 0.55 }
                    : state === "listening"
                      ? { rotate: 0, opacity: 0.5 + level * 0.35 }
                      : { rotate: 0, opacity: state === "error" ? 0.2 : 0.28 }
          }
          transition={
            prefersReducedMotion
              ? { duration: 0.2 }
              : state === "connecting"
                ? { duration: 3.2, repeat: Infinity, ease: "linear" }
                : state === "thinking"
                  ? { duration: 5.5, repeat: Infinity, ease: "linear" }
                  : state === "speaking"
                    ? { duration: 10, repeat: Infinity, ease: "linear" }
                    : { duration: 0.3, ease: EASE_SUBTLE }
          }
        >
          <path
            d="M 70 18 A 52 52 0 0 1 119 52"
            stroke={primaryStroke}
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <path
            d="M 70 122 A 52 52 0 0 1 21 88"
            stroke={primaryStroke}
            strokeWidth="1.6"
            strokeLinecap="round"
            opacity="0.65"
          />
        </motion.g>

        {/* Secondary concentric inner organic ring */}
        <motion.circle
          cx="70"
          cy="70"
          r="39"
          stroke={primaryStroke}
          strokeWidth={state === "speaking" || state === "listening" ? 1.8 : 1.25}
          initial={false}
          animate={
            prefersReducedMotion
              ? { scale: 1, opacity: state === "error" ? 0.26 : 0.52 }
              : state === "speaking"
                ? { scale: 1 + level * 0.11, opacity: 0.58 + level * 0.35 }
                : state === "listening"
                  ? { scale: 1 + level * 0.08, opacity: 0.48 + level * 0.4 }
                  : state === "thinking"
                    ? { scale: [0.95, 1.03, 0.95], opacity: [0.42, 0.72, 0.42] }
                    : { scale: 1, opacity: state === "error" ? 0.24 : 0.36 }
          }
          transition={
            prefersReducedMotion
              ? { duration: 0.2 }
              : state === "thinking"
                ? { duration: 2.1, repeat: Infinity, ease: "easeInOut" }
                : { duration: 0.16, ease: EASE_SUBTLE }
          }
          style={{ transformOrigin: "70px 70px" }}
        />

        {/* Crisp central voice core */}
        <motion.circle
          cx="70"
          cy="70"
          r="25"
          fill={primaryStroke}
          initial={false}
          animate={
            prefersReducedMotion
              ? { scale: 1, opacity: state === "error" ? 0.38 : 0.92 }
              : state === "idle"
                ? { scale: [1, 1.035, 1], opacity: 0.9 }
                : state === "connecting"
                  ? { scale: [0.94, 1, 0.94], opacity: 0.85 }
                  : { scale: coreScale, opacity: state === "error" ? 0.38 : 0.96 }
          }
          transition={
            prefersReducedMotion
              ? { duration: 0.2 }
              : state === "idle"
                ? { duration: 4.4, repeat: Infinity, ease: "easeInOut" }
                : state === "connecting"
                  ? { duration: 1.6, repeat: Infinity, ease: "easeInOut" }
                  : SPRING_SMOOTH
          }
          style={{ transformOrigin: "70px 70px" }}
        />

        {/* Minimalist monochromatic tapered arch echo inside core */}
        <motion.path
          d="M 59 64 C 62 74, 78 74, 81 64 C 77 70, 63 70, 59 64 Z"
          fill="var(--brand-primary-foreground)"
          initial={false}
          animate={{
            opacity: state === "error" ? 0.55 : 0.95,
            scale: state === "speaking" && !prefersReducedMotion ? 1 + level * 0.18 : 1,
          }}
          transition={{ duration: 0.14, ease: EASE_SUBTLE }}
          style={{ transformOrigin: "70px 69px" }}
        />
      </svg>
    </div>
  );
}
