# Ambientes de trabalho dos agentes

Referência para cadastrar o ambiente das sessões do Claude Code na nuvem e para conferir o que cada ambiente pode fazer.
Regras gerais no [`AGENTS.md`](../AGENTS.md). Nenhum valor de segredo é registrado aqui: só nomes.

## Sessão na nuvem (Claude Code)

A sessão clona o repositório do GitHub, não tem `.env` nem arquivos fora do commit e entrega por branch e PR. Faz só
etapas `[nuvem]` de [`PLANO.md`](PLANO.md).

### Script de setup

```bash
#!/usr/bin/env bash
set -euo pipefail
# Node 22 (o mesmo da CI). pnpm na versão de package.json ("packageManager").
corepack enable
corepack prepare pnpm@11.19.0 --activate
pnpm install --frozen-lockfile
pnpm build
# Opcional, só para rodar E2E na sessão (pesado):
# pnpm exec playwright install --with-deps chromium
```

Depois do setup, valem os comandos do `AGENTS.md`: `pnpm lint`, `pnpm format:check:code`, `pnpm -r run typecheck`,
`pnpm exec vitest run`. As suítes `test:postgres*` precisam de PostgreSQL (ou Docker); sem ele, ficam para a CI.

### Variáveis de ambiente para cadastrar

Nenhuma é obrigatória: Vitest, lint, build e as E2E de SQLite rodam sem segredo, como na CI. Cadastre só estas, sem
nenhum valor de produção:

| Nome                          | Valor sugerido                                       | Para quê                                                                              |
| ----------------------------- | ---------------------------------------------------- | ------------------------------------------------------------------------------------- |
| `LANG`                        | `C.UTF-8`                                            | E2E de exportação Word com título acentuado                                           |
| `LC_ALL`                      | `C.UTF-8`                                            | Idem                                                                                  |
| `FORGELEX_LOCAL_POSTGRES_URL` | URL de um PostgreSQL descartável do próprio ambiente | Só se o ambiente tiver PostgreSQL; suítes `test:postgres*`. Nunca o banco de produção |
| `DATABASE_URL`                | A mesma URL descartável                              | Idem (`pnpm db:migrate` e smokes)                                                     |

Não cadastre na nuvem: `FORGELEX_SUPABASE_SECRET_KEY`, `MERCADOPAGO_*`, `FORGELEX_WEBHOOK_MASTER_KEY`,
`FORGELEX_DATAJUD_API_KEY`, chaves de provedor de IA, credenciais do GCP nem qualquer variável de `.env.example` com
valor real. Tarefas que precisem delas são `[local]`.

### Rede

O setup precisa do registro do npm e do GitHub. As E2E e os testes unitários não acessam a rede externa.

## Sessão local (máquina de Boni)

Tem as credenciais reais e cuida das etapas `[local]`: deploy (`ops/gcp/production/deploy-from-main.ps1`, sempre com
`-DryRun` antes e autorização expressa), migração aplicada (`migrate-production.ps1`, `inspect` antes), pagamento real,
domínio e DNS, variáveis do GCP e validação visual (`pnpm dev:mesa`, ou `preview_start` com `mesa-dev` e `mesa-gelo` de
`.claude/launch.json`).

### MCP do ForgeLex local (`.mcp.json`)

Com `pnpm dev:mesa` rodando, o servidor `forgelex-local` aponta para `http://127.0.0.1:3401/mcp` com o token sintético
público do Auth de teste (`scripts/e2e-phase-7-server.mjs`); dados em SQLite descartável e respostas sintéticas, sem
provedor pago. Se a porta base mudar (`DEV_MESA_PORT_BASE`), defina `FORGELEX_DEV_MESA_API_PORT` com a porta da API
que o script mostra. `FORGELEX_DEV_MCP_TOKEN` só troca o token sintético. Nunca aponte esse servidor para produção.

## CI (GitHub Actions)

`.github/workflows/ci.yml` não usa segredo de produção nem GitHub Secrets: PostgreSQL de serviço com credenciais
descartáveis, Auth e pagamento simulados. Se um dia uma suíte precisar de chave, use só chave de teste em GitHub
Secrets e registre o nome aqui.
