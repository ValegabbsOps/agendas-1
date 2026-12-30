"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from "react";
import {
  Check,
  Loader2,
  Mic,
  Trash2,
  Upload,
} from "lucide-react";
import { toast } from "sonner";
import { AnimatedCheckIcon } from "@/components/icons/AnimatedIcons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { useLocale } from "@/lib/i18n/LocaleContext";
import {
  BUSINESS_CATEGORIES,
  CURATED_BRAND_SWATCHES,
  TIMEZONE_OPTIONS,
  formatTemplate,
  getInitials,
  processLogoFile,
  slugifyBusinessName,
  translateValidationMessage,
} from "@/lib/onboarding/helpers";
import { getRepository, RepositoryError } from "@/lib/repositories";
import {
  sanitizeBusinessName,
  sanitizeDescription,
} from "@/lib/security/sanitize";
import {
  DEFAULT_BRAND_COLOR,
  adaptBrandColorForMode,
  getContrastRatio,
  normalizeHex,
  pickAccessibleForeground,
  type ThemeMode,
} from "@/lib/theme";
import { cn } from "@/lib/utils";
import {
  RESERVED_SLUGS,
  partnerProfileSchema,
  slugSchema,
} from "@/lib/validation/schemas";
import type {
  BusinessCategory,
  CurrencyCode,
  Locale,
  PartnerProfile,
} from "@/types/domain";

export interface BrandVoiceSettingsPanelProps {
  partner: PartnerProfile;
  activeMode: ThemeMode;
  onBrandColorPreview: (hex: string | null) => void;
  onSaved: () => Promise<void>;
}

type SlugStatus =
  | "idle"
  | "checking"
  | "available"
  | "taken"
  | "reserved"
  | "invalid";

export function BrandVoiceSettingsPanel({
  partner,
  activeMode,
  onBrandColorPreview,
  onSaved,
}: BrandVoiceSettingsPanelProps) {
  const { locale, t } = useLocale();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [businessName, setBusinessName] = useState(partner.businessName);
  const [category, setCategory] = useState<BusinessCategory>(partner.category);
  const [description, setDescription] = useState(partner.description);
  const [slug, setSlug] = useState(partner.slug);
  const [timezone, setTimezone] = useState(partner.timezone);
  const [currency, setCurrency] = useState<CurrencyCode>(partner.currency);
  const [defaultLocale, setDefaultLocale] = useState<Locale>(
    partner.defaultLocale,
  );
  const [brandColor, setBrandColor] = useState(partner.brandColor);
  const [logoUrl, setLogoUrl] = useState<string | null>(partner.logoUrl);
  const [voiceEnabled, setVoiceEnabled] = useState(
    partner.voiceSettings.enabled,
  );
  const [syncVoiceWithUiLocale, setSyncVoiceWithUiLocale] = useState(
    partner.voiceSettings.syncVoiceWithUiLocale,
  );
  const [voiceAgentLocale, setVoiceAgentLocale] = useState<Locale>(
    partner.voiceSettings.voiceAgentLocale,
  );
  const [greetingOverride, setGreetingOverride] = useState(
    partner.voiceSettings.greetingOverride ?? "",
  );

  const [remoteSlugState, setRemoteSlugState] = useState<{
    slug: string;
    status: "checking" | "available" | "taken";
  } | null>(null);
  const [logoError, setLogoError] = useState<string | null>(null);
  const [processingLogo, setProcessingLogo] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const normalisedSlugInput = slug.trim().toLowerCase();

  const localSlugStatus = useMemo<Exclude<SlugStatus, "checking" | "available" | "taken"> | null>(() => {
    if (!normalisedSlugInput || normalisedSlugInput === partner.slug.toLowerCase()) {
      return "idle";
    }
    if (RESERVED_SLUGS.has(normalisedSlugInput)) {
      return "reserved";
    }
    const checkSyntax = slugSchema.safeParse(normalisedSlugInput);
    if (!checkSyntax.success) {
      return "invalid";
    }
    return null;
  }, [normalisedSlugInput, partner.slug]);

  const slugStatus: SlugStatus =
    localSlugStatus !== null
      ? localSlugStatus
      : remoteSlugState?.slug === normalisedSlugInput
        ? remoteSlugState.status
        : "checking";

  const safeHex = useMemo(
    () => normalizeHex(brandColor || DEFAULT_BRAND_COLOR, DEFAULT_BRAND_COLOR),
    [brandColor],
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

  const isDirty = useMemo(() => {
    return (
      businessName !== partner.businessName ||
      category !== partner.category ||
      description !== partner.description ||
      normalisedSlugInput !== partner.slug.toLowerCase() ||
      timezone !== partner.timezone ||
      currency !== partner.currency ||
      defaultLocale !== partner.defaultLocale ||
      safeHex !== normalizeHex(partner.brandColor) ||
      logoUrl !== partner.logoUrl ||
      voiceEnabled !== partner.voiceSettings.enabled ||
      syncVoiceWithUiLocale !== partner.voiceSettings.syncVoiceWithUiLocale ||
      voiceAgentLocale !== partner.voiceSettings.voiceAgentLocale ||
      greetingOverride !== (partner.voiceSettings.greetingOverride ?? "")
    );
  }, [
    businessName,
    category,
    description,
    normalisedSlugInput,
    timezone,
    currency,
    defaultLocale,
    safeHex,
    logoUrl,
    voiceEnabled,
    syncVoiceWithUiLocale,
    voiceAgentLocale,
    greetingOverride,
    partner,
  ]);

  // Live preview propagates to dashboard root wrapper while editing.
  useEffect(() => {
    onBrandColorPreview(safeHex);
    return () => {
      onBrandColorPreview(null);
    };
  }, [safeHex, onBrandColorPreview]);

  // Debounced remote slug availability check.
  useEffect(() => {
    if (localSlugStatus !== null) {
      return;
    }

    let active = true;
    const targetSlug = normalisedSlugInput;
    const timer = window.setTimeout(async () => {
      try {
        const available = await getRepository().isSlugAvailable(
          targetSlug,
          partner.id,
        );
        if (active) {
          setRemoteSlugState({
            slug: targetSlug,
            status: available ? "available" : "taken",
          });
        }
      } catch {
        if (active) {
          setRemoteSlugState(null);
        }
      }
    }, 320);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [localSlugStatus, normalisedSlugInput, partner.id]);

  async function handleLogoChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setLogoError(null);
    setProcessingLogo(true);
    try {
      const result = await processLogoFile(file);
      if (!result.ok) {
        setLogoError(t.onboarding.branding[result.errorKey]);
        return;
      }
      setLogoUrl(result.dataUrl);
    } finally {
      setProcessingLogo(false);
    }
  }

  function handleReset() {
    setBusinessName(partner.businessName);
    setCategory(partner.category);
    setDescription(partner.description);
    setSlug(partner.slug);
    setTimezone(partner.timezone);
    setCurrency(partner.currency);
    setDefaultLocale(partner.defaultLocale);
    setBrandColor(partner.brandColor);
    setLogoUrl(partner.logoUrl);
    setVoiceEnabled(partner.voiceSettings.enabled);
    setSyncVoiceWithUiLocale(partner.voiceSettings.syncVoiceWithUiLocale);
    setVoiceAgentLocale(partner.voiceSettings.voiceAgentLocale);
    setGreetingOverride(partner.voiceSettings.greetingOverride ?? "");
    setLogoError(null);
    setFormError(null);
    onBrandColorPreview(partner.brandColor);
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setFormError(null);

    const normalisedSlug = slug.trim().toLowerCase();
    if (slugStatus === "taken") {
      setFormError(t.onboarding.identity.slugUnavailable);
      return;
    }
    if (slugStatus === "reserved") {
      setFormError(t.onboarding.identity.slugReserved);
      return;
    }

    const cleanGreeting = sanitizeDescription(greetingOverride, 240);

    const candidate: PartnerProfile = {
      ...partner,
      businessName: sanitizeBusinessName(businessName),
      category,
      description: sanitizeDescription(description, 400),
      slug: normalisedSlug,
      timezone,
      currency,
      defaultLocale,
      brandColor: safeHex,
      logoUrl,
      voiceSettings: {
        enabled: voiceEnabled,
        syncVoiceWithUiLocale,
        voiceAgentLocale: syncVoiceWithUiLocale ? locale : voiceAgentLocale,
        ...(cleanGreeting ? { greetingOverride: cleanGreeting } : {}),
      },
      updatedAt: new Date().toISOString(),
    };

    const parsed = partnerProfileSchema.safeParse(candidate);
    if (!parsed.success) {
      const code = parsed.error.issues[0]?.message;
      setFormError(
        translateValidationMessage(code, t) ?? t.validation.requiredField,
      );
      return;
    }

    setSaving(true);
    try {
      const repo = getRepository();
      if (normalisedSlug !== partner.slug.toLowerCase()) {
        const available = await repo.isSlugAvailable(normalisedSlug, partner.id);
        if (!available) {
          setRemoteSlugState({ slug: normalisedSlug, status: "taken" });
          setFormError(t.onboarding.identity.slugUnavailable);
          return;
        }
      }
      await repo.upsertPartner(parsed.data);
      onBrandColorPreview(null);
      await onSaved();
      toast.success(t.settings.savedToast, {
        icon: <AnimatedCheckIcon size={16} active />,
      });
    } catch (error) {
      if (error instanceof RepositoryError && error.code === "SLUG_TAKEN") {
        setRemoteSlugState({ slug: normalisedSlug, status: "taken" });
        setFormError(t.onboarding.identity.slugUnavailable);
      } else {
        toast.error(t.errors.generic);
      }
    } finally {
      setSaving(false);
    }
  }

  const initials = getInitials(businessName || partner.businessName);
  const heatLevels = [
    { level: 0, label: t.heatmap.level0 },
    { level: 1, label: t.heatmap.level1 },
    { level: 2, label: t.heatmap.level2 },
    { level: 3, label: t.heatmap.level3 },
    { level: 4, label: t.heatmap.level4 },
  ] as const;

  return (
    <form onSubmit={handleSubmit} className="space-y-10">
      {/* Studio Identity */}
      <section className="space-y-5">
        <div className="max-w-2xl space-y-1">
          <h2 className="text-xl font-semibold tracking-tight text-foreground">
            {t.settings.identitySectionHeading}
          </h2>
          <p className="text-sm text-muted-foreground">
            {t.settings.identitySectionSubtitle}
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="set-business-name">
              {t.onboarding.identity.businessNameLabel}
            </Label>
            <Input
              id="set-business-name"
              value={businessName}
              onChange={(e) => setBusinessName(e.target.value)}
              placeholder={t.onboarding.identity.businessNamePlaceholder}
              maxLength={80}
              required
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="set-category">
              {t.onboarding.identity.categoryLabel}
            </Label>
            <Select
              value={category}
              onValueChange={(value) => setCategory(value as BusinessCategory)}
            >
              <SelectTrigger id="set-category" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {BUSINESS_CATEGORIES.map((cat) => (
                  <SelectItem key={cat} value={cat}>
                    {t.categories[cat]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5 sm:col-span-2">
            <div className="flex items-center justify-between gap-2">
              <Label htmlFor="set-description">
                {t.onboarding.identity.descriptionLabel}
              </Label>
              <span className="font-mono text-xs tabular-nums text-muted-foreground">
                {formatTemplate(t.onboarding.identity.charCounterTemplate, {
                  current: description.length,
                  max: 400,
                })}
              </span>
            </div>
            <Textarea
              id="set-description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={t.onboarding.identity.descriptionPlaceholder}
              rows={3}
              maxLength={400}
            />
          </div>

          <div className="space-y-1.5 sm:col-span-2">
            <div className="flex items-center justify-between gap-2">
              <Label htmlFor="set-slug">
                {t.onboarding.identity.slugLabel}
              </Label>
              <button
                type="button"
                onClick={() => setSlug(slugifyBusinessName(businessName))}
                className="text-xs font-medium text-muted-foreground underline underline-offset-4 hover:text-foreground"
              >
                {t.onboarding.identity.slugResetAuto}
              </button>
            </div>
            <div className="flex items-center rounded-md border border-input bg-background focus-within:border-[var(--brand-primary)] focus-within:ring-2 focus-within:ring-[var(--brand-ring)]/30">
              <span className="select-none border-r border-border bg-muted/50 px-3 py-2 font-mono text-xs text-muted-foreground">
                /
              </span>
              <input
                id="set-slug"
                value={slug}
                onChange={(e) => setSlug(e.target.value.toLowerCase())}
                placeholder={t.onboarding.identity.slugPlaceholder}
                className="h-9 w-full bg-transparent px-3 font-mono text-sm text-foreground outline-none"
                maxLength={48}
                required
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="text-muted-foreground">
                {t.settings.slugHint}
              </span>
              {slugStatus === "checking" ? (
                <span className="inline-flex items-center gap-1 text-muted-foreground">
                  <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
                  {t.onboarding.identity.slugChecking}
                </span>
              ) : slugStatus === "available" ? (
                <span className="font-medium text-emerald-700 dark:text-emerald-400">
                  {t.onboarding.identity.slugAvailable}
                </span>
              ) : slugStatus === "taken" ? (
                <span className="font-medium text-destructive">
                  {t.onboarding.identity.slugUnavailable}
                </span>
              ) : slugStatus === "reserved" ? (
                <span className="font-medium text-destructive">
                  {t.onboarding.identity.slugReserved}
                </span>
              ) : slugStatus === "invalid" ? (
                <span className="font-medium text-destructive">
                  {t.onboarding.identity.slugInvalid}
                </span>
              ) : null}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="set-timezone">{t.settings.timezoneLabel}</Label>
            <Select value={timezone} onValueChange={setTimezone}>
              <SelectTrigger id="set-timezone" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {TIMEZONE_OPTIONS.map((tz) => (
                  <SelectItem key={tz.value} value={tz.value}>
                    {t.timezones[tz.labelKey]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="set-currency">{t.settings.currencyLabel}</Label>
              <Select
                value={currency}
                onValueChange={(value) => setCurrency(value as CurrencyCode)}
              >
                <SelectTrigger id="set-currency" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="GBP">{t.common.currencyGbp}</SelectItem>
                  <SelectItem value="BRL">{t.common.currencyBrl}</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="set-locale">
                {t.settings.defaultLocaleLabel}
              </Label>
              <Select
                value={defaultLocale}
                onValueChange={(value) => setDefaultLocale(value as Locale)}
              >
                <SelectTrigger id="set-locale" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="en-GB">
                    {t.common.englishUkLabel}
                  </SelectItem>
                  <SelectItem value="pt-BR">
                    {t.common.portugueseBrLabel}
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>
      </section>

      {/* Branding & Colour */}
      <section className="space-y-6 border-t border-border pt-10">
        <div className="max-w-2xl space-y-1">
          <h2 className="text-xl font-semibold tracking-tight text-foreground">
            {t.settings.brandSectionHeading}
          </h2>
          <p className="text-sm text-muted-foreground">
            {t.settings.brandSectionSubtitle}
          </p>
        </div>

        <div className="grid gap-8 lg:grid-cols-[1.15fr_0.85fr] lg:items-start">
          <div className="space-y-6">
            {/* Logo uploader */}
            <div className="flex flex-wrap items-center gap-4 border-b border-border pb-6">
              <div
                style={{
                  backgroundColor: "var(--brand-primary)",
                  color: "var(--brand-primary-foreground)",
                }}
                className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-lg text-lg font-semibold"
              >
                {logoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element -- client-compressed Data URL / tenant logo
                  <img
                    src={logoUrl}
                    alt={businessName || partner.businessName}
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
                      <Loader2
                        className="h-3.5 w-3.5 animate-spin"
                        aria-hidden="true"
                      />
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
                      onClick={() => {
                        setLogoUrl(null);
                        setLogoError(null);
                      }}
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
                {logoError ? (
                  <p role="alert" className="text-xs text-destructive">
                    {logoError}
                  </p>
                ) : null}
              </div>
            </div>

            {/* 8 curated swatches */}
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {CURATED_BRAND_SWATCHES.map((swatch) => {
                  const isSelected = safeHex === swatch.hex.toUpperCase();
                  const ink = pickAccessibleForeground(swatch.hex);
                  return (
                    <button
                      key={swatch.hex}
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => setBrandColor(swatch.hex)}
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
                  <Label
                    htmlFor="set-color-picker"
                    className="text-xs text-muted-foreground"
                  >
                    {t.onboarding.branding.customPickerAria}
                  </Label>
                  <div className="flex h-9 w-12 items-center justify-center overflow-hidden rounded-md border border-input bg-card p-1">
                    <input
                      id="set-color-picker"
                      type="color"
                      aria-label={t.onboarding.branding.customPickerAria}
                      value={safeHex}
                      onChange={(e) =>
                        setBrandColor(e.target.value.toUpperCase())
                      }
                      className="h-full w-full cursor-pointer border-0 bg-transparent p-0"
                    />
                  </div>
                </div>
                <div className="flex-1 space-y-1.5">
                  <Label htmlFor="set-brand-hex">
                    {t.onboarding.branding.hexLabel}
                  </Label>
                  <Input
                    id="set-brand-hex"
                    value={brandColor}
                    onChange={(e) => setBrandColor(e.target.value)}
                    placeholder={t.onboarding.branding.hexPlaceholder}
                    maxLength={7}
                    className="font-mono uppercase tabular-nums"
                  />
                </div>
              </div>
              <p className="text-xs text-muted-foreground">
                {t.settings.livePreviewNote}
              </p>
            </div>
          </div>

          {/* Live contrast & heatmap readout */}
          <aside className="space-y-5 rounded-xl bg-muted/45 p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="space-y-0.5">
                <p className="text-muted-foreground">
                  {t.onboarding.branding.previewContrastLabel}
                </p>
                <p className="font-mono text-base font-semibold tabular-nums text-foreground">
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

            <div className="space-y-2">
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
                    title={`${item.level} ${item.label}`}
                    className="flex h-10 items-center justify-center rounded-sm font-mono text-xs font-medium tabular-nums"
                  >
                    {item.level}
                  </div>
                ))}
              </div>
            </div>
          </aside>
        </div>
      </section>

      {/* Gemini Voice Live Settings */}
      <section className="space-y-5 border-t border-border pt-10">
        <div className="flex items-start gap-3">
          <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[var(--brand-soft)] text-[var(--brand-soft-foreground)]">
            <Mic className="h-4 w-4" aria-hidden="true" />
          </span>
          <div className="max-w-2xl space-y-1">
            <h2 className="text-xl font-semibold tracking-tight text-foreground">
              {t.settings.voiceSectionHeading}
            </h2>
            <p className="text-sm text-muted-foreground">
              {t.settings.voiceSectionSubtitle}
            </p>
          </div>
        </div>

        <div className="divide-y divide-border border-y border-border">
          <div className="flex items-center justify-between gap-4 py-4">
            <div className="space-y-0.5">
              <Label htmlFor="set-voice-enabled" className="text-sm font-medium">
                {t.onboarding.voice.enableLabel}
              </Label>
              <p className="text-xs text-muted-foreground">
                {t.onboarding.voice.enableDescription}
              </p>
            </div>
            <Switch
              id="set-voice-enabled"
              checked={voiceEnabled}
              onCheckedChange={setVoiceEnabled}
            />
          </div>

          <div className="flex items-center justify-between gap-4 py-4">
            <div className="space-y-0.5">
              <Label htmlFor="set-voice-sync" className="text-sm font-medium">
                {t.onboarding.voice.syncLabel}
              </Label>
              <p className="text-xs text-muted-foreground">
                {t.onboarding.voice.syncDescription}
              </p>
            </div>
            <Switch
              id="set-voice-sync"
              checked={syncVoiceWithUiLocale}
              onCheckedChange={setSyncVoiceWithUiLocale}
            />
          </div>

          <div className="space-y-2 py-4">
            <Label htmlFor="set-voice-locale" className="text-sm font-medium">
              {t.onboarding.voice.fixedLocaleLabel}
            </Label>
            {syncVoiceWithUiLocale ? (
              <p className="text-xs text-muted-foreground">
                {t.onboarding.voice.fixedLocaleSyncedNote}
              </p>
            ) : (
              <Select
                value={voiceAgentLocale}
                onValueChange={(value) => setVoiceAgentLocale(value as Locale)}
              >
                <SelectTrigger id="set-voice-locale" className="max-w-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="en-GB">
                    {t.common.englishUkLabel}
                  </SelectItem>
                  <SelectItem value="pt-BR">
                    {t.common.portugueseBrLabel}
                  </SelectItem>
                </SelectContent>
              </Select>
            )}
          </div>

          <div className="space-y-1.5 py-4">
            <div className="flex items-center justify-between gap-2">
              <Label htmlFor="set-voice-greeting" className="text-sm font-medium">
                {t.onboarding.voice.greetingLabel}
              </Label>
              <span className="font-mono text-xs tabular-nums text-muted-foreground">
                {formatTemplate(t.onboarding.voice.charCounterTemplate, {
                  current: greetingOverride.length,
                  max: 240,
                })}
              </span>
            </div>
            <Textarea
              id="set-voice-greeting"
              value={greetingOverride}
              onChange={(e) => setGreetingOverride(e.target.value)}
              placeholder={t.onboarding.voice.greetingPlaceholder}
              rows={2}
              maxLength={240}
            />
          </div>
        </div>
      </section>

      {formError ? (
        <p role="alert" className="text-xs font-medium text-destructive">
          {formError}
        </p>
      ) : null}

      <div className="flex flex-wrap items-center justify-end gap-2 border-t border-border pt-6">
        {isDirty ? (
          <>
            <span className="text-xs text-muted-foreground">
              {t.settings.unsavedChangesHint}
            </span>
            <Button type="button" variant="ghost" size="sm" onClick={handleReset}>
              {t.settings.discardChanges}
            </Button>
          </>
        ) : null}
        <Button
          type="submit"
          disabled={saving || slugStatus === "checking"}
          style={{
            backgroundColor: "var(--brand-primary)",
            color: "var(--brand-primary-foreground)",
          }}
        >
          {saving ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : null}
          <span>
            {saving ? t.settings.savingBrandVoice : t.settings.saveBrandVoice}
          </span>
        </Button>
      </div>
    </form>
  );
}
