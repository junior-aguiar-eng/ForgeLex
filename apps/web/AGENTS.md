# Frontend: site e Mesa (`apps/web`)

Regras locais. As gerais estão no `AGENTS.md` da raiz; a trava de produto e a regra do mínimo valem aqui antes de tudo.

- **Mesa**: `src/mesa/` (Mesa jurídica 21.2.6), `src/desk/` (casca), `src/agentic-workspace/` (compositor, conversa,
  anexos, entrega) e `src/screens/AgenticWorkspaceScreen.tsx`. Site público: `src/public/`. Navegação:
  `src/navigation/`.
- **Tema único (V7):** o tema `classico`, a flag `VITE_FORGELEX_THEME` e as telas exclusivas do clássico (inclusive
  `MatterWorkspaceScreen`) foram removidos na etapa 03 (V7). Todas as cores usam exclusivamente tokens semânticos em
  `src/index.css` / `tailwind.config.js`, travados por `src/theme-tokens.test.ts` (sem literais de cor nem tons
  legados `ivory`, `cognac`, `champagne` ou `stone`).
- O estado publicado das flags está em [PENDENCIAS.md](../../PENDENCIAS.md#estado-publicado-atual). O site novo usa
  `VITE_FORGELEX_PUBLIC_MODEL=true`.
- Nenhuma tela, aba, botão ou menu novo sem passar pelo teste "o agente pode fazer isso pela conversa?".
- Texto público muda junto com `tests/public-copy.test.ts`, `tests/public-seo.test.ts` e
  `src/public/PublicSite.test.ts` no mesmo commit. O site só afirma o que está publicado.
- Acessibilidade: axe sem violação em 360, 768 e 1440 px; `node scripts/theme-contrast.mjs` verde (0 pares abaixo de
  4,5:1).
- Validação visual é etapa `[local]`: `pnpm dev:mesa` e capturas. Na nuvem, limite-se a testes Vitest e Playwright.
