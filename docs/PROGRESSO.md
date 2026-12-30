# Progresso do ForgeLex

**30/12/2026 · Anthropic Claude Sonnet 5.6 + WIF publicados (`038927a`) e ajuste de tetos de saída para Cenário 1**

## Ponto de retomada

- **Anthropic + WIF em produção (`#248`, `#249`, `#250`, SHA `038927a`):** provedor comercial migrado para
  `claude-sonnet-5-6` (política `commercial-brl-2026-12-29-v4`, DEC-18), autenticando via Workload Identity
  Federation do Cloud Run sem chave estática (`ANTHROPIC_WIF_*`). Publicado às 16h22 UTC
  (`forgelex-api-prod-038927a-1a52235f` e `forgelex-closure-hml-private-038927a-1a52235f`, build
  `1a52235f-71ac-4980-841b-52f09a6f0c39`). Recibo:
  [2026-12-30-1622Z-038927a-publicado.md](operations/deploy-receipts/2026-12-30-1622Z-038927a-publicado.md).
- **1ª tentativa real do Cenário 1 (`dd6390d6-c475-47f6-992d-d6f5295bfc71`):** validou ponta a ponta WIF, HTTP 200 na
  Anthropic, cache HIT de prompt (5.261 tokens) e liquidação limpa (`SETTLED`, sem trava de reserva), mas parou na
  chamada 2 em `COMMERCIAL_OUTPUT_LIMIT` (`output: 2048`).
- **Correção consolidada nesta frente (`frente/p-anthropic-output-limits`):** `ROLE_OUTPUT_TOKENS` `2048 → 6144`,
  `COMMERCIAL_POLICY.maxOutputTokens` `4096 → 12288` (preço, reserva R$ 11,50 e tetos financeiros inalterados),
  `CALL_TIMEOUT_MS` `90s → 150s` e alinhamento do limite no prompt via `withBoundedOutputLimit`.

### Próxima etapa

- Após integrar e publicar esta frente, repetir o **Cenário 1 real da Etapa 22** em `https://nexojuris.ia.br` (peça
  completa, fontes conferidas, exportação e recibo) e prosseguir na bateria dos cenários antes da Etapa 23.
- Opcional após validar o Cenário 1: remover o vínculo legado da variável secreta `OPENAI_API_KEY` em
  `forgelex-api-prod`.

## Histórico resumido de dezembro (2026)

- **30/12 (`#248`, `#249`, `#250`, `038927a`):** migração comercial para Anthropic `claude-sonnet-5-6`, WIF sem
  chave estática, `minimatch@11.0.25` e inclusão de `@forgelex/agent-provider-anthropic` em `dependencies` de
  `apps/api`; publicada às 16h22 UTC (`038927a-1a52235f`).
- **29/12 (`#246`, `#247`, `4f1ed72`):** conclusão da Etapa 03 / V7 (tema único `gelo`, tokens semânticos, remoção
  do clássico e alinhamento das suítes E2E); publicada às 23h40 UTC (`4f1ed72-7e834583`).
- **29/12 (`#245`, `1fb0bc0`):** saneamento local/remoto, resgate dos recibos de 16/12, estudo de autos extensos e
  zeramento dos alertas Dependabot.
- **26/12 (`#244`, `e5db78b`):** reserva do último turno para `task.submit`, preservação do histórico e seleção de
  páginas em PDFs extensos.
- **16/12 (`#242`, `#243`):** Mesa jurídica 21.2.6, marca oficial e clipe único em produção.
