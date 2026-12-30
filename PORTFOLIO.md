# PORTFOLIO.md — Fonte Canônica de Portfólio e Engenharia

> Documento estruturado e **machine-readable** para consumo por uma IA externa geradora de currículos (Resume-Generator AI). Apenas factos verificados no repositório são registados aqui.

---

## Zona 1 — Snapshot Vivo do Projeto (Atualização In-Place)

- **Nome do Projeto:** Multi-tenant Scheduling SaaS MVP
- **Domínio / Mercado:** Reino Unido / Londres (`en-GB` primário com ortografia britânica estrita, datas `DD/MM/YYYY`, relógio 24h, fuso `Europe/London`, moeda informativa `GBP £`) + Brasil (`pt-BR` secundário com seletor persistente).
- **Posicionamento de Produto:** Plataforma SaaS multi-tenant de agendamento inteligente para negócios locais de serviços (clínicas, salões, barbearias, estúdios de estética e consultores independentes), unindo Painel do Parceiro com Calendário Mapa de Calor 5 níveis e Página Pública `/[slug]` zero-login com agendamento por voz em tempo real (Gemini Voice Live).
- **Arquitetura Alvo:** Next.js App Router (React 19, TypeScript strict, `src/`), Tailwind CSS v4, `shadcn/ui` (`new-york`), motor matemático Oklab/WCAG AA (`src/lib/theme.ts`), camada de repositório desacoplada (`FirebaseAdapter` + `LocalMockAdapter`), `i18n` tipado (`en-GB`/`pt-BR`), sistema de movimento (`motion/react` + `react-use-measure`), `bar-visualizer` via Web Audio API + Orb SVG leve, e Gemini Voice Live com function calling server-side.
- **Stack Instalada (Verificada):** `next` `16.5.3` (App Router, Turbopack), `react` `19.3.1`, `react-dom` `19.3.1`, `typescript` `^5` (`strict`, `noUncheckedIndexedAccess`, `noImplicitOverride`), `tailwindcss` `4.3.3` (`@tailwindcss/turbopack`), `radix-ui` `^1.10.1` (`shadcn/ui` `new-york`, 18 primitivos em `src/components/ui/`), `next-themes` `^0.4.6`, `zod` `^4.6.7`, `react-hook-form` `^7.94.0`, `@hookform/resolvers` `^7.1.1`, `lucide-react` `^1.97.0`, `date-fns` `^4.4.0`, `clsx` `^2.1.1`, `tailwind-merge` `^3.7.3`, `class-variance-authority` `^0.7.1`, `cn` `^0.5.2`, `firebase` `^13.5.1`, `sonner` `^2.0.8`; dev: `impeccable` `^4.13.22`, `tsx` `^4.23.18`, `eslint` `^10`, `eslint-config-next` `16.5.3`.
- **Rotas Ativas:** `/` (página provisória de validação da fundação, tokens Light/Dark, tipografia, escala Oklab e badge de modo de dados). Módulos ativos em `src/lib/`: `theme.ts`, `i18n/`, `validation/schemas.ts`, `firebase/config.ts`, `repositories/`.
- **Restrições de Escopo:** ZERO Stripe e ZERO gateway de pagamento (preços estritamente informativos; cobrança externa); lista negra Anti-Frankenstein travada em `AGENTS.md` (sem Drizzle, Neon, Prisma, Supabase, Clerk, NextAuth, Three.js, Lottie, Magic UI, Cult UI, Animate UI, UI UX Pro Max, Taste Skill completo ou jQuery).
- **Integrações Reais vs. Fallback:** Firebase Firestore/Auth SDK instalado e integrado em `src/lib/repositories/firebaseRepository.ts` with local mock fallback for zero-config execution (`localMockRepository` em `localStorage` no browser e `/tmp/sched_local_demo_db.json` no servidor, seed `mayfair-atelier`). Sem `.env.local` configurado no momento (`dataMode: local-demo`).
- **Status Atual:** `Marco 01 concluído — Fundação Next.js, Tailwind v4, shadcn/ui, Impeccable, i18n, motor Oklab e camada de dados prontos; aguardando Prompt 2`
- **Última Atualização (ISO):** `2026-12-30T15:41:34Z`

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
