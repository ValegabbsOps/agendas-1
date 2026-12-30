"use client";

import { useMemo, useRef, useState, useSyncExternalStore, type ChangeEvent } from "react";
import { Check, Loader2, Trash2, Upload } from "lucide-react";
import { useTheme } from "next-themes";
import { useWatch, type UseFormReturn } from "react-hook-form";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useLocale } from "@/lib/i18n/LocaleContext";
import {
  CURATED_BRAND_SWATCHES,
  getInitials,
  processLogoFile,
  translateValidationMessage,
} from "@/lib/onboarding/helpers";
import {
  DEFAULT_BRAND_COLOR,
  adaptBrandColorForMode,
  buildPartnerStyleObject,
  getContrastRatio,
  normalizeHex,
  pickAccessibleForeground,
  type ThemeMode,
} from "@/lib/theme";
import { cn } from "@/lib/utils";
import type { OnboardingFormValues } from "@/lib/validation/schemas";

const emptySubscribe = () => () => {};

export interface StepBrandingProps {
  form: UseFormReturn<OnboardingFormValues>;
}

export function StepBranding({ form }: StepBrandingProps) {
  const { t } = useLocale();
  const { resolvedTheme } = useTheme();
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [logoError, setLogoError] = useState<string | null>(null);
  const [processingLogo, setProcessingLogo] = useState(false);

  const brandColor = useWatch({ control: form.control, name: "brandColor" });
  const logoUrl = useWatch({ control: form.control, name: "logoUrl" });
  const businessName = useWatch({ control: form.control, name: "businessName" });
  const category = useWatch({ control: form.control, name: "category" });
  const slug = useWatch({ control: form.control, name: "slug" });

  const activeMode: ThemeMode =
    mounted && resolvedTheme === "dark" ? "dark" : "light";

  const safeHex = useMemo(
    () => normalizeHex(brandColor || DEFAULT_BRAND_COLOR, DEFAULT_BRAND_COLOR),
    [brandColor],
  );

  const previewStyle = useMemo(
    () => buildPartnerStyleObject(safeHex, activeMode),
    [safeHex, activeMode],
  );

  const adaptedPrimary = useMemo(
    () => adaptBrandColorForMode(safeHex, activeMode),
    [safeHex, activeMode],
  );
  const accessibleFg = useMemo(
    () => pickAccessibleForeground(adaptedPrimary),
    [adaptedPrimary],
  );
  const contrastRatio = useMemo(
    () => getContrastRatio(adaptedPrimary, accessibleFg),
    [adaptedPrimary, accessibleFg],
  );

  async function handleLogoChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) {
      return;
    }
    setLogoError(null);
    setProcessingLogo(true);
    try {
      const result = await processLogoFile(file);
      if (!result.ok) {
        setLogoError(t.onboarding.branding[result.errorKey]);
        return;
      }
      form.setValue("logoUrl", result.dataUrl, {
        shouldDirty: true,
        shouldValidate: true,
      });
    } finally {
      setProcessingLogo(false);
    }
  }

  function handleRemoveLogo() {
    setLogoError(null);
    form.setValue("logoUrl", null, { shouldDirty: true, shouldValidate: true });
  }

  const displayName =
    businessName.trim() || t.onboarding.identity.businessNamePlaceholder;
  const initials = getInitials(displayName);
  const previewSlug =
    slug.trim().toLowerCase() || t.onboarding.identity.slugPlaceholder;
  const errors = form.formState.errors;

  const heatLevels = [
    { level: 0, label: t.heatmap.level0 },
    { level: 1, label: t.heatmap.level1 },
    { level: 2, label: t.heatmap.level2 },
    { level: 3, label: t.heatmap.level3 },
    { level: 4, label: t.heatmap.level4 },
  ] as const;

  return (
    <div className="space-y-8">
      <div className="space-y-1.5">
        <h2 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
          {t.onboarding.branding.heading}
        </h2>
        <p className="text-sm text-muted-foreground">
          {t.onboarding.branding.subtitle}
        </p>
      </div>

      <div className="grid gap-8 lg:grid-cols-[1.1fr_0.9fr] lg:items-start">
        <div className="space-y-7">
          <div className="space-y-3 border-b border-border pb-7">
            <div className="space-y-1">
              <h3 className="text-sm font-semibold text-foreground">
                {t.onboarding.branding.logoHeading}
              </h3>
              <p className="text-xs text-muted-foreground">
                {t.onboarding.branding.logoDescription}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-4 pt-1">
              <div
                style={previewStyle}
                className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-[var(--brand-primary)] text-lg font-semibold tracking-tight text-[var(--brand-primary-foreground)]"
              >
                {logoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element -- client-resized Data URL / tenant logo
                  <img
                    src={logoUrl}
                    alt={displayName}
                    className="h-full w-full bg-card object-contain p-1"
                  />
                ) : (
                  <span>{initials}</span>
                )}
              </div>

              <div className="flex flex-1 flex-col gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/svg+xml"
                    onChange={handleLogoChange}
                    className="sr-only"
                    aria-label={t.onboarding.branding.uploadLogo}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={processingLogo}
                    onClick={() => fileInputRef.current?.click()}
                  >
                    {processingLogo ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    ) : (
                      <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    <span>
                      {logoUrl
                        ? t.onboarding.branding.replaceLogo
                        : t.onboarding.branding.uploadLogo}
                    </span>
                  </Button>

                  {logoUrl ? (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={handleRemoveLogo}
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{t.onboarding.branding.removeLogo}</span>
                    </Button>
                  ) : null}
                </div>

                <p className="text-xs text-muted-foreground">
                  {logoUrl
                    ? t.onboarding.branding.logoHint
                    : t.onboarding.branding.initialsFallbackLabel}
                </p>
              </div>
            </div>

            {logoError ? (
              <p role="alert" className="text-xs text-destructive">
                {logoError}
              </p>
            ) : null}
            {errors.logoUrl ? (
              <p className="text-xs text-destructive">
                {translateValidationMessage(errors.logoUrl.message, t)}
              </p>
            ) : null}
          </div>

          <div className="space-y-4">
            <div className="space-y-1">
              <h3 className="text-sm font-semibold text-foreground">
                {t.onboarding.branding.colourHeading}
              </h3>
              <p className="text-xs text-muted-foreground">
                {t.onboarding.branding.colourDescription}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {CURATED_BRAND_SWATCHES.map((swatch) => {
                const isSelected = safeHex === swatch.hex.toUpperCase();
                const ink = pickAccessibleForeground(swatch.hex);
                return (
                  <button
                    key={swatch.hex}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => {
                      form.setValue("brandColor", swatch.hex, {
                        shouldDirty: true,
                        shouldValidate: true,
                      });
                    }}
                    className={cn(
                      "flex items-center gap-2 rounded-lg border px-2.5 py-2 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-ring)]",
                      isSelected
                        ? "border-foreground bg-muted/70"
                        : "border-border bg-card hover:bg-muted/40",
                    )}
                  >
                    <span
                      style={{ backgroundColor: swatch.hex, color: ink }}
                      className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md"
                      aria-hidden="true"
                    >
                      {isSelected ? <Check className="h-3.5 w-3.5" /> : null}
                    </span>
                    <span className="truncate text-xs font-medium text-foreground">
                      {t.swatches[swatch.labelKey]}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-end gap-3 pt-1">
              <div className="space-y-1.5">
                <Label htmlFor="onb-color-picker" className="text-xs text-muted-foreground">
                  {t.onboarding.branding.customPickerAria}
                </Label>
                <div className="flex h-9 w-12 items-center justify-center overflow-hidden rounded-md border border-input bg-card p-1">
                  <input
                    id="onb-color-picker"
                    type="color"
                    aria-label={t.onboarding.branding.customPickerAria}
                    value={safeHex}
                    onChange={(event) => {
                      form.setValue("brandColor", event.target.value.toUpperCase(), {
                        shouldDirty: true,
                        shouldValidate: true,
                      });
                    }}
                    className="h-full w-full cursor-pointer border-0 bg-transparent p-0"
                  />
                </div>
              </div>

              <div className="flex-1 space-y-1.5">
                <Label htmlFor="onb-brand-hex">
                  {t.onboarding.branding.hexLabel}
                </Label>
                <Input
                  id="onb-brand-hex"
                  placeholder={t.onboarding.branding.hexPlaceholder}
                  aria-invalid={Boolean(errors.brandColor)}
                  className="font-mono uppercase tabular-nums"
                  maxLength={7}
                  {...form.register("brandColor")}
                />
              </div>
            </div>

            {errors.brandColor ? (
              <p className="text-xs text-destructive">
                {translateValidationMessage(errors.brandColor.message, t)}
              </p>
            ) : null}
          </div>
        </div>

        <aside
          style={previewStyle}
          aria-label={t.onboarding.branding.previewBadge}
          className="overflow-hidden rounded-xl border border-border bg-card text-card-foreground"
        >
          <div className="flex items-center justify-between gap-2 border-b border-border bg-muted/40 px-4 py-2.5">
            <span className="text-xs font-medium text-muted-foreground">
              {t.onboarding.branding.previewBadge}
            </span>
            <span className="truncate font-mono text-xs text-muted-foreground">
              /{previewSlug}
            </span>
          </div>

          <div className="space-y-5 p-5">
            <div className="flex items-center gap-3.5">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-[var(--brand-primary)] text-sm font-semibold text-[var(--brand-primary-foreground)]">
                {logoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element -- client-resized Data URL / tenant logo
                  <img
                    src={logoUrl}
                    alt={displayName}
                    className="h-full w-full bg-card object-contain p-1"
                  />
                ) : (
                  <span>{initials}</span>
                )}
              </div>
              <div className="min-w-0">
                <p className="truncate text-base font-semibold tracking-tight text-foreground">
                  {displayName}
                </p>
                <p className="truncate text-xs text-muted-foreground">
                  {t.categories[category]}
                </p>
              </div>
            </div>

            <div className="space-y-2 border-y border-border py-4">
              <p className="text-sm font-medium text-foreground">
                {t.onboarding.branding.previewHeading}
              </p>
              <p className="text-xs text-muted-foreground">
                {t.onboarding.branding.previewServiceSample}
              </p>
              <div className="pt-1">
                <span
                  style={{
                    backgroundColor: "var(--brand-primary)",
                    color: "var(--brand-primary-foreground)",
                  }}
                  className="inline-flex h-9 w-full items-center justify-center rounded-md px-4 text-sm font-medium"
                >
                  {t.onboarding.branding.previewPrimaryAction}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="space-y-0.5">
                <p className="text-muted-foreground">
                  {t.onboarding.branding.previewContrastLabel}
                </p>
                <p className="font-mono font-semibold tabular-nums text-foreground">
                  {contrastRatio.toFixed(2)}:1
                </p>
              </div>
              <div className="space-y-0.5 text-right">
                <p className="text-muted-foreground">
                  {t.onboarding.branding.previewForegroundLabel}
                </p>
                <p className="font-mono text-xs text-foreground">
                  {accessibleFg}
                </p>
              </div>
              <Badge variant="secondary" className="font-mono">
                {contrastRatio >= 7
                  ? t.onboarding.branding.previewWcagAAA
                  : t.onboarding.branding.previewWcagAA}
              </Badge>
            </div>

            <div className="space-y-2 pt-1">
              <p className="text-xs font-medium text-muted-foreground">
                {t.onboarding.branding.previewHeatmapLabel}
              </p>
              <div className="grid grid-cols-5 gap-1.5">
                {heatLevels.map((item) => (
                  <div
                    key={item.level}
                    style={{
                      backgroundColor: `var(--heat-${item.level})`,
                      color: `var(--heat-${item.level}-fg)`,
                    }}
                    title={`${item.level} — ${item.label}`}
                    className="flex h-10 flex-col items-center justify-center rounded-sm font-mono text-xs font-medium tabular-nums"
                  >
                    {item.level}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
