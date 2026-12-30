"use client";

import { useSyncExternalStore } from "react";
import { Moon, Sun } from "lucide-react";
import { motion } from "motion/react";
import { useTheme } from "next-themes";
import { useLocale } from "@/lib/i18n/LocaleContext";
import { SPRING_SNAPPY } from "@/lib/motion";
import { cn } from "@/lib/utils";

const emptySubscribe = () => () => {};

export interface ThemeToggleProps {
  className?: string;
}

export function ThemeToggle({ className }: ThemeToggleProps) {
  const { t } = useLocale();
  const { resolvedTheme, setTheme } = useTheme();
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );

  if (!mounted) {
    return (
      <div
        aria-hidden="true"
        className={cn(
          "inline-flex h-9 shrink-0 items-center gap-0.5 rounded-full border border-border bg-card p-1",
          className,
        )}
      >
        <span className="flex h-7 w-7 items-center justify-center rounded-full text-muted-foreground">
          <Sun className="h-3.5 w-3.5" />
        </span>
        <span className="flex h-7 w-7 items-center justify-center rounded-full text-muted-foreground">
          <Moon className="h-3.5 w-3.5" />
        </span>
      </div>
    );
  }

  const activeMode = resolvedTheme === "dark" ? "dark" : "light";

  return (
    <div
      role="group"
      aria-label={t.theme.label}
      className={cn(
        "inline-flex h-9 shrink-0 items-center gap-0.5 rounded-full border border-border bg-card p-1",
        className,
      )}
    >
      <button
        type="button"
        onClick={() => setTheme("light")}
        aria-label={t.theme.switchToLight}
        aria-pressed={activeMode === "light"}
        title={t.theme.light}
        className={cn(
          "relative flex h-7 w-7 items-center justify-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-ring)]",
          activeMode === "light"
            ? "text-background"
            : "text-muted-foreground hover:text-foreground",
        )}
      >
        {activeMode === "light" ? (
          <motion.span
            layoutId="global-theme-indicator"
            transition={SPRING_SNAPPY}
            className="absolute inset-0 rounded-full bg-foreground"
            aria-hidden="true"
          />
        ) : null}
        <Sun className="relative z-10 h-3.5 w-3.5" aria-hidden="true" />
      </button>

      <button
        type="button"
        onClick={() => setTheme("dark")}
        aria-label={t.theme.switchToDark}
        aria-pressed={activeMode === "dark"}
        title={t.theme.dark}
        className={cn(
          "relative flex h-7 w-7 items-center justify-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-ring)]",
          activeMode === "dark"
            ? "text-background"
            : "text-muted-foreground hover:text-foreground",
        )}
      >
        {activeMode === "dark" ? (
          <motion.span
            layoutId="global-theme-indicator"
            transition={SPRING_SNAPPY}
            className="absolute inset-0 rounded-full bg-foreground"
            aria-hidden="true"
          />
        ) : null}
        <Moon className="relative z-10 h-3.5 w-3.5" aria-hidden="true" />
      </button>
    </div>
  );
}
