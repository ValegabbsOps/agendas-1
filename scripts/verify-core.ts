import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { enGB } from "../src/lib/i18n/dictionaries/en-GB";
import { ptBR } from "../src/lib/i18n/dictionaries/pt-BR";
import { localMockRepository } from "../src/lib/repositories/localMockRepository";
import { RepositoryError } from "../src/lib/repositories/types";
import {
  computeAvailableSlots,
  computeDayOccupancy,
  ratioToHeatLevel,
} from "../src/lib/scheduling/engine";
import {
  buildGoogleCalendarUrl,
  generateBookingIcs,
  zonedLocalToUtc,
} from "../src/lib/scheduling/ics";
import {
  checkRateLimit,
  getClientIp,
  rateLimitExceededResponse,
  resetRateLimitsForTest,
} from "../src/lib/security/rateLimit";
import {
  sanitizeBusinessName,
  sanitizeClientName,
  sanitizeClientNotes,
  sanitizeDescription,
  sanitizeEmail,
  sanitizeMultiline,
  sanitizeSingleLine,
} from "../src/lib/security/sanitize";
import {
  generatePartnerThemeVars,
  getContrastRatio,
  type ThemeMode,
} from "../src/lib/theme";
import type {
  BookingRecord,
  DateOverride,
  PartnerProfile,
  ServiceItem,
  WeeklyScheduleRule,
} from "../src/types/domain";

const REPO_ROOT = process.cwd();
const LOCAL_DEMO_DB_PATH = "/tmp/sched_local_demo_db.json";
const HEX_6_RE = /^#[0-9A-F]{6}$/;

const EXTREME_COLORS = [
  "#FFFFFF",
  "#000000",
  "#FFFF00",
  "#0F766E",
  "#1D4ED8",
  "#9F1239",
  "#F97316",
  "#A855F7",
] as const;

const US_SPELLING_TERMS = [
  "color",
  "colors",
  "colored",
  "coloring",
  "organize",
  "organizes",
  "organized",
  "organizing",
  "canceled",
  "canceling",
  "customize",
  "customizes",
  "customized",
  "customizing",
  "center",
  "centers",
  "centered",
  "favorite",
  "favorites",
  "behavior",
  "behaviors",
  "synchronize",
  "synchronized",
  "synchronizing",
] as const;

const US_SPELLING_RE = new RegExp(`\\b(${US_SPELLING_TERMS.join("|")})\\b`, "i");

const FORBIDDEN_EXACT = [
  "stripe",
  "lemonsqueezy",
  "paddle",
  "mercadopago",
  "drizzle-orm",
  "prisma",
  "@prisma/client",
  "supabase",
  "next-auth",
  "auth0",
  "three",
  "lottie-react",
  "lottie-web",
  "magic-ui",
  "cult-ui",
  "animate-ui",
  "jquery",
] as const;

const FORBIDDEN_PREFIXES = [
  "@stripe/",
  "@neondatabase/",
  "@clerk/",
  "@react-three/",
] as const;

function isForbiddenPackage(specifier: string): boolean {
  const pkg = specifier.trim();
  if (FORBIDDEN_EXACT.some((name) => pkg === name || pkg.startsWith(`${name}/`))) {
    return true;
  }
  return FORBIDDEN_PREFIXES.some((prefix) => pkg.startsWith(prefix));
}

function listFilesRecursive(dir: string): string[] {
  const results: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...listFilesRecursive(fullPath));
    } else if (entry.isFile()) {
      results.push(fullPath);
    }
  }
  return results;
}

function collectDictionaryEntries(
  obj: unknown,
  prefix = "",
): Map<string, string> {
  const map = new Map<string, string>();
  if (typeof obj === "string") {
    map.set(prefix, obj);
    return map;
  }
  if (Array.isArray(obj)) {
    obj.forEach((item, index) => {
      const itemKey = `${prefix}[${index}]`;
      for (const [nestedKey, nestedValue] of collectDictionaryEntries(
        item,
        itemKey,
      )) {
        map.set(nestedKey, nestedValue);
      }
    });
    return map;
  }
  if (!obj || typeof obj !== "object") {
    assert.fail(`Unexpected non-string dictionary value at "${prefix}"`);
  }
  for (const [key, value] of Object.entries(obj as Record<string, unknown>)) {
    const fullKey = prefix ? `${prefix}.${key}` : key;
    for (const [nestedKey, nestedValue] of collectDictionaryEntries(
      value,
      fullKey,
    )) {
      map.set(nestedKey, nestedValue);
    }
  }
  return map;
}

function makeBookingFixture(
  overrides: Partial<BookingRecord> & {
    id: string;
    date: string;
    startTime: string;
    endTime: string;
    durationMinutesSnapshot: number;
  },
): BookingRecord {
  return {
    partnerId: "test-partner",
    slug: "test-studio",
    serviceId: "srv-60",
    serviceNameSnapshot: "Signature Consultation",
    bufferMinutesSnapshot: 15,
    priceAmountSnapshot: 75,
    currencySnapshot: "GBP",
    timezone: "Europe/London",
    clientName: "Alice Bennett",
    clientEmail: "alice@example.co.uk",
    source: "manual",
    status: "confirmed",
    referenceCode: "BK-TST01",
    createdAt: "2026-12-30T10:00:00.000Z",
    ...overrides,
  };
}

function verifyThemeOklabAndWcag(): { pairsChecked: number; minContrast: number } {
  const modes: ReadonlyArray<ThemeMode> = ["light", "dark"];
  const requiredTokens = [
    "--brand-primary",
    "--brand-primary-foreground",
    "--brand-soft",
    "--brand-soft-foreground",
    "--brand-border",
    "--brand-ring",
    "--heat-0",
    "--heat-0-fg",
    "--heat-1",
    "--heat-1-fg",
    "--heat-2",
    "--heat-2-fg",
    "--heat-3",
    "--heat-3-fg",
    "--heat-4",
    "--heat-4-fg",
  ] as const;

  const contrastPairs: ReadonlyArray<readonly [string, string]> = [
    ["--brand-primary", "--brand-primary-foreground"],
    ["--brand-soft", "--brand-soft-foreground"],
    ["--heat-0", "--heat-0-fg"],
    ["--heat-1", "--heat-1-fg"],
    ["--heat-2", "--heat-2-fg"],
    ["--heat-3", "--heat-3-fg"],
    ["--heat-4", "--heat-4-fg"],
  ];

  let pairsChecked = 0;
  let minContrast = Number.POSITIVE_INFINITY;

  for (const hex of EXTREME_COLORS) {
    for (const mode of modes) {
      const vars = generatePartnerThemeVars(hex, mode);
      for (const token of requiredTokens) {
        const value = vars[token];
        assert.ok(
          value && HEX_6_RE.test(value),
          `Invalid HEX for ${token} (${hex}, ${mode}): ${String(value)}`,
        );
      }

      for (const [bgToken, fgToken] of contrastPairs) {
        const bg = vars[bgToken]!;
        const fg = vars[fgToken]!;
        const ratio = getContrastRatio(bg, fg);
        minContrast = Math.min(minContrast, ratio);
        pairsChecked += 1;
        assert.ok(
          ratio >= 4.5,
          `WCAG AA failed for ${hex} (${mode}) ${bgToken}=${bg} vs ${fgToken}=${fg}: ${ratio.toFixed(2)}:1`,
        );
      }
    }
  }

  return { pairsChecked, minContrast };
}

async function verifySchedulingEngineAndRepo(): Promise<void> {
  // 1. Exact mapping of all 5 heat levels (0, 1, 2, 3, 4)
  assert.equal(ratioToHeatLevel(0, true), 0);
  assert.equal(ratioToHeatLevel(0.5, false), 0);
  assert.equal(ratioToHeatLevel(0.25, true), 1);
  assert.equal(ratioToHeatLevel(0.5, true), 2);
  assert.equal(ratioToHeatLevel(0.75, true), 3);
  assert.equal(ratioToHeatLevel(0.76, true), 4);
  assert.equal(ratioToHeatLevel(1.0, true), 4);

  // Weekly schedule: Wednesday (3) open 09:00–17:00 (480 mins), Thursday (4) open 09:00–13:00 (240 mins)
  const weeklySchedule: WeeklyScheduleRule[] = [0, 1, 2, 3, 4, 5, 6].map((day) => ({
    dayOfWeek: day as 0 | 1 | 2 | 3 | 4 | 5 | 6,
    enabled: day === 3 || day === 4,
    blocks:
      day === 3
        ? [{ start: "09:00", end: "17:00" }]
        : day === 4
          ? [{ start: "09:00", end: "13:00" }]
          : [],
  }));

  const service: ServiceItem = {
    id: "verify-srv-60",
    partnerId: "verify-core-partner",
    name: "Core Verification Session",
    description: "60-minute service with 15-minute buffer",
    durationMinutes: 60,
    bufferMinutes: 15,
    priceAmount: 85,
    currency: "GBP",
    active: true,
    sortOrder: 0,
  };

  // Compute day occupancy across all 5 levels on a 480-minute Wednesday (2027-01-06)
  const dateWed = "2027-01-06";
  const levelCases = [
    { minutes: 0, expected: 0 },
    { minutes: 120, expected: 1 }, // 25%
    { minutes: 240, expected: 2 }, // 50%
    { minutes: 360, expected: 3 }, // 75%
    { minutes: 420, expected: 4 }, // 87.5%
  ] as const;

  for (const tc of levelCases) {
    const bookings =
      tc.minutes === 0
        ? []
        : [
            makeBookingFixture({
              id: `lvl-${tc.expected}`,
              date: dateWed,
              startTime: "09:00",
              endTime: "10:00",
              durationMinutesSnapshot: tc.minutes,
            }),
          ];
    const occ = computeDayOccupancy(dateWed, weeklySchedule, [], bookings);
    assert.equal(
      occ.heatLevel,
      tc.expected,
      `Expected heatLevel ${tc.expected} for ${tc.minutes}/480 mins, got ${occ.heatLevel}`,
    );
  }

  // 2. day_off zeroes availability and returns 0 free slots
  const dayOffOverride: DateOverride[] = [
    {
      id: "ovr-off",
      partnerId: "verify-core-partner",
      date: dateWed,
      type: "day_off",
      blocks: [],
      reason: "Bank holiday",
      updatedAt: "2026-12-30T10:00:00.000Z",
    },
  ];
  const offOcc = computeDayOccupancy(dateWed, weeklySchedule, dayOffOverride, [
    makeBookingFixture({
      id: "b-off",
      date: dateWed,
      startTime: "10:00",
      endTime: "11:00",
      durationMinutesSnapshot: 60,
    }),
  ]);
  assert.equal(offOcc.isDayOff, true);
  assert.equal(offOcc.heatLevel, 0);
  assert.equal(offOcc.occupancyPercent, 0);
  assert.deepEqual(
    computeAvailableSlots(dateWed, service, weeklySchedule, dayOffOverride, []),
    [],
  );

  // 3. custom_hours overrides weekly schedule
  const customOverride: DateOverride[] = [
    {
      id: "ovr-custom",
      partnerId: "verify-core-partner",
      date: dateWed,
      type: "custom_hours",
      blocks: [{ start: "10:00", end: "12:00" }],
      reason: "Morning only",
      updatedAt: "2026-12-30T10:00:00.000Z",
    },
  ];
  const customSlots = computeAvailableSlots(
    dateWed,
    service,
    weeklySchedule,
    customOverride,
    [],
  );
  assert.deepEqual(customSlots, ["10:00", "10:15", "10:30", "10:45", "11:00"]);

  // 4. Cancelled bookings do NOT occupy slots and do NOT inflate heatmap occupancy %
  const cancelledBooking = makeBookingFixture({
    id: "b-cancelled",
    date: dateWed,
    startTime: "10:00",
    endTime: "11:00",
    durationMinutesSnapshot: 180,
    status: "cancelled",
  });
  const cancelledOcc = computeDayOccupancy(dateWed, weeklySchedule, [], [cancelledBooking]);
  assert.equal(cancelledOcc.confirmedCount, 0);
  assert.equal(cancelledOcc.cancelledCount, 1);
  assert.equal(cancelledOcc.occupancyPercent, 0);
  assert.equal(cancelledOcc.heatLevel, 0);
  const slotsWithCancelled = computeAvailableSlots(
    dateWed,
    service,
    weeklySchedule,
    [],
    [cancelledBooking],
  );
  assert.ok(slotsWithCancelled.includes("10:00"), "Cancelled booking must not block 10:00");

  // 5. bufferMinutes blocks immediate post-service overlap in computeAvailableSlots
  const confirmedAt10 = makeBookingFixture({
    id: "b-10",
    date: dateWed,
    startTime: "10:00",
    endTime: "11:00",
    durationMinutesSnapshot: 60,
    bufferMinutesSnapshot: 15,
  });
  const slotsAfter10 = computeAvailableSlots(
    dateWed,
    service,
    weeklySchedule,
    [],
    [confirmedAt10],
  );
  assert.equal(
    slotsAfter10.includes("11:00"),
    false,
    "11:00 must be blocked by 15-minute buffer after 10:00–11:00 booking",
  );
  assert.equal(
    slotsAfter10.includes("11:15"),
    true,
    "11:15 should be free after 10:00–11:00 + 15-minute buffer",
  );

  // 6. Atomic double-booking & buffer conflict enforcement in localMockRepository
  // Back up existing /tmp demo DB if present so verification leaves zero test residue.
  const hadDbFile = fs.existsSync(LOCAL_DEMO_DB_PATH);
  const dbBackup = hadDbFile ? fs.readFileSync(LOCAL_DEMO_DB_PATH, "utf-8") : null;

  try {
    const testPartner: PartnerProfile = {
      id: "verify-core-partner",
      ownerUid: "verify-core-owner",
      slug: "verify-core-studio",
      businessName: "Verify Core Studio",
      category: "clinic",
      description: "Automated invariant test tenant",
      timezone: "Europe/London",
      currency: "GBP",
      defaultLocale: "en-GB",
      brandColor: "#0F766E",
      logoUrl: null,
      voiceSettings: {
        enabled: true,
        syncVoiceWithUiLocale: true,
        voiceAgentLocale: "en-GB",
      },
      onboardingCompleted: true,
      createdAt: "2026-12-30T10:00:00.000Z",
      updatedAt: "2026-12-30T10:00:00.000Z",
    };

    await localMockRepository.upsertPartner(testPartner);
    await localMockRepository.saveServices(testPartner.id, [service]);
    await localMockRepository.saveWeeklySchedule(testPartner.id, weeklySchedule);

    const firstBooking = await localMockRepository.createBookingAtomic({
      partnerId: testPartner.id,
      slug: testPartner.slug,
      serviceId: service.id,
      date: dateWed,
      startTime: "10:00",
      clientName: "Oliver Grant",
      clientEmail: "oliver@example.co.uk",
      source: "manual",
    });
    assert.match(firstBooking.referenceCode, /^BK-[A-Z0-9]{5}$/);

    // Same-slot double booking must throw SLOT_CONFLICT
    await assert.rejects(
      () =>
        localMockRepository.createBookingAtomic({
          partnerId: testPartner.id,
          slug: testPartner.slug,
          serviceId: service.id,
          date: dateWed,
          startTime: "10:00",
          clientName: "Clara Hayes",
          clientEmail: "clara@example.co.uk",
          source: "voice",
        }),
      (error: unknown) =>
        error instanceof RepositoryError && error.code === "SLOT_CONFLICT",
      "Expected SLOT_CONFLICT on duplicate startTime booking",
    );

    // Immediate post-service booking inside 15-minute buffer must throw SLOT_CONFLICT
    await assert.rejects(
      () =>
        localMockRepository.createBookingAtomic({
          partnerId: testPartner.id,
          slug: testPartner.slug,
          serviceId: service.id,
          date: dateWed,
          startTime: "11:00",
          clientName: "Clara Hayes",
          clientEmail: "clara@example.co.uk",
          source: "manual",
        }),
      (error: unknown) =>
        error instanceof RepositoryError && error.code === "SLOT_CONFLICT",
      "Expected SLOT_CONFLICT inside bufferMinutes window",
    );

    // Booking right after buffer window succeeds
    const afterBuffer = await localMockRepository.createBookingAtomic({
      partnerId: testPartner.id,
      slug: testPartner.slug,
      serviceId: service.id,
      date: dateWed,
      startTime: "11:15",
      clientName: "Clara Hayes",
      clientEmail: "clara@example.co.uk",
      source: "manual",
    });
    assert.equal(afterBuffer.status, "confirmed");

    // day_off override must reject booking with DAY_OFF
    await localMockRepository.upsertDateOverride(dayOffOverride[0]!);
    await assert.rejects(
      () =>
        localMockRepository.createBookingAtomic({
          partnerId: testPartner.id,
          slug: testPartner.slug,
          serviceId: service.id,
          date: dateWed,
          startTime: "14:00",
          clientName: "Emma Wright",
          clientEmail: "emma@example.co.uk",
          source: "manual",
        }),
      (error: unknown) =>
        error instanceof RepositoryError && error.code === "DAY_OFF",
      "Expected DAY_OFF when booking on a blocked day",
    );
  } finally {
    if (hadDbFile && dbBackup !== null) {
      fs.writeFileSync(LOCAL_DEMO_DB_PATH, dbBackup, "utf-8");
    } else if (!hadDbFile && fs.existsSync(LOCAL_DEMO_DB_PATH)) {
      fs.unlinkSync(LOCAL_DEMO_DB_PATH);
    }
  }
}

function verifyI18nIntegrity(): { totalKeys: number } {
  const enEntries = collectDictionaryEntries(enGB);
  const ptEntries = collectDictionaryEntries(ptBR);

  const missingInPt = [...enEntries.keys()].filter((key) => !ptEntries.has(key));
  const missingInEn = [...ptEntries.keys()].filter((key) => !enEntries.has(key));

  assert.deepEqual(missingInPt, [], `Keys missing in pt-BR.ts: ${missingInPt.join(", ")}`);
  assert.deepEqual(missingInEn, [], `Keys missing in en-GB.ts: ${missingInEn.join(", ")}`);

  for (const [key, value] of enEntries) {
    assert.ok(value.trim().length > 0, `Empty en-GB string at "${key}"`);
    const match = US_SPELLING_RE.exec(value);
    assert.equal(
      match,
      null,
      `US spelling "${match?.[0]}" found in en-GB.ts at "${key}": ${value}`,
    );
  }

  for (const [key, value] of ptEntries) {
    assert.ok(value.trim().length > 0, `Empty pt-BR string at "${key}"`);
  }

  return { totalKeys: enEntries.size };
}

function verifyIcsExport(): { referenceCode: string } {
  const partner: PartnerProfile = {
    id: "ics-partner",
    ownerUid: "ics-owner",
    slug: "mayfair-atelier",
    businessName: "Mayfair Atelier",
    category: "aesthetics",
    description: "London studio",
    timezone: "Europe/London",
    currency: "GBP",
    defaultLocale: "en-GB",
    brandColor: "#0F766E",
    logoUrl: null,
    voiceSettings: {
      enabled: true,
      syncVoiceWithUiLocale: true,
      voiceAgentLocale: "en-GB",
    },
    onboardingCompleted: true,
    createdAt: "2026-12-30T10:00:00.000Z",
    updatedAt: "2026-12-30T10:00:00.000Z",
  };

  // Summer BST check (July 2027 in Europe/London is UTC+1)
  const bstStart = zonedLocalToUtc("2027-07-15", "10:00", "Europe/London");
  assert.equal(bstStart.toISOString(), "2027-07-15T09:00:00.000Z");

  // Winter GMT check (January 2027 in Europe/London is UTC+0)
  const gmtStart = zonedLocalToUtc("2027-01-15", "10:00", "Europe/London");
  assert.equal(gmtStart.toISOString(), "2027-01-15T10:00:00.000Z");

  const booking = makeBookingFixture({
    id: "ics-booking-1",
    date: "2027-07-15",
    startTime: "10:00",
    endTime: "11:00",
    durationMinutesSnapshot: 60,
    referenceCode: "BK-ICS99",
  });

  const ics = generateBookingIcs(booking, partner);
  for (const token of [
    "BEGIN:VCALENDAR",
    "BEGIN:VEVENT",
    "DTSTART:",
    "DTEND:",
    "SUMMARY:",
    "END:VEVENT",
    "END:VCALENDAR",
    "BK-ICS99",
  ]) {
    assert.ok(ics.includes(token), `ICS output missing required token "${token}"`);
  }

  const gcalUrl = buildGoogleCalendarUrl(booking, partner);
  assert.ok(gcalUrl.startsWith("https://calendar.google.com/calendar/render?"));
  assert.ok(gcalUrl.includes("BK-ICS99"));

  return { referenceCode: booking.referenceCode };
}

function verifySecurityHelpers(): void {
  // Sanitization assertions
  assert.equal(
    sanitizeSingleLine("  Alice\u0000\u0007   Bennett\n\t "),
    "Alice Bennett",
  );
  assert.equal(sanitizeClientName("A".repeat(140)).length, 100);
  assert.equal(sanitizeBusinessName("  Studio\u200B  One  "), "Studio One");
  assert.equal(sanitizeEmail("  Alice@Example.CO.UK\u0000\n "), "alice@example.co.uk");
  assert.equal(
    sanitizeMultiline("Line 1\u0000   here\r\n\r\n\r\nLine 2"),
    "Line 1 here\n\nLine 2",
  );
  assert.equal(sanitizeClientNotes("N".repeat(500)).length, 300);
  assert.equal(sanitizeDescription("D".repeat(500), 400).length, 400);

  // Rate limiter assertions
  resetRateLimitsForTest();
  const baseNow = 1_700_000_000_000;
  for (let i = 0; i < 3; i += 1) {
    const allowed = checkRateLimit({
      key: "test:1.2.3.4:slug",
      limit: 3,
      windowMs: 60_000,
      nowMs: baseNow + i * 100,
    });
    assert.equal(allowed.allowed, true);
    assert.equal(allowed.remaining, 2 - i);
  }
  const blocked = checkRateLimit({
    key: "test:1.2.3.4:slug",
    limit: 3,
    windowMs: 60_000,
    nowMs: baseNow + 500,
  });
  assert.equal(blocked.allowed, false);
  assert.equal(blocked.remaining, 0);
  assert.ok(blocked.retryAfterSeconds >= 1);

  const response429 = rateLimitExceededResponse(blocked.retryAfterSeconds);
  assert.equal(response429.status, 429);
  assert.ok(Number(response429.headers.get("Retry-After")) >= 1);

  // Sliding window expiry allows again after windowMs
  const afterWindow = checkRateLimit({
    key: "test:1.2.3.4:slug",
    limit: 3,
    windowMs: 60_000,
    nowMs: baseNow + 60_001,
  });
  assert.equal(afterWindow.allowed, true);

  const reqWithHeader = new Request("http://localhost:3000/api/test", {
    headers: { "x-forwarded-for": "203.0.113.10, 10.0.0.1" },
  });
  assert.equal(getClientIp(reqWithHeader), "203.0.113.10");
  assert.equal(getClientIp(new Request("http://localhost:3000/api/test")), "local");
  resetRateLimitsForTest();
}

function verifyBlacklistSecretsAndRules(): { depsChecked: number; filesScanned: number } {
  const pkgJsonPath = path.join(REPO_ROOT, "package.json");
  const pkgJson = JSON.parse(fs.readFileSync(pkgJsonPath, "utf-8")) as {
    dependencies?: Record<string, string>;
    devDependencies?: Record<string, string>;
  };

  const allDeps = {
    ...(pkgJson.dependencies ?? {}),
    ...(pkgJson.devDependencies ?? {}),
  };
  for (const depName of Object.keys(allDeps)) {
    assert.equal(
      isForbiddenPackage(depName),
      false,
      `Forbidden dependency found in package.json: "${depName}"`,
    );
  }

  const srcDir = path.join(REPO_ROOT, "src");
  const srcFiles = listFilesRecursive(srcDir);
  const importRe =
    /(?:import|export)\s+(?:type\s+)?(?:[\s\S]*?\s+from\s+)?["']([^"']+)["']|(?:require|import)\(\s*["']([^"']+)["']\s*\)/g;

  for (const filePath of srcFiles) {
    if (!/\.(ts|tsx|js|jsx|mjs|cjs)$/.test(filePath)) {
      continue;
    }
    const content = fs.readFileSync(filePath, "utf-8");
    const relPath = path.relative(REPO_ROOT, filePath);

    assert.equal(
      /NEXT_PUBLIC_GEMINI/.test(content),
      false,
      `Forbidden NEXT_PUBLIC_GEMINI exposure in ${relPath}`,
    );

    const isClientFile = /^\s*(?:\/\/[^\n]*\n|\/\*[\s\S]*?\*\/\s*)*["']use client["']/.test(
      content,
    );
    if (isClientFile) {
      assert.equal(
        /\bGEMINI_API_KEY\b/.test(content),
        false,
        `Server-only GEMINI_API_KEY referenced in client file ${relPath}`,
      );
    }

    importRe.lastIndex = 0;
    let match: RegExpExecArray | null;
    while ((match = importRe.exec(content)) !== null) {
      const specifier = match[1] ?? match[2] ?? "";
      if (!specifier || specifier.startsWith(".") || specifier.startsWith("@/")) {
        continue;
      }
      assert.equal(
        isForbiddenPackage(specifier),
        false,
        `Forbidden import "${specifier}" found in ${relPath}`,
      );
    }
  }

  const envExamplePath = path.join(REPO_ROOT, ".env.example");
  assert.ok(fs.existsSync(envExamplePath), ".env.example must exist");
  const envExample = fs.readFileSync(envExamplePath, "utf-8");
  assert.equal(
    /NEXT_PUBLIC_GEMINI/.test(envExample),
    false,
    "Forbidden NEXT_PUBLIC_GEMINI found in .env.example",
  );

  // Verify Firestore security rules & indexes files exist and are valid
  const rulesPath = path.join(REPO_ROOT, "firestore.rules");
  assert.ok(fs.existsSync(rulesPath), "firestore.rules must exist");
  const rulesText = fs.readFileSync(rulesPath, "utf-8");
  for (const snippet of [
    "isAuthenticated()",
    "isPartnerOwner(partnerId)",
    "onboardingCompleted == true",
    "allow read: if isPartnerOwner(partnerId);",
    "slotLocks",
    "match /{document=**}",
    "allow read, write: if false;",
  ]) {
    assert.ok(rulesText.includes(snippet), `firestore.rules missing clause: ${snippet}`);
  }

  const indexesPath = path.join(REPO_ROOT, "firestore.indexes.json");
  assert.ok(fs.existsSync(indexesPath), "firestore.indexes.json must exist");
  const parsedIndexes = JSON.parse(fs.readFileSync(indexesPath, "utf-8")) as {
    indexes?: Array<{ collectionGroup: string; fields: Array<{ fieldPath: string }> }>;
  };
  assert.ok(Array.isArray(parsedIndexes.indexes) && parsedIndexes.indexes.length >= 3);

  return { depsChecked: Object.keys(allDeps).length, filesScanned: srcFiles.length };
}

async function main(): Promise<void> {
  const themeStats = verifyThemeOklabAndWcag();
  await verifySchedulingEngineAndRepo();
  const i18nStats = verifyI18nIntegrity();
  const icsStats = verifyIcsExport();
  verifySecurityHelpers();
  const auditStats = verifyBlacklistSecretsAndRules();

  console.log(
    `VERIFY_CORE_OK themePairs=${themeStats.pairsChecked} minContrast=${themeStats.minContrast.toFixed(2)} i18nKeys=${i18nStats.totalKeys} icsRef=${icsStats.referenceCode} deps=${auditStats.depsChecked} filesScanned=${auditStats.filesScanned}`,
  );
}

main().catch((error: unknown) => {
  console.error("VERIFY_CORE_FAILED:", error);
  process.exit(1);
});
