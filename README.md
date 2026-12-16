# ForgeLex

> **Peças jurídicas prontas para revisar, com a jurisprudência na fonte.**

Na **Mesa**, o usuário descreve o pedido, anexa documentos e recebe uma resposta ou uma peça para revisar.
A conversa reúne o histórico e o trabalho realizado. O servidor organiza o material e escolhe as fichas jurídicas
nos bastidores. A pesquisa de jurisprudência usa o índice do STJ. A consulta processual pública usa o DataJud.

Pelo **MCP**, o usuário também pode conectar o ChatGPT ou o Claude às ferramentas autorizadas do ForgeLex.
[Guia de conexão](https://nexojuris.ia.br/guia/mcp) · [Aplicativo](https://nexojuris.ia.br/app)

## Estado atual do produto

A retomada está na fase de estabilização. A pesquisa avançou no último pedido real registrado, mas a redação foi
interrompida. A leitura do histórico v2 e v3 foi corrigida localmente. A publicação exige verificar a revisão de destino. Falta comprovar
o percurso completo até a exportação e o recibo com as fichas ativas.

| Para consultar | Documento |
| --- | --- |
| Onde paramos e qual decisão vem agora | [Progresso](docs/PROGRESSO.md) |
| Etapas, critérios de aceite e decisões de Boni | [Plano unificado](docs/PLANO.md#índice-de-etapas-abertas) |
| Último recibo de produção e falhas conhecidas | [Pendências](PENDENCIAS.md#estado-publicado-atual) |
| Regras do projeto e limites de autorização | [AGENTS.md](AGENTS.md) |
| Evidências, procedimentos e referências históricas | [Índice de documentação](docs/README.md) |

## Identidade visual

O [logo oficial](apps/web/public/brand/forgelex-logo.svg) usa o F em forma de pena e a assinatura
ForgeLex em Inter Medium. Use [BrandLogo](apps/web/src/components/BrandLogo.tsx) nas superfícies do
aplicativo. O [símbolo](apps/web/public/brand/forgelex-simbolo.svg) identifica a marca em espaços compactos.
O [ícone da aba](apps/web/public/brand/forgelex-favicon.svg) adapta as cores ao fundo do navegador.
As duas imagens de compartilhamento ficam em [public/og](apps/web/public/og).

## Como executar localmente

Use Node.js 22 e pnpm 11.19.0. Para experimentar a Mesa com SQLite descartável, autenticação local e respostas
sintéticas, execute na raiz do repositório:

```bash
pnpm install --frozen-lockfile
pnpm dev:mesa
```

Para testar a Mesa jurídica 21.2.6, defina `VITE_FORGELEX_THEME=gelo` e `VITE_FORGELEX_LEGAL_DESK=true`
antes de iniciar o servidor. No PowerShell, use `$env:VITE_FORGELEX_THEME = "gelo"` e
`$env:VITE_FORGELEX_LEGAL_DESK = "true"` na mesma sessão de `pnpm dev:mesa`.

Abra [localhost:3400](http://localhost:3400) ou o endereço indicado pelo servidor se a porta estiver ocupada. O ambiente sintético permite conferir a interface e o fluxo.
O custo do modelo, o login de produção e a qualidade jurídica precisam de verificações próprias.

## Verificação local

```bash
pnpm lint
pnpm build
pnpm -r run typecheck
pnpm exec vitest run
pnpm exec playwright install chromium
pnpm exec playwright test --config playwright.shell-gelo.config.ts
pnpm exec playwright test --config playwright.agentic-commercial-flow.config.ts
```

Em Linux, use `LANG=C.UTF-8` e `LC_ALL=C.UTF-8` nos testes de navegador. Para PostgreSQL, use um banco
descartável e consulte as [instruções do projeto](AGENTS.md#stack-e-comandos).

## Arquitetura do monorepo

O site e a Mesa usam React e Vite. A API Fastify atende REST e MCP. A produção usa Cloud Run, PostgreSQL e
Supabase Auth. Na execução comercial, o servidor reserva saldo em reais e acompanha o consumo do provedor.
A [operação comercial](docs/operations/agentic-workspace/commercial-execution.md) descreve preço, limites,
cancelamento e conciliação. A leitura de uma conversa não inicia um novo trabalho pago.

```text
├── apps/
│   ├── api/                   # Serviço Fastify (REST + MCP Gateway + contrato OpenAPI)
│   └── web/                   # Site público e aplicação autenticada em React/Vite
│
├── packages/
│   ├── domain/                # Contratos canônicos, níveis L0-L4, proveniência e DomainErrors
│   ├── agent-core/            # Microkernel agêntico, SessionStateMachine, PolicyEngine, ToolRegistry
│   ├── agent-provider-anthropic/ # Adapter opcional para integração/testes locais
│   ├── agent-provider-openai/    # Adapter OpenAI: testes locais e, quando habilitada, a execução comercial
│   ├── persistence/           # Drizzle ORM Dual-Driver (SQLite local/testes, PostgreSQL prod)
│   ├── audit/                 # AuditRecorder com sanitização e hashing SHA-256 (OAB/LGPD)
│   ├── legal-data/            # Contratos de jurisprudência, dedupeKey e contentHash
│   ├── source-catalog/        # Catálogo canônico e capabilities dos tribunais
│   ├── source-providers/      # Provedores de fontes e SourceRouter com reconciliação
│   ├── legal-tools/           # Ferramentas de pesquisa, fatos e verificação de autoridades
│   ├── legal-agents/         # Papéis, instruções e fichas jurídicas
│   ├── analise-juridica/     # Módulo independente com regras próprias
│   ├── legal-workflows/       # Workflows versionados de pesquisa, análise e minuta
│   ├── billing-ledger/        # Dual-wallet ledger idempotente com priorização promocional
│   └── mcp-server/            # Implementação JSON-RPC 2.0 do Model Context Protocol
```

## Operação e histórico

- [Publicação e migrações](ops/gcp/production/README.md) e [recibos](docs/operations/deploy-receipts/).
- [Encerramento de conta](docs/operations/account-closure/runbook.md) e [retenção](docs/legal/account-closure-retention-policy.md).
- [Contrato do conector MCP](docs/product/mcp-onboarding.md) e [regras do módulo independente](packages/analise-juridica/AGENTS.md).
- [README anterior arquivado no Git](https://github.com/junior-aguiar-eng/ForgeLex/blob/1cb90632c3bc69bfbd95a474fdff774c4e517b34/README.md),
  com detalhes históricos de instalação, contratos, autenticação, CORS e interfaces antigas.

## Licença

Todos os direitos reservados.
