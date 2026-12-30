"use client";

import { useEffect, useRef } from "react";
import { useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

export type BarVisualizerState =
  | "idle"
  | "connecting"
  | "listening"
  | "thinking"
  | "speaking"
  | "error";

export interface BarVisualizerProps {
  state: BarVisualizerState;
  mediaStream?: MediaStream | null;
  audioLevel?: number;
  barCount?: number;
  muted?: boolean;
  className?: string;
  ariaLabel?: string;
}

function getWindowAudioContext(): (typeof AudioContext) | null {
  if (typeof window === "undefined") {
    return null;
  }
  const win = window as Window & {
    webkitAudioContext?: typeof AudioContext;
  };
  return window.AudioContext ?? win.webkitAudioContext ?? null;
}

/**
 * Computes a gentle symmetrical envelope peaking in the centre bars so both
 * live microphone input and synthetic playback waves look balanced.
 */
function buildBellWeights(count: number): number[] {
  if (count <= 1) {
    return [1];
  }
  const mid = (count - 1) / 2;
  return Array.from({ length: count }, (_, idx) => {
    const distance = Math.abs(idx - mid) / mid;
    return 0.42 + 0.58 * Math.cos(distance * Math.PI * 0.48);
  });
}

/**
 * Lightweight Web Audio API frequency visualiser styled via `--brand-primary`.
 * Zero external audio SDK keys, zero WebGL, zero Three.js, zero Lottie.
 */
export function BarVisualizer({
  state,
  mediaStream = null,
  audioLevel = 0,
  barCount = 20,
  muted = false,
  className,
  ariaLabel,
}: BarVisualizerProps) {
  const prefersReducedMotion = useReducedMotion();
  const safeBarCount = Math.max(8, Math.min(32, Math.round(barCount)));
  const barRefs = useRef<Array<HTMLSpanElement | null>>([]);
  const audioLevelRef = useRef(0);
  const stateRef = useRef<BarVisualizerState>(state);
  const mutedRef = useRef(muted);

  useEffect(() => {
    audioLevelRef.current = Math.max(0, Math.min(1, audioLevel));
  }, [audioLevel]);

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  useEffect(() => {
    mutedRef.current = muted;
  }, [muted]);

  useEffect(() => {
    const weights = buildBellWeights(safeBarCount);
    const applyBar = (index: number, scale: number, opacity: number) => {
      const node = barRefs.current[index];
      if (!node) {
        return;
      }
      const clampedScale = Math.max(0.14, Math.min(1, scale));
      node.style.transform = `scaleY(${clampedScale.toFixed(3)})`;
      node.style.opacity = opacity.toFixed(3);
    };

    if (prefersReducedMotion) {
      for (let i = 0; i < safeBarCount; i += 1) {
        const w = weights[i] ?? 0.6;
        const resting =
          state === "error"
            ? 0.16
            : state === "listening" || state === "speaking"
              ? 0.28 + w * 0.32
              : state === "thinking" || state === "connecting"
                ? 0.22 + w * 0.18
                : 0.18;
        applyBar(i, resting, state === "error" ? 0.35 : 0.72);
      }
      return;
    }

    let rafId = 0;
    let audioContext: AudioContext | null = null;
    let sourceNode: MediaStreamAudioSourceNode | null = null;
    let analyser: AnalyserNode | null = null;
    let freqData: Uint8Array<ArrayBuffer> | null = null;

    if (mediaStream && mediaStream.getAudioTracks().length > 0 && !muted) {
      const AudioCtx = getWindowAudioContext();
      if (AudioCtx) {
        try {
          audioContext = new AudioCtx();
          analyser = audioContext.createAnalyser();
          analyser.fftSize = 128;
          analyser.smoothingTimeConstant = 0.76;
          sourceNode = audioContext.createMediaStreamSource(mediaStream);
          sourceNode.connect(analyser);
          const buffer = new ArrayBuffer(analyser.frequencyBinCount);
          freqData = new Uint8Array(buffer);
          if (audioContext.state === "suspended") {
            void audioContext.resume().catch(() => {});
          }
        } catch {
          analyser = null;
          freqData = null;
        }
      }
    }

    const startTime = performance.now();

    const tick = (now: number) => {
      const elapsed = (now - startTime) / 1000;
      const currentState = stateRef.current;
      const isMuted = mutedRef.current;
      const level = audioLevelRef.current;

      let hasLiveBins = false;
      if (
        analyser &&
        freqData &&
        !isMuted &&
        currentState === "listening"
      ) {
        analyser.getByteFrequencyData(freqData);
        hasLiveBins = true;
      }

      for (let i = 0; i < safeBarCount; i += 1) {
        const w = weights[i] ?? 0.6;
        const phase = i * 0.42;

        if (currentState === "error") {
          applyBar(i, 0.16, 0.3);
          continue;
        }

        if (isMuted && currentState === "listening") {
          applyBar(i, 0.16, 0.35);
          continue;
        }

        if (hasLiveBins && freqData) {
          // Sample speech-rich lower/mid frequency bins across the bar strip.
          const usableBins = Math.max(1, Math.floor(freqData.length * 0.72));
          const ratio = i / Math.max(1, safeBarCount - 1);
          const binIndex = Math.min(
            freqData.length - 1,
            Math.floor(Math.abs(ratio - 0.5) * 2 * (usableBins - 1)),
          );
          const rawEnergy = (freqData[binIndex] ?? 0) / 255;
          const boosted = Math.pow(rawEnergy, 0.78);
          const idleRipple = 0.04 * (0.5 + 0.5 * Math.sin(elapsed * 2.2 + phase));
          const scale = 0.16 + Math.min(0.84, boosted * 0.88 * w + idleRipple);
          applyBar(i, scale, 0.5 + Math.min(0.5, boosted * 0.55));
          continue;
        }

        if (currentState === "speaking") {
          const wave =
            0.5 +
            0.5 *
              Math.sin(elapsed * 6.4 - phase) *
              Math.cos(elapsed * 2.9 + i * 0.18);
          const amplitude = level > 0.05 ? 0.32 + level * 0.68 : 0.66;
          const scale = 0.18 + wave * amplitude * w * 0.82;
          applyBar(i, scale, 0.58 + wave * 0.42);
          continue;
        }

        if (currentState === "thinking") {
          const wave = 0.5 + 0.5 * Math.sin(elapsed * 3.4 - phase * 1.15);
          const scale = 0.16 + wave * w * 0.46;
          applyBar(i, scale, 0.42 + wave * 0.44);
          continue;
        }

        if (currentState === "connecting") {
          const pulse = 0.5 + 0.5 * Math.sin(elapsed * 4.2 - phase * 0.85);
          const scale = 0.16 + pulse * w * 0.34;
          applyBar(i, scale, 0.35 + pulse * 0.38);
          continue;
        }

        if (currentState === "listening") {
          const fallbackWave =
            0.5 + 0.5 * Math.sin(elapsed * 4.6 + phase);
          const scale = 0.16 + (0.12 + level * 0.68) * (0.45 + 0.55 * fallbackWave) * w;
          applyBar(i, scale, 0.48 + level * 0.48);
          continue;
        }

        // Idle calm resting contour.
        const breath = 0.5 + 0.5 * Math.sin(elapsed * 1.4 + phase * 0.5);
        applyBar(i, 0.15 + breath * w * 0.1, 0.32 + breath * 0.16);
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      try {
        sourceNode?.disconnect();
      } catch {
        // Ignore disconnect errors during teardown.
      }
      if (audioContext) {
        void audioContext.close().catch(() => {});
      }
    };
  }, [mediaStream, muted, prefersReducedMotion, safeBarCount, state]);

  return (
    <div
      role={ariaLabel ? "img" : undefined}
      aria-label={ariaLabel}
      aria-hidden={ariaLabel ? undefined : true}
      className={cn(
        "flex h-12 items-center justify-center gap-1 px-2",
        className,
      )}
    >
      {Array.from({ length: safeBarCount }, (_, index) => (
        <span
          key={index}
          ref={(el) => {
            barRefs.current[index] = el;
          }}
          className="h-full w-1 origin-center rounded-full transition-colors duration-200 will-change-transform"
          style={{
            backgroundColor:
              state === "error"
                ? "var(--muted-foreground)"
                : "var(--brand-primary)",
            transform: "scaleY(0.18)",
            opacity: state === "error" ? 0.3 : 0.45,
          }}
        />
      ))}
    </div>
  );
}
