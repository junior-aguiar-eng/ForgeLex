# Progresso (bastão entre sessões)

> Curto e sobrescrito a cada passagem (`/passagem`). Não é registro: o histórico detalhado fica em
> `docs/architecture/2026-11-10-mesa-guiada-execucao.md` e o estado publicado em `PENDENCIAS.md`.

- **Etapa atual:** nenhuma etapa do plano; estruturação do repositório para Claude Code e Codex (DEC-17).
- **Branch:** `chore/claude-code-setup`
- **Feito:** `AGENTS.md` canônico; `CLAUDE.md` raiz e por módulo (Mesa, `analise-juridica`, billing e auth); plano movido
  para `docs/PLANO.md` com índice de etapas; permissões, hooks, skills `/etapa`, `/passagem`, `/revisar`, subagente
  `revisor-seguranca`; teste de fronteira na CI; `.mcp.json`; `docs/AMBIENTE.md`; `.gitignore`.
- **Decisões:** PR por frente e commit por etapa mantidos; deploy direto por `gcloud` negado, roteiro de deploy em
  `ask`; `.mcp.json` só com o ForgeLex local; módulo de agentes comerciais = `packages/analise-juridica`.
- **Pendências:** Boni ativar a proteção de branch do `main`; cadastrar o ambiente da nuvem (`docs/AMBIENTE.md`);
  autorizar ou não apagar `docs/superpowers/plans/2026-11-27-gelo-ajustes.md` e `Plano de conclusão progressiva do F.md`.
- **Próximo passo:** integrar a PR desta estrutura; depois `/etapa` pega a etapa 01 do índice (aceite visual, `[local]`)
  ou a primeira `[nuvem]` pendente autorizada por Boni.
- **Arquivos-chave:** `AGENTS.md`, `CLAUDE.md`, `docs/PLANO.md`, `.claude/settings.json`, `.claude/hooks/`,
  `.claude/skills/`, `tests/fronteira-analise-juridica.test.ts`.
