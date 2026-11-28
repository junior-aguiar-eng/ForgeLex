---
name: etapa
description: Inicia ou retoma uma etapa do plano do ForgeLex (docs/PLANO.md). Use quando Boni pedir para começar, retomar ou continuar uma etapa, ou digitar /etapa com ou sem número.
argument-hint: "[número da etapa, ex.: 03]"
disable-model-invocation: true
---

# /etapa

Etapa pedida: `$ARGUMENTS` (vazio = a próxima pendente).

Siga na ordem. Não edite nenhum arquivo antes do passo 4 aprovado.

1. **Escolher a etapa.** Leia o "Índice de etapas abertas" no topo de `docs/PLANO.md`.
   - Com número, use essa etapa. Sem número, a primeira com status `pendente` ou `em andamento` cuja marca combine com
     o ambiente: na nuvem (sem `.env`, clone limpo), só `[nuvem]`; localmente, qualquer uma.
   - Se a etapa for `[local]` e você estiver na nuvem, pare e diga isso. Se depender de decisão ou ação de Boni que não
     esteja registrada, pare e diga qual.
   - Abra a seção de origem indicada na etapa e leia objetivo, escopo e aceite completos.
2. **Branch.** Regra do `AGENTS.md`: uma PR por frente, um commit por etapa.
   - Se já existir branch da frente (`git branch -a --list "*frente/*"`), faça checkout dela e atualize com o `main`.
   - Senão: `git fetch origin main` e `git checkout -b frente/<letra>-<slug> origin/main` (ex.: `frente/v-limpeza`).
   - Nunca trabalhe no `main`.
3. **Contexto.** Leia `docs/PROGRESSO.md` e os `AGENTS.md` dos módulos que a etapa toca. Confira a trava de produto e a
   regra do mínimo no `AGENTS.md`: se a etapa acrescentar tela, botão ou controle, pare e proponha a versão que tira.
4. **Plano antes de editar.** Entre em modo de planejamento e apresente: arquivos, passos, testes que provam o aceite,
   riscos e reversão. Espere a aprovação de Boni. Em sessão sem humano (nuvem em segundo plano), registre o plano em
   `docs/PROGRESSO.md` e siga só se a etapa for `[nuvem]` e já estiver autorizada no plano.
5. **Executar.** Mudanças pequenas, com teste junto. Billing, autenticação e migrações seguem
   `packages/billing-ledger/AGENTS.md` (confirmação de Boni antes do commit).
6. **Verificar.** Rode `pnpm lint`, `pnpm format:check:code`, `pnpm build`, `pnpm -r run typecheck` e
   `pnpm exec vitest run` (e as suítes E2E da área, quando houver). Use `/revisar` e, se tocar auth, billing ou MCP, o
   subagente `revisor-seguranca`. Não declare concluído com teste falhando.
7. **Fechar.** No índice de `docs/PLANO.md`, mude o status da etapa (`concluída` ou `em andamento`) e acrescente uma
   linha de evidência; atualize também as caixas da seção de origem. Rode `/passagem` antes do commit. Com autorização de commit, inclua
   a passagem no mesmo commit da etapa (`tipo(escopo): descrição`). Depois de conferir o commit e a branch, faça push
   somente se Boni autorizou publicar a branch ou pediu para abrir ou atualizar a PR.
