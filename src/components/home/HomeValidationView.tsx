"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { ArrowUpRight, Database, Layers, Sparkles, SlidersHorizontal } from "lucide-react";
import { useTheme } from "next-themes";
import { BrandSplash } from "@/components/brand/BrandSplash";
import {
  AnimatedCalendarIcon,
  AnimatedCheckIcon,
  AnimatedClockIcon,
  AnimatedGlobeIcon,
  AnimatedMicIcon,
  AnimatedSparklesIcon,
  AnimatedSunMoonIcon,
} from "@/components/icons/AnimatedIcons";
import {
  AnimatedTabs,
  type AnimatedTabItem,
} from "@/components/motion/AnimatedTabs";
import { MorphingSurface } from "@/components/motion/MorphingSurface";
import { TransitionPanel } from "@/components/motion/TransitionPanel";
import { CenteredBrandHero } from "@/components/shared/CenteredBrandHero";
import { PartnerBrandHeader } from "@/components/shared/PartnerBrandHeader";
import { PoweredByFooter } from "@/components/shared/PoweredByFooter";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useLocale } from "@/lib/i18n/LocaleContext";
import type { DataMode } from "@/lib/repositories";
import {
  DEFAULT_BRAND_COLOR,
  generatePartnerThemeVars,
  type ThemeMode,
} from "@/lib/theme";
import { cn } from "@/lib/utils";
import type { CSSProperties } from "react";

export interface HomeValidationViewProps {
  dataMode: DataMode;
}

type PreviewTab = "palette" | "motion" | "runtime";

const TAB_ORDER: ReadonlyArray<PreviewTab> = ["palette", "motion", "runtime"];
const emptySubscribe = () => () => {};

export function HomeValidationView({ dataMode }: HomeValidationViewProps) {
  const { t } = useLocale();
  const { resolvedTheme } = useTheme();
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );
  const [brandHex, setBrandHex] = useState(DEFAULT_BRAND_COLOR);
  const [activeTab, setActiveTab] = useState<PreviewTab>("palette");
  const [direction, setDirection] = useState<1 | -1>(1);
  const [iconsActive, setIconsActive] = useState(false);
  const [showSplashPreview, setShowSplashPreview] = useState(false);

  useEffect(() => {
    if (!showSplashPreview) {
      return;
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setShowSplashPreview(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [showSplashPreview]);

  const activeMode: ThemeMode =
    mounted && resolvedTheme === "dark" ? "dark" : "light";

  const themeVars = useMemo(
    () => generatePartnerThemeVars(brandHex, activeMode),
    [brandHex, activeMode],
  );
  const partnerStyle = themeVars as CSSProperties;

  function handleTabChange(next: PreviewTab): void {
    const prevIdx = TAB_ORDER.indexOf(activeTab);
    const nextIdx = TAB_ORDER.indexOf(next);
    setDirection(nextIdx >= prevIdx ? 1 : -1);
    setActiveTab(next);
  }

  const swatches = [
    { hex: "#0F766E", label: t.home.swatchTeal },
    { hex: "#1E3A8A", label: t.home.swatchNavy },
    { hex: "#9A3412", label: t.home.swatchTerracotta },
    { hex: "#3F6212", label: t.home.swatchMoss },
  ] as const;

  const heatLevels = [
    { level: 0, label: t.heatmap.level0 },
    { level: 1, label: t.heatmap.level1 },
    { level: 2, label: t.heatmap.level2 },
    { level: 3, label: t.heatmap.level3 },
    { level: 4, label: t.heatmap.level4 },
  ] as const;

  const tabs: ReadonlyArray<AnimatedTabItem<PreviewTab>> = [
    {
      value: "palette",
      label: t.home.tabPalette,
      icon: <Layers className="h-3.5 w-3.5" aria-hidden="true" />,
    },
    {
      value: "motion",
      label: t.home.tabMotion,
      icon: <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />,
    },
    {
      value: "runtime",
      label: t.home.tabRuntime,
      icon: <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />,
    },
  ];

  const routes = [
    {
      href: "/login",
      label: t.nav.login,
      description: t.home.routeLoginDesc,
      icon: <AnimatedGlobeIcon size={18} active={false} />,
    },
    {
      href: "/onboarding",
      label: t.nav.onboarding,
      description: t.home.routeOnboardingDesc,
      icon: <AnimatedSparklesIcon size={18} active={false} />,
    },
    {
      href: "/dashboard",
      label: t.nav.dashboard,
      description: t.home.routeDashboardDesc,
      icon: <AnimatedCalendarIcon size={18} active={false} />,
    },
    {
      href: "/mayfair-atelier",
      label: t.nav.publicBooking,
      description: t.home.routePublicDesc,
      icon: <AnimatedMicIcon size={18} active={false} />,
    },
  ] as const;

  const animatedIconDemos = [
    {
      key: "calendar",
      label: t.home.iconLabelCalendar,
      node: <AnimatedCalendarIcon size={20} active={iconsActive} />,
    },
    {
      key: "check",
      label: t.home.iconLabelCheck,
      node: <AnimatedCheckIcon size={20} active={iconsActive} />,
    },
    {
      key: "clock",
      label: t.home.iconLabelClock,
      node: <AnimatedClockIcon size={20} active={iconsActive} />,
    },
    {
      key: "mic",
      label: t.home.iconLabelMic,
      node: <AnimatedMicIcon size={20} active={iconsActive} />,
    },
    {
      key: "sparkles",
      label: t.home.iconLabelSparkles,
      node: <AnimatedSparklesIcon size={20} active={iconsActive} />,
    },
    {
      key: "sunmoon",
      label: t.home.iconLabelSunMoon,
      node: <AnimatedSunMoonIcon size={20} active={iconsActive} />,
    },
    {
      key: "globe",
      label: t.home.iconLabelGlobe,
      node: <AnimatedGlobeIcon size={20} active={iconsActive} />,
    },
  ] as const;

  if (showSplashPreview) {
    return (
      <BrandSplash
        action={
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setShowSplashPreview(false)}
          >
            {t.home.closeSplashButton}
          </Button>
        }
      />
    );
  }

  return (
    <div
      style={partnerStyle}
      className="flex min-h-dvh w-full flex-1 flex-col bg-background text-foreground"
    >
      <PartnerBrandHeader />

      <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-12 px-4 py-10 sm:px-6 md:py-16">
        <CenteredBrandHero title={t.home.title} subtitle={t.home.subtitle}>
          <Badge variant="outline" className="gap-1.5 font-mono text-xs">
            <Database className="h-3.5 w-3.5" aria-hidden="true" />
            {dataMode === "firebase"
              ? t.common.dataModeFirebase
              : t.common.dataModeLocalDemo}
          </Badge>
          <span className="text-xs text-muted-foreground">{t.home.badge}</span>
        </CenteredBrandHero>

        <section
          aria-label={t.home.previewTabsAria}
          className="flex flex-col gap-6 border-y border-border/80 py-8"
        >
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <AnimatedTabs
              items={tabs}
              value={activeTab}
              onValueChange={handleTabChange}
              layoutId="home-preview-tabs"
              idPrefix="home-preview"
              ariaLabel={t.home.previewTabsAria}
              size="sm"
            />

            <p className="font-mono text-xs tabular-nums text-muted-foreground">
              {activeMode === "dark" ? t.home.heatModeDark : t.home.heatModeLight}{" "}
              · {brandHex}
            </p>
          </div>

          <TransitionPanel
            activeKey={activeTab}
            direction={direction}
            id={`home-preview-panel-${activeTab}`}
            role="tabpanel"
            ariaLabelledBy={`home-preview-tab-${activeTab}`}
          >
            {activeTab === "palette" ? (
              <div className="flex flex-col gap-5 pt-1">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <h2 className="text-base font-semibold tracking-tight text-foreground">
                      {t.home.tokensHeading}
                    </h2>
                    <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                      {t.home.paletteContrastNote}
                    </p>
                  </div>

                  <div
                    role="group"
                    aria-label={t.home.paletteAccentLabel}
                    className="flex shrink-0 flex-wrap items-center gap-2"
                  >
                    {swatches.map((swatch) => {
                      const isSelected = swatch.hex === brandHex;
                      return (
                        <button
                          key={swatch.hex}
                          type="button"
                          onClick={() => setBrandHex(swatch.hex)}
                          aria-label={`${t.home.paletteAccentLabel}: ${swatch.label}`}
                          aria-pressed={isSelected}
                          title={swatch.label}
                          className={cn(
                            "flex h-7 w-7 items-center justify-center rounded-full transition-transform hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-ring)] focus-visible:ring-offset-2 focus-visible:ring-offset-background",
                            isSelected &&
                              "ring-2 ring-foreground ring-offset-2 ring-offset-background",
                          )}
                          style={{ backgroundColor: swatch.hex }}
                        />
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5">
                  {heatLevels.map((item) => {
                    const hex = themeVars[`--heat-${item.level}`] ?? "";
                    return (
                      <div
                        key={item.level}
                        style={{
                          backgroundColor: `var(--heat-${item.level})`,
                          color: `var(--heat-${item.level}-fg)`,
                        }}
                        className="flex min-h-24 flex-col items-center justify-between rounded-lg px-2.5 py-3 text-center transition-colors"
                      >
                        <span className="font-mono text-xs font-semibold tabular-nums">
                          {item.level}
                        </span>
                        <span className="text-xs font-medium">{item.label}</span>
                        <span className="font-mono text-xs tabular-nums opacity-85">
                          {hex}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : null}

            {activeTab === "motion" ? (
              <div className="flex flex-col gap-5 pt-1">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="max-w-lg">
                    <h2 className="text-base font-semibold tracking-tight text-foreground">
                      {t.home.motionHeading}
                    </h2>
                    <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                      {t.home.motionBody}
                    </p>
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    <Button
                      type="button"
                      variant={iconsActive ? "default" : "outline"}
                      size="sm"
                      onClick={() => setIconsActive((prev) => !prev)}
                    >
                      {iconsActive
                        ? t.home.resetIconState
                        : t.home.toggleIconActive}
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setShowSplashPreview(true)}
                    >
                      {t.home.previewSplashButton}
                    </Button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-7">
                  {animatedIconDemos.map((demo) => (
                    <div
                      key={demo.key}
                      className="flex flex-col items-center justify-center gap-2 rounded-lg bg-muted/60 px-2 py-4 text-foreground"
                    >
                      {demo.node}
                      <span className="text-xs text-muted-foreground">
                        {demo.label}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}

            {activeTab === "runtime" ? (
              <div className="flex flex-col gap-4 pt-1">
                <div>
                  <h2 className="text-base font-semibold tracking-tight text-foreground">
                    {t.home.environmentHeading}
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                    {t.home.environmentBody}
                  </p>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="rounded-lg bg-muted/60 p-4">
                    <p className="text-xs font-medium text-muted-foreground">
                      {t.home.activeModeLabel}
                    </p>
                    <p className="mt-1 font-mono text-xs font-semibold text-foreground">
                      {dataMode === "firebase"
                        ? t.common.dataModeFirebase
                        : t.common.dataModeLocalDemo}
                    </p>
                    <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                      {dataMode === "firebase"
                        ? t.common.dataModeFirebaseHint
                        : t.common.dataModeLocalDemoHint}
                    </p>
                  </div>

                  <div className="rounded-lg bg-muted/60 p-4">
                    <p className="text-xs font-medium text-muted-foreground">
                      {t.home.typographySampleLabel}
                    </p>
                    <p className="mt-2 font-mono text-xs tabular-nums text-foreground">
                      {t.home.typographyMonoSample}
                    </p>
                    <p className="mt-2 text-xs text-muted-foreground">
                      {t.common.informativePriceNote}
                    </p>
                  </div>
                </div>
              </div>
            ) : null}
          </TransitionPanel>
        </section>

        <section className="flex flex-col gap-4">
          <div className="flex flex-col gap-1">
            <h2 className="text-lg font-semibold tracking-tight text-foreground">
              {t.home.routesHeading}
            </h2>
            <p className="text-sm text-muted-foreground">{t.home.routesBody}</p>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {routes.map((route) => (
              <MorphingSurface
                key={route.href}
                href={route.href}
                className="group flex items-start justify-between gap-4 rounded-lg border border-border bg-card p-4 transition-colors hover:border-[var(--brand-primary)]"
              >
                <div className="flex min-w-0 items-start gap-3">
                  <div
                    className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-md"
                    style={{
                      backgroundColor: "var(--brand-soft)",
                      color: "var(--brand-soft-foreground)",
                    }}
                  >
                    {route.icon}
                  </div>
                  <div className="flex min-w-0 flex-col gap-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                      <span className="text-sm font-medium text-foreground">
                        {route.label}
                      </span>
                      <span className="font-mono text-xs text-muted-foreground">
                        {route.href}
                      </span>
                    </div>
                    <p className="text-xs leading-relaxed text-muted-foreground">
                      {route.description}
                    </p>
                  </div>
                </div>
                <ArrowUpRight
                  className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-foreground"
                  aria-hidden="true"
                />
              </MorphingSurface>
            ))}
          </div>
        </section>
      </main>

      <PoweredByFooter showNoPaymentNote />
    </div>
  );
}
