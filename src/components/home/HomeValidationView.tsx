"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useTheme } from "next-themes";
import {
  ArrowUpRight,
  CalendarDays,
  Database,
  LayoutDashboard,
  LogIn,
  Moon,
  Sparkles,
  Sun,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { useLocale } from "@/lib/i18n/LocaleContext";
import type { DataMode } from "@/lib/repositories";
import {
  buildPartnerStyleObject,
  DEFAULT_BRAND_COLOR,
  type ThemeMode,
} from "@/lib/theme";

export interface HomeValidationViewProps {
  dataMode: DataMode;
}

export function HomeValidationView({ dataMode }: HomeValidationViewProps) {
  const { locale, setLocale, t } = useLocale();
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const activeMode: ThemeMode =
    mounted && resolvedTheme === "dark" ? "dark" : "light";
  const partnerStyle = buildPartnerStyleObject(DEFAULT_BRAND_COLOR, activeMode);

  const routes = [
    {
      href: "/login",
      label: t.nav.login,
      description: t.home.routeLoginDesc,
      icon: LogIn,
    },
    {
      href: "/onboarding",
      label: t.nav.onboarding,
      description: t.home.routeOnboardingDesc,
      icon: Sparkles,
    },
    {
      href: "/dashboard",
      label: t.nav.dashboard,
      description: t.home.routeDashboardDesc,
      icon: LayoutDashboard,
    },
    {
      href: "/mayfair-atelier",
      label: t.nav.publicBooking,
      description: t.home.routePublicDesc,
      icon: CalendarDays,
    },
  ] as const;

  const heatLevels = [
    { level: 0, label: t.heatmap.level0 },
    { level: 1, label: t.heatmap.level1 },
    { level: 2, label: t.heatmap.level2 },
    { level: 3, label: t.heatmap.level3 },
    { level: 4, label: t.heatmap.level4 },
  ] as const;

  return (
    <main
      style={partnerStyle}
      className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-10 px-6 py-10 md:px-10 md:py-16"
    >
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-6">
        <div className="flex items-center gap-3">
          <Badge variant="outline" className="gap-1.5 font-mono text-xs">
            <Database className="h-3.5 w-3.5" aria-hidden="true" />
            {dataMode === "firebase"
              ? t.common.dataModeFirebase
              : t.common.dataModeLocalDemo}
          </Badge>
          <span className="text-xs font-medium text-muted-foreground">
            {t.home.badge}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <div
            role="group"
            aria-label={t.common.languageLabel}
            className="inline-flex items-center rounded-md border border-border bg-card p-0.5"
          >
            <Button
              type="button"
              variant={locale === "en-GB" ? "secondary" : "ghost"}
              size="sm"
              className="h-7 px-2.5 text-xs font-mono"
              aria-pressed={locale === "en-GB"}
              aria-label={t.common.switchToEnglish}
              onClick={() => setLocale("en-GB")}
            >
              EN-GB
            </Button>
            <Button
              type="button"
              variant={locale === "pt-BR" ? "secondary" : "ghost"}
              size="sm"
              className="h-7 px-2.5 text-xs font-mono"
              aria-pressed={locale === "pt-BR"}
              aria-label={t.common.switchToPortuguese}
              onClick={() => setLocale("pt-BR")}
            >
              PT-BR
            </Button>
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-8 gap-1.5 px-3 text-xs"
            aria-label={t.theme.toggleAria}
            onClick={() => setTheme(activeMode === "dark" ? "light" : "dark")}
          >
            {activeMode === "dark" ? (
              <Sun className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <Moon className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>{activeMode === "dark" ? t.theme.light : t.theme.dark}</span>
          </Button>
        </div>
      </header>

      <section className="flex flex-col gap-4 max-w-2xl">
        <h1 className="text-3xl font-semibold tracking-tight text-foreground md:text-4xl">
          {t.home.title}
        </h1>
        <p className="text-base leading-relaxed text-muted-foreground">
          {t.home.subtitle}
        </p>
        <p className="text-xs text-muted-foreground">
          {dataMode === "firebase"
            ? t.common.dataModeFirebaseHint
            : t.common.dataModeLocalDemoHint}
        </p>
      </section>

      <Separator />

      <section className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              <h2>{t.home.environmentHeading}</h2>
            </CardTitle>
            <CardDescription className="text-sm leading-relaxed">
              {t.home.environmentBody}
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            <div className="rounded-md border border-border bg-muted/40 p-3">
              <p className="text-xs font-medium text-muted-foreground">
                {t.home.typographySampleLabel}
              </p>
              <p className="mt-1.5 font-mono text-xs tabular-nums text-foreground">
                {t.home.typographyMonoSample}
              </p>
            </div>
            <p className="text-xs text-muted-foreground">
              {t.common.noPaymentCollected}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              <h2>{t.home.tokensHeading}</h2>
            </CardTitle>
            <CardDescription className="text-sm leading-relaxed">
              {t.heatmap.legendLabel} · {DEFAULT_BRAND_COLOR} ({activeMode})
            </CardDescription>
          </CardHeader>
          <CardContent className="grid grid-cols-5 gap-2">
            {heatLevels.map((item) => (
              <div
                key={item.level}
                style={{
                  backgroundColor: `var(--heat-${item.level})`,
                  color: `var(--heat-${item.level}-fg)`,
                }}
                className="flex flex-col items-center justify-center rounded-md border border-border/60 px-2 py-3 text-center"
              >
                <span className="font-mono text-xs font-semibold tabular-nums">
                  {item.level}
                </span>
                <span className="mt-0.5 text-xs">{item.label}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      </section>

      <section className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <h2 className="text-lg font-semibold tracking-tight text-foreground">
            {t.home.routesHeading}
          </h2>
          <p className="text-sm text-muted-foreground">{t.home.routesBody}</p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          {routes.map((route) => {
            const Icon = route.icon;
            return (
              <Link
                key={route.href}
                href={route.href}
                className="group flex items-start justify-between gap-4 rounded-lg border border-border bg-card p-4 transition-colors hover:border-[var(--brand-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-ring)]"
              >
                <div className="flex items-start gap-3">
                  <div
                    className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-[var(--brand-border)]"
                    style={{
                      backgroundColor: "var(--brand-soft)",
                      color: "var(--brand-soft-foreground)",
                    }}
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <div className="flex flex-col gap-1">
                    <div className="flex items-center gap-2">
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
              </Link>
            );
          })}
        </div>
      </section>
    </main>
  );
}
