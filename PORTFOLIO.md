# PORTFOLIO.md — Fonte Canônica de Portfólio e Engenharia

> Documento estruturado e **machine-readable** para consumo por uma IA externa geradora de currículos (Resume-Generator AI). Apenas factos verificados no repositório são registados aqui.

---

## Zona 1 — Snapshot Vivo do Projeto (Atualização In-Place)

- **Nome do Projeto:** Multi-tenant Scheduling SaaS MVP
- **Domínio / Mercado:** Reino Unido / Londres (`en-GB` primário com ortografia britânica estrita, datas `DD/MM/YYYY`, relógio 24h, fuso `Europe/London`, moeda informativa `GBP £`) + Brasil (`pt-BR` secundário com seletor persistente).
- **Posicionamento de Produto:** Plataforma SaaS multi-tenant de agendamento inteligente para negócios locais de serviços (clínicas, salões, barbearias, estúdios de estética e consultores independentes), unindo Painel do Parceiro com Calendário Mapa de Calor 5 níveis e Página Pública `/[slug]` zero-login com agendamento por voz em tempo real (Gemini Voice Live).
- **Arquitetura Alvo:** Next.js App Router (React 19, TypeScript strict, `src/`), Tailwind CSS v4, `shadcn/ui` (`new-york`), motor matemático Oklab/WCAG AA (`src/lib/theme.ts`), camada de repositório desacoplada (`FirebaseAdapter` + `LocalMockAdapter`), `i18n` tipado (`en-GB`/`pt-BR`), sistema de movimento (`motion/react` + `react-use-measure`), `bar-visualizer` via Web Audio API + Orb SVG leve, e Gemini Voice Live com function calling server-side.
- **Stack Instalada (Verificada):** Nenhuma dependência npm instalada ainda (`package.json` será criado no Marco 01).
- **Rotas Ativas:** Nenhuma rota de aplicação criada ainda (scaffold no Marco 01).
- **Restrições de Escopo:** ZERO Stripe e ZERO gateway de pagamento (preços estritamente informativos; cobrança externa); lista negra Anti-Frankenstein travada em `AGENTS.md` (sem Drizzle, Neon, Prisma, Supabase, Clerk, NextAuth, Three.js, Lottie, Magic UI, Cult UI, Animate UI, UI UX Pro Max, Taste Skill completo ou jQuery).
- **Integrações Reais vs. Fallback:** Nenhuma integração de runtime inicializada ainda; estratégia dual-mode (`firebase` / `gemini-live` + fallback local zero-config) especificada em `AGENTS.md`.
- **Status Atual:** `Marco 00 concluído — Governança inicializada; aguardando Prompt 1`
- **Última Atualização (ISO):** `2026-12-30T15:36:04Z`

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
