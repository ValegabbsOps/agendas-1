\# PROMPT 0 — GOVERNANÇA CROSS-AGENT, MOTOR DE PORTFÓLIO E CHECKPOINT DO PROJETO

\#\# 1\. OBJETIVO E PAPEL DESTA ETAPA  
Esta é a fundação obrigatória do repositório antes de inicializar o Next.js ou escrever qualquer linha de código de aplicação. Você vai criar a camada permanente de governança, regras de engenharia, skill de documentação de portfólio e sistema de checkpoint de execução para o projeto \*\*Multi-tenant Scheduling SaaS MVP\*\*.

Tudo o que for criado nesta etapa deve ser \*\*agnóstico de conta, máquina e agente\*\*: qualquer sessão futura (Google Antigravity, subagentes de etapas seguintes, Claude Code, Cursor ou Codex) que abrir este repositório deve entender imediatamente a arquitetura, as proibições absolutas, os padrões visuais e exatamente onde a construção parou.

\#\# 2\. ESPECIFICAÇÃO COMPLETA DO PRODUTO E DECISÕES TRAVADAS  
Fixe estas definições de forma explícita e sem ambiguidade nos arquivos de governança:

\#\#\# 2.1 Escopo do Produto  
\- \*\*Nome funcional do projeto:\*\* Multi-tenant Scheduling SaaS MVP (plataforma de agendamento inteligente para negócios locais de serviços: clínicas, salões de beleza, barbearias, estúdios de estética e consultores independentes).  
\- \*\*Duas interfaces centrais:\*\*  
  1\. \*\*Painel do Parceiro (Desktop-first e 100% responsivo no mobile):\*\*  
     \- Autenticação do parceiro \+ Onboarding guiado em múltiplas etapas com validação por passo e progresso salvo.  
     \- \*\*Calendário Mapa de Calor (Intelligent Heatmap Calendar):\*\* alternância entre visão Mensal e Semanal, com gradiente de ocupação em 5 níveis (0%, 1–25%, 26–50%, 51–75%, 76–100%) matematicamente derivado da cor primária da marca do parceiro com contraste WCAG AA garantido.  
     \- \*\*Drawer de Detalhes do Dia:\*\* clique rápido em qualquer dia para listar agendamentos (Nome \+ E-mail do cliente, serviço, horário, status), cancelar agendamento, bloquear folga/dia inteiro em 1 clique e sobrescrever horários manualmente para datas específicas.  
     \- \*\*Branding Dinâmico e Tema:\*\* upload/configuração do logotipo do parceiro, seletor de cor primária da marca (injetada via variáveis CSS dinâmicas) e \*\*alternador de tema Light/Dark\*\* persistido via \`next-themes\`.  
  2\. \*\*Página Pública de Agendamento do Cliente (\`/\[slug\]\`) (Mobile-first e Desktop):\*\*  
     \- \*\*Agendamento Manual Zero-Atrito:\*\* sem login obrigatório; exige apenas \*\*Nome \+ E-mail\*\* do cliente para confirmar o horário, exibindo apenas após a confirmação um convite passivo e opcional para criar conta/gerenciar agendamentos.  
     \- \*\*Estilização Dinâmica Multi-Tenant:\*\* herda automaticamente a logo e as variáveis CSS derivadas da cor da marca do parceiro dono do \`slug\`, preservando legibilidade em Light e Dark mode.  
     \- \*\*Agendamento por Voz em Tempo Real (Gemini Voice Live):\*\* interface conversacional por voz integrada à página pública com visualizador de barras reativo ao microfone (\`bar-visualizer\` via Web Audio API) \+ orb SVG programático leve, capaz de consultar disponibilidade e conduzir a reserva.

\#\#\# 2.2 Mercado, Localização (\`i18n\`) e Voz  
\- \*\*Idioma Primário:\*\* \*\*Inglês Britânico (\`en-GB\`, Londres/Reino Unido)\*\* — ortografia britânica estrita obrigatória em todas as strings, validações Zod, labels e feedbacks (\`colour\`, \`organise\`, \`cancelled\`, \`customise\`, \`centre\`, \`favourites\`), formato de data \`DD/MM/YYYY\`, relógio 24h, fuso horário padrão \`Europe/London\` e formatação de moeda \`GBP (£)\` para exibição informativa de preços de serviços.  
\- \*\*Idioma Secundário:\*\* \*\*Português do Brasil (\`pt-BR\`)\*\* completo e paralelo, com seletor em pílula sempre acessível na interface.  
\- \*\*Zero Strings Hardcoded:\*\* Nenhum texto visível ao usuário pode ficar solto em componentes TSX; toda string deve vir de \`src/lib/i18n/dictionaries/en-GB.ts\` e \`src/lib/i18n/dictionaries/pt-BR.ts\` com tipagem estrita compartilhada.  
\- \*\*Idioma do Agente de Voz (Gemini Voice Live):\*\* Configurável de forma independente no Painel do Parceiro (\`voiceAgentLocale\`), mas \*\*sincronizado por padrão\*\* (\`syncVoiceWithUiLocale: true\`) com o seletor de idioma ativo na interface do usuário.

\#\#\# 2.3 Identidade Visual e Logotipo Programático (\`\<BrandMark /\>\`)  
\- \*\*Geometria:\*\* SVG puro inline (\`src/components/brand/BrandMark.tsx\`), silhueta de arco orgânico afunilado \*\*invertido verticalmente em 180°\*\* (apontando para baixo como um V/berço orgânico fluido), com proporções Bézier originais e exclusivas (sem copiar vetores proprietários pixel-a-pixel e sem gradiente arco-íris).  
\- \*\*Cores:\*\* Estritamente monocromático usando \`currentColor\` (preto no tema Light, branco no tema Dark).  
\- \*\*3 Posicionamentos Oficiais:\*\*  
  1\. Centralizado na tela de Splash/Loading inicial.  
  2\. Compacto no canto superior esquerdo do cabeçalho do Painel do Parceiro ao lado de controles minimalistas em pílula.  
  3\. Centralizado acima da saudação personalizada nas telas de Login, Onboarding e estados vazios.  
  \- Na página pública \`/\[slug\]\`, a logo enviada pelo parceiro tem protagonismo no topo, e \`\<BrandMark size="xs" /\>\` aparece apenas de forma discreta no rodapé ("Powered by").

\#\#\# 2.4 Regra Financeira Absoluta (Zero Pagamentos)  
\- \*\*ZERO Stripe e ZERO gateway de pagamento.\*\* Toda cobrança entre parceiro e cliente (ou assinatura do SaaS) ocorre externamente ao software.  
\- Nunca instalar SDKs de pagamento, nunca criar tabelas de faturas/assinaturas e nunca exibir telas de cartão de crédito ou checkout. Preços de serviços (em \`GBP £\` ou \`BRL R\$\`) são puramente informativos no catálogo do parceiro.

\#\#\# 2.5 Stack Curada (Anti-Frankenstein) e Lista Negra  
\- \*\*Stack Oficial Permitida (KEEP):\*\*  
  \- Core: Next.js (App Router, React 19, TypeScript \`strict: true\`, diretório \`src/\`), Tailwind CSS v4.  
  \- UI e Tema: \`shadcn/ui\` (estilo \`new-york\`), \`next-themes\`, \`lucide-react\`, matemática de cor Oklab e contraste WCAG 4.5:1 em \`src/lib/theme.ts\`.  
  \- Formulários e Datas: \`zod\`, \`react-hook-form\`, \`@hookform/resolvers\`, \`date-fns\`.  
  \- Movimento e Micro-interações: \`motion\` (\`motion/react\`), \`react-use-measure\`, \*\*Motion Primitives\*\* (\`ibelick/motion-primitives\`), \*\*Lucide Animated\*\* (\`pqoqubbw/icons\`).  
  \- Qualidade Visual Anti-Slop: \*\*Impeccable\*\* (\`pbakaus/impeccable\` — \`npx impeccable detect src/\`).  
  \- Voz e Áudio: \*\*ElevenLabs UI \`bar-visualizer\` APENAS\*\* (via Web Audio API \`MediaStream\`, sem chave ElevenLabs) \+ orb SVG programático leve.  
  \- Backend, Auth e IA: \*\*Firebase\*\* (Firestore \+ Firebase Auth \+ regras via \`firebase/agent-skills\`) e \*\*Gemini API / Gemini Voice Live\*\*.  
\- \*\*Lista Negra Estrita (FORBIDDEN — nunca instalar ou importar):\*\*  
  \- Pagamentos: \`stripe\`, \`@stripe/\*\`, \`lemonsqueezy\`, \`paddle\`, \`mercadopago\`.  
  \- Bancos/ORMs alternativos: \`drizzle-orm\`, \`@neondatabase/\*\`, \`prisma\`, \`@prisma/client\`, \`supabase\`.  
  \- Auth alternativo: \`@clerk/\*\`, \`next-auth\`, \`auth0\`.  
  \- Peso gráfico/3D excessivo: \`three\`, \`@react-three/\*\`, \`lottie-react\`, \`lottie-web\`.  
  \- Bibliotecas de UI redundantes (causam Frankenstein visual): Magic UI, Cult UI, Animate UI, UI UX Pro Max, instalação completa de Taste Skill, jQuery.

\#\#\# 2.6 Política de Integrações e Resiliência Autônoma  
\- Provisione Firebase (Firestore \+ Auth) e Gemini API pelos plugins nativos/OAuth do ambiente quando disponíveis.  
\- \*\*Regra Anti-Travamento:\*\* O projeto DEVE rodar, compilar (\`npm run build\`) e permitir navegação completa (com dados seed realistas de demonstração para um negócio em Londres) mesmo quando \`.env.local\` estiver vazio ou incompleto, usando uma camada de repositório/adaptador com fallback local (\`LocalMockAdapter\` vs \`FirebaseAdapter\`) controlada por detecção segura de variáveis de ambiente. Nunca falhar o build por falta de chave de API.

\#\# 3\. MAPA PREVISTO DA ARQUITETURA (PROMPTS 0 AO 7\)  
Documente este mapa no \`AGENTS.md\` para que todas as etapas respeitem a mesma organização de pastas:  
\- \`PROMPT 0\`: Governança (\`AGENTS.md\`, \`CLAUDE.md\`), skill \`.agents/skills/portfolio-chronicler/SKILL.md\`, \`PORTFOLIO.md\` e \`PROGRESS.md\`.  
\- \`PROMPT 1\`: Scaffold Next.js \+ Tailwind v4 \+ \`shadcn/ui\` \+ Impeccable \+ arquitetura \`i18n\` (\`en-GB\`/\`pt-BR\`) \+ \`src/lib/theme.ts\` (Oklab/WCAG) \+ camada de dados tipada (\`src/types/\`, adaptador Firebase \+ fallback local).  
\- \`PROMPT 2\`: Sistema de Movimento (\`src/lib/motion.ts\` com \`SPRING\_SNAPPY\`, \`SPRING\_SMOOTH\`, \`EASE\_SUBTLE\`, \`\<MotionConfig reducedMotion="user"\>\`), \`\<BrandMark /\>\`, \`\<BrandSplash /\>\`, controles globais de idioma e tema Light/Dark, Motion Primitives e Lucide Animated.  
\- \`PROMPT 3\`: Autenticação (\`/login\`) e Onboarding Multi-Etapas (\`/onboarding\`) com Zod \+ React Hook Form \+ preview ao vivo do branding e da URL \`/\[slug\]\`.  
\- \`PROMPT 4\`: Painel do Parceiro (\`/dashboard\`) \+ Calendário Mapa de Calor 5 níveis (Mensal/Semanal) \+ Drawer do Dia (detalhes, cancelamento, folga em 1 clique, ajuste manual de horários) \+ Configurações de Marca, Serviços e Voz.  
\- \`PROMPT 5\`: Página Pública do Cliente (\`/\[slug\]\`) \+ motor de slots sem colisão \+ agendamento zero-login (Nome \+ E-mail) \+ convite passivo pós-agendamento \+ injeção de tema dinâmico do parceiro.  
\- \`PROMPT 6\`: Agendamento por Voz em Tempo Real (Gemini Voice Live) \+ \`bar-visualizer\` (Web Audio API) \+ orb SVG programático \+ function calling para consulta de horários e confirmação de reserva \+ sincronia automática com o idioma da UI.  
\- \`PROMPT 7\`: Hardening de Segurança (Firestore Rules, sanitização, proteção contra double-booking), auditoria final Impeccable \+ acessibilidade \+ responsividade mobile/desktop, validação de build limpo e fechamento do \`PORTFOLIO.md\`.

\#\# 4\. ESPECIFICAÇÃO DETALHADA DOS 5 ARQUIVOS A CRIAR NESTA ETAPA

\#\#\# Arquivo 1 — \`AGENTS.md\` (Raiz do repositório)  
Crie \`AGENTS.md\` completo, claro e estruturado exatamente com estas 8 seções:  
1\. \*\*Visão do Produto e Regras de Negócio Imutáveis\*\* (incluindo mercado UK \`en-GB\` \+ \`pt-BR\`, zero Stripe, zero login obrigatório para cliente final, \`\<BrandMark /\>\` invertido monocromático).  
2\. \*\*Stack Travada e Lista Negra Anti-Frankenstein\*\* (tabela ou listas explícitas do que usar e do que é proibido).  
3\. \*\*Mapa de Pastas e Etapas (\`PROMPT 0\` ao \`PROMPT 7\`)\*\* (espelhando a Seção 3 acima).  
4\. \*\*Padrões de Engenharia (Next.js App Router \+ TypeScript Strict):\*\*  
   \- \`strict: true\` sem \`any\` implícito ou explícito (usar \`unknown\` \+ narrowing/Zod quando necessário).  
   \- Validação Zod obrigatória em formulários, payloads de API e entradas de voz.  
   \- Separação rigorosa entre Server Components e Client Components (\`"use client"\` apenas onde há estado, eventos ou browser APIs).  
   \- Camada de serviço/repositório desacoplada da UI (\`src/lib/repositories/\`), nunca espalhar chamadas diretas de Firestore dentro de componentes visuais.  
5\. \*\*Padrões Visuais Anti-AI-Slop, Movimento e Acessibilidade:\*\*  
   \- Proibido usar visual genérico de IA (gradientes roxo/azul neon, excesso de glassmorphism sem propósito, cartões todos iguais sem hierarquia).  
   \- Tipografia limpa, espaçamento generoso, contraste WCAG AA \>= 4.5:1 calculado matematicamente via Oklab para qualquer cor escolhida pelo parceiro.  
   \- Suporte nativo e consistente a Light e Dark mode (\`next-themes\`).  
   \- Animações sempre subordinadas a \`\<MotionConfig reducedMotion="user"\>\`.  
6\. \*\*Localização (\`en-GB\` / \`pt-BR\`) e Resiliência de Credenciais:\*\*  
   \- Ortografia britânica obrigatória em \`en-GB.ts\`; zero texto hardcoded em JSX/TSX.  
   \- Fallback local automático caso \`.env.local\` esteja ausente, com indicador discreto no ambiente de desenvolvimento ("Demo/Local Mode") sem quebrar fluxo nenhum.  
7\. \*\*Segurança e Isolamento Multi-Tenant:\*\*  
   \- Toda leitura/escrita privada no Painel do Parceiro deve ser escopada pelo \`partnerId\` autenticado.  
   \- Nunca expor \`GEMINI\_API\_KEY\` ou credenciais privadas em variáveis \`NEXT\_PUBLIC\_\*\` sem arquitetura segura (tokens efêmeros/server route para sessão de voz).  
   \- Prevenção de double-booking por transação ou verificação atômica de slot.  
8\. \*\*Stop-Gate Obrigatório de Qualidade (PROMPT 1 ao PROMPT 7):\*\*  
   \- Comando 1: \`npx tsc \--noEmit\` → obrigatório 0 erros.  
   \- Comando 2: \`npm run build\` → obrigatório 0 erros.  
   \- Comando 3: \`npx impeccable detect src/\` → corrigir todos os alertas P0 e P1.  
   \- Ação 4: Executar a skill \`.agents/skills/portfolio-chronicler/SKILL.md\` para atualizar a Zona 1 e anexar o novo Marco (append-only) em \`PORTFOLIO.md\`.  
   \- Ação 5: Atualizar \`PROGRESS.md\` marcando \`\[x\] PROMPT X\` com data/hora, arquivos-chave e resultado do Stop-Gate.  
   \- Ação 6: Se o repositório Git estiver inicializado, realizar commit local descritivo da etapa.

\#\#\# Arquivo 2 — \`CLAUDE.md\` (Raiz do repositório)  
Crie \`CLAUDE.md\` limpo e objetivo instruindo qualquer agente Claude/Anthropic a:  
1\. Ler integralmente \`AGENTS.md\` antes de planejar ou editar qualquer arquivo.  
2\. Ler \`PROGRESS.md\` e \`docs/MASTER\_PROMPTS.md\` (quando existir) para saber qual etapa está ativa e nunca refazer etapas já concluídas (\`\[x\]\`).  
3\. Acionar \`.agents/skills/portfolio-chronicler/SKILL.md\` ao concluir qualquer entrega relevante, respeitando rigorosamente a regra append-only da Zona 2 de \`PORTFOLIO.md\`.  
4\. Nunca violar a lista negra de bibliotecas nem a regra de ZERO Stripe/pagamentos.

\#\#\# Arquivo 3 — \`.agents/skills/portfolio-chronicler/SKILL.md\`  
Crie o diretório \`.agents/skills/portfolio-chronicler/\` e o arquivo \`SKILL.md\` seguindo estritamente o formato oficial de skills do Google Antigravity:  
\- \*\*Frontmatter YAML obrigatório no topo (delimitado por \`---\`):\*\*  
  \- \`name: portfolio-chronicler\`  
  \- \`description: Atualiza o PORTFOLIO.md com evidências verificadas do repositório após cada marco ou entrega relevante, mantendo a Zona 1 como snapshot vivo e a Zona 2 estritamente append-only em formato otimizado para consumo por uma IA externa geradora de currículos.\`  
\- \*\*Corpo detalhado da Skill (abaixo do frontmatter, mantendo o arquivo abaixo de 350 linhas para respeitar o orçamento de leitura do Antigravity):\*\*  
  1\. \*\*Quando disparar:\*\* Ao final de toda etapa (\`PROMPT 0\` ao \`PROMPT 7\`), após qualquer refatoração arquitetural relevante, integração de API ou correção de segurança/UX.  
  2\. \*\*Coleta Obrigatória de Evidências Antes de Escrever:\*\*  
     \- Inspecionar \`package.json\` (se existir) para listar apenas dependências realmente instaladas.  
     \- Inspecionar rotas criadas em \`src/app/\` e módulos principais em \`src/lib/\` e \`src/components/\`.  
     \- Coletar resultados reais do Stop-Gate (\`tsc\`, \`build\`, \`impeccable\`) e \`git status\` / último commit.  
     \- \*\*Regra Anti-Alucinação:\*\* Nunca inventar números de usuários, receita, latência não medida ou integrações não implementadas. Se algo roda em modo fallback local, declarar explicitamente "with local mock fallback for zero-config execution".  
  3\. \*\*Protocolo de Atualização em Duas Zonas de \`PORTFOLIO.md\`:\*\*  
     \- \*\*Zona 1 — Snapshot Vivo do Projeto (Atualização In-Place):\*\* Atualizar para refletir o estado real presente (status da etapa, stack instalada, módulos prontos, rotas ativas, integrações reais vs. fallback).  
     \- \*\*Zona 2 — Crônica de Engenharia e Produto (ESTRITAMENTE APPEND-ONLY):\*\*  
       \- \*\*PROIBIDO\*\* apagar, editar, condensar ou reordenar qualquer marco anterior.  
       \- Anexar o novo marco ao final usando exatamente estes subcampos padronizados para facilitar parsing por uma IA geradora de currículos:  
         \- Título: \`\#\#\# Marco XX — \[Nome da Etapa\]\`  
         \- \`Data (ISO):\` YYYY-MM-DD  
         \- \`Objetivo e Problema Resolvido:\` 2–3 linhas diretas sobre a dor real de negócio/engenharia atacada.  
         \- \`Decisões de Arquitetura e Trade-offs:\` por que a solução foi construída assim e o que foi conscientemente evitado (ex.: anti-Frankenstein, Oklab vs cores estáticas, Web Audio API vs Three.js).  
         \- \`Arquivos e Módulos-Chave:\` caminhos exatos criados/modificados.  
         \- \`Evidências de Qualidade:\` resultado real de \`npx tsc \--noEmit\`, \`npm run build\`, \`npx impeccable detect src/\`.  
         \- \`Resume Bullets (EN-GB):\` 2 a 3 bullets fortes em inglês britânico no padrão verbo de ação \+ tecnologia/decisão técnica \+ resultado arquitetural/UX verificável.  
         \- \`Bullets para Currículo (PT-BR):\` versão equivalente em português claro e técnico.  
  4\. \*\*Auto-Auditoria da Skill:\*\* Antes de concluir, verificar que nenhum marco anterior da Zona 2 foi alterado e que todos os caminhos citados existem no disco.

\#\#\# Arquivo 4 — \`PORTFOLIO.md\` (Raiz do repositório)  
Inicialize \`PORTFOLIO.md\` já estruturado para leitura por uma IA externa geradora de currículos, contendo:  
\- Cabeçalho claro identificando o documento como \*\*Fonte Canônica de Portfólio e Engenharia (Machine-Readable para Resume-Generator AI)\*\*.  
\- \*\*Zona 1 — Snapshot Vivo do Projeto\*\* preenchida com precisão para o estado atual:  
  \- Nome do Projeto, Domínio/Mercado (UK/London \`en-GB\` primário \+ \`pt-BR\` secundário), Posicionamento de Produto, Arquitetura Alvo, Stack Curada Definida, Restrições de Escopo (Zero Stripe/pagamentos), Status Atual (\`Marco 00 concluído — Governança inicializada; aguardando Prompt 1\`).  
\- \*\*Zona 2 — Crônica de Engenharia e Produto (ESTRITAMENTE APPEND-ONLY)\*\* já contendo o \*\*\`\#\#\# Marco 00 — Fundação de Governança Cross-Agent, Skill de Portfólio e Checkpoint de Execução\`\*\* completo com todos os 7 subcampos definidos na skill acima (incluindo \`Resume Bullets (EN-GB)\` e \`Bullets para Currículo (PT-BR)\` honestos sobre a arquitetura de governança criada).

\#\#\# Arquivo 5 — \`PROGRESS.md\` (Raiz do repositório)  
Crie \`PROGRESS.md\` na raiz do repositório contendo:  
1\. \*\*Protocolo de Retomada Rápida:\*\* Instrução explícita no topo: ao receber \`"Continue pelo PROGRESS.md"\`, ler \`PROGRESS.md\` e \`docs/MASTER\_PROMPTS.md\`, localizar o primeiro item com status \`\[ \]\` e executar a partir dele sem refazer itens já marcados como \`\[x\]\`.  
2\. \*\*Referência ao Documento Mestre:\*\* Caminho esperado \`docs/MASTER\_PROMPTS.md\`.  
3\. \*\*Checklist Estruturado das 8 Etapas:\*\*  
   \- \`\[x\] PROMPT 0\` — Governança, Skill de Portfólio, \`PORTFOLIO.md\` e \`PROGRESS.md\` (preencher com data/hora real e lista dos 5 arquivos ao finalizar o Stop-Gate).  
   \- \`\[ \] PROMPT 1\` — Fundação Next.js \+ Tailwind v4 \+ \`shadcn/ui\` \+ Impeccable \+ \`i18n\` \+ Oklab Theme \+ Camada de Dados.  
   \- \`\[ \] PROMPT 2\` — Sistema de Movimento \+ \`\<BrandMark /\>\` \+ \`\<BrandSplash /\>\` \+ Controles Light/Dark e Idioma \+ Motion Primitives \+ Lucide Animated.  
   \- \`\[ \] PROMPT 3\` — Autenticação (\`/login\`) \+ Onboarding Multi-Etapas (\`/onboarding\`).  
   \- \`\[ \] PROMPT 4\` — Painel do Parceiro (\`/dashboard\`) \+ Calendário Mapa de Calor 5 níveis \+ Drawer do Dia \+ Configurações.  
   \- \`\[ \] PROMPT 5\` — Página Pública do Cliente (\`/\[slug\]\`) \+ Motor de Slots \+ Agendamento Zero-Login \+ Branding Dinâmico.  
   \- \`\[ \] PROMPT 6\` — Agendamento por Voz em Tempo Real (Gemini Voice Live) \+ \`bar-visualizer\` \+ Orb SVG \+ Function Calling.  
   \- \`\[ \] PROMPT 7\` — Hardening de Segurança, Firestore Rules, Auditoria Impeccable/Responsividade e Fechamento Final do \`PORTFOLIO.md\`.  
4\. \*\*Registro de Pendências Externas (Não-Bloqueantes):\*\* Seção vazia pronta para anotar eventuais credenciais/OAuth pendentes (ex.: Firebase project link ou Gemini API key) caso o pipeline rode em modo fallback local.

\#\# 5\. STOP-GATE DE VERIFICAÇÃO E TRANSIÇÃO AUTOMÁTICA (PROMPT 0\)  
Antes de sair desta etapa, execute obrigatoriamente todas as verificações abaixo:  
1\. Verifique via terminal (\`ls \-la\` e leitura rápida) que os 5 arquivos existem nos caminhos exatos:  
   \- \`AGENTS.md\`  
   \- \`CLAUDE.md\`  
   \- \`.agents/skills/portfolio-chronicler/SKILL.md\`  
   \- \`PORTFOLIO.md\`  
   \- \`PROGRESS.md\`  
2\. Confirme que \`.agents/skills/portfolio-chronicler/SKILL.md\` tem frontmatter YAML válido (\`name\` e \`description\`), está em UTF-8 limpo e abaixo de 350 linhas.  
3\. Confirme que \`PORTFOLIO.md\` possui a Zona 1 preenchida e o Marco 00 completo na Zona 2\.  
4\. Atualize \`PROGRESS.md\` marcando \`\[x\] PROMPT 0\` com timestamp real (ISO) e lista exata dos 5 arquivos criados.  
5\. Se o repositório Git estiver inicializado, faça um commit local limpo: \`chore(stage-0): initialize cross-agent governance, portfolio chronicler skill, and progress tracker\`.  
6\. \*\*Transição Automática Obrigatória:\*\* Assim que o Stop-Gate acima passar, avance imediatamente para \*\*\`\# PROMPT 1\`\*\* em \`docs/MASTER\_PROMPTS.md\` sem interromper o fluxo para pedir aprovação.

\# PROMPT 1 — FUNDAÇÃO NEXT.JS, DESIGN SYSTEM BASE, I18N (EN-GB/PT-BR), MOTOR OKLAB E CAMADA DE DADOS FIREBASE \+ FALLBACK

\#\# 1\. PRÉ-REQUISITO E REGRAS DE EXECUÇÃO  
Antes de executar qualquer comando, leia \`AGENTS.md\` e \`PROGRESS.md\` na raiz do repositório e confirme que \`\[x\] PROMPT 0\` está concluído.  
\- \*\*Preservação obrigatória:\*\* Nunca sobrescreva ou apague \`AGENTS.md\`, \`CLAUDE.md\`, \`PORTFOLIO.md\`, \`PROGRESS.md\`, \`docs/\` ou \`.agents/\`.  
\- \*\*Zero desvio de stack:\*\* Respeite rigorosamente a lista negra em \`AGENTS.md\` (PROIBIDOS: Stripe ou qualquer gateway de pagamento, Drizzle, Neon, Prisma, Supabase, Clerk, NextAuth, Three.js, Lottie, Magic UI, Cult UI, Animate UI, UI UX Pro Max, Taste Skill completo, jQuery).  
\- \*\*Zero bloqueio por credenciais:\*\* Se os plugins nativos de Firebase estiverem conectados, pode provisionar o projeto e gerar \`.env.local\`; caso contrário, \*\*não pare\*\* — gere \`.env.example\` e garanta que toda a aplicação compile e funcione perfeitamente via \`localMockRepository\`.

\#\# 2\. TAREFA 1 — SCAFFOLD NEXT.JS, SHADCN/UI E IMPECCABLE  
1\. Inicialize o projeto \*\*Next.js (App Router, React 19, TypeScript, Tailwind CSS v4, diretório \`src/\`, ESLint)\*\* na raiz do repositório sem destruir os arquivos do Prompt 0\.  
2\. Configure \`tsconfig.json\` com rigor máximo:  
   \- \`"strict": true\`  
   \- \`"noUncheckedIndexedAccess": true\`  
   \- \`"noImplicitOverride": true\`  
   \- Alias \`"@/\*": \["./src/\*"\]\`.  
3\. Instale exatamente as dependências base desta etapa:  
   \- \`next-themes\`, \`zod\`, \`react-hook-form\`, \`@hookform/resolvers\`, \`lucide-react\`, \`date-fns\`, \`clsx\`, \`tailwind-merge\`, \`class-variance-authority\`, \`firebase\`, \`sonner\`.  
4\. Inicialize o \*\*\`shadcn/ui\`\*\* no estilo \`new-york\` compatível com Tailwind CSS v4 e variáveis CSS em \`src/components/ui/\`, adicionando os componentes primitivos necessários para todo o SaaS:  
   \- \`button\`, \`card\`, \`input\`, \`label\`, \`badge\`, \`dialog\`, \`sheet\`, \`tabs\`, \`switch\`, \`select\`, \`textarea\`, \`separator\`, \`skeleton\`, \`tooltip\`, \`popover\`, \`avatar\`, \`dropdown-menu\`, \`scroll-area\`.  
5\. Instale e configure o \*\*Impeccable\*\* (\`npx impeccable install\`) para garantir auditoria anti-AI-slop em todas as etapas (\`npx impeccable detect src/\`).  
6\. Configure \`next.config.ts\` com suporte seguro para imagens remotas (logos de parceiros via \`images.remotePatterns\`) e \`reactStrictMode: true\`.

\#\# 3\. TAREFA 2 — DESIGN SYSTEM BASE, TIPOGRAFIA E TOKENS LIGHT/DARK  
1\. \*\*Tipografia em \`src/app/layout.tsx\`:\*\*  
   \- Carregue via \`next/font/google\`: \`Inter\` (variável \`--font-sans\`, pesos 400–700) para interface e \`JetBrains\_Mono\` (variável \`--font-mono\`, pesos 400–600) para horários, códigos de reserva, fusos horários e valores.  
   \- Aplique \`tabular-nums\` por padrão em componentes numéricos de agenda/horário.  
2\. \*\*Tokens Semânticos em \`src/app/globals.css\` (Tailwind v4 \`@theme inline\`):\*\*  
   \- \*\*Light Mode:\*\* fundo neutro editorial suave (\`\#FAFAFA\` / \`\#F8F9FA\`), cartões/superfícies \`\#FFFFFF\` com bordas finas e nítidas (\`1px\`), texto primário grafite profundo (\`\#111827\` / \`\#0F172A\`), texto secundário balanceado com contraste AA.  
   \- \*\*Dark Mode:\*\* superfícies escuras em camadas reais de carvão/obsidiana (\`\#0A0A0C\` fundo, \`\#121216\` superfície, \`\#1A1A20\` elevado, bordas sutis \`\#27272F\`), sem tons azul-roxo genéricos de IA e sem sombras pesadas artificiais.  
   \- \*\*Variáveis CSS Dinâmicas Multi-Tenant (valores padrão neutros, sobrescritos por parceiro):\*\*  
     \- \`--brand-primary\`, \`--brand-primary-foreground\`, \`--brand-soft\`, \`--brand-soft-foreground\`, \`--brand-border\`, \`--brand-ring\`.  
     \- \*\*Escala do Mapa de Calor (5 níveis de ocupação):\*\* \`--heat-0\`, \`--heat-1\`, \`--heat-2\`, \`--heat-3\`, \`--heat-4\` e seus pares de texto acessível \`--heat-0-fg\` até \`--heat-4-fg\`.  
3\. \*\*Providers Globais (\`src/components/providers/AppProviders.tsx\`):\*\*  
   \- Componente \`"use client"\` compondo \`ThemeProvider\` (\`next-themes\`, \`attribute="class"\`, \`defaultTheme="system"\`, \`enableSystem\`, \`disableTransitionOnChange\`), \`LocaleProvider\` e \`\<Toaster position="bottom-right" richColors /\>\` do \`sonner\`.  
   \- Conecte \`AppProviders\` em \`src/app/layout.tsx\` com \`\<html lang="en-GB" suppressHydrationWarning\>\`.

\#\# 4\. TAREFA 3 — MOTOR MATEMÁTICO DE COR OKLAB & CONTRASTE WCAG AA (\`src/lib/theme.ts\`)  
Crie \`src/lib/theme.ts\` como módulo TypeScript puro (zero dependências externas pesadas) responsável por transformar qualquer cor HEX escolhida por um parceiro em uma paleta acessível para Light e Dark mode:  
1\. \*\*Conversões e Sanitização:\*\*  
   \- \`normalizeHex(input: string, fallback?: string): string\` — aceita \`\#RGB\` ou \`\#RRGGBB\`, rejeita strings inválidas retornando o fallback seguro \`\#0F766E\`.  
   \- \`hexToRgb\`, \`rgbToHex\`, \`rgbToOklab\`, \`oklabToRgb\` — implementação matemática fiel do espaço perceptualmente uniforme \*\*Oklab\*\* (Björn Ottosson) com clamping seguro no gamut sRGB.  
2\. \*\*Contraste WCAG 2.1:\*\*  
   \- \`getRelativeLuminance(hex: string): number\`  
   \- \`getContrastRatio(hexA: string, hexB: string): number\`  
   \- \`pickAccessibleForeground(bgHex: string): '\#0A0A0C' \| '\#FAFAFA'\` — escolhe automaticamente o foreground de maior contraste garantindo no mínimo \*\*4.5:1 (WCAG AA)\*\* sempre que matematicamente possível.  
3\. \*\*Adaptação por Tema e Geração da Escala do Mapa de Calor:\*\*  
   \- \`adaptBrandColorForMode(brandHex: string, mode: 'light' \| 'dark'): string\` — ajusta a luminosidade (\`L\`) no espaço Oklab para que cores muito claras não desapareçam no Light mode nem cores muito escuras fiquem invisíveis no Dark mode.  
   \- \`generatePartnerThemeVars(brandHex: string, mode: 'light' \| 'dark'): Record\<string, string\>\` — produz todas as variáveis \`--brand-\*\` e os 5 níveis distintos do Mapa de Calor (\`--heat-0\` vazio/neutro, \`--heat-1\` 1–25%, \`--heat-2\` 26–50%, \`--heat-3\` 51–75%, \`--heat-4\` 76–100%) mais \`--heat-0-fg\`..\`--heat-4-fg\` calculados via \`pickAccessibleForeground\`.  
   \- \`buildPartnerStyleObject(brandHex: string, mode: 'light' \| 'dark'): React.CSSProperties\` — pronto para injeção direta no wrapper do Painel do Parceiro e da página pública \`/\[slug\]\`.

\#\# 5\. TAREFA 4 — ARQUITETURA DE LOCALIZAÇÃO \`i18n\` (\`en-GB\` PRIMÁRIO \+ \`pt-BR\` SECUNDÁRIO)  
1\. \*\*\`src/lib/i18n/types.ts\`:\*\*  
   \- Exporte \`type Locale \= 'en-GB' \| 'pt-BR'\`, \`DEFAULT\_LOCALE: Locale \= 'en-GB'\`, e a interface completa \`Dictionary\` organizada em namespaces claros (\`common\`, \`nav\`, \`theme\`, \`auth\`, \`onboarding\`, \`dashboard\`, \`heatmap\`, \`drawer\`, \`settings\`, \`booking\`, \`voice\`, \`validation\`, \`errors\`).  
2\. \*\*\`src/lib/i18n/dictionaries/en-GB.ts\`:\*\*  
   \- Preencha todas as strings base em \*\*Inglês Britânico estrito\*\* (\`colour\`, \`organise\`, \`cancelled\`, \`customise\`, \`centre\`, \`favourites\`, \`behaviour\`), relógio 24h, datas \`DD/MM/YYYY\` e referências naturais ao mercado do Reino Unido.  
3\. \*\*\`src/lib/i18n/dictionaries/pt-BR.ts\`:\*\*  
   \- Preencha 100% das mesmas chaves em \*\*Português do Brasil natural e idiomático\*\*, tipado como \`Dictionary\` para que o compilador TypeScript acuse erro imediatamente caso alguma chave falte em qualquer um dos idiomas.  
4\. \*\*\`src/lib/i18n/formatters.ts\`:\*\*  
   \- Funções puras com \`date-fns\` (\`enGB\`, \`ptBR\`) e \`Intl\`:  
     \- \`formatDateShort(date: Date \| string, locale: Locale)\` → \`DD/MM/YYYY\`.  
     \- \`formatDateLong(date: Date \| string, locale: Locale)\` → ex.: \`Wednesday, 30 December 2026\` / \`Quarta-feira, 30 de dezembro de 2026\`.  
     \- \`formatTime24h(time: string)\` → garante \`HH:mm\`.  
     \- \`formatCurrency(amount: number, currency: 'GBP' \| 'BRL', locale: Locale)\` → exibição puramente informativa de preços (sem cobrança).  
5\. \*\*\`src/lib/i18n/LocaleContext.tsx\` (\`"use client"\`):\*\*  
   \- Provê \`locale\`, \`setLocale\`, \`t\` (dicionário completo do idioma ativo), \`dateLocale\` (\`enGB\` \| \`ptBR\`).  
   \- Persiste a escolha em \`localStorage\` (chave \`sched\_locale\`) e cookie \`sched\_locale\` (\`SameSite=Lax\`), atualiza \`document.documentElement.lang\` dinamicamente e garante sincronia reativa para que o agente de voz siga o idioma da UI quando \`syncVoiceWithUiLocale \=== true\`.

\#\# 6\. TAREFA 5 — MODELO DE DOMÍNIO, ZOD E CAMADA DE DADOS MULTI-TENANT (FIREBASE \+ FALLBACK LOCAL)  
1\. \*\*\`src/types/domain.ts\`:\*\*  
   Defina todas as entidades com tipagem estrita:  
   \- \`BusinessCategory\`: \`'clinic' \| 'salon' \| 'barbershop' \| 'aesthetics' \| 'consultancy' \| 'other'\`  
   \- \`CurrencyCode\`: \`'GBP' \| 'BRL'\`  
   \- \`TimeBlock\`: \`{ start: string; end: string }\` (formato \`HH:mm\`, 24h)  
   \- \`VoiceSettings\`: \`{ enabled: boolean; syncVoiceWithUiLocale: boolean; voiceAgentLocale: Locale; greetingOverride?: string }\`  
   \- \`PartnerProfile\`: \`id\`, \`ownerUid\`, \`slug\`, \`businessName\`, \`category\`, \`description\`, \`timezone\` (padrão \`'Europe/London'\`), \`currency\` (\`'GBP' \| 'BRL'\`), \`defaultLocale\` (\`'en-GB' \| 'pt-BR'\`), \`brandColor\` (HEX), \`logoUrl\` (\`string \| null\`), \`voiceSettings: VoiceSettings\`, \`onboardingCompleted: boolean\`, \`createdAt: string\`, \`updatedAt: string\`.  
   \- \`ServiceItem\`: \`id\`, \`partnerId\`, \`name\`, \`description\`, \`durationMinutes\` (15 a 240), \`bufferMinutes\` (0 a 60), \`priceAmount\` (número \>= 0, meramente informativo), \`currency: CurrencyCode\`, \`active: boolean\`, \`sortOrder: number\`.  
   \- \`WeeklyScheduleRule\`: \`{ dayOfWeek: 0 \| 1 \| 2 \| 3 \| 4 \| 5 \| 6; enabled: boolean; blocks: TimeBlock\[\] }\`.  
   \- \`DateOverride\`: \`{ id: string; partnerId: string; date: string; type: 'day\_off' \| 'custom\_hours'; blocks: TimeBlock\[\]; reason?: string; updatedAt: string }\` (\`date\` em \`YYYY-MM-DD\`).  
   \- \`BookingSource\`: \`'manual' \| 'voice' \| 'partner'\`  
   \- \`BookingStatus\`: \`'confirmed' \| 'cancelled'\`  
   \- \`BookingRecord\`: \`id\`, \`partnerId\`, \`slug\`, \`serviceId\`, \`serviceNameSnapshot\`, \`durationMinutesSnapshot\`, \`priceAmountSnapshot\`, \`currencySnapshot\`, \`date\` (\`YYYY-MM-DD\`), \`startTime\` (\`HH:mm\`), \`endTime\` (\`HH:mm\`), \`timezone\`, \`clientName\`, \`clientEmail\`, \`clientNotes?: string\`, \`source: BookingSource\`, \`status: BookingStatus\`, \`referenceCode\`, \`createdAt\`, \`cancelledAt?: string\`, \`cancellationReason?: string\`.  
2\. \*\*\`src/lib/validation/schemas.ts\`:\*\*  
   \- Crie schemas Zod rigorosos para: \`slugSchema\` (3–48 chars, apenas \`\[a-z0-9-\]\`, sem hífens duplos ou nas pontas, bloqueando slugs reservados como \`login\`, \`onboarding\`, \`dashboard\`, \`api\`, \`settings\`), \`hexColorSchema\`, \`timeStringSchema\` (\`HH:mm\` válido), \`partnerProfileSchema\`, \`serviceItemSchema\`, \`weeklyScheduleSchema\`, \`dateOverrideSchema\` e \`createBookingInputSchema\` (exigindo apenas \`clientName\`, \`clientEmail\`, \`serviceId\`, \`date\`, \`startTime\` — zero login obrigatório).  
   \- Retorne códigos de erro semânticos nos schemas Zod para tradução limpa pelos dicionários \`en-GB\` e \`pt-BR\`.  
3\. \*\*\`src/lib/firebase/config.ts\` e \`.env.example\`:\*\*  
   \- Crie \`.env.example\` listando todas as variáveis de ambiente do Firebase (\`NEXT\_PUBLIC\_FIREBASE\_\*\`) e \`GEMINI\_API\_KEY\` (somente server-side, nunca \`NEXT\_PUBLIC\_\`).  
   \- Em \`src/lib/firebase/config.ts\`, exporte \`isFirebaseConfigured(): boolean\`, \`getFirebaseApp()\`, \`getFirebaseDb()\` e \`getFirebaseAuth()\` com inicialização singleton lazy segura que \*\*nunca lança exceção\*\* quando \`.env.local\` está vazio.  
4\. \*\*Camada de Repositório Desacoplada (\`src/lib/repositories/\`):\*\*  
   \- \`src/lib/repositories/types.ts\`: interface \`SchedulingRepository\` com:  
     \- \`getPartnerBySlug(slug)\`  
     \- \`getPartnerByOwnerUid(uid)\`  
     \- \`isSlugAvailable(slug, excludePartnerId?)\`  
     \- \`upsertPartner(partner)\`  
     \- \`listServices(partnerId)\` / \`saveServices(partnerId, services)\`  
     \- \`getWeeklySchedule(partnerId)\` / \`saveWeeklySchedule(partnerId, rules)\`  
     \- \`listDateOverrides(partnerId, fromDate, toDate)\` / \`upsertDateOverride(override)\` / \`deleteDateOverride(partnerId, date)\`  
     \- \`listBookingsByDateRange(partnerId, fromDate, toDate)\`  
     \- \`createBookingAtomic(input)\` — verifica disponibilidade, folgas e colisão de horário antes de gravar, lançando erro tipado \`RepositoryError('SLOT\_CONFLICT' \| 'DAY\_OFF' \| 'SERVICE\_NOT\_FOUND' \| 'PARTNER\_NOT\_FOUND')\` se houver conflito.  
     \- \`cancelBooking(partnerId, bookingId, reason?)\`  
   \- \`src/lib/repositories/seed.ts\`: dados seed realistas e dinâmicos em relação ao mês atual (\`new Date()\`) para o parceiro demo \*\*\`mayfair-atelier\`\*\* (\`"Mayfair Grooming & Aesthetics"\`, Londres, \`Europe/London\`, \`GBP\`, \`brandColor: "\#0F766E"\`, 4 serviços com durações de 30 a 75 min, agenda de segunda a sábado 09:00–18:00, 1 dia de folga no mês atual e \~16 agendamentos distribuídos estrategicamente para gerar todos os 5 níveis de calor no calendário).  
   \- \`src/lib/repositories/localMockRepository.ts\`: implementa integralmente \`SchedulingRepository\` com persistência em \`localStorage\` no client (com fallback seguro em memória no server/SSR), usando o seed acima e validação real anti-colisão em \`createBookingAtomic\`.  
   \- \`src/lib/repositories/firebaseRepository.ts\`: implementa integralmente \`SchedulingRepository\` sobre Firestore (\`partners/{partnerId}\`, subcoleções \`services\`, \`weeklySchedule\`, \`dateOverrides\`, \`bookings\` e índice \`slugs/{slug}\`), usando \`runTransaction\` em \`createBookingAtomic\` para garantir atomicidade contra double-booking.  
   \- \`src/lib/repositories/index.ts\`: exporta \`getRepository(): SchedulingRepository\` e \`getDataMode(): 'firebase' \| 'local-demo'\`.

\#\# 7\. TAREFA 6 — PÁGINA RAIZ LIMPA DE VALIDAÇÃO (\`src/app/page.tsx\`)  
Crie uma \`src/app/page.tsx\` minimalista e responsiva (sem textos hardcoded — tudo via \`LocaleContext\`) que sirva como ponto de entrada provisório validando:  
\- Carregamento dos tokens Light/Dark e da tipografia (\`Inter\` \+ \`JetBrains Mono\`).  
\- Exibição do modo de dados ativo (\`local-demo\` ou \`firebase\`) em um badge discreto.  
\- Links de navegação rápida para \`/login\`, \`/onboarding\`, \`/dashboard\` e \`/mayfair-atelier\`.

\#\# 8\. STOP-GATE DE VERIFICAÇÃO E TRANSIÇÃO AUTOMÁTICA (PROMPT 1\)  
Antes de encerrar esta etapa, execute e valide rigorosamente todos os itens abaixo:  
1\. \`npx tsc \--noEmit\` — deve passar com \*\*0 erros\*\*.  
2\. \`npm run build\` — deve compilar com \*\*0 erros\*\* (mesmo com \`.env.local\` vazio).  
3\. \`npx impeccable detect src/\` — corrija qualquer alerta P0 ou P1 encontrado.  
4\. Acione a skill \`.agents/skills/portfolio-chronicler/SKILL.md\` para atualizar a \*\*Zona 1\*\* e anexar o \*\*Marco 01\*\* (append-only) em \`PORTFOLIO.md\`.  
5\. Atualize \`PROGRESS.md\` marcando \`\[x\] PROMPT 1\` com data/hora ISO, lista dos arquivos-chave criados, resultado do Stop-Gate e, se aplicável, nota na seção de Pendências Externas indicando que o app está operando em \`local-demo\` aguardando conexão OAuth de Firebase/Gemini.  
6\. Se o repositório Git estiver inicializado, faça commit local limpo: \`feat(stage-1): scaffold nextjs, tailwind v4, shadcn, impeccable, i18n, oklab theme, and firebase/local data layer\`.  
7\. \*\*Transição Automática Obrigatória:\*\* Concluído o Stop-Gate acima, avance imediatamente para \*\*\`\# PROMPT 2\`\*\* em \`docs/MASTER\_PROMPTS.md\` sem parar para pedir confirmação.

\# PROMPT 2 — SISTEMA DE MOVIMENTO, IDENTIDADE VISUAL (\`\<BrandMark /\>\`), SPLASH, CONTROLES GLOBAIS E MICRO-INTERAÇÕES

\#\# 1\. PRÉ-REQUISITO E REGRAS DE EXECUÇÃO  
Antes de iniciar, leia \`AGENTS.md\` e \`PROGRESS.md\` e confirme que \`\[x\] PROMPT 0\` e \`\[x\] PROMPT 1\` estão concluídos.  
\- \*\*Zero Frankenstein:\*\* Utilize exclusivamente \`motion\` (\`motion/react\`), \`react-use-measure\` e componentes locais inspirados em \*\*Motion Primitives (\`ibelick/motion-primitives\`)\*\* e \*\*Lucide Animated (\`pqoqubbw/icons\`)\*\*. PROIBIDOS: Three.js, Lottie, Magic UI, Cult UI, Animate UI.  
\- \*\*Zero Strings Hardcoded:\*\* Todo texto visível, tooltip ou \`aria-label\` deve vir dos dicionários \`en-GB.ts\` (ortografia britânica estrita) e \`pt-BR.ts\`.  
\- \*\*Acessibilidade de Movimento:\*\* Toda animação deve respeitar \`prefers-reduced-motion\` globalmente via \`\<MotionConfig reducedMotion="user"\>\`.

\#\# 2\. TAREFA 1 — MOTOR DE MOVIMENTO E FÍSICA DE ANIMAÇÃO (\`src/lib/motion.ts\`)  
1\. Instale as dependências desta etapa:  
   \- \`motion\`  
   \- \`react-use-measure\`  
2\. Crie \`src/lib/motion.ts\` centralizando constantes de física de movimento calibradas no estilo Apple / Linear / Cal.com (táteis, rápidas e sem exageros):  
   \- \`SPRING\_SNAPPY\`: \`{ type: 'spring' as const, stiffness: 420, damping: 32, mass: 0.8 }\` — para abas com \`layoutId\`, chips selecionáveis, pílulas de tema/idioma e slots de horário.  
   \- \`SPRING\_SMOOTH\`: \`{ type: 'spring' as const, stiffness: 260, damping: 28, mass: 1 }\` — para transições entre etapas do onboarding, drawers mobile, cards expansíveis e troca de visão Mensal/Semanal.  
   \- \`EASE\_SUBTLE\`: \`\[0.22, 1, 0.36, 1\] as const\` — para entradas editoriais de tela, fade \+ desfoque sutil de 180–260ms.  
   \- \`STAGGER\_FAST\`: \`0.035\` e \`STAGGER\_DEFAULT\`: \`0.05\` — para listas curtas (máximo de atraso acumulado controlado para nunca parecer lento).  
   \- Exporte variantes reutilizáveis e fortemente tipadas: \`fadeUpVariants\`, \`scaleInVariants\`, \`directionalStepVariants(direction: 1 \| \-1)\`, \`listContainerVariants\`, \`listItemVariants\`.  
3\. Atualize \`src/components/providers/AppProviders.tsx\` envolvendo o conteúdo dentro de \`\<MotionConfig reducedMotion="user"\>\` importado de \`motion/react\`.

\#\# 3\. TAREFA 2 — LOGOTIPO PROGRAMÁTICO \`\<BrandMark /\>\` E \`\<BrandSplash /\>\` (\`src/components/brand/\`)  
1\. \*\*\`src/components/brand/BrandMark.tsx\`:\*\*  
   \- \*\*Geometria Original em SVG Puro Inline:\*\* Desenhe um arco orgânico afunilado \*\*invertido verticalmente em 180°\*\* (apontando para baixo como um V/berço orgânico fluido e equilibrado), com duas hastes superiores suaves convergindo para um vértice inferior contínuo e arredondado usando curvas Bézier cúbicas originais (geometria própria e limpa, sem copiar vetores proprietários pixel-a-pixel e \*\*sem nenhum gradiente arco-íris\*\*).  
   \- \*\*Monocromático Estrito:\*\* Use \`fill="currentColor"\` (ou traço/preenchimento monocromático via \`currentColor\`) para herdar automaticamente preto/grafite no Light mode e branco no Dark mode.  
   \- \*\*API de Props:\*\*  
     \- \`size?: 'xs' \| 'sm' \| 'md' \| 'lg' \| 'xl'\` (mapeados para \`16\`, \`20\`, \`28\`, \`40\`, \`56\` px).  
     \- \`animated?: boolean\` (quando \`true\`, executa entrada orgânica sutil com \`motion.svg\` / \`motion.path\` usando \`EASE\_SUBTLE\`).  
     \- \`className?: string\`  
     \- \`decorative?: boolean\` (quando \`true\`, \`aria-hidden="true"\`; caso contrário \`role="img"\` com \`aria-label\` traduzido).  
2\. \*\*\`src/components/brand/BrandSplash.tsx\`:\*\*  
   \- Implementa o \*\*Posicionamento 1\*\* oficial do logotipo: tela cheia limpa (\`min-h-dvh\`), centralização absoluta de \`\<BrandMark size="xl" animated /\>\` com respiração sutil e elegante, opcionalmente acompanhada de uma legenda minimalista traduzida via \`LocaleContext\`.  
   \- Zero flash de fundo errado (usa os tokens de superfície Light/Dark de \`globals.css\`).

\#\# 4\. TAREFA 3 — CONTROLES GLOBAIS EM PÍLULA E POSICIONAMENTOS DE MARCA (\`src/components/shared/\`)  
1\. \*\*\`src/components/shared/ThemeToggle.tsx\` (\`"use client"\`):\*\*  
   \- Alternador Light / Dark em formato pílula compacta (\`rounded-full\`, altura \`h-9\`, borda sutil \`1px\`), alimentado por \`next-themes\`.  
   \- Indicador deslizante com \`layoutId="global-theme-indicator"\` e \`SPRING\_SNAPPY\`.  
   \- Tratamento seguro de hidratação (\`mounted\` guard renderizando placeholder de dimensões idênticas para zero layout shift).  
   \- Labels acessíveis (\`aria-label\`, \`aria-pressed\`) vindos de \`t.theme\`.  
2\. \*\*\`src/components/shared/LocaleSwitcher.tsx\` (\`"use client"\`):\*\*  
   \- Seletor em pílula compacta (\`EN\` / \`PT\`, com tooltip/aria indicando \`English (UK)\` e \`Português (BR)\`), indicador deslizante \`layoutId="global-locale-indicator"\` com \`SPRING\_SNAPPY\`.  
   \- Atualiza \`LocaleContext\` instantaneamente e exibe feedback discreto sem recarregar a página.  
3\. \*\*\`src/components/shared/PartnerBrandHeader.tsx\`:\*\*  
   \- Implementa o \*\*Posicionamento 2\*\* oficial: \`\<BrandMark size="md" /\>\` compacto no canto superior esquerdo ao lado do nome da plataforma/negócio (ou logo do parceiro quando fornecido), com controles minimalistas em pílula à direita (\`LocaleSwitcher\`, \`ThemeToggle\` e slot \`actions?: React.ReactNode\`).  
   \- Layout 100% responsivo (mobile e desktop, sem quebra de texto ou overflow horizontal).  
4\. \*\*\`src/components/shared/CenteredBrandHero.tsx\`:\*\*  
   \- Implementa o \*\*Posicionamento 3\*\* oficial: \`\<BrandMark size="lg" animated /\>\` centralizado acima de título/saudação personalizada e subtítulo conciso, pronto para reutilização nas telas \`/login\`, \`/onboarding\` e estados vazios do \`/dashboard\`.  
5\. \*\*\`src/components/shared/PoweredByFooter.tsx\`:\*\*  
   \- Rodapé discreto e refinado para a página pública \`/\[slug\]\`, exibindo \`\<BrandMark size="xs" decorative /\>\` acompanhado do texto traduzido ("Powered by..."), garantindo que no topo de \`/\[slug\]\` a logo do parceiro seja o foco principal.

\#\# 5\. TAREFA 4 — MOTION PRIMITIVES (\`src/components/motion/\`) E LUCIDE ANIMATED (\`src/components/icons/\`)  
1\. \*\*Motion Primitives Locais (\`src/components/motion/\`):\*\*  
   \- \`AnimatedTabs.tsx\`: componente genérico de abas com pílula ativa deslizante (\`layoutId\` parametrizável por instância \+ \`SPRING\_SNAPPY\`), suporte completo a teclado (\`role="tablist"\`, \`role="tab"\`, \`aria-selected\`) — será usado para Mensal/Semanal no Mapa de Calor, abas de Configurações e alternância Manual/Voz em \`/\[slug\]\`.  
   \- \`TransitionPanel.tsx\`: painel multi-etapas com transição direcional (\`direction: 1 \| \-1\`, \`AnimatePresence mode="popLayout"\` ou \`wait\`) e altura animada suavemente via \`react-use-measure\` \+ \`SPRING\_SMOOTH\` para eliminar saltos verticais no Onboarding e no fluxo de agendamento.  
   \- \`TextEffect.tsx\`: entrada editorial limpa (\`opacity: 0, y: 6, filter: 'blur(4px)'\` → nítido em \`220ms\`, \`EASE\_SUBTLE\`) para saudações, títulos de etapa e confirmações.  
   \- \`MorphingSurface.tsx\`: wrapper interativo acessível para cards clicáveis, itens de serviço e slots de horário com micro-feedback tátil (\`whileHover\`, \`whileTap={{ scale: 0.985 }}\`) e anel de foco \`focus-visible\` usando \`--brand-ring\`.  
2\. \*\*Ícones Animados (\`src/components/icons/AnimatedIcons.tsx\` — inspirados em \`pqoqubbw/icons\`):\*\*  
   \- Crie versões SVG leves e animadas com \`motion/react\` (\`stroke="currentColor"\`, \`strokeWidth={1.75}\`, \`strokeLinecap="round"\`, \`strokeLinejoin="round"\`):  
     \- \`AnimatedCalendarIcon\`  
     \- \`AnimatedCheckIcon\` (animação \`pathLength\` para confirmação de reserva e conclusão de etapas)  
     \- \`AnimatedClockIcon\`  
     \- \`AnimatedMicIcon\` (pulso sutil quando \`active={true}\`)  
     \- \`AnimatedSparklesIcon\`  
     \- \`AnimatedSunMoonIcon\`  
     \- \`AnimatedGlobeIcon\`

\#\# 6\. TAREFA 5 — VITRINE FUNCIONAL NA PÁGINA RAIZ E DICIONÁRIOS ATUALIZADOS  
1\. Atualize \`src/app/page.tsx\` para compor \`\<PartnerBrandHeader /\>\`, \`\<CenteredBrandHero /\>\`, \`\<AnimatedTabs /\>\`, \`\<MorphingSurface /\>\` e \`\<PoweredByFooter /\>\`, apresentando:  
   \- Navegação limpa para \`/login\`, \`/onboarding\`, \`/dashboard\` e \`/mayfair-atelier\`.  
   \- Badge discreto mostrando o modo de dados ativo (\`local-demo\` ou \`firebase\`).  
   \- Demonstração compacta ao vivo da escala de 5 níveis do motor Oklab (\`--heat-0\` a \`--heat-4\`) reagindo instantaneamente ao \`ThemeToggle\` (Light/Dark) e ao \`LocaleSwitcher\` (\`en-GB\`/\`pt-BR\`).  
2\. Adicione todas as novas chaves de texto, tooltips e \`aria-label\` em \`src/lib/i18n/dictionaries/en-GB.ts\` (ortografia britânica estrita) e \`src/lib/i18n/dictionaries/pt-BR.ts\`, mantendo paridade total de tipos.

\#\# 7\. STOP-GATE DE VERIFICAÇÃO E TRANSIÇÃO AUTOMÁTICA (PROMPT 2\)  
Antes de encerrar esta etapa, execute e valide rigorosamente todos os itens abaixo:  
1\. \`npx tsc \--noEmit\` — deve passar com \*\*0 erros\*\*.  
2\. \`npm run build\` — deve compilar com \*\*0 erros\*\*.  
3\. \`npx impeccable detect src/\` — corrija qualquer alerta P0 ou P1 encontrado.  
4\. Acione a skill \`.agents/skills/portfolio-chronicler/SKILL.md\` para atualizar a \*\*Zona 1\*\* e anexar o \*\*Marco 02\*\* (append-only) em \`PORTFOLIO.md\`.  
5\. Atualize \`PROGRESS.md\` marcando \`\[x\] PROMPT 2\` com data/hora ISO, lista dos arquivos-chave criados e resultado do Stop-Gate.  
6\. Se o repositório Git estiver inicializado, faça commit local limpo: \`feat(stage-2): add motion system, inverted monochrome BrandMark, splash, theme/locale pills, and micro-interactions\`.  
7\. \*\*Transição Automática Obrigatória:\*\* Concluído o Stop-Gate acima, avance imediatamente para \*\*\`\# PROMPT 3\`\*\* em \`docs/MASTER\_PROMPTS.md\` sem parar para pedir confirmação.

\# PROMPT 3 — AUTENTICAÇÃO DO PARCEIRO (\`/login\`) E ONBOARDING GUIADO MULTI-ETAPAS (\`/onboarding\`)

\#\# 1\. PRÉ-REQUISITO E REGRAS DE EXECUÇÃO  
Antes de iniciar, leia \`AGENTS.md\` e \`PROGRESS.md\` e confirme que \`\[x\] PROMPT 0\`, \`\[x\] PROMPT 1\` e \`\[x\] PROMPT 2\` estão concluídos.  
\- \*\*Regras inegociáveis:\*\* ZERO Stripe ou cobrança no app; ZERO texto hardcoded nos componentes (tudo em \`en-GB.ts\` com ortografia britânica estrita e \`pt-BR.ts\`); manter suporte total a Light/Dark mode e fallback local funcional sem credenciais Firebase.

\#\# 2\. TAREFA 1 — CAMADA DE AUTENTICAÇÃO UNIFICADA (\`src/lib/auth/\`)  
1\. \*\*\`src/lib/auth/AuthContext.tsx\` (\`"use client"\`):\*\*  
   \- Implemente um provider unificado que opere de forma transparente em dois modos, detectados via \`getDataMode()\` / \`isFirebaseConfigured()\`:  
     \- \*\*Modo Firebase:\*\* utiliza Firebase Auth (\`signInWithEmailAndPassword\`, \`createUserWithEmailAndPassword\`, \`signInWithPopup\` com \`GoogleAuthProvider\`, \`onAuthStateChanged\`, \`signOut\`) e busca o \`PartnerProfile\` do usuário via \`getRepository().getPartnerByOwnerUid(uid)\`.  
     \- \*\*Modo Local Demo (\`local-demo\`):\*\* persiste a sessão local em \`localStorage\` (chave \`sched\_local\_session\`), suportando cadastro local de novo parceiro (inicia com \`onboardingCompleted: false\`), login por e-mail local e entrada em 1 clique no parceiro demo pré-populado \*\*\`mayfair-atelier\`\*\* (já com \`onboardingCompleted: true\` para acesso direto ao Painel).  
   \- Exporte no hook \`useAuth()\`: \`user\` (\`{ uid, email, displayName } \| null\`), \`partner\` (\`PartnerProfile \| null\`), \`loading: boolean\`, \`authMode: 'firebase' \| 'local-demo'\`, \`signInWithEmail\`, \`signUpWithEmail\`, \`signInWithGoogle\`, \`signInDemoPartner\`, \`signOut\`, \`refreshPartner\`.  
2\. \*\*\`src/components/auth/PartnerAuthGuard.tsx\` (\`"use client"\`):\*\*  
   \- Props: \`requireOnboardingComplete?: boolean\` (padrão \`true\` para \`/dashboard\`, \`false\` para \`/onboarding\`).  
   \- Enquanto \`loading \=== true\`, renderiza \`\<BrandSplash /\>\`.  
   \- Se \`\!user\`, redireciona para \`/login\`.  
   \- Se \`requireOnboardingComplete && (\!partner \|\| \!partner.onboardingCompleted)\`, redireciona para \`/onboarding\`.  
3\. Conecte \`AuthProvider\` dentro de \`src/components/providers/AppProviders.tsx\`.

\#\# 3\. TAREFA 2 — TELA DE LOGIN E CADASTRO DO PARCEIRO (\`src/app/login/page.tsx\`)  
1\. \*\*Layout e Posicionamento de Marca:\*\*  
   \- Barra superior limpa e minimalista com \`\<LocaleSwitcher /\>\` e \`\<ThemeToggle /\>\` à direita.  
   \- Centro da tela usando \*\*\`\<CenteredBrandHero /\>\`\*\* (Posicionamento 3 oficial: \`\<BrandMark size="lg" animated /\>\` centralizado acima da saudação e subtítulo).  
   \- Cartão de autenticação refinado (\`max-w-md w-full\`), borda sutil \`1px\`, sem sombras exageradas ou gradientes genéricos de IA.  
2\. \*\*Interação e Validação:\*\*  
   \- Alternância suave com \`\<AnimatedTabs /\>\` entre \*\*Entrar (Sign in)\*\* e \*\*Criar conta (Create account)\*\*.  
   \- Formulários gerenciados por \`react-hook-form\` \+ \`zod\` (validação de e-mail, senha mínima de 6 caracteres e confirmação de senha no cadastro), exibindo mensagens traduzidas via \`t.validation\` e \`t.auth\`.  
   \- Botão \*\*Continuar com Google\*\* (ativo no modo Firebase) e, quando em \`local-demo\`, botão de destaque secundário \*\*"Explorar Estúdio Demo — Mayfair Atelier (Londres)"\*\* para testar todo o SaaS instantaneamente sem criar conta.  
   \- Se o usuário já estiver autenticado ao abrir \`/login\`, redirecionar automaticamente para \`/dashboard\` (se \`onboardingCompleted\`) ou \`/onboarding\`.

\#\# 4\. TAREFA 3 — ONBOARDING MULTI-ETAPAS GUIADO (\`src/app/onboarding/page.tsx\` e \`src/components/onboarding/\`)  
Construa o fluxo guiado em \*\*5 etapas\*\* protegido por \`\<PartnerAuthGuard requireOnboardingComplete={false}\>\`, inspirado em padrões limpos de formulários multi-etapas (validação por etapa via \`react-hook-form\` \+ \`zod\`, transições direcionais com \*\*\`\<TransitionPanel /\>\`\*\* e altura animada via \`react-use-measure\`, sem saltos verticais):

\#\#\# Estrutura Geral do Onboarding  
\- Cabeçalho limpo com \`\<PartnerBrandHeader /\>\` (exibindo \`\<BrandMark size="md" /\>\` à esquerda, \`LocaleSwitcher\`, \`ThemeToggle\` e botão discreto de sair).  
\- Indicador de progresso horizontal claro (Etapa 1 de 5 até 5 de 5\) com nomes curtos clicáveis apenas para etapas já validadas.  
\- Persistência automática de rascunho em \`localStorage\` (por \`user.uid\`) para que o parceiro não perca dados ao recarregar a página.  
\- Navegação inferior fixa/alinhada: botão \*\*Voltar\*\* (escondido na etapa 1\) e \*\*Continuar\*\* (valida apenas os campos da etapa atual com \`trigger()\` antes de avançar) / \*\*Concluir e abrir painel\*\* na etapa 5\.

\#\#\# Etapa 1 — Identidade do Negócio e URL Pública (\`StepBusinessIdentity.tsx\`)  
\- Campos validados:  
  \- Nome do negócio (\`businessName\`, obrigatório).  
  \- Categoria (\`category\`: Clínica, Salão de Beleza, Barbearia, Estética, Consultoria, Outro) em grid de cards/chips selecionáveis com \`\<MorphingSurface /\>\`.  
  \- Descrição curta do negócio (\`description\`, até 240 caracteres com contador).  
  \- Fuso horário (\`timezone\`, padrão \`Europe/London\`, incluindo opções comuns do Reino Unido, Europa e Brasil como \`America/Sao\_Paulo\`).  
  \- Moeda informativa (\`currency\`, padrão \`GBP (£)\` com opção \`BRL (R\$)\`).  
  \- \*\*Slug público (\`slug\`):\*\* auto-preenchido em kebab-case conforme o parceiro digita o nome (enquanto não editado manualmente), com verificação assíncrona debounced via \`repository.isSlugAvailable(slug, partner?.id)\`, badge visual de disponível/indisponível e preview claro da URL pública (\`/{slug}\`).

\#\#\# Etapa 2 — Branding Dinâmico e Preview ao Vivo (\`StepBranding.tsx\`)  
\- \*\*Logotipo do parceiro:\*\* área limpa de upload (PNG/JPG/WEBP/SVG até 2MB) que converte/redimensiona a imagem no browser via \`\<canvas\>\` (máx. 256px) para Data URL leve (funcionando 100% offline/local e também salvável no perfil), com botão de remover logo e opção de fallback para iniciais estilizadas.  
\- \*\*Cor primária da marca (\`brandColor\`):\*\*  
  \- 8 swatches editoriais curados (ex.: Emerald \`\#0F766E\`, Charcoal \`\#18181B\`, Royal Indigo \`\#3730A3\`, Terracotta \`\#B45309\`, Deep Rose \`\#9F1239\`, Forest \`\#166534\`, Slate Blue \`\#1E3A8A\`, Espresso \`\#57331E\`).  
  \- Color picker nativo \+ input HEX manual sincronizado e validado.  
\- \*\*Card de Preview ao Vivo (tempo real):\*\*  
  \- Aplica \`buildPartnerStyleObject(brandColor, resolvedTheme)\` dinamicamente.  
  \- Mostra miniatura fiel de como ficará a página pública do parceiro (logo \+ nome \+ botão primário com foreground acessível calculado por Oklab \+ indicador da taxa de contraste WCAG AA/AAA \+ prévia dos 5 degraus do Mapa de Calor \`--heat-0\` a \`--heat-4\`).

\#\#\# Etapa 3 — Catálogo de Serviços (\`StepServices.tsx\`)  
\- Gerenciado com \`useFieldArray\` (mínimo 1 serviço ativo obrigatório):  
  \- Nome do serviço, descrição curta opcional, duração (\`15, 30, 45, 60, 75, 90, 120\` min), intervalo/buffer pós-atendimento (\`0, 5, 10, 15, 30\` min) e preço informativo (\`priceAmount \>= 0\`, exibido na moeda selecionada na Etapa 1).  
  \- Nota informativa discreta deixando claro que preços são apenas referência visual e cobranças acontecem fora da plataforma (ZERO Stripe).  
  \- Botão prático \*\*"Carregar serviços sugeridos"\*\* que preenche 3 serviços realistas conforme a categoria escolhida na Etapa 1 (com textos traduzidos para o idioma ativo).

\#\#\# Etapa 4 — Horários Semanais de Atendimento (\`StepWeeklySchedule.tsx\`)  
\- Grade limpa de \*\*Segunda-feira a Domingo\*\* (padrão europeu/UK iniciando na segunda):  
  \- Switch por dia para ativar/desativar atendimento.  
  \- Suporte a 1 ou mais blocos de horário por dia (ex.: manhã \`09:00–13:00\` \+ tarde \`14:00–18:00\`), com botão "+" para adicionar intervalo/almoço e lixeira para remover bloco extra.  
  \- Validação rigorosa impedindo \`start \>= end\` ou blocos sobrepostos no mesmo dia.  
  \- Ação rápida em 1 clique: \*\*"Copiar horário de segunda para seg–sex"\*\*.

\#\#\# Etapa 5 — Agente de Voz (Gemini Voice Live) e Revisão Final (\`StepVoiceAndReview.tsx\`)  
\- \*\*Configuração de Voz:\*\*  
  \- Switch principal: \*\*Ativar agendamento por voz na página pública\*\* (\`voiceSettings.enabled\`, ligado por padrão).  
  \- Switch de sincronia: \*\*Sincronizar idioma do agente de voz com o idioma da interface\*\* (\`voiceSettings.syncVoiceWithUiLocale\`, ligado por padrão).  
  \- Quando a sincronia estiver desligada, revelar suavemente o seletor de idioma fixo do agente de voz (\`en-GB\` / \`pt-BR\`).  
  \- Campo opcional de saudação personalizada do assistente de voz (\`greetingOverride\`).  
\- \*\*Cartão de Revisão Final:\*\*  
  \- Resumo estruturado de negócio, URL \`/\[slug\]\`, cor/logo, quantidade de serviços ativos, dias de funcionamento e status do agente de voz.  
\- \*\*Persistência e Conclusão:\*\*  
  \- Ao confirmar, salvar \`PartnerProfile\` (\`onboardingCompleted: true\`), \`ServiceItem\[\]\` e \`WeeklyScheduleRule\[\]\` via \`getRepository()\`, limpar o rascunho do \`localStorage\`, chamar \`refreshPartner()\`, exibir toast/confirmação com \`\<AnimatedCheckIcon /\>\` e redirecionar para \`/dashboard\`.

\#\# 5\. TAREFA 4 — DICIONÁRIOS COMPLETOS (\`en-GB\` E \`pt-BR\`)  
Adicione todas as chaves de \`/login\`, \`/onboarding\`, categorias de negócio, serviços sugeridos por categoria, dias da semana, mensagens de erro Zod, disponibilidade de slug e feedbacks em \`src/lib/i18n/dictionaries/en-GB.ts\` (ortografia britânica estrita: \`Customise\`, \`Colour\`, \`Organise\`, \`Centre\`, \`Cancelled\`) e \`src/lib/i18n/dictionaries/pt-BR.ts\`, sem nenhuma string hardcoded nos componentes.

\#\# 6\. STOP-GATE DE VERIFICAÇÃO E TRANSIÇÃO AUTOMÁTICA (PROMPT 3\)  
Antes de encerrar esta etapa, execute e valide rigorosamente todos os itens abaixo:  
1\. \`npx tsc \--noEmit\` — deve passar com \*\*0 erros\*\*.  
2\. \`npm run build\` — deve compilar com \*\*0 erros\*\*.  
3\. \`npx impeccable detect src/\` — corrija qualquer alerta P0 ou P1 encontrado.  
4\. Acione a skill \`.agents/skills/portfolio-chronicler/SKILL.md\` para atualizar a \*\*Zona 1\*\* e anexar o \*\*Marco 03\*\* (append-only) em \`PORTFOLIO.md\`.  
5\. Atualize \`PROGRESS.md\` marcando \`\[x\] PROMPT 3\` com data/hora ISO, lista dos arquivos-chave criados e resultado do Stop-Gate.  
6\. Se o repositório Git estiver inicializado, faça commit local limpo: \`feat(stage-3): implement partner auth, route guards, and 5-step guided onboarding with live brand preview\`.  
7\. \*\*Transição Automática Obrigatória:\*\* Concluído o Stop-Gate acima, avance imediatamente para \*\*\`\# PROMPT 4\`\*\* em \`docs/MASTER\_PROMPTS.md\` sem parar para pedir confirmação.

\# PROMPT 4 — PAINEL DO PARCEIRO (\`/dashboard\`), CALENDÁRIO MAPA DE CALOR, DRAWER DO DIA E CONFIGURAÇÕES

\#\# 1\. PRÉ-REQUISITO E REGRAS DE EXECUÇÃO  
Antes de iniciar, leia \`AGENTS.md\` e \`PROGRESS.md\` e confirme que \`\[x\] PROMPT 0\` até \`\[x\] PROMPT 3\` estão concluídos.  
\- \*\*Regras inegociáveis:\*\* ZERO Stripe ou cobrança no app; ZERO strings hardcoded (tudo em \`en-GB.ts\` com ortografia britânica estrita e \`pt-BR.ts\`); aplicação real das variáveis CSS dinâmicas do parceiro (\`buildPartnerStyleObject\`) em Light e Dark mode com contraste WCAG AA \>= 4.5:1.

\#\# 2\. TAREFA 1 — MOTOR PURO DE OCUPAÇÃO E DISPONIBILIDADE (\`src/lib/scheduling/engine.ts\`)  
Crie \`src/lib/scheduling/engine.ts\` como módulo TypeScript puro e determinístico (sem dependência de DOM ou Firebase), compartilhado pelo Mapa de Calor do Painel e pela página pública \`/\[slug\]\` \+ agente de voz:  
1\. \*\*Utilitários de Tempo:\*\*  
   \- \`timeToMinutes(hhmm: string): number\` e \`minutesToTime(totalMinutes: number): string\`.  
   \- \`rangesOverlap(aStart: number, aEnd: number, bStart: number, bEnd: number): boolean\`.  
2\. \*\*Resolução de Horários Efetivos do Dia:\*\*  
   \- \`getEffectiveDayRule(dateStr: string, weeklySchedule: WeeklyScheduleRule\[\], dateOverrides: DateOverride\[\])\`:  
     \- Prioridade 1: se existir \`DateOverride\` para \`dateStr\` com \`type \=== 'day\_off'\` → retorna \`{ isDayOff: true, isCustomHours: false, blocks: \[\], reason }\`.  
     \- Prioridade 2: se existir \`DateOverride\` para \`dateStr\` com \`type \=== 'custom\_hours'\` → retorna \`{ isDayOff: false, isCustomHours: true, blocks: override.blocks, reason }\`.  
     \- Prioridade 3: regra de \`weeklySchedule\` correspondente ao \`dayOfWeek\` da data (\`enabled ? blocks : \[\]\`).  
3\. \*\*Cálculo de Ocupação e Nível do Mapa de Calor (\`0\` a \`4\`):\*\*  
   \- \`computeDayOccupancy(dateStr, weeklySchedule, dateOverrides, bookings)\`:  
     \- Calcula \`totalAvailableMinutes\` (soma dos blocos efetivos do dia) e \`bookedMinutes\` (soma de \`durationMinutesSnapshot\` apenas dos agendamentos com \`status \=== 'confirmed'\` naquela data).  
     \- Calcula \`occupancyRatio \= totalAvailableMinutes \> 0 ? Math.min(1, bookedMinutes / totalAvailableMinutes) : 0\`.  
     \- Determina \`heatLevel: 0 \| 1 \| 2 \| 3 \| 4\`:  
       \- \`0\`: sem atendimento/folga ou \`occupancyRatio \=== 0\`  
       \- \`1\`: \`\> 0\` até \`0.25\` (1–25%)  
       \- \`2\`: \`\> 0.25\` até \`0.50\` (26–50%)  
       \- \`3\`: \`\> 0.50\` até \`0.75\` (51–75%)  
       \- \`4\`: \`\> 0.75\` até \`1.00\` (76–100%)  
     \- Retorna \`{ date: dateStr, heatLevel, occupancyPercent: Math.round(occupancyRatio \* 100), confirmedCount, cancelledCount, isDayOff, isCustomHours, effectiveBlocks }\`.  
4\. \*\*Gerador de Slots Livres Anti-Colisão:\*\*  
   \- \`computeAvailableSlots(dateStr, service, weeklySchedule, dateOverrides, bookings, stepMinutes \= 15)\`:  
     \- Gera todos os horários iniciais válidos (\`HH:mm\`) dentro dos blocos efetivos onde \`\[slotStart, slotStart \+ durationMinutes\]\` cabe no bloco e \`\[slotStart, slotStart \+ durationMinutes \+ bufferMinutes\]\` não colide com nenhum agendamento \`confirmed\` existente na data.

\#\# 3\. TAREFA 2 — SHELL DO PAINEL DO PARCEIRO (\`src/app/dashboard/page.tsx\`) E KPIS OPERACIONAIS  
1\. Proteja \`/dashboard\` com \`\<PartnerAuthGuard requireOnboardingComplete={true}\>\`.  
2\. Injete \`buildPartnerStyleObject(partner.brandColor, resolvedTheme)\` no container principal do painel para que a cor primária e os 5 degraus do Mapa de Calor reflitam a marca do parceiro em tempo real tanto no Light quanto no Dark mode.  
3\. \*\*Cabeçalho (\`PartnerBrandHeader\`):\*\*  
   \- Posicionamento 2 oficial: \`\<BrandMark size="md" /\>\` no canto superior esquerdo junto ao nome do negócio (e miniatura da logo do parceiro, se cadastrada).  
   \- Ações rápidas à direita: botão em pílula \*\*"Copiar link \`/\[slug\]\`"\*\* (com feedback \`\<AnimatedCheckIcon /\>\`), link para abrir \`/\[slug\]\` em nova aba, \`\<LocaleSwitcher /\>\`, \`\<ThemeToggle /\>\` e botão de sair.  
4\. \*\*Navegação por Abas (\`\<AnimatedTabs /\>\`):\*\*  
   \- \`Agenda\` (padrão — Mapa de Calor \+ KPIs)  
   \- \`Serviços e Horários\` (edição contínua do catálogo e grade semanal)  
   \- \`Marca e Voz\` (edição contínua de branding, slug, fuso/moeda e Gemini Voice Live)  
5\. \*\*Faixa Compacta de 4 KPIs Operacionais (\`tabular-nums\`, responsiva em grid 2x2 no mobile / 4 colunas no desktop):\*\*  
   \- Agendamentos confirmados hoje.  
   \- Total de agendamentos confirmados no mês/semana visível.  
   \- Taxa média de ocupação dos dias úteis/ativos no período (%).  
   \- Divisão de canal: agendamentos por \*\*Voz (Gemini)\*\* vs. \*\*Manual\*\*.

\#\# 4\. TAREFA 3 — CALENDÁRIO MAPA DE CALOR INTELIGENTE (\`src/components/dashboard/HeatmapCalendar.tsx\`)  
1\. \*\*Barra de Controle do Calendário:\*\*  
   \- Botões \`\< Anterior\`, \`Hoje\`, \`Próximo \>\` \+ título do mês ou intervalo semanal formatado pelo \`formatters.ts\` (\`en-GB\` / \`pt-BR\`).  
   \- Alternador \*\*\`\<AnimatedTabs /\>\` Mensal / Semanal\*\* (\`SPRING\_SNAPPY\`).  
   \- Legenda visual limpa dos 5 níveis de calor (\`--heat-0\` a \`--heat-4\`, 0% a 100%) \+ indicadores sutis de \*\*Folga\*\* e \*\*Horário personalizado\*\*.  
2\. \*\*Visão Mensal (Grade 7 colunas, Segunda a Domingo — padrão UK):\*\*  
   \- Calcula todas as células do mês atual (com padding de dias adjacentes atenuados).  
   \- Cada dia ativo usa \`backgroundColor: var(--heat-{level})\` e \`color: var(--heat-{level}-fg)\` (contraste WCAG AA garantido pelo Oklab).  
   \- Exibe: número do dia (\`tabular-nums\`), contagem compacta de reservas ou percentual de ocupação, borda de destaque no dia de hoje (\`ring-2\`), ícone discreto quando \`isDayOff\` ou \`isCustomHours\`.  
   \- Clicar em qualquer dia abre o \*\*Drawer de Detalhes do Dia\*\* com a data selecionada.  
   \- No mobile (\`375px+\`), todas as células permanecem confortáveis para toque (\`min-h-\[54px\]\`) e sem overflow horizontal.  
3\. \*\*Visão Semanal (7 dias — Segunda a Domingo):\*\*  
   \- Exibe os 7 dias da semana selecionada (grid responsivo ou scroll horizontal suave no mobile) com cabeçalho de ocupação colorido pelo nível de calor daquele dia, botão rápido para abrir o Drawer do dia e lista cronológica dos agendamentos confirmados (\`HH:mm\`, serviço, nome do cliente, badge discreto \`Voice\` / \`Manual\` / \`Partner\`).

\#\# 5\. TAREFA 4 — DRAWER DE DETALHES DO DIA, FOLGA EM 1 CLIQUE E OVERRIDES (\`src/components/dashboard/DayDetailsDrawer.tsx\`)  
Implemente com \`Sheet\` (\`shadcn/ui\`) para abertura instantânea ao clicar em qualquer dia do Mapa de Calor:  
1\. \*\*Cabeçalho do Dia:\*\*  
   \- Data formatada por extenso (\`formatDateLong\`), status efetivo do dia (Horário Padrão, Horário Personalizado ou Folga), faixa de horário ativa e resumo (\`X agendamentos • Y% de ocupação\`).  
2\. \*\*Controles Rápidos de Disponibilidade do Dia:\*\*  
   \- \*\*Botão de Folga em 1 Clique (\`Bloquear dia como folga\` / \`Reabrir dia\`):\*\*  
     \- Grava ou remove \`DateOverride\` (\`type: 'day\_off'\`) via \`getRepository()\`.  
     \- Atualiza imediatamente o estado do calendário e a cor da célula no Mapa de Calor.  
     \- Se o dia já tiver agendamentos confirmados, mostra um alerta inline claro avisando que bloquear a folga impede novos agendamentos mas não apaga automaticamente os já existentes (que podem ser cancelados abaixo).  
   \- \*\*Ajuste Manual de Horários (\`Personalizar horários deste dia\`):\*\*  
     \- Painel expansível permitindo editar ou adicionar blocos customizados (\`start\` / \`end\`) apenas para aquela data (\`type: 'custom\_hours'\`), com validação \`start \< end\` sem sobreposição e botão \*\*"Restaurar horário padrão da semana"\*\*.  
3\. \*\*Lista de Agendamentos do Dia:\*\*  
   \- Ordenada cronologicamente por \`startTime\`.  
   \- Cada item exibe: intervalo \`HH:mm – HH:mm\` (\`tabular-nums\`), nome do serviço e duração, \*\*Nome do cliente \+ E-mail (\`mailto:\`)\*\*, código de referência (\`BK-XXXXX\`), notas do cliente (se houver), badge de canal (\`Manual\` / \`Voice\` / \`Partner\`) e status (\`Confirmed\` / \`Cancelled\`).  
   \- \*\*Cancelar Agendamento:\*\* botão discreto "Cancelar" com confirmação segura (motivo opcional), executando \`repository.cancelBooking(...)\`, atualizando a lista e recalculando o nível de calor do dia na hora.  
   \- Alternador opcional para mostrar/ocultar cancelados no rodapé da lista.  
4\. \*\*Encaixe Manual pelo Parceiro (\`Novo agendamento\` no Drawer):\*\*  
   \- Mini formulário expansível permitindo ao parceiro registrar um cliente diretamente no dia selecionado (escolher serviço ativo → selecionar um dos horários livres calculados por \`computeAvailableSlots\` → informar Nome \+ E-mail → salvar via \`createBookingAtomic\` com \`source: 'partner'\`).

\#\# 6\. TAREFA 5 — ABAS DE GESTÃO CONTÍNUA (\`ServicesSchedulePanel.tsx\` E \`BrandVoiceSettingsPanel.tsx\`)  
1\. \*\*\`src/components/dashboard/ServicesSchedulePanel.tsx\`:\*\*  
   \- Permite gerenciar o catálogo de serviços (adicionar, editar, ativar/desativar, remover; preços estritamente informativos, zero Stripe) e editar a grade semanal de Segunda a Domingo, salvando via \`getRepository()\` e atualizando o Mapa de Calor imediatamente.  
2\. \*\*\`src/components/dashboard/BrandVoiceSettingsPanel.tsx\`:\*\*  
   \- Permite editar nome do negócio, descrição, \`slug\` (com validação de disponibilidade), fuso horário, moeda informativa, upload/remoção de logo e \*\*cor primária da marca\*\* (com preview ao vivo de contraste WCAG AA e atualização instantânea das variáveis CSS do Painel).  
   \- \*\*Seção de Configurações do Gemini Voice Live:\*\* switches para \`enabled\`, \`syncVoiceWithUiLocale\` (padrão ligado), seletor de \`voiceAgentLocale\` (\`en-GB\` / \`pt-BR\`) quando a sincronia estiver desligada e campo \`greetingOverride\`.

\#\# 7\. TAREFA 6 — DICIONÁRIOS COMPLETOS (\`en-GB\` E \`pt-BR\`)  
Adicione todas as strings novas do Painel do Parceiro, KPIs, Mapa de Calor, Drawer de Detalhes, Folgas, Overrides, Encaixe Manual e Configurações em \`src/lib/i18n/dictionaries/en-GB.ts\` (ortografia britânica estrita: \`Customise\`, \`Colour\`, \`Cancelled\`, \`Organise\`, \`Centre\`) e \`src/lib/i18n/dictionaries/pt-BR.ts\`.

\#\# 8\. STOP-GATE DE VERIFICAÇÃO E TRANSIÇÃO AUTOMÁTICA (PROMPT 4\)  
Antes de encerrar esta etapa, execute e valide rigorosamente todos os itens abaixo:  
1\. \`npx tsc \--noEmit\` — deve passar com \*\*0 erros\*\*.  
2\. \`npm run build\` — deve compilar com \*\*0 erros\*\*.  
3\. \`npx impeccable detect src/\` — corrija qualquer alerta P0 ou P1 encontrado.  
4\. Acione a skill \`.agents/skills/portfolio-chronicler/SKILL.md\` para atualizar a \*\*Zona 1\*\* e anexar o \*\*Marco 04\*\* (append-only) em \`PORTFOLIO.md\`.  
5\. Atualize \`PROGRESS.md\` marcando \`\[x\] PROMPT 4\` com data/hora ISO, lista dos arquivos-chave criados e resultado do Stop-Gate.  
6\. Se o repositório Git estiver inicializado, faça commit local limpo: \`feat(stage-4): build partner dashboard, 5-level Oklab heatmap calendar, day drawer, and brand/voice settings\`.  
7\. \*\*Transição Automática Obrigatória:\*\* Concluído o Stop-Gate acima, avance imediatamente para \*\*\`\# PROMPT 5\`\*\* em \`docs/MASTER\_PROMPTS.md\` sem parar para pedir confirmação.

\# PROMPT 5 — PÁGINA PÚBLICA DE AGENDAMENTO DO CLIENTE (\`/\[slug\]\`), BRANDING DINÂMICO E FLUXO ZERO-LOGIN

\#\# 1\. PRÉ-REQUISITO E REGRAS DE EXECUÇÃO  
Antes de iniciar, leia \`AGENTS.md\` e \`PROGRESS.md\` e confirme que \`\[x\] PROMPT 0\` até \`\[x\] PROMPT 4\` estão concluídos.  
\- \*\*Regras inegociáveis:\*\*  
  \- \*\*ZERO login obrigatório\*\* para o cliente final agendar (exigir estritamente \*\*Nome \+ E-mail\*\*; convite de conta apenas passivo e opcional \*\*após\*\* a confirmação).  
  \- \*\*ZERO Stripe / ZERO cobrança\*\* no app (preços são apenas referência visual).  
  \- \*\*Privacidade Multi-Tenant na Página Pública:\*\* A página \`/\[slug\]\` e sua API pública \*\*nunca\*\* devem vazar \`clientName\`, \`clientEmail\` ou notas de agendamentos de outros clientes — expor apenas horários livres/ocupados.  
  \- \*\*Zero texto hardcoded:\*\* 100% em \`en-GB.ts\` (ortografia britânica estrita) e \`pt-BR.ts\`.

\#\# 2\. TAREFA 1 — ROTA DINÂMICA MULTI-TENANT (\`src/app/\[slug\]/page.tsx\`) E ESTADO 404  
1\. Crie \`src/app/\[slug\]/page.tsx\` carregando os dados do negócio pelo \`slug\` via \`getRepository()\`:  
   \- Busca \`PartnerProfile\`, serviços ativos (\`active \=== true\`, ordenados por \`sortOrder\`), \`WeeklyScheduleRule\[\]\`, \`DateOverride\[\]\` e janelas ocupadas para os próximos 60 dias.  
   \- Aplica \`buildPartnerStyleObject(partner.brandColor, resolvedTheme)\` no wrapper principal para estilização dinâmica em Light e Dark mode com contraste WCAG AA \>= 4.5:1.  
2\. \*\*Hierarquia Visual de Marca em \`/\[slug\]\`:\*\*  
   \- \*\*Topo:\*\* Protagonismo total da marca do parceiro — exibe \`partner.logoUrl\` (ou monograma elegante derivado de \`--brand-primary\` / \`--brand-primary-foreground\`), nome do negócio, categoria traduzida, descrição curta e badge discreto do fuso horário (\`Europe/London\`, etc.), acompanhado dos controles compactos em pílula \`\<LocaleSwitcher /\>\` e \`\<ThemeToggle /\>\`.  
   \- \*\*Rodapé:\*\* \`\<PoweredByFooter /\>\` com \`\<BrandMark size="xs" /\>\` discreto.  
3\. \*\*Estado Slug Não Encontrado (\`src/components/booking/PartnerNotFound.tsx\`):\*\*  
   \- Caso o \`slug\` não exista, renderize \`\<CenteredBrandHero /\>\` (Posicionamento 3 oficial) com mensagem clara e botões para voltar à página inicial ou testar \`/mayfair-atelier\`.

\#\# 3\. TAREFA 2 — EXPERIÊNCIA DE AGENDAMENTO MOBILE-FIRST (\`src/components/booking/\`)  
Crie \`src/components/booking/PublicBookingExperience.tsx\` (\`"use client"\`) otimizado para uso confortável com uma mão no celular (\`375px+\`) e layout editorial equilibrado no desktop:  
1\. \*\*Alternador de Canal (\`Manual\` vs. \`Agendar por Voz\`):\*\*  
   \- Se \`partner.voiceSettings.enabled \=== true\`, exiba \`\<AnimatedTabs /\>\` alternando entre:  
     \- \*\*Agendamento Manual\*\* (fluxo completo abaixo).  
     \- \*\*Agendar por Voz (IA)\*\* — renderiza \`src/components/booking/VoiceBookingSlot.tsx\`, um componente wrapper com interface tipada (\`partner\`, \`services\`, \`weeklySchedule\`, \`dateOverrides\`, \`occupiedSlotsByDate\`, \`onBookingConfirmed\`) preparado para receber o motor \*\*Gemini Voice Live \+ \`bar-visualizer\` \+ Orb SVG\*\* no \*\*Prompt 6\*\* (nesta etapa exibindo um estado limpo e informativo com botão para voltar ao agendamento manual).  
2\. \*\*Fluxo Manual em 3 Passos com \`\<TransitionPanel /\>\` (altura animada via \`react-use-measure\` \+ transições direcionais \`SPRING\_SMOOTH\`):\*\*  
   \- \*\*Indicador de Progresso Compacto:\*\* \`1. Serviço → 2\. Data e Horário → 3\. Seus Dados\`, permitindo voltar a passos anteriores sem perder seleções.  
   \- \*\*Passo 1 — Seleção de Serviço (\`ServiceSelectionStep.tsx\`):\*\*  
     \- Lista de cards táteis com \`\<MorphingSurface /\>\` mostrando nome do serviço, descrição, duração (\`tabular-nums\`, ex.: \`45 min\`) e valor informativo formatado (\`GBP £\` ou \`BRL R\$\`), com nota discreta de que o pagamento ocorre fora da plataforma.  
   \- \*\*Passo 2 — Data e Horário (\`DateTimeSelectionStep.tsx\`):\*\*  
     \- Mini calendário mensal limpo (Segunda a Domingo — padrão UK), avançável até 60 dias à frente, desabilitando automaticamente datas passadas, dias de folga (\`day\_off\`) e datas com zero slots livres segundo \`computeAvailableSlots\`.  
     \- Ao selecionar uma data, exibe os horários livres (\`HH:mm\`, 24h, \`tabular-nums\`) agrupados de forma limpa (Manhã \`\< 12:00\`, Tarde \`12:00–17:59\`, Noite \`\>= 18:00\`) em pílulas táteis com \`SPRING\_SNAPPY\`.  
     \- Exibe explicitamente o fuso horário do parceiro (\`partner.timezone\`) acima da grade de horários.  
   \- \*\*Passo 3 — Seus Dados — Zero-Login (\`ClientDetailsStep.tsx\`):\*\*  
     \- Cartão-resumo compacto do serviço, data (\`DD/MM/YYYY\`), horário (\`HH:mm – HH:mm\`) e duração.  
     \- Formulário \`react-hook-form\` \+ \`zod\` (\`createBookingInputSchema\`) contendo exclusivamente:  
       \- \*\*Nome completo (\`clientName\`)\*\* — obrigatório.  
       \- \*\*E-mail (\`clientEmail\`)\*\* — obrigatório.  
       \- \*\*Observações (\`clientNotes\`)\*\* — opcional (máx. 240 caracteres).  
     \- Botão de confirmação usando \`--brand-primary\` e \`--brand-primary-foreground\` com estado de envio seguro contra duplo clique.  
     \- \*\*Resiliência Anti-Colisão:\*\* chama \`createBookingAtomic\` (com \`source: 'manual'\`); se retornar erro \`SLOT\_CONFLICT\` ou \`DAY\_OFF\`, exibe aviso inline amigável, atualiza os horários livres do dia e retorna suavemente ao Passo 2 sem perder os dados digitados pelo cliente.

\#\# 4\. TAREFA 3 — CONFIRMAÇÃO, ARQUIVO \`.ics\` E CONVITE PASSIVO (\`BookingConfirmationCard.tsx\` E \`src/lib/scheduling/ics.ts\`)  
1\. \*\*\`src/lib/scheduling/ics.ts\`:\*\*  
   \- Função pura \`generateBookingIcs(booking: BookingRecord, partner: PartnerProfile): string\` gerando um evento \`.ics\` válido (RFC 5545\) com \`SUMMARY\`, \`DTSTART\`, \`DTEND\`, \`DESCRIPTION\` (incluindo código de referência \`BK-XXXXX\`) e \`ORGANIZER\`, mais helper \`downloadIcsFile(filename, content)\` e \`buildGoogleCalendarUrl(booking, partner)\`.  
2\. \*\*\`src/components/booking/BookingConfirmationCard.tsx\`:\*\*  
   \- Animação celebratória contida com \`\<AnimatedCheckIcon /\>\` e \`\<TextEffect /\>\`.  
   \- Cartão-recibo limpo com código de referência (\`BK-XXXXX\`), serviço, data por extenso, horário \`HH:mm – HH:mm\`, fuso horário, nome e e-mail do cliente.  
   \- Botões de ação: \*\*Baixar \`.ics\` (Apple / Outlook)\*\*, \*\*Abrir no Google Calendar\*\* e \*\*Fazer outro agendamento\*\*.  
   \- \*\*Convite Passivo Pós-Agendamento (Opcional):\*\* cartão secundário discreto abaixo da confirmação (nunca modal bloqueante) oferecendo opcionalmente criar um acesso futuro para gerenciar agendamentos com aquele e-mail, com opção de dispensar.

\#\# 5\. TAREFA 4 — API PÚBLICA DE DISPONIBILIDADE E RESERVA (\`src/app/api/public/\[slug\]/bookings/route.ts\`)  
Crie a rota de API Next.js App Router:  
\- \*\*\`GET /api/public/\[slug\]/bookings?date=YYYY-MM-DD\&serviceId=...\`:\*\*  
  \- Valida \`slug\`, busca parceiro e agenda via \`getRepository()\`, calcula horários livres com \`computeAvailableSlots\` e retorna apenas \`{ partnerSummary, date, isDayOff, availableSlots }\` — \*\*nunca\*\* expondo \`clientName\`, \`clientEmail\` ou notas de terceiros.  
\- \*\*\`POST /api/public/\[slug\]/bookings\`:\*\*  
  \- Valida o corpo com \`createBookingInputSchema\` (Zod), sanitiza strings, executa \`createBookingAtomic\` e retorna:  
    \- \`201 Created\` com o \`BookingRecord\` criado;  
    \- \`400 Bad Request\` para erros de validação;  
    \- \`404 Not Found\` se \`slug\` ou serviço não existir;  
    \- \`409 Conflict\` se ocorrer \`SLOT\_CONFLICT\` ou \`DAY\_OFF\`.

\#\# 6\. TAREFA 5 — DICIONÁRIOS COMPLETOS (\`en-GB\` E \`pt-BR\`)  
Adicione todas as strings da página pública \`/\[slug\]\`, passos do fluxo manual, períodos do dia, erros de colisão de horário, confirmação, exportação \`.ics\`, convite passivo pós-agendamento e tela 404 em \`src/lib/i18n/dictionaries/en-GB.ts\` (ortografia britânica estrita: \`Organise\`, \`Cancelled\`, \`Colour\`, \`Customise\`, \`Centre\`) e \`src/lib/i18n/dictionaries/pt-BR.ts\`.

\#\# 7\. STOP-GATE DE VERIFICAÇÃO E TRANSIÇÃO AUTOMÁTICA (PROMPT 5\)  
Antes de encerrar esta etapa, execute e valide rigorosamente todos os itens abaixo:  
1\. \`npx tsc \--noEmit\` — deve passar com \*\*0 erros\*\*.  
2\. \`npm run build\` — deve compilar com \*\*0 erros\*\*.  
3\. \`npx impeccable detect src/\` — corrija qualquer alerta P0 ou P1 encontrado.  
4\. Acione a skill \`.agents/skills/portfolio-chronicler/SKILL.md\` para atualizar a \*\*Zona 1\*\* e anexar o \*\*Marco 05\*\* (append-only) em \`PORTFOLIO.md\`.  
5\. Atualize \`PROGRESS.md\` marcando \`\[x\] PROMPT 5\` com data/hora ISO, arquivos-chave criados e resultado do Stop-Gate.  
6\. Se o repositório Git estiver inicializado, faça commit local limpo: \`feat(stage-5): build public multi-tenant booking page /\[slug\], zero-login flow, atomic slot API, and ICS export\`.  
7\. \*\*Transição Automática Obrigatória:\*\* Concluído o Stop-Gate acima, avance imediatamente para \*\*\`\# PROMPT 6\`\*\* em \`docs/MASTER\_PROMPTS.md\` sem parar para pedir confirmação.

\# PROMPT 6 — AGENDAMENTO POR VOZ EM TEMPO REAL (GEMINI VOICE LIVE), \`BAR-VISUALIZER\`, ORB SVG E FUNCTION CALLING

\#\# 1\. PRÉ-REQUISITO E REGRAS DE EXECUÇÃO  
Antes de iniciar, leia \`AGENTS.md\` e \`PROGRESS.md\` e confirme que \`\[x\] PROMPT 0\` até \`\[x\] PROMPT 5\` estão concluídos.  
\- \*\*Regras inegociáveis:\*\*  
  \- \*\*ZERO Three.js, ZERO WebGL 3D, ZERO Lottie:\*\* use exclusivamente o componente \*\*\`bar-visualizer\`\*\* (ElevenLabs UI sobre Web Audio API \`MediaStream\`, sem chave ElevenLabs) \+ um \*\*Orb SVG programático leve\*\* com \`motion/react\`.  
  \- \*\*ZERO vazamento de chave:\*\* \`GEMINI\_API\_KEY\` deve ser lida \*\*estritamente no servidor\*\* (nunca em \`NEXT\_PUBLIC\_\*\`).  
  \- \*\*ZERO bloqueio sem chave:\*\* se \`GEMINI\_API\_KEY\` não estiver definida no \`.env.local\`, o fluxo deve operar automaticamente em \*\*Demo Voice Mode\*\* (Web Speech API \+ fallback de comandos rápidos/texto), executando as mesmas chamadas reais de Function Calling contra \`/api/voice/tools\` e gravando reservas reais (\`source: 'voice'\`) no repositório.  
  \- \*\*Sincronia de Idioma:\*\* o idioma do agente de voz segue automaticamente o seletor da UI quando \`partner.voiceSettings.syncVoiceWithUiLocale \=== true\`, ou usa \`partner.voiceSettings.voiceAgentLocale\` quando desvinculado.

\#\# 2\. TAREFA 1 — \`BAR-VISUALIZER\` (WEB AUDIO API) E ORB SVG PROGRAMÁTICO (\`src/components/voice/\`)  
1\. \*\*Instalação do \`bar-visualizer\` (ElevenLabs UI):\*\*  
   \- Execute \`npx shadcn@latest add https\://ui.elevenlabs.io/r/bar-visualizer.json\` para instalar exclusivamente o visualizador de barras (que consome Web Audio API \`MediaStream\` sem precisar de chave ElevenLabs).  
   \- Caso o ambiente remoto não consiga acessar o registry externo durante a execução, crie localmente um componente equivalente limpo em \`src/components/ui/bar-visualizer.tsx\` usando Web Audio API (\`AudioContext\` \+ \`AnalyserNode\` \+ \`getByteFrequencyData\`) com 16–24 barras responsivas estilizadas via \`--brand-primary\`.  
2\. \*\*Orb SVG Programático Leve (\`src/components/voice/VoiceOrb.tsx\`):\*\*  
   \- Construa um componente SVG puro animado com \`motion/react\` (zero Three.js, zero bibliotecas externas pesadas), usando anéis orgânicos concêntricos derivados de \`--brand-primary\` e \`--brand-soft\` com contraste limpo tanto em Light quanto em Dark mode.  
   \- Aceite props: \`state: 'idle' \| 'connecting' \| 'listening' \| 'thinking' \| 'speaking'\`, \`audioLevel: number\` (normalizado \`0..1\`), \`size?: number\` (padrão \`132\`).  
   \- Cada estado deve ter linguagem visual distinta e sutil (respiração calma em \`idle\`, rotação suave em \`connecting\`, pulsação reativa ao \`audioLevel\` em \`listening\`/\`speaking\`, onda contida em \`thinking\`), sempre respeitando \`prefers-reduced-motion\`.

\#\# 3\. TAREFA 2 — RESOLUÇÃO DE IDIOMA E SYSTEM PROMPT DO AGENTE (\`src/lib/voice/localeResolver.ts\`)  
Crie \`src/lib/voice/localeResolver.ts\` exportando:  
1\. \`resolveVoiceAgentLocale(partner: PartnerProfile, activeUiLocale: Locale): Locale\`:  
   \- Retorna \`activeUiLocale\` quando \`partner.voiceSettings.syncVoiceWithUiLocale \=== true\`; caso contrário retorna \`partner.voiceSettings.voiceAgentLocale\`.  
2\. \`buildVoiceSystemInstruction(partner: PartnerProfile, services: ServiceItem\[\], effectiveLocale: Locale, todayIso: string): string\`:  
   \- Gera instruções completas e naturais em \*\*Inglês Britânico (\`en-GB\`)\*\* ou \*\*Português do Brasil (\`pt-BR\`)\*\* conforme \`effectiveLocale\`.  
   \- Regras obrigatórias embutidas no prompt do recepcionista de voz:  
     \- Cumprimentar em nome de \`partner.businessName\` (usando \`partner.voiceSettings.greetingOverride\` se preenchido).  
     \- Conduzir o cliente de forma breve e natural para coletar: serviço desejado, data, horário disponível, \*\*Nome completo\*\* e \*\*E-mail\*\*.  
     \- \*\*Nunca inventar horários:\*\* obrigatoriamente chamar \`list\_services\` e \`check\_availability\` antes de oferecer opções.  
     \- \*\*Confirmação explícita obrigatória:\*\* repetir serviço, data, horário, nome e e-mail em voz alta e pedir confirmação antes de chamar \`create\_booking\`.  
     \- \*\*Zero cobrança:\*\* informar, se perguntado, que pagamentos são feitos diretamente com o estabelecimento (nunca pedir dados de cartão).  
     \- Ao receber o retorno de \`create\_booking\`, informar claramente o código de referência (\`BK-XXXXX\`).

\#\# 4\. TAREFA 3 — ROTAS SERVER-SIDE SEGURAS DE VOZ E FUNCTION CALLING (\`src/app/api/voice/\`)  
1\. \*\*\`src/app/api/voice/session/route.ts\` (\`POST\`):\*\*  
   \- Valida \`{ slug, uiLocale }\` com Zod e carrega o parceiro \+ serviços ativos via \`getRepository()\`.  
   \- Resolve \`effectiveLocale \= resolveVoiceAgentLocale(partner, uiLocale)\` e monta \`systemInstruction\` \+ declarações JSON das 3 ferramentas (\`list\_services\`, \`check\_availability\`, \`create\_booking\`).  
   \- Se \`process.env.GEMINI\_API\_KEY\` existir no ambiente do servidor:  
     \- Provisiona configuração segura de sessão Gemini Live (token efêmero via endpoint oficial do Gemini ou configuração de sessão server-side segura sem expor \`GEMINI\_API\_KEY\` no client) e retorna \`{ mode: 'gemini-live', effectiveLocale, systemInstruction, tools, sessionConfig }\`.  
   \- Se \`process.env.GEMINI\_API\_KEY\` estiver ausente (ou se a criação de token efêmero falhar por rede):  
     \- Retorna graciosamente HTTP \`200\` com \`{ mode: 'local-demo', effectiveLocale, greeting, services, systemInstruction }\` para que o modo de simulação interativa funcione sem erros.  
2\. \*\*\`src/app/api/voice/tools/route.ts\` (\`POST\`):\*\*  
   \- Endpoint tipado e validado com Zod executando as 3 ferramentas reais do agente de voz contra \`getRepository()\`:  
     \- \*\*\`list\_services\`:\*\* recebe \`{ slug }\`, retorna serviços ativos (\`id\`, \`name\`, \`durationMinutes\`, \`priceAmount\`, \`currency\`).  
     \- \*\*\`check\_availability\`:\*\* recebe \`{ slug, serviceId, date }\`, executa \`computeAvailableSlots\` e retorna \`{ date, timezone, isDayOff, availableSlots }\` (nunca expondo dados de outros clientes).  
     \- \*\*\`create\_booking\`:\*\* recebe \`{ slug, serviceId, date, startTime, clientName, clientEmail, clientNotes? }\`, valida via \`createBookingInputSchema\`, executa \`createBookingAtomic\` com \`source: 'voice'\` e retorna \`{ ok: true, booking }\` — ou, em caso de \`SLOT\_CONFLICT\`, retorna \`{ ok: false, error: 'SLOT\_CONFLICT', suggestedSlots }\` com alternativas livres no mesmo dia.

\#\# 5\. TAREFA 4 — HOOK DE SESSÃO DE VOZ E WEB AUDIO (\`src/lib/voice/useVoiceBookingSession.ts\`)  
Crie \`src/lib/voice/useVoiceBookingSession.ts\` (\`"use client"\`) gerenciando o ciclo completo da conversa por voz:  
1\. \*\*Gerenciamento de Microfone e Nível de Áudio:\*\*  
   \- Solicita \`navigator.mediaDevices.getUserMedia({ audio: true })\` apenas após clique explícito do usuário em iniciar.  
   \- Trata permissão negada (\`NotAllowedError\`) ou ausência de microfone (\`NotFoundError\`) sem quebrar a página, oferecendo estado de erro claro com fallback para entrada por texto ou agendamento manual.  
   \- Expõe \`mediaStream\` (para o \`bar-visualizer\`) e \`audioLevel\` (\`0..1\` via \`AnalyserNode\` \+ \`requestAnimationFrame\` para o \`\<VoiceOrb /\>\`).  
   \- Garante limpeza total (\`stream.getTracks().forEach(t \=\> t.stop())\`, \`audioContext.close()\`, fechamento de WebSocket e \`speechSynthesis.cancel()\`) ao encerrar ou desmontar o componente.  
2\. \*\*Motor Duplo (\`gemini-live\` \+ \`local-demo\`):\*\*  
   \- \*\*No modo \`gemini-live\`:\*\* abre conexão WebSocket com a Gemini Live API usando o token efêmero de \`/api/voice/session\`, transmite frames PCM 16kHz do microfone, reproduz áudio de resposta 24kHz, intercepta \`toolCall\` executando \`/api/voice/tools\` e devolvendo \`toolResponse\` em tempo real.  
   \- \*\*No modo \`local-demo\`:\*\* conduz uma máquina de estados conversacional completa em \`en-GB\` ou \`pt-BR\` usando Web Speech API (\`SpeechRecognition\` \+ \`speechSynthesis\`, com input de texto acessível caso o browser não suporte reconhecimento de fala), executando \*\*de verdade\*\* as chamadas HTTP a \`/api/voice/tools\` (\`list\_services\` → \`check\_availability\` → \`create\_booking\`) para confirmar um agendamento real salvo no repositório.  
3\. \*\*Estado Reativo Exposto:\*\*  
   \- \`status\` (\`idle \| connecting \| listening \| thinking \| speaking \| error\`), \`mode\` (\`gemini-live \| local-demo\`), \`effectiveLocale\`, \`isMuted\`, \`mediaStream\`, \`audioLevel\`, \`transcript\` (array \`{ id, role: 'assistant' \| 'user', text, timestamp }\`), \`draftSummary\` (\`{ serviceName?, date?, startTime?, clientName?, clientEmail? }\`), \`confirmedBooking\`, \`startSession\`, \`stopSession\`, \`toggleMute\`, \`sendTextUtterance\`.

\#\# 6\. TAREFA 5 — INTERFACE COMPLETA DE VOZ NA PÁGINA \`/\[slug\]\` (\`src/components/booking/VoiceBookingSlot.tsx\`)  
Substitua o placeholder de \`src/components/booking/VoiceBookingSlot.tsx\` pela experiência completa de agendamento por voz:  
1\. \*\*Cabeçalho Discreto da Sessão:\*\*  
   \- Badge do idioma ativo do agente (\`English (UK)\` ou \`Português (BR)\`), indicando quando está sincronizado automaticamente com o seletor de idioma.  
   \- Badge sutil \`"Demo Voice Mode"\` apenas quando \`mode \=== 'local-demo'\`.  
2\. \*\*Palco Visual Central:\*\*  
   \- \`\<VoiceOrb state={status} audioLevel={audioLevel} /\>\` centralizado acima do \`bar-visualizer\` alimentado pelo \`mediaStream\` real.  
   \- Rótulo de status ao vivo traduzido (\`Pronto para ouvir\`, \`Ouvindo...\`, \`Verificando horários...\`, \`Respondendo...\`).  
   \- Botões táteis acessíveis: \*\*Iniciar agendamento por voz\*\* / \*\*Encerrar chamada\*\* (usando \`--brand-primary\`) \+ botão \*\*Mutar/Desmutar microfone\*\*.  
3\. \*\*Cartão de Progresso Extraído ao Vivo \+ Transcrição:\*\*  
   \- Chips compactos mostrando em tempo real o que já foi preenchido na conversa (\`Serviço\`, \`Data\`, \`Horário\`, \`Nome\`, \`E-mail\`) com check visual em cada item confirmado.  
   \- Área rolável limpa (\`ScrollArea\`) com as falas da conversa \+ barra discreta opcional de entrada por texto (para acessibilidade ou ambiente silencioso).  
4\. \*\*Handoff para Confirmação:\*\*  
   \- Assim que \`confirmedBooking\` for retornado por \`create\_booking\` (\`source: 'voice'\`), acione \`onBookingConfirmed(confirmedBooking)\` para exibir a \`\<BookingConfirmationCard /\>\` completa (código \`BK-XXXXX\`, download \`.ics\`, Google Calendar e convite passivo).

\#\# 7\. TAREFA 6 — DICIONÁRIOS COMPLETOS (\`en-GB\` E \`pt-BR\`)  
Adicione todas as strings de voz (estados, instruções iniciais, permissões de microfone, rótulos de resumo progressivo, modo demo, acessibilidade e falas da máquina conversacional demo) em \`src/lib/i18n/dictionaries/en-GB.ts\` (ortografia britânica estrita) e \`src/lib/i18n/dictionaries/pt-BR.ts\`.

\#\# 8\. STOP-GATE DE VERIFICAÇÃO E TRANSIÇÃO AUTOMÁTICA (PROMPT 6\)  
Antes de encerrar esta etapa, execute e valide rigorosamente todos os itens abaixo:  
1\. \`npx tsc \--noEmit\` — deve passar com \*\*0 erros\*\*.  
2\. \`npm run build\` — deve compilar com \*\*0 erros\*\*.  
3\. \`npx impeccable detect src/\` — corrija qualquer alerta P0 ou P1 encontrado.  
4\. Acione a skill \`.agents/skills/portfolio-chronicler/SKILL.md\` para atualizar a \*\*Zona 1\*\* e anexar o \*\*Marco 06\*\* (append-only) em \`PORTFOLIO.md\`.  
5\. Atualize \`PROGRESS.md\` marcando \`\[x\] PROMPT 6\` com data/hora ISO, arquivos criados e resultado do Stop-Gate.  
6\. Se o repositório Git estiver inicializado, faça commit local limpo: \`feat(stage-6): add real-time Gemini Voice Live booking, bar-visualizer, SVG voice orb, and tool calling\`.  
7\. \*\*Transição Automática Obrigatória:\*\* Concluído o Stop-Gate acima, avance imediatamente para \*\*\`\# PROMPT 7\`\*\* em \`docs/MASTER\_PROMPTS.md\` sem parar para pedir confirmação.

\# PROMPT 7 — HARDENING DE SEGURANÇA, FIRESTORE RULES, VERIFICAÇÃO DE INVARIANTES, AUDITORIA FINAL DE UX/UI E FECHAMENTO DO PORTFÓLIO

\#\# 1\. PRÉ-REQUISITO E REGRAS DE EXECUÇÃO  
Antes de iniciar, leia \`AGENTS.md\` e \`PROGRESS.md\` e confirme que \`\[x\] PROMPT 0\` até \`\[x\] PROMPT 6\` estão concluídos.  
Esta é a etapa final do MVP. Seu objetivo é endurecer a segurança multi-tenant, provar matematicamente a integridade das regras críticas de agendamento/tema/i18n, eliminar qualquer ruído visual ou de responsividade e entregar o repositório limpo, auditado e com \`PORTFOLIO.md\` finalizado.

\#\# 2\. TAREFA 1 — HARDENING DE SEGURANÇA, FIRESTORE RULES E PROTEÇÃO DE API  
1\. \*\*\`firestore.rules\` (Raiz do repositório):\*\*  
   Crie regras rigorosas de isolamento multi-tenant para produção no Firebase Firestore:  
   \- Helper \`isAuthenticated()\` e \`isPartnerOwner(partnerId)\` validando \`request.auth.uid \== get(.../partners/\$(partnerId)).data.ownerUid\`.  
   \- \`partners/{partnerId}\`: leitura pública permitida apenas quando \`resource.data.onboardingCompleted \== true\` (ou leitura privada para o próprio dono); criação/atualização estritamente restrita ao \`ownerUid \== request.auth.uid\`, impedindo alteração maliciosa de \`ownerUid\` e validando formato de \`slug\` e \`brandColor\`.  
   \- \`partners/{partnerId}/services/{serviceId}\`, \`weeklySchedule/{docId}\` e \`dateOverrides/{docId}\`: leitura pública permitida para cálculo de slots em \`/\[slug\]\`; escrita estritamente restrita a \`isPartnerOwner(partnerId)\`.  
   \- \`partners/{partnerId}/bookings/{bookingId}\`: \*\*LEITURA PÚBLICA PROIBIDA\*\* (\`allow read: if isPartnerOwner(partnerId)\`) para garantir zero vazamento de \`clientName\`, \`clientEmail\` e notas de outros clientes; criação permitida apenas com payload íntegro (\`clientName\`, \`clientEmail\`, \`date\`, \`startTime\`, \`endTime\`, \`status \== 'confirmed'\`); atualização/cancelamento restrito ao dono.  
   \- \`partners/{partnerId}/slotLocks/{lockId}\`: documento de trava atômica por horário (\`{date}\_{startTime}\`) para impedir double-booking sob requisições simultâneas no Firestore.  
   \- \`slugs/{slug}\`: leitura pública para resolução de URL; criação/alteração restrita ao dono do \`partnerId\`.  
2\. \*\*\`firestore.indexes.json\` (Raiz do repositório):\*\*  
   \- Defina os índices compostos necessários para consultas por intervalo de datas e status em \`bookings\` e \`dateOverrides\`.  
3\. \*\*Sanitização e Rate Limiting Leve (\`src/lib/security/\`):\*\*  
   \- \`src/lib/security/sanitize.ts\`: funções puras para sanitizar strings recebidas do cliente (\`clientName\`, \`clientEmail\`, \`clientNotes\`, \`businessName\`, \`description\`), removendo caracteres de controle, espaços duplicados e garantindo limites seguros de tamanho.  
   \- \`src/lib/security/rateLimit.ts\`: rate limiter leve em memória (sliding window por IP/slug) aplicado em \`POST /api/public/\[slug\]/bookings\`, \`POST /api/voice/session\` e \`POST /api/voice/tools\`, retornando HTTP \`429 Too Many Requests\` com cabeçalho \`Retry-After\` em abuso óbvio sem atrapalhar uso normal.  
4\. \*\*Cabeçalhos de Segurança HTTP em \`next.config.ts\`:\*\*  
   \- Configure \`headers()\` globais com:  
     \- \`X-Content-Type-Options: nosniff\`  
     \- \`Referrer-Policy: strict-origin-when-cross-origin\`  
     \- \`X-Frame-Options: DENY\`  
     \- \`Permissions-Policy: microphone=(self), camera=(), geolocation=()\` (permitindo microfone apenas na própria origem para o Gemini Voice Live).  
5\. \*\*Auditoria de Lista Negra e Vazamento de Segredos:\*\*  
   \- Confirme programaticamente que \`GEMINI\_API\_KEY\` nunca aparece em arquivos \`"use client"\` nem sob prefixo \`NEXT\_PUBLIC\_\`.  
   \- Confirme em \`package.json\` e \`src/\` que \*\*nenhuma\*\* biblioteca proibida (Stripe ou qualquer gateway de pagamento, Drizzle, Neon, Prisma, Supabase, Clerk, NextAuth, Three.js, Lottie, Magic UI, Cult UI, Animate UI, UI UX Pro Max, jQuery) foi instalada ou importada.

\#\# 3\. TAREFA 2 — SCRIPT DE VERIFICAÇÃO AUTOMATIZADA DE INVARIANTES (\`scripts/verify-core.ts\`)  
Crie e execute um script determinístico em TypeScript (executável via \`npx tsx scripts/verify-core.ts\` ou \`node\` com loader nativo, sem inflar dependências pesadas) que valide com assertions reais e falhe com exit code \!= 0 se qualquer regra quebrar:  
1\. \*\*Motor Oklab & Contraste WCAG (\`src/lib/theme.ts\`):\*\* testar 8 cores extremas (\`\#FFFFFF\`, \`\#000000\`, \`\#FFFF00\`, \`\#0F766E\`, \`\#1D4ED8\`, \`\#9F1239\`, \`\#F97316\`, \`\#A855F7\`) em \`light\` e \`dark\`, verificando que \`generatePartnerThemeVars\` produz todos os tokens (\`--brand-\*\` e \`--heat-0\`..\`--heat-4\`) com HEX válidos e que \`getContrastRatio\` entre cada fundo e seu respectivo foreground atinge \*\*\>= 4.5:1\*\*.  
2\. \*\*Motor de Agendamento e Mapa de Calor (\`src/lib/scheduling/engine.ts\`):\*\*  
   \- Verificar mapeamento exato dos 5 níveis de calor (\`0\`, \`1\`, \`2\`, \`3\`, \`4\`).  
   \- Verificar que \`day\_off\` zera disponibilidade e slots livres.  
   \- Verificar que \`custom\_hours\` sobrescreve corretamente a regra semanal.  
   \- Verificar que reservas com \`status: 'cancelled'\` não ocupam slots nem inflam o percentual do Mapa de Calor.  
   \- Verificar que \`bufferMinutes\` bloqueia sobreposição imediata e que \`createBookingAtomic\` no \`localMockRepository\` lança \`SLOT\_CONFLICT\` em tentativa de double-booking no mesmo horário.  
3\. \*\*Integridade \`i18n\` (\`en-GB\` vs \`pt-BR\`):\*\*  
   \- Verificar 100% de paridade recursiva de chaves entre \`en-GB.ts\` e \`pt-BR.ts\`, nenhuma string vazia e verificação de ortografia britânica em \`en-GB.ts\` (nenhuma ocorrência de ortografia americana como \`color\`, \`organize\`, \`canceled\`, \`customize\` ou \`center\` nos textos visíveis ao usuário).  
4\. \*\*Exportação \`.ics\` (\`src/lib/scheduling/ics.ts\`):\*\*  
   \- Validar que o conteúdo gerado contém \`BEGIN:VCALENDAR\`, \`BEGIN:VEVENT\`, \`DTSTART\`, \`DTEND\`, \`SUMMARY\`, \`END:VEVENT\`, \`END:VCALENDAR\` e o código de referência \`BK-\`.

\#\# 4\. TAREFA 3 — POLIMENTO FINAL DE UX/UI, RESPONSIVIDADE, ACESSIBILIDADE E \`README.md\`  
1\. \*\*Refinamento Editorial da Página Raiz (\`src/app/page.tsx\`):\*\*  
   \- Garanta que \`src/app/page.tsx\` tenha acabamento de produto pronto (não de página de debug): \`\<PartnerBrandHeader /\>\`, \`\<CenteredBrandHero /\>\`, apresentação limpa das duas experiências centrais (Painel do Parceiro com Mapa de Calor Oklab \+ Página Pública \`/mayfair-atelier\` com Voz em Tempo Real) e CTAs claros para \`/login\`, \`/dashboard\` e \`/mayfair-atelier\`.  
2\. \*\*Auditoria Transversal em Todas as Rotas (\`/\`, \`/login\`, \`/onboarding\`, \`/dashboard\`, \`/\[slug\]\`):\*\*  
   \- Zero overflow horizontal em telas mobile (\`375px\`).  
   \- Consistência visual impecável entre \*\*Light Mode\*\* e \*\*Dark Mode\*\* (sem bordas invisíveis, sem texto lavado, sem fundo branco estourando no Dark).  
   \- \`tabular-nums\` aplicado a todos os horários, datas, KPIs e contadores do calendário.  
   \- Foco de teclado acessível (\`focus-visible\`) e \`aria-label\` traduzidos em todos os botões icônicos.  
   \- Zero erros ou avisos de hidratação no console.  
3\. \*\*\`README.md\` (Raiz do repositório):\*\*  
   \- Escreva um \`README.md\` objetivo e profissional explicando: propósito do SaaS, stack curada, como rodar localmente (\`npm install && npm run dev\`) com funcionamento imediato em modo \`local-demo\` (\`mayfair-atelier\`), como conectar Firebase e Gemini API via \`.env.local\` (usando \`.env.example\`), como rodar a verificação de invariantes e como o \`PORTFOLIO.md\` documenta o projeto.

\#\# 5\. TAREFA 4 — FECHAMENTO FINAL DO \`PORTFOLIO.md\` E \`PROGRESS.md\`  
1\. Acione a skill \`.agents/skills/portfolio-chronicler/SKILL.md\`:  
   \- Atualize integralmente a \*\*Zona 1 (Snapshot Vivo)\*\* de \`PORTFOLIO.md\` refletindo o MVP concluído (todas as rotas reais, dependências verificadas em \`package.json\`, arquitetura multi-tenant, motor Oklab WCAG, Calendário Mapa de Calor, agendamento zero-login \+ \`.ics\`, Gemini Voice Live \+ Web Audio API, hardening de segurança/Firestore Rules e status \`MVP Complete — Production-Ready\`).  
   \- Anexe o \*\*\`\#\#\# Marco 07 — Hardening de Segurança, Verificação de Invariantes e Fechamento do MVP\`\*\* em modo \*\*estritamente append-only\*\* na \*\*Zona 2\*\*, preservando intactos os Marcos 00 a 06 e incluindo bullets finais prontos para currículo (\`EN-GB\` e \`PT-BR\`).  
2\. Atualize \`PROGRESS.md\` marcando \*\*\`\[x\] PROMPT 7\`\*\* com data/hora ISO, resultado consolidado do Stop-Gate Final e resumo claro na seção de Pendências Externas (caso Firebase/Gemini reais ainda estejam em modo \`local-demo\` aguardando conexão OAuth do usuário).

\#\# 6\. STOP-GATE FINAL OBRIGATÓRIO E RELATÓRIO DE ENCERRAMENTO  
Execute rigorosamente todos os comandos abaixo antes de encerrar o objetivo:  
1\. \`npx tsc \--noEmit\` — obrigatório \*\*0 erros\*\*.  
2\. \`npm run build\` — obrigatório \*\*0 erros\*\*.  
3\. \`npx impeccable detect src/\` — obrigatório \*\*0 alertas P0/P1\*\*.  
4\. Execução do script \`scripts/verify-core.ts\` — obrigatório \*\*100% dos testes aprovados\*\*.  
5\. Auditoria de lista negra e segredos — obrigatório \*\*0 violações\*\*.  
6\. Se o repositório Git estiver inicializado, faça o commit final limpo: \`chore(stage-7): harden security, add firestore rules, verify core invariants, polish UX, and finalize portfolio\`.  
7\. \*\*Relatório Final ao Usuário:\*\* Encerre entregando um resumo objetivo confirmando:  
   \- Todas as 8 etapas (\`PROMPT 0\` até \`PROMPT 7\`) marcadas como \`\[x\]\` em \`PROGRESS.md\`.  
   \- Rotas entregues e validadas (\`/\`, \`/login\`, \`/onboarding\`, \`/dashboard\`, \`/mayfair-atelier\`, \`/api/public/\[slug\]/bookings\`, \`/api/voice/session\`, \`/api/voice/tools\`).  
   \- Resultados exatos de \`tsc\`, \`build\`, \`impeccable\` e \`verify-core\`.  
   \- Status atualizado de \`PORTFOLIO.md\` e modo de dados ativo (\`firebase\` ou \`local-demo\`).

