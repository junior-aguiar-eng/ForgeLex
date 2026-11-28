@AGENTS.md

# Específico do Claude Code

As regras do projeto estão no `AGENTS.md` acima. Este arquivo só acrescenta o que é do Claude Code.

## Skills do projeto (`.claude/skills/`)

- `/etapa [NN]`: pega a próxima etapa pendente de `docs/PLANO.md` (ou a indicada), cria ou retoma a branch da frente,
  lê `docs/PROGRESSO.md`, apresenta o plano da etapa antes de editar e, ao concluir, testa, marca o status e chama
  `/passagem`.
- `/passagem`: atualiza `docs/PROGRESSO.md`. Ao fechar uma etapa, a passagem integra o commit autorizado da etapa.
  Push da branch exige autorização para publicá-la ou para abrir ou atualizar sua PR, tanto localmente como na nuvem.
- `/revisar`: confere o diff da branch contra o `main` pelas regras do `AGENTS.md` e dos `AGENTS.md` dos módulos
  tocados. Só aponta problemas; não corrige sem pedido.

## Subagente

- `revisor-seguranca` (`.claude/agents/revisor-seguranca.md`): só leitura. Revisa autenticação, autorização, billing,
  pagamento, segredos, validação de entrada e schemas e descriptions das tools MCP. Use-o em todo diff que toque
  `apps/api/src/auth`, `apps/api/src/billing`, `packages/billing-ledger`, `packages/mcp-server` ou
  `packages/analise-juridica`.

## Local ou nuvem

- **Sessão local** (máquina de Boni): tem credenciais reais. Cuida das etapas `[local]`: deploy, migração aplicada,
  pagamento real, domínio e DNS, variáveis do GCP e teste visual (`preview_start` com `mesa-dev` ou `mesa-gelo`, de
  `.claude/launch.json`). Mesmo aqui, publicação só com autorização expressa de Boni.
- **Sessão na nuvem**: clona o repositório, sem `.env` nem arquivos fora do commit. Faz só etapas `[nuvem]`, entrega
  por branch e PR e nunca tenta deploy nem acesso a produção. Setup e variáveis de teste: `docs/AMBIENTE.md`.
- Ao terminar ou ser interrompida, toda sessão deixa `docs/PROGRESSO.md` atualizado (`/passagem`).

## Mecanismos

- `.claude/settings.json`: permissões versionadas. `deny` bloqueia leitura de segredos, push para `main`, push forçado,
  deploy direto por `gcloud`, migração aplicada em produção e `rm -rf`. `ask` cobre billing, autenticação, migrações,
  `git push`, instalação de dependências e o roteiro de deploy. Ajustes pessoais vão em `.claude/settings.local.json`
  (fora do git); lembre que `deny` não se desfaz em outro escopo.
- Hooks (`.claude/hooks/`): `guard.mjs` bloqueia escrita em segredos, builds, lockfile e dados originais;
  `format-lint.mjs` roda Prettier e ESLint no arquivo editado.
- `.mcp.json`: só o MCP do ForgeLex local da `pnpm dev:mesa`.
