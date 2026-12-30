"use client";

import type { ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import useMeasure from "react-use-measure";
import { directionalStepVariants, SPRING_SMOOTH } from "@/lib/motion";
import { cn } from "@/lib/utils";

export interface TransitionPanelProps {
  activeKey: string | number;
  direction?: 1 | -1;
  children: ReactNode;
  id?: string;
  role?: "tabpanel" | "region";
  ariaLabelledBy?: string;
  className?: string;
  contentClassName?: string;
}

/**
 * Multi-step panel with directional slide and smoothly animated height via react-use-measure
 * to eliminate vertical layout jumps across onboarding steps and tab panels.
 */
export function TransitionPanel({
  activeKey,
  direction = 1,
  children,
  id,
  role,
  ariaLabelledBy,
  className,
  contentClassName,
}: TransitionPanelProps) {
  const [measureRef, bounds] = useMeasure();

  return (
    <motion.div
      id={id}
      role={role}
      aria-labelledby={ariaLabelledBy}
      animate={{ height: bounds.height > 0 ? bounds.height : "auto" }}
      transition={SPRING_SMOOTH}
      className={cn("relative overflow-hidden", className)}
    >
      <div ref={measureRef} className={contentClassName}>
        <AnimatePresence mode="wait" initial={false} custom={direction}>
          <motion.div
            key={activeKey}
            custom={direction}
            variants={directionalStepVariants(direction)}
            initial="initial"
            animate="animate"
            exit="exit"
          >
            {children}
          </motion.div>
        </AnimatePresence>
      </div>
    </motion.div>
  );
}
