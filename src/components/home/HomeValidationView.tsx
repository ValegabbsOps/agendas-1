"use client";

import { useMemo, useState, useSyncExternalStore, type CSSProperties } from "react";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, Check, Database } from "lucide-react";
import { useTheme } from "next-themes";
import {
  AnimatedCalendarIcon,
  AnimatedGlobeIcon,
  AnimatedMicIcon,
  AnimatedSparklesIcon,
} from "@/components/icons/AnimatedIcons";
import { MorphingSurface } from "@/components/motion/MorphingSurface";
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
  getContrastRatio,
  type ThemeMode,
} from "@/lib/theme";
import { cn } from "@/lib/utils";

export interface HomeValidationViewProps {
  dataMode: DataMode;
}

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

  const activeMode: ThemeMode =
    mounted && resolvedTheme === "dark" ? "dark" : "light";

  const themeVars = useMemo(
    () => generatePartnerThemeVars(brandHex, activeMode),
    [brandHex, activeMode],
  );
  const partnerStyle = themeVars as CSSProperties;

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

  const pillars = [
    {
      id: "partner",
      eyebrow: t.home.pillarPartnerLabel,
      title: t.home.pillarPartnerTitle,
      body: t.home.pillarPartnerBody,
      href: "/dashboard",
      cta: t.home.pillarPartnerCta,
      icon: <AnimatedCalendarIcon size={20} active={false} />,
      bullets: [
        t.home.pillarPartnerBullet1,
        t.home.pillarPartnerBullet2,
        t.home.pillarPartnerBullet3,
      ],
    },
    {
      id: "public",
      eyebrow: t.home.pillarPublicLabel,
      title: t.home.pillarPublicTitle,
      body: t.home.pillarPublicBody,
      href: "/mayfair-atelier",
      cta: t.home.pillarPublicCta,
      icon: <AnimatedMicIcon size={20} active={false} />,
      bullets: [
        t.home.pillarPublicBullet1,
        t.home.pillarPublicBullet2,
        t.home.pillarPublicBullet3,
      ],
    },
  ] as const;

  return (
    <div
      style={partnerStyle}
      className="flex min-h-dvh w-full flex-1 flex-col overflow-x-clip bg-background text-foreground"
    >
      <PartnerBrandHeader />

      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-12 px-4 py-10 sm:px-6 md:gap-16 md:py-16">
        <CenteredBrandHero title={t.home.title} subtitle={t.home.subtitle}>
          <div className="flex flex-col items-center gap-5">
            <div className="flex flex-wrap items-center justify-center gap-2.5">
              <Button
                asChild
                size="lg"
                style={{
                  backgroundColor: "var(--brand-primary)",
                  color: "var(--brand-primary-foreground)",
                }}
                className="border-0 hover:opacity-90"
              >
                <Link href="/dashboard">
                  {t.home.ctaDashboard}
                  <ArrowRight className="ml-1.5 h-4 w-4" aria-hidden="true" />
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link href="/mayfair-atelier">
                  {t.home.ctaPublicBooking}
                  <ArrowUpRight className="ml-1.5 h-4 w-4" aria-hidden="true" />
                </Link>
              </Button>
              <Button asChild size="lg" variant="ghost">
                <Link href="/login">{t.home.ctaSignIn}</Link>
              </Button>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1.5">
              <Badge variant="outline" className="gap-1.5 font-mono text-xs">
                <Database className="h-3.5 w-3.5" aria-hidden="true" />
                {dataMode === "firebase"
                  ? t.common.dataModeFirebase
                  : t.common.dataModeLocalDemo}
              </Badge>
              <span className="text-xs text-muted-foreground">{t.home.badge}</span>
            </div>
          </div>
        </CenteredBrandHero>

        <section
          aria-labelledby="home-pillars-heading"
          className="flex flex-col gap-8 border-t border-border/80 pt-10"
        >
          <div className="flex flex-col gap-1.5">
            <h2
              id="home-pillars-heading"
              className="text-xl font-semibold tracking-tight text-foreground"
            >
              {t.home.pillarsHeading}
            </h2>
            <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground">
              {t.home.pillarsBody}
            </p>
          </div>

          <div className="grid gap-8 md:grid-cols-2 md:gap-10">
            {pillars.map((pillar) => (
              <article
                key={pillar.id}
                className="flex flex-col justify-between gap-6 border-t border-border/70 pt-6"
              >
                <div className="flex flex-col gap-4">
                  <div className="flex items-center gap-3">
                    <div
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg"
                      style={{
                        backgroundColor: "var(--brand-soft)",
                        color: "var(--brand-soft-foreground)",
                      }}
                    >
                      {pillar.icon}
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-muted-foreground">
                        {pillar.eyebrow}
                      </p>
                      <h3 className="text-lg font-semibold tracking-tight text-foreground">
                        {pillar.title}
                      </h3>
                    </div>
                  </div>

                  <p className="text-sm leading-relaxed text-muted-foreground">
                    {pillar.body}
                  </p>

                  <ul className="flex flex-col gap-2.5 text-sm text-foreground">
                    {pillar.bullets.map((item) => (
                      <li key={item} className="flex items-start gap-2.5">
                        <Check
                          className="mt-0.5 h-4 w-4 shrink-0"
                          style={{ color: "var(--brand-primary)" }}
                          aria-hidden="true"
                        />
                        <span className="leading-snug">{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div>
                  <Button asChild variant="outline" size="sm">
                    <Link href={pillar.href}>
                      {pillar.cta}
                      <ArrowRight className="ml-1.5 h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </Button>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section
          aria-labelledby="home-heatmap-heading"
          className="flex flex-col gap-6 border-t border-border/80 pt-10"
        >
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-xl">
              <h2
                id="home-heatmap-heading"
                className="text-xl font-semibold tracking-tight text-foreground"
              >
                {t.home.tokensHeading}
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                {t.home.paletteContrastNote}
              </p>
            </div>

            <div className="flex flex-col items-start gap-2 sm:items-end">
              <div
                role="group"
                aria-label={t.home.paletteAccentLabel}
                className="flex flex-wrap items-center gap-2"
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

              <p className="font-mono text-xs tabular-nums text-muted-foreground">
                {activeMode === "dark" ? t.home.heatModeDark : t.home.heatModeLight}
                {" · "}
                {brandHex}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5">
            {heatLevels.map((item) => {
              const bgHex = themeVars[`--heat-${item.level}`] ?? "#FFFFFF";
              const fgHex = themeVars[`--heat-${item.level}-fg`] ?? "#0A0A0C";
              const ratio = getContrastRatio(bgHex, fgHex).toFixed(1);
              return (
                <div
                  key={item.level}
                  style={{
                    backgroundColor: `var(--heat-${item.level})`,
                    color: `var(--heat-${item.level}-fg)`,
                  }}
                  className="flex min-h-28 flex-col items-center justify-between gap-2 rounded-lg px-3 py-3.5 text-center transition-colors"
                >
                  <span className="font-mono text-xs font-semibold tabular-nums">
                    {t.home.heatLevelPrefix} {item.level}
                  </span>
                  <span className="text-xs font-medium">{item.label}</span>
                  <span className="font-mono text-xs tabular-nums opacity-90">
                    {bgHex}
                  </span>
                  <span className="font-mono text-xs tabular-nums opacity-85">
                    {t.home.contrastRatioPrefix} {ratio}:1
                  </span>
                </div>
              );
            })}
          </div>

          <p className="text-xs text-muted-foreground">{t.home.heatmapLiveNote}</p>
        </section>

        <section
          aria-labelledby="home-routes-heading"
          className="flex flex-col gap-5 border-t border-border/80 pt-10"
        >
          <div className="flex flex-col gap-1">
            <h2
              id="home-routes-heading"
              className="text-xl font-semibold tracking-tight text-foreground"
            >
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
