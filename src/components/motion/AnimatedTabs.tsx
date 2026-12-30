"use client";

import { useRef, type KeyboardEvent, type ReactNode } from "react";
import { motion } from "motion/react";
import { SPRING_SNAPPY } from "@/lib/motion";
import { cn } from "@/lib/utils";

export interface AnimatedTabItem<T extends string> {
  value: T;
  label: string;
  icon?: ReactNode;
  disabled?: boolean;
}

export interface AnimatedTabsProps<T extends string> {
  items: ReadonlyArray<AnimatedTabItem<T>>;
  value: T;
  onValueChange: (value: T) => void;
  layoutId: string;
  ariaLabel: string;
  idPrefix?: string;
  size?: "sm" | "md";
  fullWidth?: boolean;
  className?: string;
}

export function AnimatedTabs<T extends string>({
  items,
  value,
  onValueChange,
  layoutId,
  ariaLabel,
  idPrefix,
  size = "md",
  fullWidth = false,
  className,
}: AnimatedTabsProps<T>) {
  const tabRefs = useRef<Map<T, HTMLButtonElement | null>>(new Map());

  function focusAndSelect(item: AnimatedTabItem<T>): void {
    onValueChange(item.value);
    const node = tabRefs.current.get(item.value);
    node?.focus();
  }

  function handleKeyDown(
    event: KeyboardEvent<HTMLButtonElement>,
    currentValue: T,
  ): void {
    const enabled = items.filter((item) => !item.disabled);
    if (enabled.length === 0) {
      return;
    }

    const currentIndex = enabled.findIndex((item) => item.value === currentValue);
    if (currentIndex === -1) {
      return;
    }

    let nextItem: AnimatedTabItem<T> | undefined;

    switch (event.key) {
      case "ArrowRight":
        event.preventDefault();
        nextItem = enabled[(currentIndex + 1) % enabled.length];
        break;
      case "ArrowLeft":
        event.preventDefault();
        nextItem = enabled[(currentIndex - 1 + enabled.length) % enabled.length];
        break;
      case "Home":
        event.preventDefault();
        nextItem = enabled[0];
        break;
      case "End":
        event.preventDefault();
        nextItem = enabled[enabled.length - 1];
        break;
      default:
        return;
    }

    if (nextItem) {
      focusAndSelect(nextItem);
    }
  }

  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={cn(
        "inline-flex items-center gap-1 rounded-full border border-border bg-muted/60 p-1",
        fullWidth && "w-full",
        className,
      )}
    >
      {items.map((item) => {
        const isSelected = item.value === value;
        const tabId = idPrefix ? `${idPrefix}-tab-${item.value}` : undefined;
        const panelId = idPrefix
          ? `${idPrefix}-panel-${item.value}`
          : undefined;

        return (
          <button
            key={item.value}
            ref={(el) => {
              tabRefs.current.set(item.value, el);
            }}
            id={tabId}
            type="button"
            role="tab"
            aria-selected={isSelected}
            aria-controls={panelId}
            tabIndex={isSelected ? 0 : -1}
            disabled={item.disabled}
            onClick={() => onValueChange(item.value)}
            onKeyDown={(event) => handleKeyDown(event, item.value)}
            className={cn(
              "relative inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-full font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-ring)] disabled:pointer-events-none disabled:opacity-50",
              fullWidth && "flex-1",
              size === "sm" ? "h-7 px-3 text-xs" : "h-8 px-3.5 text-xs sm:text-sm",
              isSelected
                ? "text-foreground"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {isSelected ? (
              <motion.span
                layoutId={layoutId}
                transition={SPRING_SNAPPY}
                className="absolute inset-0 rounded-full bg-card shadow-xs"
                aria-hidden="true"
              />
            ) : null}
            {item.icon ? (
              <span className="relative z-10 flex shrink-0 items-center">
                {item.icon}
              </span>
            ) : null}
            <span className="relative z-10">{item.label}</span>
          </button>
        );
      })}
    </div>
  );
}
