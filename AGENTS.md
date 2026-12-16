# ForgeLex: regras do projeto (fonte canônica)

Este arquivo reúne as regras gerais para Codex e Claude Code. `CLAUDE.md` importa estas regras.
Os módulos sensíveis têm regras locais no índice abaixo. Plano: [`docs/PLANO.md`](docs/PLANO.md). Progresso entre sessões em [`docs/PROGRESSO.md`](docs/PROGRESSO.md).

## Produto

Peças jurídicas e pesquisa de jurisprudência do STJ com fonte e verificação. O usuário conversa na Mesa (`apps/web`) ou
conecta a própria IA (ChatGPT, Claude) ao ForgeLex por MCP. Cobrança pré-paga por uso. Produção no GCP (Cloud Run),
banco PostgreSQL e autenticação Supabase.

## TRAVA DE PRODUTO: simplicidade e fluxo agêntico (inegociável)

Decisão expressa de Boni em 19/11/2026. É obrigatória, inquestionável e não admite exceção, nem por risco ao código,
nem por recomendação de IA, nem por herança do projeto.

- **A Mesa agêntica é a única superfície do produto.** Documentos, fatos, provas, peças e exclusão ficam na conversa.
  Casos e vínculos existentes são internos, conforme a regra do mínimo abaixo. O acesso da IA continua sujeito
  a autorização. Não criar, manter nem reintroduzir telas paralelas, painéis de gestão, rotas "de dados" ou
  ferramentas que o usuário tenha de operar à parte.
- **Agentes trabalham nos bastidores.** O usuário descreve o que quer; o ForgeLex organiza. Fatos, provas, análises e
  cadastros não viram formulários nem botões para o usuário preencher.
- **Visual limpo, poucos botões.** Cada novo botão, menu, aba ou tela precisa se justificar contra "o agente pode fazer
  isso pela conversa?". Se pode, não se cria o controle.
- **Segurança e privacidade ficam, sem virar tela.** Confirmação de exclusão definitiva e autorização de acesso da IA
  continuam existindo, dentro da Mesa e de forma mínima.
- **Conflito com este bloco:** vale o bloco. Antes de qualquer trabalho que adicione superfície ou controle, confira-o;
  na dúvida, simplifique. Não perguntar a Boni se pode manter uma tela antiga: removê-la é o padrão.
- Esta trava só é alterada por nova decisão expressa de Boni.

### Regra do mínimo (decisão expressa de Boni em 26/11/2026, regra de projeto)

"O mínimo do mínimo. Apenas o que for obrigatório, mais nada."

- **O produto é uma conversa**, como Claude, ChatGPT ou Gemini: uma caixa de pedido, um clipe para anexar, as
  conversas anteriores ao lado e a peça aberta ao lado quando houver peça. O usuário anexa e pede; a resposta vem na
  conversa.
- **Não existem** casos, vínculo a caso, gerenciador de casos, painel de acesso da IA, documentos do caso, seletor de
  modo ou de ação, chips de matéria, perguntas guiadas em etapas, abas de estrutura ou conferência, nem telas de visão
  geral, jurisprudência, andamento, rascunhos ou revisão. Pesquisa, consulta processual e análise são pedidos na
  conversa. Cada conversa é o próprio "caso".
- **Fora da conversa, só o obrigatório por lei ou pagamento:** conta (saldo, recarga, segurança, encerramento) e a
  conexão da IA do usuário por MCP. Textos legais continuam publicados.
- **Proibido realocar.** Esconder um formulário ou ferramenta antiga dentro da Mesa não é remover. Na dúvida, remover.
- **Proibido propor mecanismo.** Diante de um problema, propor primeiro a opção que tira algo, numa frase.

## Regras invioláveis

1. **Módulo de agentes jurídicos comerciais (`packages/analise-juridica`, tools `analise_*`) é independente do produto
   atual.** Não importa nem reutiliza `research_*`, `case_*`, `draft_*`, `workflow_*`, a base jurisprudencial atual ou
   a lógica do produto (`legal-tools`, `legal-data`, `source-*`, `mcp-server`). Compartilha só infraestrutura: site,
   hospedagem, domínio, GCP, billing (`LedgerService`) e autenticação. Testes de fronteira:
   `packages/analise-juridica/src/independencia.test.ts` e `tests/fronteira-analise-juridica.test.ts`.
2. **Um único plano**: `docs/PLANO.md`. Não criar plano, checklist ou registro paralelo.
3. **Etapas cuidadosas.** Nada que quebre o código existente. Fluxo novo, tema novo ou domínio novo entram atrás de flag.
4. **Segredos.** Nunca ler, copiar nem registrar `.env*`, chaves ou credenciais; citar só o nome da variável
   (lista em `.env.example`).
5. **Publicação.** Deploy, migração em produção, DNS e operações financeiras só com autorização expressa de Boni, no
   escopo que ele conceder. Deploy pelo roteiro `ops/gcp/production/deploy-from-main.ps1` (sempre `-DryRun` antes).

## Autoridade exclusiva de avaliação e aprovação

Decisão expressa de Boni em 10/10/2026: Boni é o único avaliador e aprovador humano do projeto (desenvolvimento,
revisão, segurança, suporte, privacidade, decisões jurídicas e fiscais, contratos, retenção, operação e publicação).

- Não exigir segundo revisor, comitê, consultor, contador, advogado ou parecer de terceiro. Boni pode executar, conferir
  e aprovar a mesma atividade; registrar decisão, fundamento, data e evidência quando pertinentes.
- Ferramentas, testes e IA apoiam Boni; não são outro aprovador. Revisões externas só quando Boni pedir.
- Esta decisão substitui exigências anteriores de avaliação por outra pessoa em planos, specs e runbooks históricos.
  Não registrar ausência de segundo revisor como pendência; avaliações não feitas são atribuídas a Boni.
- A decisão não fabrica resultados: identidade, autorização, evidência técnica, contratos e fatos comerciais continuam
  demonstrados. Autorizações para commit, push, integração, finanças, retenção e deploy valem só no escopo concedido.

## Stack e comandos

Monorepo pnpm 11.19.0, Node 22, TypeScript 5.7 estrito, ESM. `apps/api` (Fastify, API REST e `/mcp`), `apps/web`
(React 18, Vite, Tailwind: site e Mesa) e `packages/*` (domínio, ferramentas, persistência Drizzle sobre SQLite/libSQL e
PostgreSQL, billing, MCP). Testes: Vitest (`**/*.test.ts`) e Playwright (`playwright.*.config.ts`, `tests/e2e`).

| Tarefa              | Comando                                                                                                             |
| ------------------- | ------------------------------------------------------------------------------------------------------------------- |
| Instalar            | `pnpm install --frozen-lockfile`                                                                                    |
| Compilar            | `pnpm build`                                                                                                        |
| Lint                | `pnpm lint`                                                                                                         |
| Formatação          | `pnpm format:check:code` (corrigir: `pnpm exec prettier --write <arquivo>`)                                         |
| Typecheck           | `pnpm -r run typecheck` (exige `pnpm build` antes)                                                                  |
| Testes unitários    | `pnpm exec vitest run` (ou `pnpm exec vitest run <caminho>`; `pnpm test` compila)                                   |
| Fronteira do módulo | `pnpm exec vitest run tests/fronteira-analise-juridica.test.ts packages/analise-juridica/src/independencia.test.ts` |
| Mesa local          | `pnpm dev:mesa` (SQLite descartável, auth e respostas sintéticas, porta 3400)                                       |
| PostgreSQL local    | `docker compose up -d postgres`, `pnpm db:migrate`, `pnpm test:postgres`                                            |
| E2E                 | `pnpm exec playwright install chromium`, depois `pnpm test:e2e:<suíte>`                                             |

Em Linux, rode os E2E com `LANG=C.UTF-8 LC_ALL=C.UTF-8`. A CI (`.github/workflows/ci.yml`) roda lint, formatação,
build, typecheck, Vitest (inclui a fronteira), PostgreSQL, E2E e auditoria de dependências.

## Convenções

- Código em inglês ou português conforme o pacote; textos de produto e documentação em português do Brasil.
- Prettier: aspas simples, ponto e vírgula, vírgula final, 120 colunas, LF. ESLint flat (`eslint.config.mjs`).
- Teste junto do código (`arquivo.test.ts`). Toda mudança de comportamento vem com teste.
- Commits convencionais em português: `feat(web):`, `fix(api):`, `refactor:`, `docs:`, `test:`, `chore:`, `ci:`.
  Mensagem diz o que mudou e por quê. Nada de `--no-verify`.
- Não editar à mão artefatos de build (`dist/`, `build/`), `node_modules/`, `pnpm-lock.yaml`, `patches/`, nem dados
  originais (`docs/architecture/evidence/`, `docs/architecture/fixtures/`, `tests/fixtures/catalog-lot1/`). O hook
  `.claude/hooks/guard.mjs` bloqueia esses caminhos e os `.env*`.

## Fluxo de trabalho

- **Uma PR por frente, um commit por etapa** (decisão de Boni de 11/11/2026). Branch `frente/<letra>-<slug>` criada a
  partir do `main` atualizado; cada etapa fecha com um commit; a PR abre quando a frente está concluída e verificada.
- **`main` protegido**: só entra por PR com CI verde. Nunca push direto para `main`, nunca `push --force`.
- Antes de começar: ler `docs/PROGRESSO.md` e a etapa indicada pelo índice de `docs/PLANO.md`. Ao parar: reescrever `docs/PROGRESSO.md`.
- Antes de editar ou revisar um módulo sensível, leia suas regras, inclusive quando iniciar a sessão na raiz.
  - [Mesa e site](apps/web/AGENTS.md)
  - [Agentes jurídicos comerciais](packages/analise-juridica/AGENTS.md)
  - [Ledger e regras compartilhadas de billing](packages/billing-ledger/AGENTS.md)
  - [Rotas de pagamento](apps/api/src/billing/AGENTS.md)
  - [Autenticação e escopos MCP](apps/api/src/auth/AGENTS.md)
- Etapa `[nuvem]` não depende de credencial real nem de verificação visual (refatoração, código morto, testes,
  documentação, dados em lote). Etapa `[local]` envolve deploy, pagamento real, migração aplicada, domínio, DNS,
  variáveis do GCP ou validação visual.
- Último estado publicado comprovado por recibo em `PENDENCIAS.md` ("Estado publicado atual"). Registro detalhado de execução:
  `docs/architecture/2026-11-10-mesa-guiada-execucao.md`. Históricos: `CONTINUIDADE.md`, `STATUS_VALIDACAO.md`,
  `docs/historico/`.
