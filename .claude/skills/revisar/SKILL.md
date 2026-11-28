---
name: revisar
description: Revisa o diff da branch atual contra o main pelas regras do ForgeLex (AGENTS.md e AGENTS.md dos módulos tocados), teste de fronteira e cobertura das áreas sensíveis. Só aponta problemas, não corrige. Use quando Boni pedir revisão da branch ou digitar /revisar.
allowed-tools: Read, Grep, Glob, Bash(git diff *), Bash(git log *), Bash(git status *), Bash(git fetch *), Bash(pnpm exec vitest run *)
---

# /revisar

Não edite nada. A saída é uma lista de problemas; correções só se Boni pedir depois.

1. `git fetch origin main` e `git diff --stat origin/main...HEAD`; depois leia o diff completo
   (`git diff origin/main...HEAD`) e os arquivos alterados quando o diff não bastar.
2. Leia `AGENTS.md` e o `AGENTS.md` de cada módulo tocado (`apps/web`, `packages/analise-juridica`,
   `packages/billing-ledger`, `apps/api/src/billing`, `apps/api/src/auth`).
3. Confira, item por item:
   - **Trava de produto e regra do mínimo:** tela, aba, botão, menu ou formulário novo; ferramenta antiga realocada.
   - **Fronteira:** `pnpm exec vitest run tests/fronteira-analise-juridica.test.ts packages/analise-juridica/src/independencia.test.ts`
     passa, e nenhum afrouxamento de `PERMITIDO`, `INFRA_PERMITIDA` ou das dependências do módulo.
   - **Áreas sensíveis** (billing, pagamento, auth, migrações, tools MCP): cada mudança de comportamento tem teste novo
     ou alterado no mesmo diff; migração é aditiva e idempotente; nada de segredo, token ou dado real.
   - **Flags:** fluxo, tema ou domínio novo entra desligado por configuração.
   - **Plano:** um único plano (`docs/PLANO.md`); nenhum plano, checklist ou registro paralelo criado; status da etapa e
     `docs/PROGRESSO.md` atualizados.
   - **Convenções:** commits convencionais, um por etapa; testes junto do código; nada editado em `dist/`, lockfile à
     mão, `patches/` ou dados originais.
   - **Correção:** bugs evidentes, casos de borda e regressões no clássico.
4. Se o diff tocar auth, billing, pagamento, segredos ou schemas e descriptions das tools MCP, chame o subagente
   `revisor-seguranca` e incorpore as conclusões.
5. Responda com uma lista objetiva, da mais grave para a menos grave: `arquivo:linha`, problema e consequência. Se não
   houver problema, diga isso e o que foi conferido. Diga o que não conseguiu verificar.
