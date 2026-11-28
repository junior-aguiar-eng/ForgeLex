# Frontend: site e Mesa (`apps/web`)

Regras locais. As gerais estão no `AGENTS.md` da raiz; a trava de produto e a regra do mínimo valem aqui antes de tudo.

- **Mesa**: `src/desk/` (casca do tema gelo), `src/agentic-workspace/` (compositor, conversa, anexos, entrega) e
  `src/screens/AgenticWorkspaceScreen.tsx`. Site público: `src/public/`. Navegação: `src/navigation/`.
- **Dois temas**: `classico` (produção) e `gelo` (atrás de `VITE_FORGELEX_THEME=gelo`). O site novo fica atrás de
  `VITE_FORGELEX_PUBLIC_MODEL=true`. Mudança no gelo não pode alterar o clássico: os testes do clássico seguem passando
  sem edição.
- **Código que sai na V7**: `src/screens/MatterWorkspaceScreen.tsx` e as telas só alcançadas pelo clássico. Não estender
  nem reaproveitar no gelo; não realocar ferramenta antiga dentro da Mesa.
- Nenhuma tela, aba, botão ou menu novo sem passar pelo teste "o agente pode fazer isso pela conversa?".
- Texto público muda junto com `tests/public-copy.test.ts`, `tests/public-seo.test.ts` e
  `src/public/PublicSite.test.ts` no mesmo commit. O site só afirma o que está publicado.
- Acessibilidade: axe sem violação em 360, 768 e 1440 px nas telas do gelo; `node scripts/theme-contrast.mjs` verde.
- Validação visual é etapa `[local]`: `pnpm dev:mesa` (ou `preview_start` com `mesa-dev`/`mesa-gelo`) e capturas.
  Na nuvem, limite-se a testes Vitest e Playwright.
