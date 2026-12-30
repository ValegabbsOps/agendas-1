---
name: portfolio-chronicler
description: Atualiza o PORTFOLIO.md com evidências verificadas do repositório após cada marco ou entrega relevante, mantendo a Zona 1 como snapshot vivo e a Zona 2 estritamente append-only em formato otimizado para consumo por uma IA externa geradora de currículos.
---

# Portfolio Chronicler Skill

Mantém `PORTFOLIO.md` como fonte canônica, verificável e machine-readable para uma IA externa geradora de currículos.

## 1. Quando Disparar
Execute esta skill ao final de toda etapa (`PROMPT 0` ao `PROMPT 7`) e após qualquer refatoração arquitetural relevante, integração de API ou correção de segurança/UX.

## 2. Coleta Obrigatória de Evidências (Antes de Escrever)
Antes de editar `PORTFOLIO.md`, inspecione o estado real do disco:
- Leia `package.json` (se existir) para listar **apenas** dependências realmente instaladas.
- Inspecione as rotas existentes em `src/app/` e módulos-chave em `src/lib/` e `src/components/`.
- Colete as saídas reais do Stop-Gate (`npx tsc --noEmit`, `npm run build`, `npx impeccable detect src/`, e `scripts/verify-core.ts` quando existir).
- Verifique `git status -sb` e o último commit (`git log -n 1 --oneline`).

### Regra Anti-Alucinação
- **Nunca invente** número de usuários, receita, conversão, latência não medida ou integrações não implementadas.
- Quando uma integração operar em fallback local (ex.: Firebase ou Gemini sem `.env.local`), declare explicitamente: `"with local mock fallback for zero-config execution"`.

## 3. Protocolo de Atualização em Duas Zonas (`PORTFOLIO.md`)

### Zona 1 — Snapshot Vivo do Projeto (Atualização In-Place)
Reescreva apenas os campos da Zona 1 para refletir fielmente o estado atual do repositório:
- Nome, domínio/mercado (`en-GB` UK primário + `pt-BR` secundário), posicionamento de produto e restrições de escopo (Zero Stripe/pagamentos).
- Status atual da etapa (ex.: `Marco 01 concluído`).
- Stack realmente instalada (verificada em `package.json`).
- Rotas ativas em `src/app/` e módulos principais.
- Integrações reais vs. fallback local.

### Zona 2 — Crônica de Engenharia e Produto (ESTRITAMENTE APPEND-ONLY)
- **PROIBIDO** apagar, editar, condensar, traduzir ou reordenar qualquer marco anterior.
- Anexe o novo marco sempre ao **final** do arquivo seguindo exatamente este template:

```markdown
### Marco XX — [Nome da Etapa]
- **Data (ISO):** YYYY-MM-DD
- **Objetivo e Problema Resolvido:** 2–3 linhas diretas sobre a dor real de negócio ou engenharia atacada.
- **Decisões de Arquitetura e Trade-offs:** por que a solução foi construída assim e o que foi conscientemente evitado (ex.: anti-Frankenstein, Oklab vs cores estáticas, Web Audio API vs Three.js).
- **Arquivos e Módulos-Chave:** caminhos exatos verificados no disco.
- **Evidências de Qualidade:** resultado real de `npx tsc --noEmit`, `npm run build`, `npx impeccable detect src/` (e `verify-core.ts` quando aplicável).
- **Resume Bullets (EN-GB):**
  - Verbo de ação + tecnologia/decisão técnica + resultado arquitetural/UX verificável (2 a 3 bullets, ortografia britânica estrita).
- **Bullets para Currículo (PT-BR):**
  - Versão equivalente em português técnico claro e objetivo (2 a 3 bullets).
```

## 4. Auto-Auditoria Antes de Concluir
1. Confirme que todos os Marcos anteriores na Zona 2 permanecem byte-a-byte intactos.
2. Confirme que cada caminho de arquivo citado no novo Marco existe no repositório.
3. Confirme que não há alegações não verificadas nem pacotes fora de `package.json`.
4. Confirme que os bullets `EN-GB` usam ortografia britânica (`colour`, `organise`, `cancelled`, `customise`, `centre`).
