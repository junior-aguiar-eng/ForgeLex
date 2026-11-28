# Módulo de agentes jurídicos comerciais (`packages/analise-juridica`)

Regra inviolável: **independência total do produto atual.** Este módulo expõe as tools `analise_*` por MCP e não
importa nem reutiliza nada do produto: `research_*`, `case_*`, `draft_*`, `workflow_*`, a base jurisprudencial atual,
`@forgelex/legal-tools`, `@forgelex/legal-data`, `@forgelex/source-*`, `@forgelex/mcp-server` ou tabelas fora do
prefixo `analise_`.

- **Só infraestrutura compartilhada**, e só os símbolos listados em `src/independencia.test.ts` (`PERMITIDO`):
  `@forgelex/agent-core` (registro de tools), `@forgelex/domain` (erros), `@forgelex/persistence` (migrações e cliente)
  e `@forgelex/billing-ledger` (`LedgerService` e snapshots). Mais `zod` e `node:*`.
- Ampliar `PERMITIDO` ou as dependências do `package.json` exige decisão expressa de Boni, registrada em
  `docs/PLANO.md`. Não "aproveitar" código do produto copiando-o para cá.
- Dois testes de fronteira rodam na CI e não podem ser afrouxados: `src/independencia.test.ts` (imports, nomes e
  tabelas) e `tests/fronteira-analise-juridica.test.ts` (dependências declaradas e quem importa o módulo).
- Cobrança passa por `src/cobranca.ts` e `LedgerService`; mudança aí segue também as regras de billing
  ([billing-ledger/AGENTS.md](../billing-ledger/AGENTS.md)) e exige teste.
- Schemas e descriptions das tools (`src/tools/`, `src/contratos.ts`, `src/apresentacao.ts`) são contrato público com
  a IA do cliente: mudanças exigem a [revisão de segurança do ForgeLex](../../.claude/agents/revisor-seguranca.md).
