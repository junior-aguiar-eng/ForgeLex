# Progresso do ForgeLex

**29/12/2026 · Saneamento do repositório e reconciliação pós-pausa**

## Ponto de retomada

Casa arrumada em 29/12/2026 com autorização de Boni (fases 1, 2 e 3 do saneamento):

- **Git e disco limpos:** removidos 22 worktrees extras, 104 branches locais e 29 branches remotas já integradas no
  GitHub. O repositório ficou com um único checkout em `main` (`e5db78b`) e apenas `origin/main` no remoto,
  preservando `.env` e `.env.local`.
- **Recibos de produção de 16/12 resgatados:** os três recibos que estavam sem commit em worktrees antigos foram
  incorporados em [docs/operations/deploy-receipts](operations/deploy-receipts/) e reconciliados em
  [PENDENCIAS.md](../PENDENCIAS.md#estado-publicado-atual):
  - **#242 (`61167a6`)** publicada em 16/12 às 22h43 UTC (Mesa jurídica 21.2.6, tema gelo e marca oficial; etapa 20
    confirmada em leitura sem pendência financeira).
  - **#243 (`80de4a5`)** publicada em 16/12 às 23h25 UTC (clipe único de materiais na Mesa; `80de4a5-bbe28305` com
    100% de tráfego nos dois serviços).
- **Estudo de 16/12 preservado em separado:** a auditoria arquitetural comercial e a proposta D0–D5 para autos
  extensos (antes soltas em worktree local) foram salvas em
  [2026-12-16-auditoria-comercial-e-autos-extensos.md](architecture/2026-12-16-auditoria-comercial-e-autos-extensos.md),
  aguardando decisão de Boni.
- **Estado da `main` (`e5db78b`, 26/12/2026):** a [PR #244](https://github.com/junior-aguiar-eng/ForgeLex/pull/244)
  (recuperação de conversas após `TURN_LIMIT_EXCEEDED`, preservação de leitura e seleção de páginas em PDFs extensos)
  já foi integrada na `main`, ainda sem recibo de publicação registrado.

### Próxima sequência recomendada

1. Revisar e integrar esta frente de saneamento documental (`frente/h-saneamento-casa`).
2. Conferir os 2 alertas de Dependabot no GitHub (1 moderado, 1 baixo) e verificar no Cloud Run se `80de4a5` segue
   em tráfego; publicar `e5db78b` (#244) com `-Theme gelo -LegalDeskEnabled true` quando autorizado.
3. Executar a [etapa 22](PLANO.md#índice-de-etapas-abertas) começando pelo **cenário 1 real** (peça completa com
   provedor real, fichas ativas, fontes conferidas, exportação e recibo) antes de decidir a direção na etapa 23.

## Histórico resumido de dezembro (2026)

- **26/12 (#244, `e5db78b`):** reserva do último turno para `task.submit`, preservação do histórico e novo pedido
  após falha, conferência de contexto e seleção de páginas em PDFs extensos; 12 cenários Chromium sintéticos verdes.
- **16/12 (#243, `80de4a5`):** clipe único de materiais na Mesa; publicada às 23h25 UTC (`80de4a5-bbe28305`).
- **16/12 (#242, `61167a6`):** Mesa jurídica 21.2.6 e marca oficial; publicada às 22h43 UTC (`61167a6-2400dc8a`),
  com conferência somente leitura da etapa 20 confirmando `c279c1ab` já liquidada em 05/12 (cobrança zero).
- **16/12 (#241, `3b9d9bd`):** correções das etapas 17 (histórico v2/v3), 18 (simulação de conciliação) e 19
  (exclusão após conciliação).
