import type { CSSProperties } from "react";

export type ThemeMode = "light" | "dark";
export type AccessibleForeground = "#0A0A0C" | "#FAFAFA";

export interface RgbColor {
  r: number; // 0..255
  g: number; // 0..255
  b: number; // 0..255
}

export interface OklabColor {
  l: number; // 0..1 perceived lightness
  a: number; // green-red axis
  b: number; // blue-yellow axis
}

export const DEFAULT_BRAND_COLOR = "#0F766E";
const DARK_FG: AccessibleForeground = "#0A0A0C";
const LIGHT_FG: AccessibleForeground = "#FAFAFA";
const WCAG_AA_THRESHOLD = 4.5;

const HEX_SHORT_RE = /^#?([0-9a-fA-F]{3})$/;
const HEX_FULL_RE = /^#?([0-9a-fA-F]{6})$/;

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

/**
 * Normalises a #RGB or #RRGGBB string into uppercase #RRGGBB.
 * Falls back safely to DEFAULT_BRAND_COLOR (#0F766E) if invalid.
 */
export function normalizeHex(
  input: string,
  fallback: string = DEFAULT_BRAND_COLOR,
): string {
  const safeFallback = HEX_FULL_RE.test(fallback.trim())
    ? `#${fallback.trim().replace(/^#/, "").toUpperCase()}`
    : DEFAULT_BRAND_COLOR;

  const trimmed = input.trim();
  const fullMatch = HEX_FULL_RE.exec(trimmed);
  if (fullMatch?.[1]) {
    return `#${fullMatch[1].toUpperCase()}`;
  }

  const shortMatch = HEX_SHORT_RE.exec(trimmed);
  if (shortMatch?.[1]) {
    const [r = "0", g = "0", b = "0"] = shortMatch[1].toUpperCase().split("");
    return `#${r}${r}${g}${g}${b}${b}`;
  }

  return safeFallback;
}

export function hexToRgb(hex: string): RgbColor {
  const normalised = normalizeHex(hex);
  const raw = normalised.slice(1);
  return {
    r: Number.parseInt(raw.slice(0, 2), 16),
    g: Number.parseInt(raw.slice(2, 4), 16),
    b: Number.parseInt(raw.slice(4, 6), 16),
  };
}

export function rgbToHex(rgb: RgbColor): string {
  const toByte = (channel: number): string =>
    clamp(Math.round(channel), 0, 255)
      .toString(16)
      .padStart(2, "0")
      .toUpperCase();
  return `#${toByte(rgb.r)}${toByte(rgb.g)}${toByte(rgb.b)}`;
}

function srgbToLinear(channel: number): number {
  const c = clamp(channel / 255, 0, 1);
  return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

function linearToSrgb(linear: number): number {
  const c = clamp(linear, 0, 1);
  const srgb = c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055;
  return clamp(srgb * 255, 0, 255);
}

/**
 * Exact Björn Ottosson linear sRGB -> Oklab conversion.
 */
export function rgbToOklab(rgb: RgbColor): OklabColor {
  const r = srgbToLinear(rgb.r);
  const g = srgbToLinear(rgb.g);
  const b = srgbToLinear(rgb.b);

  const l = 0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b;
  const m = 0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b;
  const s = 0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b;

  const lRoot = Math.cbrt(l);
  const mRoot = Math.cbrt(m);
  const sRoot = Math.cbrt(s);

  return {
    l: 0.2104542553 * lRoot + 0.793617785 * mRoot - 0.0040720468 * sRoot,
    a: 1.9779984951 * lRoot - 2.428592205 * mRoot + 0.4505937099 * sRoot,
    b: 0.0259040371 * lRoot + 0.7827717662 * mRoot - 0.808675766 * sRoot,
  };
}

/**
 * Exact Björn Ottosson Oklab -> sRGB conversion with gamut clamping.
 */
export function oklabToRgb(lab: OklabColor): RgbColor {
  const lRoot = lab.l + 0.3963377774 * lab.a + 0.2158037573 * lab.b;
  const mRoot = lab.l - 0.1055613458 * lab.a - 0.0638541728 * lab.b;
  const sRoot = lab.l - 0.0894841775 * lab.a - 1.291485548 * lab.b;

  const l = lRoot * lRoot * lRoot;
  const m = mRoot * mRoot * mRoot;
  const s = sRoot * sRoot * sRoot;

  const rLin = 4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s;
  const gLin = -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s;
  const bLin = -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s;

  return {
    r: Math.round(linearToSrgb(rLin)),
    g: Math.round(linearToSrgb(gLin)),
    b: Math.round(linearToSrgb(bLin)),
  };
}

function oklabToHex(lab: OklabColor): string {
  return rgbToHex(oklabToRgb(lab));
}

function isInSrgbGamut(lab: OklabColor): boolean {
  const lRoot = lab.l + 0.3963377774 * lab.a + 0.2158037573 * lab.b;
  const mRoot = lab.l - 0.1055613458 * lab.a - 0.0638541728 * lab.b;
  const sRoot = lab.l - 0.0894841775 * lab.a - 1.291485548 * lab.b;

  const l = lRoot * lRoot * lRoot;
  const m = mRoot * mRoot * mRoot;
  const s = sRoot * sRoot * sRoot;

  const rLin = 4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s;
  const gLin = -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s;
  const bLin = -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s;

  const eps = -0.0005;
  const hi = 1.0005;
  return (
    rLin >= eps &&
    rLin <= hi &&
    gLin >= eps &&
    gLin <= hi &&
    bLin >= eps &&
    bLin <= hi
  );
}

/**
 * Scales chroma down while preserving Oklab lightness & hue until inside sRGB gamut.
 */
function buildInGamutOklab(l: number, targetChroma: number, hueRad: number): OklabColor {
  const clampedL = clamp(l, 0, 1);
  if (targetChroma <= 0.0001) {
    return { l: clampedL, a: 0, b: 0 };
  }

  let lo = 0;
  let hi = targetChroma;
  const candidate: OklabColor = {
    l: clampedL,
    a: hi * Math.cos(hueRad),
    b: hi * Math.sin(hueRad),
  };

  if (isInSrgbGamut(candidate)) {
    return candidate;
  }

  for (let i = 0; i < 14; i += 1) {
    const mid = (lo + hi) / 2;
    const probe: OklabColor = {
      l: clampedL,
      a: mid * Math.cos(hueRad),
      b: mid * Math.sin(hueRad),
    };
    if (isInSrgbGamut(probe)) {
      lo = mid;
    } else {
      hi = mid;
    }
  }

  return {
    l: clampedL,
    a: lo * Math.cos(hueRad),
    b: lo * Math.sin(hueRad),
  };
}

/**
 * WCAG 2.1 relative luminance (0..1).
 */
export function getRelativeLuminance(hex: string): number {
  const rgb = hexToRgb(hex);
  const r = srgbToLinear(rgb.r);
  const g = srgbToLinear(rgb.g);
  const b = srgbToLinear(rgb.b);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/**
 * WCAG 2.1 contrast ratio (1..21).
 */
export function getContrastRatio(hexA: string, hexB: string): number {
  const lumA = getRelativeLuminance(hexA);
  const lumB = getRelativeLuminance(hexB);
  const lighter = Math.max(lumA, lumB);
  const darker = Math.min(lumA, lumB);
  return (lighter + 0.05) / (darker + 0.05);
}

/**
 * Picks whichever canonical foreground (#0A0A0C or #FAFAFA) gives the higher WCAG ratio.
 */
export function pickAccessibleForeground(bgHex: string): AccessibleForeground {
  const normalized = normalizeHex(bgHex);
  const darkContrast = getContrastRatio(normalized, DARK_FG);
  const lightContrast = getContrastRatio(normalized, LIGHT_FG);
  return darkContrast >= lightContrast ? DARK_FG : LIGHT_FG;
}

/**
 * Escapes the WCAG luminance dead-zone Y ∈ (0.1735, 0.1892) where neither
 * #0A0A0C nor #FAFAFA reaches 4.5:1. Adjusts Oklab lightness smoothly until
 * the best foreground achieves >= 4.5:1.
 */
function ensureWcagAA(hex: string, preferLighter: boolean): string {
  let candidate = normalizeHex(hex);
  let bestFg = pickAccessibleForeground(candidate);
  if (getContrastRatio(candidate, bestFg) >= WCAG_AA_THRESHOLD) {
    return candidate;
  }

  const lab = rgbToOklab(hexToRgb(candidate));
  const chroma = Math.hypot(lab.a, lab.b);
  const hueRad = Math.atan2(lab.b, lab.a);
  const step = preferLighter ? 0.006 : -0.006;

  for (let i = 1; i <= 160; i += 1) {
    const nextL = clamp(lab.l + step * i, 0, 1);
    const nextLab = buildInGamutOklab(nextL, chroma, hueRad);
    candidate = oklabToHex(nextLab);
    bestFg = pickAccessibleForeground(candidate);
    if (getContrastRatio(candidate, bestFg) >= WCAG_AA_THRESHOLD) {
      return candidate;
    }
    if (nextL === 0 || nextL === 1) {
      break;
    }
  }

  return candidate;
}

/**
 * Adapts a tenant brand HEX colour in Oklab space so it stays legible and
 * distinct in both Light and Dark themes without disappearing into the surface.
 */
export function adaptBrandColorForMode(brandHex: string, mode: ThemeMode): string {
  const safeHex = normalizeHex(brandHex);
  const lab = rgbToOklab(hexToRgb(safeHex));
  const chroma = Math.hypot(lab.a, lab.b);
  const hueRad = Math.atan2(lab.b, lab.a);

  if (mode === "light") {
    const targetL = clamp(lab.l, 0.24, 0.50);
    const targetChroma = Math.min(chroma, 0.17);
    const adapted = oklabToHex(buildInGamutOklab(targetL, targetChroma, hueRad));
    return ensureWcagAA(adapted, false);
  }

  const targetL = clamp(lab.l, 0.64, 0.84);
  const targetChroma = Math.min(chroma, 0.16);
  const adapted = oklabToHex(buildInGamutOklab(targetL, targetChroma, hueRad));
  return ensureWcagAA(adapted, true);
}

/**
 * Generates tenant-scoped CSS custom properties for brand accents and a
 * 5-level accessible Heatmap scale (0 = empty, 1..4 = occupancy quartiles).
 * Every background/foreground pair is mathematically verified >= 4.5:1.
 */
export function generatePartnerThemeVars(
  brandHex: string,
  mode: ThemeMode,
): Record<string, string> {
  const baseHex = normalizeHex(brandHex);
  const baseLab = rgbToOklab(hexToRgb(baseHex));
  const baseChroma = Math.hypot(baseLab.a, baseLab.b);
  const hueRad = Math.atan2(baseLab.b, baseLab.a);

  const primary = adaptBrandColorForMode(baseHex, mode);
  const primaryFg = pickAccessibleForeground(primary);

  const softRaw =
    mode === "light"
      ? oklabToHex(buildInGamutOklab(0.94, Math.min(baseChroma * 0.4, 0.045), hueRad))
      : oklabToHex(buildInGamutOklab(0.24, Math.min(baseChroma * 0.5, 0.055), hueRad));
  const soft = ensureWcagAA(softRaw, mode === "light");
  const softFg = pickAccessibleForeground(soft);

  const border =
    mode === "light"
      ? oklabToHex(buildInGamutOklab(0.84, Math.min(baseChroma * 0.55, 0.07), hueRad))
      : oklabToHex(buildInGamutOklab(0.35, Math.min(baseChroma * 0.6, 0.08), hueRad));

  const ring = primary;

  // Monotonic Oklab lightness targets designed to skip the WCAG dead-zone cleanly.
  const heatSpecs: ReadonlyArray<{ l: number; chromaCap: number; preferLighter: boolean }> =
    mode === "light"
      ? [
          { l: 0.96, chromaCap: 0.008, preferLighter: true }, // 0: empty
          { l: 0.89, chromaCap: 0.045, preferLighter: true }, // 1: 1–25%
          { l: 0.78, chromaCap: 0.085, preferLighter: true }, // 2: 26–50%
          { l: 0.46, chromaCap: 0.145, preferLighter: false }, // 3: 51–75%
          { l: 0.32, chromaCap: 0.13, preferLighter: false }, // 4: 76–100%
        ]
      : [
          { l: 0.21, chromaCap: 0.008, preferLighter: false }, // 0: empty
          { l: 0.29, chromaCap: 0.05, preferLighter: false }, // 1: 1–25%
          { l: 0.39, chromaCap: 0.095, preferLighter: false }, // 2: 26–50%
          { l: 0.68, chromaCap: 0.145, preferLighter: true }, // 3: 51–75%
          { l: 0.82, chromaCap: 0.155, preferLighter: true }, // 4: 76–100%
        ];

  const vars: Record<string, string> = {
    "--brand-primary": primary,
    "--brand-primary-foreground": primaryFg,
    "--brand-soft": soft,
    "--brand-soft-foreground": softFg,
    "--brand-border": border,
    "--brand-ring": ring,
  };

  heatSpecs.forEach((spec, index) => {
    const levelChroma =
      index === 0 ? Math.min(baseChroma * 0.08, spec.chromaCap) : Math.min(baseChroma, spec.chromaCap);
    const rawHex = oklabToHex(buildInGamutOklab(spec.l, levelChroma, hueRad));
    const safeBg = ensureWcagAA(rawHex, spec.preferLighter);
    const safeFg = pickAccessibleForeground(safeBg);
    vars[`--heat-${index}`] = safeBg;
    vars[`--heat-${index}-fg`] = safeFg;
  });

  return vars;
}

/**
 * Produces a React CSSProperties object ready for inline multi-tenant injection.
 */
export function buildPartnerStyleObject(
  brandHex: string,
  mode: ThemeMode,
): CSSProperties {
  return generatePartnerThemeVars(brandHex, mode) as CSSProperties;
}
