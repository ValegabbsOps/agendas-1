"use client";

import { useEffect, useRef } from "react";
import {
  Briefcase,
  CheckCircle2,
  LayoutGrid,
  Loader2,
  RefreshCw,
  Scissors,
  Sparkles,
  Stethoscope,
  UserRound,
  XCircle,
} from "lucide-react";
import { Controller, useWatch, type UseFormReturn } from "react-hook-form";
import { MorphingSurface } from "@/components/motion/MorphingSurface";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useLocale } from "@/lib/i18n/LocaleContext";
import {
  BUSINESS_CATEGORIES,
  TIMEZONE_OPTIONS,
  formatTemplate,
  slugifyBusinessName,
  translateValidationMessage,
} from "@/lib/onboarding/helpers";
import { getRepository } from "@/lib/repositories";
import { cn } from "@/lib/utils";
import {
  RESERVED_SLUGS,
  slugSchema,
  type OnboardingFormValues,
} from "@/lib/validation/schemas";
import type { BusinessCategory } from "@/types/domain";

export type SlugAvailabilityStatus =
  | "idle"
  | "checking"
  | "available"
  | "taken"
  | "reserved"
  | "invalid";

export interface StepBusinessIdentityProps {
  form: UseFormReturn<OnboardingFormValues>;
  excludePartnerId?: string;
  slugManuallyEdited: boolean;
  onSlugManuallyEditedChange: (edited: boolean) => void;
  slugStatus: SlugAvailabilityStatus;
  onSlugStatusChange: (status: SlugAvailabilityStatus) => void;
}

const CATEGORY_ICON_MAP: Record<BusinessCategory, typeof Sparkles> = {
  clinic: Stethoscope,
  salon: Scissors,
  barbershop: UserRound,
  aesthetics: Sparkles,
  consultancy: Briefcase,
  other: LayoutGrid,
};

export function StepBusinessIdentity({
  form,
  excludePartnerId,
  slugManuallyEdited,
  onSlugManuallyEditedChange,
  slugStatus,
  onSlugStatusChange,
}: StepBusinessIdentityProps) {
  const { t } = useLocale();
  const requestCounterRef = useRef(0);

  const businessName = useWatch({ control: form.control, name: "businessName" });
  const slug = useWatch({ control: form.control, name: "slug" });
  const description = useWatch({ control: form.control, name: "description" });

  useEffect(() => {
    const trimmed = (slug ?? "").trim().toLowerCase();
    const timer = window.setTimeout(() => {
      if (!trimmed) {
        onSlugStatusChange("idle");
        return;
      }
      if (RESERVED_SLUGS.has(trimmed)) {
        onSlugStatusChange("reserved");
        return;
      }
      const parsed = slugSchema.safeParse(trimmed);
      if (!parsed.success) {
        onSlugStatusChange("invalid");
        return;
      }

      const currentRequest = requestCounterRef.current + 1;
      requestCounterRef.current = currentRequest;
      onSlugStatusChange("checking");

      void getRepository()
        .isSlugAvailable(trimmed, excludePartnerId)
        .then((available) => {
          if (requestCounterRef.current !== currentRequest) {
            return;
          }
          onSlugStatusChange(available ? "available" : "taken");
        })
        .catch(() => {
          if (requestCounterRef.current !== currentRequest) {
            return;
          }
          onSlugStatusChange("idle");
        });
    }, 320);

    return () => {
      window.clearTimeout(timer);
    };
  }, [slug, excludePartnerId, onSlugStatusChange]);

  const errors = form.formState.errors;

  const categoryLabels: Record<
    BusinessCategory,
    { label: string; desc: string }
  > = {
    clinic: { label: t.categories.clinic, desc: t.categories.clinicDesc },
    salon: { label: t.categories.salon, desc: t.categories.salonDesc },
    barbershop: {
      label: t.categories.barbershop,
      desc: t.categories.barbershopDesc,
    },
    aesthetics: {
      label: t.categories.aesthetics,
      desc: t.categories.aestheticsDesc,
    },
    consultancy: {
      label: t.categories.consultancy,
      desc: t.categories.consultancyDesc,
    },
    other: { label: t.categories.other, desc: t.categories.otherDesc },
  };

  const normalizedSlugPreview = (slug ?? "").trim().toLowerCase() || t.onboarding.identity.slugPlaceholder;

  return (
    <div className="space-y-8">
      <div className="space-y-1.5">
        <h2 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
          {t.onboarding.identity.heading}
        </h2>
        <p className="text-sm text-muted-foreground">
          {t.onboarding.identity.subtitle}
        </p>
      </div>

      <div className="grid gap-6 sm:grid-cols-2">
        <div className="space-y-2 sm:col-span-2">
          <Label htmlFor="onb-business-name">
            {t.onboarding.identity.businessNameLabel}
          </Label>
          <Controller
            control={form.control}
            name="businessName"
            render={({ field }) => (
              <Input
                id="onb-business-name"
                placeholder={t.onboarding.identity.businessNamePlaceholder}
                aria-invalid={Boolean(errors.businessName)}
                value={field.value}
                onBlur={field.onBlur}
                onChange={(event) => {
                  const nextName = event.target.value;
                  field.onChange(nextName);
                  if (!slugManuallyEdited) {
                    const generated = slugifyBusinessName(nextName);
                    form.setValue("slug", generated, {
                      shouldDirty: true,
                      shouldValidate: false,
                    });
                  }
                }}
              />
            )}
          />
          {errors.businessName ? (
            <p className="text-xs text-destructive">
              {translateValidationMessage(errors.businessName.message, t)}
            </p>
          ) : null}
        </div>

        <div className="space-y-2.5 sm:col-span-2">
          <Label>{t.onboarding.identity.categoryLabel}</Label>
          <Controller
            control={form.control}
            name="category"
            render={({ field }) => (
              <div
                role="group"
                aria-label={t.onboarding.identity.categoryLabel}
                className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3"
              >
                {BUSINESS_CATEGORIES.map((categoryKey) => {
                  const Icon = CATEGORY_ICON_MAP[categoryKey];
                  const isSelected = field.value === categoryKey;
                  const meta = categoryLabels[categoryKey];
                  return (
                    <MorphingSurface
                      key={categoryKey}
                      onClick={() => field.onChange(categoryKey)}
                      ariaPressed={isSelected}
                      className={cn(
                        "flex flex-col items-start gap-2 rounded-lg border p-3.5 transition-colors",
                        isSelected
                          ? "border-[var(--brand-primary)] bg-[var(--brand-soft)] text-[var(--brand-soft-foreground)]"
                          : "border-border bg-card text-foreground hover:bg-muted/50",
                      )}
                    >
                      <div className="flex w-full items-center justify-between gap-2">
                        <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                        {isSelected ? (
                          <span
                            className="h-2 w-2 rounded-full bg-[var(--brand-primary)]"
                            aria-hidden="true"
                          />
                        ) : null}
                      </div>
                      <div className="space-y-0.5">
                        <p className="text-sm font-medium leading-tight">
                          {meta.label}
                        </p>
                        <p
                          className={cn(
                            "text-xs leading-snug",
                            isSelected
                              ? "opacity-85"
                              : "text-muted-foreground",
                          )}
                        >
                          {meta.desc}
                        </p>
                      </div>
                    </MorphingSurface>
                  );
                })}
              </div>
            )}
          />
        </div>

        <div className="space-y-2 sm:col-span-2">
          <div className="flex items-center justify-between gap-2">
            <Label htmlFor="onb-description">
              {t.onboarding.identity.descriptionLabel}
            </Label>
            <span className="font-mono text-xs tabular-nums text-muted-foreground">
              {formatTemplate(t.onboarding.identity.charCounterTemplate, {
                count: (description ?? "").length,
                max: 240,
              })}
            </span>
          </div>
          <Textarea
            id="onb-description"
            rows={3}
            maxLength={240}
            placeholder={t.onboarding.identity.descriptionPlaceholder}
            aria-invalid={Boolean(errors.description)}
            {...form.register("description")}
          />
          {errors.description ? (
            <p className="text-xs text-destructive">
              {translateValidationMessage(errors.description.message, t)}
            </p>
          ) : null}
        </div>

        <div className="space-y-2">
          <Label htmlFor="onb-timezone">
            {t.onboarding.identity.timezoneLabel}
          </Label>
          <Controller
            control={form.control}
            name="timezone"
            render={({ field }) => (
              <Select value={field.value} onValueChange={field.onChange}>
                <SelectTrigger id="onb-timezone" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {TIMEZONE_OPTIONS.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {t.timezones[option.labelKey]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="onb-currency">
            {t.onboarding.identity.currencyLabel}
          </Label>
          <Controller
            control={form.control}
            name="currency"
            render={({ field }) => (
              <Select value={field.value} onValueChange={field.onChange}>
                <SelectTrigger id="onb-currency" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="GBP">{t.common.currencyGbp}</SelectItem>
                  <SelectItem value="BRL">{t.common.currencyBrl}</SelectItem>
                </SelectContent>
              </Select>
            )}
          />
        </div>

        <div className="space-y-2 sm:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Label htmlFor="onb-slug">{t.onboarding.identity.slugLabel}</Label>
            {slugManuallyEdited && businessName.trim().length > 0 ? (
              <button
                type="button"
                onClick={() => {
                  onSlugManuallyEditedChange(false);
                  form.setValue("slug", slugifyBusinessName(businessName), {
                    shouldDirty: true,
                    shouldValidate: true,
                  });
                }}
                className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
              >
                <RefreshCw className="h-3 w-3" aria-hidden="true" />
                <span>{t.onboarding.identity.slugResetAuto}</span>
              </button>
            ) : (
              <span className="text-xs text-muted-foreground">
                {t.onboarding.identity.slugAutoHint}
              </span>
            )}
          </div>

          <div className="flex items-center rounded-md border border-input bg-background focus-within:border-[var(--brand-primary)] focus-within:ring-2 focus-within:ring-[var(--brand-ring)]/30">
            <span className="select-none border-r border-border bg-muted/50 px-3 py-2 font-mono text-sm text-muted-foreground">
              /
            </span>
            <Controller
              control={form.control}
              name="slug"
              render={({ field }) => (
                <input
                  id="onb-slug"
                  type="text"
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  placeholder={t.onboarding.identity.slugPlaceholder}
                  aria-invalid={
                    Boolean(errors.slug) ||
                    slugStatus === "taken" ||
                    slugStatus === "reserved" ||
                    slugStatus === "invalid"
                  }
                  value={field.value}
                  onBlur={field.onBlur}
                  onChange={(event) => {
                    onSlugManuallyEditedChange(true);
                    const cleaned = event.target.value
                      .toLowerCase()
                      .replace(/[^a-z0-9-]/g, "");
                    field.onChange(cleaned);
                  }}
                  className="h-9 w-full bg-transparent px-3 font-mono text-sm text-foreground outline-none placeholder:text-muted-foreground"
                />
              )}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5 text-xs">
            <span className="font-mono text-muted-foreground">
              {t.onboarding.identity.slugPreviewLabel}:{" "}
              <span className="font-medium text-foreground">
                /{normalizedSlugPreview}
              </span>
            </span>

            {slugStatus === "checking" ? (
              <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                <span>{t.onboarding.identity.slugChecking}</span>
              </span>
            ) : slugStatus === "available" ? (
              <span className="inline-flex items-center gap-1.5 font-medium text-emerald-700 dark:text-emerald-400">
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t.onboarding.identity.slugAvailable}</span>
              </span>
            ) : slugStatus === "taken" ? (
              <span className="inline-flex items-center gap-1.5 font-medium text-destructive">
                <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t.onboarding.identity.slugUnavailable}</span>
              </span>
            ) : slugStatus === "reserved" ? (
              <span className="inline-flex items-center gap-1.5 font-medium text-destructive">
                <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t.onboarding.identity.slugReserved}</span>
              </span>
            ) : slugStatus === "invalid" ? (
              <span className="inline-flex items-center gap-1.5 text-destructive">
                <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t.onboarding.identity.slugInvalid}</span>
              </span>
            ) : null}
          </div>

          {errors.slug ? (
            <p className="text-xs text-destructive">
              {translateValidationMessage(errors.slug.message, t)}
            </p>
          ) : null}
        </div>
      </div>
    </div>
  );
}
