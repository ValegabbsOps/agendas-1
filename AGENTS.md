# AGENTS.md — Governança Cross-Agent (Multi-Tenant Scheduling SaaS MVP)

Este arquivo é a fonte de verdade permanente do repositório para qualquer agente de engenharia (Google Antigravity, subagentes de etapa, Claude Code, Cursor ou Codex). Leia integralmente antes de planejar ou editar qualquer arquivo.

## 1. Visão do Produto e Regras de Negócio Imutáveis

- **Produto:** Multi-tenant Scheduling SaaS MVP — plataforma de agendamento inteligente para negócios locais de serviços (clínicas, salões de beleza, barbearias, estúdios de estética e consultores independentes).
- **Duas interfaces centrais:**
  1. **Painel do Parceiro (`/dashboard`, desktop-first e 100% responsivo no mobile):** autenticação do parceiro, onboarding guiado em 5 etapas com rascunho persistido, Calendário Mapa de Calor inteligente (Mensal e Semanal, 5 níveis `0`–`4` derivados da cor da marca via Oklab com contraste WCAG AA >= 4.5:1), Drawer de Detalhes do Dia (listagem com nome/e-mail, cancelamento, folga em 1 clique, sobrescrita manual de horários e encaixe manual), branding dinâmico (logo + cor primária em variáveis CSS) e alternador Light/Dark (`next-themes`).
  2. **Página Pública de Agendamento do Cliente (`/[slug]`, mobile-first e desktop):** agendamento manual **zero-atrito sem login obrigatório** (exige estritamente **Nome + E-mail**; convite para criar conta apenas passivo e opcional **após** a confirmação), estilização dinâmica multi-tenant herdando logo e cor da marca do parceiro, e **agendamento por voz em tempo real (Gemini Voice Live)** com `bar-visualizer` via Web Audio API e orb SVG programático leve.
- **Mercado e Localização (`i18n`):**
  - **Idioma primário:** Inglês Britânico (`en-GB`, Londres/UK) — ortografia britânica estrita obrigatória (`colour`, `organise`, `cancelled`, `customise`, `centre`, `favourites`, `behaviour`, `synchronise`), formato de data `DD/MM/YYYY`, relógio 24h, fuso horário padrão `Europe/London` e moeda informativa `GBP (£)`.
  - **Idioma secundário:** Português do Brasil (`pt-BR`) completo e paralelo, com seletor em pílula sempre acessível.
  - **Idioma do agente de voz:** configurável via `voiceAgentLocale`, mas sincronizado por padrão com a UI (`syncVoiceWithUiLocale: true`).
- **Identidade Visual e `<BrandMark />`:**
  - SVG puro inline (`src/components/brand/BrandMark.tsx`), arco orgânico afunilado **invertido verticalmente em 180°** (como um V/berço orgânico fluido) com curvas Bézier originais, **estritamente monocromático** via `currentColor` (preto no Light, branco no Dark; sem gradiente arco-íris).
  - **3 posicionamentos oficiais:** (1) Splash/Loading centralizado; (2) Compacto no canto superior esquerdo do cabeçalho do Painel do Parceiro; (3) Centralizado acima da saudação em Login, Onboarding e estados vazios. Em `/[slug]`, a logo do parceiro tem protagonismo no topo e `<BrandMark size="xs" />` fica discreto no rodapé ("Powered by").
- **Regra Financeira Absoluta (ZERO Pagamentos):**
  - **ZERO Stripe e ZERO gateway de pagamento.** Cobranças entre parceiro e cliente (ou assinatura do SaaS) acontecem exclusivamente fora da plataforma.
  - Nunca instalar SDKs de pagamento, nunca criar telas de checkout/cartão nem tabelas de faturas/assinaturas. Preços exibidos (`GBP £` / `BRL R$`) são estritamente informativos.

## 2. Stack Travada e Lista Negra Anti-Frankenstein

| Categoria | Permitido (KEEP) | Proibido (FORBIDDEN) |
| --- | --- | --- |
| Core | Next.js (App Router, React 19, TypeScript `strict: true`, `src/`), Tailwind CSS v4 | jQuery |
| UI & Tema | `shadcn/ui` (`new-york`), `next-themes`, `lucide-react`, motor Oklab/WCAG em `src/lib/theme.ts` | Magic UI, Cult UI, Animate UI, UI UX Pro Max, Taste Skill completo |
| Formulários & Datas | `zod`, `react-hook-form`, `@hookform/resolvers`, `date-fns`, `sonner` | — |
| Movimento & Ícones | `motion` (`motion/react`), `react-use-measure`, Motion Primitives locais, Lucide Animated locais | `three`, `@react-three/*`, `lottie-react`, `lottie-web` |
| Qualidade Visual | Impeccable (`npx impeccable detect src/`) | — |
| Voz & Áudio | `bar-visualizer` (Web Audio API `MediaStream`, sem chave ElevenLabs) + `<VoiceOrb />` SVG leve | WebGL 3D / Three.js |
| Backend, Auth & IA | Firebase (Firestore + Firebase Auth + `firestore.rules`) e Gemini API / Gemini Voice Live | `drizzle-orm`, `@neondatabase/*`, `prisma`, `@prisma/client`, `supabase`, `@clerk/*`, `next-auth`, `auth0` |
| Pagamentos | **Nenhum** (cobrança externa) | `stripe`, `@stripe/*`, `lemonsqueezy`, `paddle`, `mercadopago` |

## 3. Mapa de Pastas e Etapas (`PROMPT 0` ao `PROMPT 7`)

- `PROMPT 0`: Governança (`AGENTS.md`, `CLAUDE.md`), skill `.agents/skills/portfolio-chronicler/SKILL.md`, `PORTFOLIO.md` e `PROGRESS.md`.
- `PROMPT 1`: Scaffold Next.js + Tailwind v4 + `shadcn/ui` + Impeccable + `i18n` (`en-GB`/`pt-BR`) + `src/lib/theme.ts` (Oklab/WCAG) + camada de dados tipada (`src/types/`, `src/lib/repositories/` Firebase + fallback local).
- `PROMPT 2`: Sistema de Movimento (`src/lib/motion.ts` com `SPRING_SNAPPY`, `SPRING_SMOOTH`, `EASE_SUBTLE`, `<MotionConfig reducedMotion="user">`), `<BrandMark />`, `<BrandSplash />`, controles globais Light/Dark e idioma, Motion Primitives e Lucide Animated.
- `PROMPT 3`: Autenticação (`/login`) e Onboarding guiado de 5 etapas (`/onboarding`) com Zod + React Hook Form + preview ao vivo do branding e URL `/[slug]`.
- `PROMPT 4`: Painel do Parceiro (`/dashboard`) + motor de agendamento (`src/lib/scheduling/engine.ts`) + Calendário Mapa de Calor 5 níveis (Mensal/Semanal) + Drawer do Dia + Configurações de Marca, Serviços e Voz.
- `PROMPT 5`: Página Pública do Cliente (`/[slug]`) + fluxo zero-login (Nome + E-mail) + convite passivo pós-confirmação + exportação `.ics` + API pública anti-colisão (`/api/public/[slug]/bookings`).
- `PROMPT 6`: Agendamento por Voz em Tempo Real (Gemini Voice Live) + `bar-visualizer` (Web Audio API) + `<VoiceOrb />` SVG + function calling (`/api/voice/session`, `/api/voice/tools`) + sincronia de idioma.
- `PROMPT 7`: Hardening de segurança (`firestore.rules`, `firestore.indexes.json`, sanitização, rate limiting, headers HTTP), script de invariantes (`scripts/verify-core.ts`), auditoria Impeccable/responsividade, `README.md` e fechamento do `PORTFOLIO.md`.

## 4. Padrões de Engenharia (Next.js App Router + TypeScript Strict)

- `tsconfig.json` com `"strict": true`, `"noUncheckedIndexedAccess": true` e `"noImplicitOverride": true`; zero `any` implícito ou explícito (usar `unknown` + narrowing/Zod).
- Validação Zod obrigatória em formulários, payloads de API, slugs, cores HEX, horários e argumentos de function calling de voz.
- Separação rigorosa entre Server Components e Client Components (`"use client"` apenas onde há estado, eventos ou APIs de navegador).
- Camada de repositório desacoplada da UI (`src/lib/repositories/`); nunca espalhar chamadas diretas ao Firestore em componentes visuais.
- Preservar sempre `AGENTS.md`, `CLAUDE.md`, `PORTFOLIO.md`, `PROGRESS.md`, `docs/` e `.agents/`.

## 5. Padrões Visuais Anti-AI-Slop, Movimento e Acessibilidade

- Proibido visual genérico de IA (gradientes roxo/azul neon, texto em gradiente, cartões todos iguais sem hierarquia, excesso de glassmorphism, bordas laterais grossas em cards arredondados, pontos pulsantes decorativos).
- Tipografia limpa (`Inter` via `--font-sans` e `JetBrains Mono` via `--font-mono`), `tabular-nums` em horários/datas/KPIs/contadores, espaçamento generoso e hierarquia semântica `h1` -> `h2` -> `h3`.
- Contraste WCAG AA >= 4.5:1 calculado matematicamente via espaço Oklab em `src/lib/theme.ts` para qualquer cor primária escolhida pelo parceiro.
- Suporte nativo e consistente a Light Mode e Dark Mode (`next-themes`, superfícies neutras em camadas de carvão/obsidiana no Dark).
- Todas as animações subordinadas a `<MotionConfig reducedMotion="user">`.
- Tamanho mínimo de texto funcional >= 12px (`text-xs`).

## 6. Localização (`en-GB` / `pt-BR`) e Resiliência de Credenciais

- Ortografia britânica estrita obrigatória em `src/lib/i18n/dictionaries/en-GB.ts`; paridade recursiva total com `pt-BR.ts`.
- **Zero strings hardcoded:** todo texto visível, tooltip, placeholder, mensagem de erro e `aria-label` deve vir dos dicionários `i18n`.
- **Fallback local automático:** se `.env.local` estiver vazio ou incompleto, o app deve compilar e funcionar integralmente em modo `local-demo` (`mayfair-atelier`, Londres) via `localMockRepository` e Demo Voice Mode, exibindo um indicador discreto sem bloquear nenhum fluxo.

## 7. Segurança e Isolamento Multi-Tenant

- Toda leitura e escrita privada no Painel do Parceiro é escopada pelo `partnerId` / `ownerUid` autenticado.
- A página pública `/[slug]`, `GET /api/public/[slug]/bookings` e `check_availability` **nunca** devem vazar `clientName`, `clientEmail` ou notas de outros clientes — expor apenas disponibilidade.
- `GEMINI_API_KEY` deve existir **estritamente no servidor** (nunca sob prefixo `NEXT_PUBLIC_*` e nunca importada em arquivos `"use client"`).
- Prevenção de double-booking por transação atômica (`runTransaction` + `slotLocks` no Firestore; checagem atômica síncrona com `bufferMinutes` no `localMockRepository`).

## 8. Stop-Gate Obrigatório de Qualidade (`PROMPT 1` ao `PROMPT 7`)

Nenhuma etapa pode ser encerrada sem aprovar todos os 6 critérios abaixo com 0 erros:
1. `npx tsc --noEmit` -> **0 erros**.
2. `npm run build` -> **0 erros** (mesmo com `.env.local` vazio).
3. `npx impeccable detect src/` -> **0 alertas P0/P1** (corrigir qualquer achado primário antes de avançar).
4. Executar a skill `.agents/skills/portfolio-chronicler/SKILL.md` para atualizar a **Zona 1** e anexar o novo **Marco** (append-only) em `PORTFOLIO.md`.
5. Atualizar `PROGRESS.md` marcando `[x] PROMPT X` com data/hora ISO, arquivos-chave criados/alterados e resultado real do Stop-Gate.
6. Com o repositório Git inicializado, realizar commit local descritivo da etapa.
