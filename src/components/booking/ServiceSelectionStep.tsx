"use client";

import { ChevronRight, Clock } from "lucide-react";
import { motion } from "motion/react";
import { AnimatedCheckIcon } from "@/components/icons/AnimatedIcons";
import { MorphingSurface } from "@/components/motion/MorphingSurface";
import { useLocale } from "@/lib/i18n/LocaleContext";
import { formatCurrency } from "@/lib/i18n/formatters";
import { listContainerVariants, listItemVariants } from "@/lib/motion";
import { formatTemplate } from "@/lib/onboarding/helpers";
import { cn } from "@/lib/utils";
import type { ServiceItem } from "@/types/domain";

export interface ServiceSelectionStepProps {
  services: ReadonlyArray<ServiceItem>;
  selectedServiceId: string | null;
  onSelectService: (serviceId: string) => void;
}

export function ServiceSelectionStep({
  services,
  selectedServiceId,
  onSelectService,
}: ServiceSelectionStepProps) {
  const { locale, t } = useLocale();

  return (
    <section aria-labelledby="step-service-heading" className="space-y-5">
      <div className="space-y-1">
        <h2
          id="step-service-heading"
          className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl"
        >
          {t.booking.selectService}
        </h2>
        <p className="text-sm text-muted-foreground">
          {t.booking.selectServiceSubtitle}
        </p>
      </div>

      {services.length === 0 ? (
        <div className="border-y border-border/80 py-10 text-center text-sm text-muted-foreground">
          {t.booking.noServicesAvailable}
        </div>
      ) : (
        <motion.div
          variants={listContainerVariants}
          initial="initial"
          animate="animate"
          className="flex flex-col gap-3"
        >
          {services.map((service) => {
            const isSelected = service.id === selectedServiceId;
            return (
              <motion.div key={service.id} variants={listItemVariants}>
                <MorphingSurface
                  onClick={() => onSelectService(service.id)}
                  ariaPressed={isSelected}
                  className={cn(
                    "group flex min-h-20 w-full items-start justify-between gap-4 rounded-xl border px-4 py-4 transition-colors sm:items-center sm:px-5",
                    isSelected
                      ? "bg-[var(--brand-soft)]/50 border-[var(--brand-primary)]"
                      : "border-border bg-card hover:bg-muted/40",
                  )}
                >
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-foreground sm:text-base">
                        {service.name}
                      </span>
                      {isSelected ? (
                        <span
                          className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium"
                          style={{
                            backgroundColor: "var(--brand-primary)",
                            color: "var(--brand-primary-foreground)",
                          }}
                        >
                          <AnimatedCheckIcon size={12} active />
                          {t.booking.selectedBadge}
                        </span>
                      ) : null}
                    </div>

                    {service.description ? (
                      <p className="text-sm leading-relaxed text-muted-foreground">
                        {service.description}
                      </p>
                    ) : null}

                    <div className="flex flex-wrap items-center gap-3 pt-0.5 text-xs text-muted-foreground">
                      <span className="inline-flex items-center gap-1 font-medium tabular-nums">
                        <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        {formatTemplate(t.booking.durationTemplate, {
                          minutes: service.durationMinutes,
                        })}
                      </span>
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-col items-end justify-between gap-2 sm:flex-row sm:items-center sm:gap-3">
                    <span className="font-mono text-sm font-semibold text-foreground tabular-nums sm:text-base">
                      {formatCurrency(
                        service.priceAmount,
                        service.currency,
                        locale,
                      )}
                    </span>
                    <ChevronRight
                      className="h-4 w-4 text-muted-foreground transition-transform group-hover:translate-x-0.5"
                      aria-hidden="true"
                    />
                  </div>
                </MorphingSurface>
              </motion.div>
            );
          })}
        </motion.div>
      )}

      <p className="text-xs leading-relaxed text-muted-foreground">
        {t.booking.paymentOutsideNote}
      </p>
    </section>
  );
}
