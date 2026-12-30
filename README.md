# Multi-Tenant Scheduling SaaS MVP

Intelligent, brand-native scheduling platform built for local service businesses (clinics, salons, barbershops, aesthetics studios, and independent consultants). Designed for London/UK (`en-GB`, `DD/MM/YYYY`, 24-hour clock, `Europe/London`, informative `GBP £`) with full parallel Brazilian Portuguese (`pt-BR`) localisation.

---

## Core Interfaces

1. **Partner Workspace (`/dashboard`)** — Desktop-first, mobile-responsive operational console with authentication (`/login`), 5-step guided onboarding (`/onboarding`) with draft persistence, live Oklab brand theming, a 5-level heatmap calendar (Month and Week views, Monday to Sunday), a slide-over day drawer (1-click day off, custom hours override, cancellations, and manual walk-ins), and ongoing services, schedule, and voice locale settings.
2. **Public Client Booking (`/[slug]`)** — Zero-login, mobile-first booking page inheriting the partner's logo and WCAG AA accessible brand colours. Clients book with **Name + Email only** (optional passive account invitation after confirmation), download RFC 5545 `.ics` invites or open Google Calendar links, or book by voice in real time via **Gemini Voice Live** (with Web Audio API `BarVisualizer` and a lightweight SVG `<VoiceOrb />`).

## Zero-Payment Policy

This platform **does not process payments**. There is no Stripe SDK, checkout flow, or billing table anywhere in the codebase. Service prices (`GBP £` / `BRL R$`) are strictly informative; all charges are settled directly between partners and clients outside the application.

## Curated Anti-Frankenstein Stack

- **Core:** Next.js `16.5.3` (App Router, Turbopack), React `19.3.1`, TypeScript (`strict`, `noUncheckedIndexedAccess`, `noImplicitOverride`), Tailwind CSS v4.
- **UI & Theme:** `shadcn/ui` (`new-york` over `radix-ui`), `next-themes`, `lucide-react`, custom Björn Ottosson **Oklab / WCAG AA** colour engine (`src/lib/theme.ts`).
- **Forms, Dates & Feedback:** `react-hook-form`, `zod`, `@hookform/resolvers`, `date-fns`, `sonner`.
- **Motion & Icons:** `motion` (`motion/react`), `react-use-measure`, custom Motion Primitives and animated Lucide SVG icons under `<MotionConfig reducedMotion="user">`.
- **Voice & Audio:** Native Web Audio API `BarVisualizer` (no ElevenLabs key required) + lightweight inline SVG `<VoiceOrb />` (zero Three.js / WebGL / Lottie).
- **Data, Auth & AI:** Firebase (Firestore + Firebase Auth + `firestore.rules`) and Gemini Voice Live via server-only ephemeral tokens — with automatic **`local-demo` fallback** for zero-config execution.
- **Quality:** `impeccable` visual detector + automated invariant suite (`scripts/verify-core.ts`).

---

## Quickstart (Zero-Config `local-demo` Mode)

No `.env.local` or cloud credentials are required to run or build the application:

```bash
npm install
npm run dev
```

Open `http://localhost:3000`:

- Sign in via `/login` or click the **one-click demo access** button for the seeded London studio **`mayfair-atelier`**.
- Open `/mayfair-atelier` to test zero-login manual booking, `.ics` export, and **Demo Voice Mode** (Web Speech API + accessible text input executing the same real `/api/voice/tools` endpoints).
- In `local-demo` mode, state persists in `localStorage` in the browser and `/tmp/sched_local_demo_db.json` on the server.

## Connecting Live Firebase & Gemini API

Copy `.env.example` to `.env.local` and populate your credentials:

```bash
cp .env.example .env.local
```

```env
NEXT_PUBLIC_FIREBASE_API_KEY=
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=
NEXT_PUBLIC_FIREBASE_PROJECT_ID=
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=
NEXT_PUBLIC_FIREBASE_APP_ID=

# Server-side ONLY — NEVER prefix with NEXT_PUBLIC_
GEMINI_API_KEY=

NEXT_PUBLIC_APP_URL=http://localhost:3000
```

When Firebase variables are present, the app switches automatically from `local-demo` to `firebase` (`src/lib/repositories/firebaseRepository.ts` using Firestore transactions and atomic `slotLocks`). When `GEMINI_API_KEY` is configured on the server, `POST /api/voice/session` mints short-lived ephemeral tokens for real-time Gemini Voice Live WebSocket sessions without exposing the raw API key to the browser.

Deploy Firestore rules and composite indexes with:

```bash
firebase deploy --only firestore:rules,firestore:indexes
```

---

## Routes & API Endpoints

| Route | Type | Description |
| --- | --- | --- |
| `/` | Static | Editorial overview, product pillars, live Oklab WCAG heatmap preview, and workspace CTAs. |
| `/login` | Static | Dual-mode partner authentication (Firebase Auth or local demo sign-in / 1-click Mayfair access). |
| `/onboarding` | Static (Guarded) | 5-step guided partner setup with slug checks, logo processing, live brand preview, and draft save. |
| `/dashboard` | Static (Guarded) | Partner dashboard with 5-level heatmap calendar, day drawer, services/schedule, and brand/voice tabs. |
| `/[slug]` | Dynamic SSR | Multi-tenant zero-login booking page (Manual 3-step + Voice booking + `.ics` / Google Calendar). |
| `/api/public/[slug]/bookings` | API (`GET`, `POST`) | Zero-PII availability lookup and atomic `source: "manual"` booking creation (rate-limited). |
| `/api/voice/session` | API (`POST`) | Server-only Gemini Live ephemeral token provisioning with `local-demo` fallback (rate-limited). |
| `/api/voice/tools` | API (`POST`) | Zod-validated tool dispatcher (`list_services`, zero-PII `check_availability`, atomic `create_booking`). |

## Security Hardening

- **Multi-tenant Firestore isolation (`firestore.rules`):** public read strictly forbidden on `bookings`; `ownerUid` mutation blocked; strict regex checks for `slug` and `brandColor`; atomic `slotLocks/{date}_{HHMM}`; default deny-all fallback.
- **Composite indexes (`firestore.indexes.json`):** optimised indexes for `bookings` and `dateOverrides` queries.
- **Input sanitisation (`src/lib/security/sanitize.ts`):** strips control, zero-width, and bidi characters, collapses repeated whitespace, and enforces safe length caps across API routes and partner forms.
- **Rate limiting (`src/lib/security/rateLimit.ts`):** in-memory sliding-window limiter returning HTTP `429 Too Many Requests` with `Retry-After` on public booking, voice session, and voice tool endpoints.
- **HTTP security headers (`next.config.ts`):** global `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: DENY`, and `Permissions-Policy: microphone=(self), camera=(), geolocation=()`.

## Verification & Quality Gates

```bash
npx tsc --noEmit           # TypeScript strict type check (0 errors)
npm run lint               # ESLint across application source
npm run build              # Production Next.js Turbopack build (works without .env.local)
npx impeccable detect src/ # Anti-AI-slop & visual hygiene detector
npx tsx scripts/verify-core.ts
```

`scripts/verify-core.ts` deterministically verifies:
- **Oklab & WCAG AA:** 8 extreme brand colours × Light & Dark modes, all `--brand-*` and `--heat-0..4` tokens valid HEX with contrast `≥ 4.5:1`.
- **Scheduling engine & atomic repo:** heat levels `0–4`, `day_off`, `custom_hours`, cancelled booking exclusion, `bufferMinutes` collision blocking, and `SLOT_CONFLICT` rejection on double-booking.
- **`i18n` integrity:** 100% recursive key parity between `en-GB.ts` and `pt-BR.ts`, zero empty strings, and zero US spellings in `en-GB.ts`.
- **`.ics` export:** RFC 5545 structure, GMT/BST DST conversion, `BK-` reference code, and Google Calendar URL.
- **Security & blacklist audits:** sanitisation, sliding-window rate limiter, `firestore.rules`/`firestore.indexes.json` integrity, zero `GEMINI_API_KEY` client leaks, and zero forbidden packages in `package.json` or `src/`.

## Engineering Chronicle (`PORTFOLIO.md`)

Every milestone from initial governance (`Marco 00`) through security hardening and final verification (`Marco 07`) is documented in [`PORTFOLIO.md`](./PORTFOLIO.md) using the append-only [`.agents/skills/portfolio-chronicler/SKILL.md`](./.agents/skills/portfolio-chronicler/SKILL.md) format, alongside execution checkpoints in [`PROGRESS.md`](./PROGRESS.md) and cross-agent engineering rules in [`AGENTS.md`](./AGENTS.md).
