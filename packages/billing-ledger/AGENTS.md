# Billing, pagamento e autenticação

Vale para `packages/billing-ledger`, `apps/api/src/billing` e `apps/api/src/auth` (os dois últimos importam este
arquivo).

- **Toda alteração exige testes e confirmação humana de Boni** antes do commit. Apresente o diff e os testes que
  passaram; não faça commit desta área sem o "ok" dele na conversa.
- Teste de regressão junto de cada mudança: reserva, liquidação, estorno e concorrência (`*.test.ts` do pacote e
  `scripts/smoke-commercial-inference-postgres.mjs`); autenticação, escopos MCP e OAuth em `apps/api/src/auth/*.test.ts`.
- Valores, tetos e reservas (R$ 11,50; teto diário R$ 20,00; mensal R$ 100,00) são decisão de Boni. Não mude preço
  sem política versionada e decisão registrada em `docs/PLANO.md`.
- Nunca ler nem registrar `MERCADOPAGO_*`, `FORGELEX_SUPABASE_SECRET_KEY`, `FORGELEX_WEBHOOK_MASTER_KEY` ou qualquer
  segredo; em testes use os provedores simulados existentes.
- Migrações (`src/migrations/`, `packages/persistence/src/migrations/`) são aditivas e idempotentes. Aplicar em
  produção é etapa `[local]` e só com autorização (`ops/gcp/production/migrate-production.ps1`, `inspect` antes).
- Mudança de autorização, escopo ou fluxo de pagamento exige a [revisão de segurança do ForgeLex](../../.claude/agents/revisor-seguranca.md).
