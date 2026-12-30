# PORTFOLIO.md — Fonte Canônica de Portfólio e Engenharia

> Documento estruturado e **machine-readable** para consumo por uma IA externa geradora de currículos (Resume-Generator AI). Apenas factos verificados no repositório são registados aqui.

---

## Zona 1 — Snapshot Vivo do Projeto (Atualização In-Place)

- **Nome do Projeto:** Multi-tenant Scheduling SaaS MVP
- **Domínio / Mercado:** Reino Unido / Londres (`en-GB` primário com ortografia britânica estrita, datas `DD/MM/YYYY`, relógio 24h, fuso `Europe/London`, moeda informativa `GBP £`) + Brasil (`pt-BR` secundário com seletor persistente).
- **Posicionamento de Produto:** Plataforma SaaS multi-tenant de agendamento inteligente para negócios locais de serviços (clínicas, salões, barbearias, estúdios de estética e consultores independentes), unindo Painel do Parceiro com Calendário Mapa de Calor 5 níveis e Página Pública `/[slug]` zero-login com agendamento por voz em tempo real (Gemini Voice Live).
- **Arquitetura Alvo:** Next.js App Router (React 19, TypeScript strict, `src/`), Tailwind CSS v4, `shadcn/ui` (`new-york`), motor matemático Oklab/WCAG AA (`src/lib/theme.ts`), camada de repositório desacoplada (`FirebaseAdapter` + `LocalMockAdapter`), `i18n` tipado (`en-GB`/`pt-BR`), sistema de movimento (`motion/react` + `react-use-measure`), `bar-visualizer` via Web Audio API + Orb SVG leve, e Gemini Voice Live com function calling server-side.
- **Stack Instalada (Verificada):** `next` `16.5.3` (App Router, Turbopack), `react` `19.3.1`, `react-dom` `19.3.1`, `typescript` `^5` (`strict`, `noUncheckedIndexedAccess`, `noImplicitOverride`), `tailwindcss` `4.3.3` (`@tailwindcss/turbopack`), `radix-ui` `^1.10.1` (`shadcn/ui` `new-york`, 18 primitivos em `src/components/ui/`), `next-themes` `^0.4.6`, `motion` `^15.0.4`, `react-use-measure` `^2.1.7`, `zod` `^4.6.7`, `react-hook-form` `^7.94.0`, `@hookform/resolvers` `^7.1.1`, `lucide-react` `^1.97.0`, `date-fns` `^4.4.0`, `clsx` `^2.1.1`, `tailwind-merge` `^3.7.3`, `class-variance-authority` `^0.7.1`, `cn` `^0.5.2`, `firebase` `^13.5.1`, `sonner` `^2.0.8`; dev: `impeccable` `^4.13.22`, `tsx` `^4.23.18`, `eslint` `^10`, `eslint-config-next` `16.5.3`.
- **Rotas Ativas:** `/` (vitrine editorial com `PartnerBrandHeader`, `CenteredBrandHero`, escala Oklab interativa, demonstração de ícones animados e `BrandSplash`), `/login` (autenticação do parceiro em `LoginView` com abas `AnimatedTabs`, formulários `react-hook-form` + `zod`, Google OAuth no modo Firebase e entrada demo 1-clique em `mayfair-atelier`), `/onboarding` (assistente guiado em 5 etapas protegido por `PartnerAuthGuard`, com `TransitionPanel`, rascunho persistido em `localStorage`, verificação de slug, upload/resize de logo `<canvas>`/SVG, preview Oklab WCAG ao vivo, catálogo de serviços, horários UK seg–dom e revisão de voz). Módulos ativos: `src/lib/` (`theme.ts`, `motion.ts`, `i18n/`, `validation/schemas.ts`, `firebase/config.ts`, `repositories/`, `auth/`, `onboarding/`) e `src/components/` (`brand/`, `shared/`, `motion/`, `icons/`, `auth/`, `onboarding/`).
- **Restrições de Escopo:** ZERO Stripe e ZERO gateway de pagamento (preços estritamente informativos; cobrança externa); lista negra Anti-Frankenstein travada em `AGENTS.md` (sem Drizzle, Neon, Prisma, Supabase, Clerk, NextAuth, Three.js, Lottie, Magic UI, Cult UI, Animate UI, UI UX Pro Max, Taste Skill completo ou jQuery).
- **Integrações Reais vs. Fallback:** Firebase Firestore/Auth SDK instalado e integrado em `src/lib/repositories/firebaseRepository.ts` e `src/lib/auth/AuthContext.tsx` with local mock fallback for zero-config execution (`localMockRepository` em `localStorage` no browser e `/tmp/sched_local_demo_db.json` no servidor, seed `mayfair-atelier`; sessão local em `sched_local_session` e contas em `sched_local_accounts`). Sem `.env.local` configurado no momento (`dataMode: local-demo`).
- **Status Atual:** `Marco 03 concluído — Autenticação dual-mode (/login), PartnerAuthGuard e onboarding guiado em 5 etapas (/onboarding) com preview Oklab/WCAG ao vivo prontos; aguardando Prompt 4`
- **Última Atualização (ISO):** `2026-12-30T15:50:50Z`

---

## Zona 2 — Crônica de Engenharia e Produto (ESTRITAMENTE APPEND-ONLY)

### Marco 00 — Fundação de Governança Cross-Agent, Skill de Portfólio e Checkpoint de Execução
- **Data (ISO):** 2026-12-30
- **Objetivo e Problema Resolvido:** Estabelecer uma base de governança agnóstica de agente, máquina e sessão antes de inicializar o código da aplicação, evitando deriva de stack ("Frankenstein UI"), vazamento de requisitos de localização/segurança e perda de rastreabilidade entre retomadas.
- **Decisões de Arquitetura e Trade-offs:** Centralizou-se toda a especificação imutável em `AGENTS.md` com um apontador conciso em `CLAUDE.md`, isolou-se a especificação mestre em `docs/MASTER_PROMPTS.md`, criou-se um checkpoint retomável em `PROGRESS.md` e padronizou-se a documentação de engenharia via skill `.agents/skills/portfolio-chronicler/SKILL.md` com Zona 2 estritamente append-only. Evitou-se acoplar regras a um único IDE/agente ou iniciar código sem Stop-Gates objetivos.
- **Arquivos e Módulos-Chave:**
  - `docs/MASTER_PROMPTS.md`
  - `AGENTS.md`
  - `CLAUDE.md`
  - `.agents/skills/portfolio-chronicler/SKILL.md`
  - `PORTFOLIO.md`
  - `PROGRESS.md`
- **Evidências de Qualidade:** Verificação estrutural manual via terminal (`ls -la`, validação de frontmatter YAML e contagem de linhas de `SKILL.md` < 350 linhas, confirmação da Zona 1 e Marco 00 em `PORTFOLIO.md`). `tsc`, `build` e `impeccable` ainda não aplicáveis antes do scaffold Next.js no Marco 01.
- **Resume Bullets (EN-GB):**
  - Established cross-agent engineering governance (`AGENTS.md`, `CLAUDE.md`) and a resumable 8-stage execution tracker (`PROGRESS.md`) to enforce strict TypeScript, zero-payment scope boundaries, British English (`en-GB`) localisation, and multi-tenant security invariants prior to application scaffolding.
  - Authored a reusable `portfolio-chronicler` agent skill with anti-hallucination evidence rules and a two-zone append-only `PORTFOLIO.md` schema tailored for automated resume generation.
- **Bullets para Currículo (PT-BR):**
  - Estruturou governança de engenharia cross-agent (`AGENTS.md`, `CLAUDE.md`) e checkpoint retomável em 8 etapas (`PROGRESS.md`) para travar arquitetura Next.js/TypeScript strict, regra de zero pagamentos, localização `en-GB`/`pt-BR` e segurança multi-tenant antes do scaffold.
  - Criou a skill `portfolio-chronicler` com regras anti-alucinação e esquema de duas zonas append-only em `PORTFOLIO.md`, otimizado para consumo por IA geradora de currículos.

### Marco 01 — Fundação Next.js, Design System Base, i18n (en-GB/pt-BR), Motor Oklab e Camada de Dados
- **Data (ISO):** 2026-12-30
- **Objetivo e Problema Resolvido:** Construir a fundação técnica completa do SaaS multi-tenant antes das telas de produto, garantindo tipagem estrita, design tokens Light/Dark, contraste matemático WCAG AA para qualquer cor de marca escolhida pelo parceiro, localização nativa `en-GB`/`pt-BR` e persistência resiliente com ou sem credenciais Firebase.
- **Decisões de Arquitetura e Trade-offs:** Optou-se por scaffold não-destrutivo em diretório temporário para preservar a governança do Marco 00; adotou-se um motor Oklab puro em TypeScript (Björn Ottosson) com `ensureWcagAA` para escapar da zona morta de luminância `Y ∈ (0.1735, 0.1892)` em vez de depender de paletas estáticas ou bibliotecas pesadas; implementou-se repositório dual-mode (`firebaseRepository` com `runTransaction`/`slotLocks` + `localMockRepository` com `localStorage` no browser e JSON `/tmp/sched_local_demo_db.json` no servidor via import dinâmico sem `eval`) para execução zero-config; bloqueou-se a lista negra anti-Frankenstein mantendo apenas os 18 primitivos `shadcn/ui` (`new-york`) sobre Tailwind v4.
- **Arquivos e Módulos-Chave:**
  - `package.json`, `tsconfig.json`, `next.config.ts`, `components.json`, `.env.example`
  - `src/app/globals.css`, `src/app/layout.tsx`, `src/app/page.tsx`
  - `src/components/providers/AppProviders.tsx`, `src/components/home/HomeValidationView.tsx`, `src/components/ui/*` (18 primitivos)
  - `src/types/domain.ts`, `src/lib/utils.ts`, `src/lib/theme.ts`
  - `src/lib/i18n/types.ts`, `src/lib/i18n/dictionaries/en-GB.ts`, `src/lib/i18n/dictionaries/pt-BR.ts`, `src/lib/i18n/formatters.ts`, `src/lib/i18n/LocaleContext.tsx`
  - `src/lib/validation/schemas.ts`, `src/lib/firebase/config.ts`
  - `src/lib/repositories/types.ts`, `src/lib/repositories/seed.ts`, `src/lib/repositories/localMockRepository.ts`, `src/lib/repositories/firebaseRepository.ts`, `src/lib/repositories/index.ts`
- **Evidências de Qualidade:** `npx tsc --noEmit` (0 erros com `strict`, `noUncheckedIndexedAccess` e `noImplicitOverride`); `npm run build` (Next.js 16.5.3 Turbopack, 0 erros sem `.env.local`); `npx impeccable detect src/` (38 arquivos verificados, 0 alertas P0/P1); testes de invariantes via `tsx` (`THEME_OK minContrast=5.44` em 8 cores extremas × Light/Dark com 5 níveis monotônicos de heatmap, `I18N_OK` com paridade recursiva e zero ortografia americana em `en-GB`, `REPO_OK levels=0,1,2,3,4` validando `DAY_OFF`, colisão de buffer, atomicidade concorrente em `createBookingAtomic` e liberação após cancelamento).
- **Resume Bullets (EN-GB):**
  - Engineered a pure TypeScript Oklab colour engine (`src/lib/theme.ts`) with gamut clamping and dead-zone WCAG AA correction, mathematically guaranteeing ≥ 4.5:1 contrast (verified ≥ 5.44:1 across 8 extreme brand colours) and 5 monotonic heatmap occupancy levels in both Light and Dark themes.
  - Built a dual-mode multi-tenant scheduling repository (`firebaseRepository` using Firestore transactions and `slotLocks` with local mock fallback for zero-config execution) enforcing buffer-aware atomic double-booking prevention and strict Zod validation.
  - Established full British English (`en-GB`) and Brazilian Portuguese (`pt-BR`) localisation with compile-time dictionary parity, `DD/MM/YYYY` and 24-hour formatting, and `localStorage`/cookie persistence on Next.js 16 App Router with React 19 and Tailwind CSS v4.
- **Bullets para Currículo (PT-BR):**
  - Desenvolveu um motor matemático Oklab puro em TypeScript (`src/lib/theme.ts`) com gamut clamping e correção da zona morta WCAG AA, garantindo contraste ≥ 4.5:1 (verificado ≥ 5.44:1 em 8 cores extremas) e 5 níveis monotônicos de mapa de calor em Light e Dark Mode.
  - Implementou camada de repositório multi-tenant dual-mode (`firebaseRepository` com transações Firestore/`slotLocks` e fallback local zero-config via `localMockRepository`), assegurando prevenção atômica de double-booking considerando `bufferMinutes` e validação estrita com Zod.
  - Estruturou localização completa em inglês britânico (`en-GB`) e português do Brasil (`pt-BR`) com paridade de chaves em tempo de compilação, formatação `DD/MM/YYYY` / 24h e persistência em `localStorage`/cookie sobre Next.js 16, React 19 e Tailwind CSS v4.

### Marco 02 — Sistema de Movimento, Identidade Visual (<BrandMark />), Splash, Controles Globais e Micro-Interações
- **Data (ISO):** 2026-12-30
- **Objetivo e Problema Resolvido:** Estabelecer a identidade visual monocromática da plataforma, controles persistentes de tema/idioma e primitivas de movimento acessíveis e táteis antes de construir os fluxos de autenticação, onboarding, dashboard e agendamento público.
- **Decisões de Arquitetura e Trade-offs:** Centralizou-se a física de animação em `src/lib/motion.ts` com `<MotionConfig reducedMotion="user">` no `AppProviders`; desenhou-se `<BrandMark />` em SVG puro inline com curvas Bézier cúbicas próprias formando um arco orgânico afunilado invertido em 180° (`currentColor`, zero gradientes arco-íris); adotou-se `useSyncExternalStore` em vez de `setState` dentro de `useEffect` para guardas de hidratação zero-CLS compatíveis com React 19 ESLint; substituiu-se a caixa externa da vitrine por uma faixa editorial com `border-y` evitando cards aninhados; manteve-se a lista negra anti-Frankenstein instalando apenas `motion` e `react-use-measure` (sem Three.js, Lottie, Magic UI ou Animate UI).
- **Arquivos e Módulos-Chave:**
  - `src/lib/motion.ts`, `src/components/providers/AppProviders.tsx`
  - `src/components/brand/BrandMark.tsx`, `src/components/brand/BrandSplash.tsx`
  - `src/components/shared/ThemeToggle.tsx`, `src/components/shared/LocaleSwitcher.tsx`, `src/components/shared/PartnerBrandHeader.tsx`, `src/components/shared/CenteredBrandHero.tsx`, `src/components/shared/PoweredByFooter.tsx`
  - `src/components/motion/AnimatedTabs.tsx`, `src/components/motion/TransitionPanel.tsx`, `src/components/motion/TextEffect.tsx`, `src/components/motion/MorphingSurface.tsx`
  - `src/components/icons/AnimatedIcons.tsx`
  - `src/components/home/HomeValidationView.tsx`, `src/lib/i18n/types.ts`, `src/lib/i18n/dictionaries/en-GB.ts`, `src/lib/i18n/dictionaries/pt-BR.ts`
- **Evidências de Qualidade:** `npx tsc --noEmit` (0 erros); `npm run build` (Next.js 16.5.3 Turbopack, compilado em 2.5s, 0 erros sem `.env.local`); `npx eslint` nos arquivos da Etapa 2 (0 erros, 0 avisos); `npx impeccable detect src/` (51 arquivos verificados, 0 achados P0/P1; inspeção do HTML renderizado eliminou `[nested-cards]`); script de verificação via `tsx` (`CHECK_OK keys=221 deps=28` confirmando paridade total `en-GB`/`pt-BR`, zero ortografia americana e zero pacotes proibidos).
- **Resume Bullets (EN-GB):**
  - Architected a centralised `motion/react` physics module (`src/lib/motion.ts`) wrapped in `<MotionConfig reducedMotion="user">`, delivering keyboard-navigable `AnimatedTabs`, height-measured `TransitionPanel` via `react-use-measure`, editorial `TextEffect`, tactile `MorphingSurface`, and seven lightweight animated SVG icons without Three.js or Lottie.
  - Designed an original monochromatic inline SVG `<BrandMark />` (vertically inverted tapered organic arch via `currentColor`) across three canonical placements (`BrandSplash`, `PartnerBrandHeader`, `CenteredBrandHero`) plus a discreet `PoweredByFooter` for multi-tenant white-label pages.
  - Built hydration-safe pill controls (`ThemeToggle` and `LocaleSwitcher`) using `useSyncExternalStore` and `layoutId` spring indicators, with zero layout shift, strict British English (`en-GB`) and Brazilian Portuguese (`pt-BR`) localisation parity (221 keys), and zero ESLint/TypeScript/Impeccable primary issues.
- **Bullets para Currículo (PT-BR):**
  - Arquitetou módulo centralizado de física de animação com `motion/react` (`src/lib/motion.ts`) sob `<MotionConfig reducedMotion="user">`, entregando `AnimatedTabs` navegável por teclado, `TransitionPanel` com altura medida via `react-use-measure`, `TextEffect` editorial, `MorphingSurface` tátil e sete ícones SVG animados leves sem Three.js ou Lottie.
  - Projetou o logotipo `<BrandMark />` original em SVG monocromático inline (arco orgânico afunilado invertido em 180° via `currentColor`) nos três posicionamentos oficiais (`BrandSplash`, `PartnerBrandHeader`, `CenteredBrandHero`) e rodapé discreto `PoweredByFooter` para páginas multi-tenant.
  - Implementou controles globais em pílula seguros contra hidratação (`ThemeToggle` e `LocaleSwitcher`) usando `useSyncExternalStore` e indicadores `layoutId` com molas táteis, paridade total `en-GB`/`pt-BR` (221 chaves) e zero erros em TypeScript, ESLint e Impeccable.

### Marco 03 — Autenticação Dual-Mode (/login), Route Guards e Onboarding Guiado em 5 Etapas (/onboarding)
- **Data (ISO):** 2026-12-30
- **Objetivo e Problema Resolvido:** Habilitar o ingresso completo de novos parceiros e acesso instantâneo de demonstração sem exigir credenciais cloud prévias, guiando o usuário desde a reserva de slug público até branding acessível, catálogo de serviços, grade horária semanal UK e preferências de voz.
- **Decisões de Arquitetura e Trade-offs:** Construiu-se um `AuthProvider` dual-mode (`firebase` via Firebase Auth e `local-demo` com sessão `sched_local_session`, registro local `sched_local_accounts` e entrada 1-clique em `mayfair-atelier`) with local mock fallback for zero-config execution; protegeu-se rotas autenticadas via `PartnerAuthGuard` exibindo `<BrandSplash />` durante hidratação/redirecionamento; no onboarding, adotou-se validação por etapa (`react-hook-form` + `zod`) com checagem autoritativa de slug contra corrida de debounce, redimensionamento client-side de logos via `<canvas>` (256px) com filtro anti-script para SVGs, e preview Oklab/WCAG ao vivo em layout editorial plano com divisórias `border-b`/`divide-y` para evitar cards aninhados.
- **Arquivos e Módulos-Chave:**
  - `src/lib/auth/localAccounts.ts`, `src/lib/auth/AuthContext.tsx`, `src/components/auth/PartnerAuthGuard.tsx`, `src/components/auth/LoginView.tsx`, `src/components/providers/AppProviders.tsx`, `src/app/login/page.tsx`
  - `src/lib/onboarding/helpers.ts`, `src/components/onboarding/StepBusinessIdentity.tsx`, `src/components/onboarding/StepBranding.tsx`, `src/components/onboarding/StepServices.tsx`, `src/components/onboarding/StepWeeklySchedule.tsx`, `src/components/onboarding/StepVoiceAndReview.tsx`, `src/components/onboarding/OnboardingWizard.tsx`, `src/app/onboarding/page.tsx`
  - `src/lib/validation/schemas.ts`, `src/lib/i18n/types.ts`, `src/lib/i18n/dictionaries/en-GB.ts`, `src/lib/i18n/dictionaries/pt-BR.ts`
- **Evidências de Qualidade:** `npx tsc --noEmit` (0 erros); `npm run build` (Next.js 16.5.3 Turbopack, compilado em 11.1s, 6/6 páginas estáticas incluindo `/login` e `/onboarding`, 0 erros sem `.env.local`); `npx eslint` nos arquivos da Etapa 3 (0 erros, 0 avisos); `npx impeccable detect src/` (64 arquivos verificados, 0 achados P0/P1) e `npx impeccable detect .next/server/app/login.html .next/server/app/onboarding.html` (0 achados); verificação de invariantes via `tsx` (`STAGE3_VERIFY_OK keys=451 deps=28 minSwatchContrast=5.44`, paridade recursiva `en-GB`/`pt-BR`, zero ortografia americana, bloqueio de sobreposição de horários e persistência de novo parceiro + serviços + agenda no `localMockRepository`).
- **Resume Bullets (EN-GB):**
  - Engineered a dual-mode authentication layer (`src/lib/auth/AuthContext.tsx`) integrating Firebase Auth with local mock fallback for zero-config execution (`sched_local_session`, local sign-up/sign-in, and one-click `mayfair-atelier` demo access), protected by `PartnerAuthGuard` with onboarding-completion redirects.
  - Built a 5-step guided partner onboarding wizard (`/onboarding`) with per-step `react-hook-form` + `zod` validation, `localStorage` draft auto-save, height-animated `TransitionPanel` transitions, authoritative slug availability checks, client-side `<canvas>`/SVG logo processing, and a live Oklab/WCAG preview card verified ≥ 5.44:1 across 8 editorial swatches in both Light and Dark themes.
  - Expanded British English (`en-GB`) and Brazilian Portuguese (`pt-BR`) dictionaries to 451 verified keys with zero hardcoded UI strings, zero US spellings in `en-GB`, UK Monday-to-Sunday 24-hour scheduling with overlap prevention, and explicit zero-payment informative pricing.
- **Bullets para Currículo (PT-BR):**
  - Desenvolveu camada de autenticação dual-mode (`src/lib/auth/AuthContext.tsx`) integrando Firebase Auth com fallback local mock para execução zero-config (`sched_local_session`, cadastro/login local e entrada em 1 clique no estúdio demo `mayfair-atelier`), protegida por `PartnerAuthGuard` com redirecionamento por status de onboarding.
  - Construiu assistente guiado de onboarding em 5 etapas (`/onboarding`) com validação `react-hook-form` + `zod` por etapa, rascunho automático em `localStorage`, transições `TransitionPanel` com altura medida, checagem autoritativa de slug, processamento seguro de logo via `<canvas>`/SVG e prévia Oklab/WCAG ao vivo verificada ≥ 5.44:1 em 8 cores editoriais nos modos claro e escuro.
  - Expandiu os dicionários inglês britânico (`en-GB`) e português do Brasil (`pt-BR`) para 451 chaves verificadas com zero strings hardcoded, zero ortografia americana no `en-GB`, grade horária semanal UK (seg–dom, 24h) com bloqueio de sobreposição e preços estritamente informativos (zero pagamentos no app).


