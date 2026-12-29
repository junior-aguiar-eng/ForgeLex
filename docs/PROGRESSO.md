# Progresso do ForgeLex

**29/12/2026 · Limpeza do Cloud Run e conclusão da Etapa 03 / V7 (tema único e tokens semânticos)**

## Ponto de retomada

Continuação do saneamento autorizado por Boni em 29/12/2026 (após a integração da PR #245 em `1fb0bc0`):

- **Cloud Run saneado (0 erros):** removidas as 10 tags públicas antigas (set–nov/2026, anteriores ao Daybreak) em
  `forgelex-api-prod` e 128 revisões pré-dezembro (78 de `forgelex-api-prod`, restando 9 de dezembro; 50 de
  `forgelex-closure-hml-private`, restando 8 de dezembro). Produção segue 100% em `80de4a5-bbe28305` (`/health` e
  `/readyz` 200).
- **Etapa 03 / V7 concluída na branch `frente/v-limpeza-classico`:**
  - Removidos o tema `classico`, a flag `VITE_FORGELEX_THEME` (HTML, Vite, Dockerfile, Cloud Build e scripts de
    deploy), o `<script data-theme-script>` e o carregamento externo de Google Fonts.
  - Removidas as telas e componentes exclusivos do clássico (`MatterWorkspaceScreen`, `LandingScreen`, `Header`,
    `Sidebar`, `CaseFlowHeader`, `PdfTextImport`, `LifecycleControls`, `screens/case-ai/*`) e as 5 suítes
    Playwright exclusivas da tela legada de casos.
  - Migradas 902 ocorrências de `ivory`, `cognac`, `champagne` e `stone` em 63 arquivos para tokens semânticos;
    paletas legadas removidas de `tailwind.config.js` e `src/index.css`.
  - Reforçado `apps/web/src/theme-tokens.test.ts` para barrar hexadecimais literais, `rgb()`/`hsl()` em TSX e
    qualquer token legado. Contraste estático caiu para **0 pares abaixo de 4,5:1**.
  - Alinhamento final na PR #246: removidos controles clássicos mortos em `Composer` (incluindo `MatterChips`) e 8
    suítes E2E pré-regra-do-mínimo (substituídas por `shell-gelo` e `attachments-gelo`), corrigido carregamento
    ansioso de `WritingDeskScreen` fora da flag, preservados parâmetros de peça no redirecionamento `/app/rascunhos`
    e reexposto `Revisar alterações` em conflito de evidências na Mesa mínima; todas as suítes E2E ativas alinhadas.

### Próxima sequência recomendada

1. Integrar a PR da `frente/v-limpeza-classico` após CI verde (os 7 checks).
2. Simular (`-DryRun`) e publicar `main` atualizada (levando #244 + patches de segurança #245 + V7; sem mais
   parâmetro `-Theme`, mantendo `-LegalDeskEnabled true`).
3. Executar a [etapa 22](PLANO.md#índice-de-etapas-abertas) começando pelo **cenário 1 real** (peça completa com
   provedor real, fichas ativas, fontes conferidas, exportação e recibo) antes de decidir a direção na etapa 23.

## Histórico resumido de dezembro (2026)

- **29/12 (#245, `1fb0bc0`):** saneamento local/remoto (22 worktrees, 104 branches locais, 29 remotas), resgate dos
  recibos de 16/12, preservação do estudo de autos extensos em
  [2026-12-16-auditoria-comercial-e-autos-extensos.md](architecture/2026-12-16-auditoria-comercial-e-autos-extensos.md)
  e correção dos 2 alertas Dependabot (`postcss-selector-parser@7.2.1` e `hono@4.13.28`, 0 alertas abertos).
- **26/12 (#244, `e5db78b`):** reserva do último turno para `task.submit`, preservação do histórico e novo pedido
  após falha, conferência de contexto e seleção de páginas em PDFs extensos.
- **16/12 (#243, `80de4a5`):** clipe único de materiais na Mesa; publicada às 23h25 UTC (`80de4a5-bbe28305`).
- **16/12 (#242, `61167a6`):** Mesa jurídica 21.2.6 e marca oficial; publicada às 22h43 UTC (`61167a6-2400dc8a`),
  com conferência somente leitura da etapa 20 confirmando `c279c1ab` já liquidada em 05/12 (cobrança zero).
