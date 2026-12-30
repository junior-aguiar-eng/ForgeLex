# Pendências atuais do ForgeLex

<a id="estado-publicado-atual"></a>

## Estado publicado atual

**Último recibo registrado — 30/12/2026 às 16h22 UTC (PRs #248, #249 e #250, SHA `038927a`).**
Boni autorizou a migração do provedor comercial para Anthropic Claude Sonnet 5.6 (`commercial-brl-2026-12-29-v4`,
DEC-18), a autenticação por Workload Identity Federation (WIF) sem chave estática e a publicação em produção, com os
sete checks aprovados nas PRs e na [main](https://github.com/junior-aguiar-eng/ForgeLex/actions/runs/52787708864) e
simulação (`-DryRun`) sem impedimentos. O
[recibo](docs/operations/deploy-receipts/2026-12-30-1622Z-038927a-publicado.md) registra o Cloud Build
`1a52235f-71ac-4980-841b-52f09a6f0c39` (`sha256:8b3216ebc6875d96c440f549de0b4536ba6c14932dfb755ff5ff81798d729cba`) e
a troca para `forgelex-api-prod-038927a-1a52235f` e `forgelex-closure-hml-private-038927a-1a52235f` com 100% de
tráfego.

`/health`, `/readyz` (8/8 checks), `/mcp` (401 sem token), autenticação WIF da Anthropic e ausência de 5xx foram
validados em `https://nexojuris.ia.br`. Nenhuma migração foi executada. Na primeira execução real do Cenário 1 da Etapa
22 (`dd6390d6-c475-47f6-992d-d6f5295bfc71`), WIF, Claude Sonnet 5.6, prompt caching e liquidação funcionaram em duas
chamadas HTTP 200 (`SETTLED`), interrompendo no teto antigo de `2048` tokens de saída para papéis intermediários
(`COMMERCIAL_OUTPUT_LIMIT`) — ajustado na sequência junto ao teto do redator e timeout de chamada.

### Publicação anterior — 29/12/2026 às 23h40 UTC: PR #246, SHA `4f1ed72` (Etapa 03 / V7)

Boni autorizou a publicação após a integração da [#246](https://github.com/junior-aguiar-eng/ForgeLex/pull/246)
(Etapa 03 / V7 — tema único `gelo`, tokens semânticos e remoção do clássico, levando também as PRs
[#244](https://github.com/junior-aguiar-eng/ForgeLex/pull/244) e
[#245](https://github.com/junior-aguiar-eng/ForgeLex/pull/245)), com os sete checks aprovados na PR e na
[main](https://github.com/junior-aguiar-eng/ForgeLex/actions/runs/52635669749) e simulação (`-DryRun`) sem
impedimentos. O [recibo](docs/operations/deploy-receipts/2026-12-29-2340Z-4f1ed72-publicado.md) registra o Cloud Build
`7e834583-3828-415f-8267-6f2c0f500b61` (`sha256:a4a5c72e1cbada6cd84ba992d039d61623e8630cd7257bef792788311e7e41ff`) e
a troca de `80de4a5-bbe28305` para `4f1ed72-7e834583` com 100% de tráfego nos dois serviços (`forgelex-api-prod` e
`forgelex-closure-hml-private`), mantendo Mesa jurídica 21.2.6, marca oficial, tema único `gelo` e fichas ligadas.

`/health`, `/readyz`, `/mcp` (401 sem token) e ausência de 5xx foram aprovados pelo roteiro em `https://nexojuris.ia.br`.
Boni inspecionou o ambiente publicado em 29/12/2026 e confirmou o funcionamento visual. Nenhuma alteração em
`packages/persistence/`, nenhuma migração executada e nenhum pedido pago ou reembolso real.

### Publicação anterior — 16/12/2026 às 23h25 UTC: PR #243, SHA `80de4a5` (clipe único)

Boni autorizou commit, PR, integração e publicação do clipe único após os testes e a CI verde. A
[#243](https://github.com/junior-aguiar-eng/ForgeLex/pull/243) foi integrada em `80de4a5`, com os sete checks
aprovados na PR e na [main](https://github.com/junior-aguiar-eng/ForgeLex/actions/runs/49928024742). O
[recibo](docs/operations/deploy-receipts/2026-12-16-2325Z-80de4a5-publicado.md) registra a troca de
`61167a6-2400dc8a` para `80de4a5-bbe28305` com 100% de tráfego nos dois serviços (`forgelex-api-prod` e
`forgelex-closure-hml-private`), tema gelo, Mesa jurídica 21.2.6, marca oficial e fichas ligadas.

### Publicação anterior — 16/12/2026 às 22h43 UTC: PR #242, SHA `61167a6` (Mesa jurídica 21.2.6)

[PR #242](https://github.com/junior-aguiar-eng/ForgeLex/pull/242),
[CI aprovada](https://github.com/junior-aguiar-eng/ForgeLex/actions/runs/49911316487). Boni autorizou a publicação
com tema gelo, Mesa jurídica 21.2.6 e marca oficial. A origem conferida nos dois serviços era `3b9d9bd-ba0812db`,
já na política v3.

- Backup sob demanda bem-sucedido às 17h07 UTC. Diário conferido por ID: 58 migrações aplicadas, nenhuma faltante ou
  desconhecida. Nenhuma migração executada. Simulação sem impedimentos e 68 testes do roteiro aprovados.
- [Preparação sem tráfego](docs/operations/deploy-receipts/2026-12-16-2239Z-61167a6-sem-trafego.md) e
  [publicação às 22h43 UTC](docs/operations/deploy-receipts/2026-12-16-2243Z-61167a6-publicado.md) com o mesmo build.
  API e encerramento receberam 100% em `61167a6-2400dc8a`. Somente imagem e SHA mudaram nas revisões.
- Site, `/app/trabalho` com HTML, `/health` e `/readyz` responderam 200. Marca, símbolo e favicon coincidiram
  byte a byte com a #242. Aba autenticada recarregou na nova Mesa; Recentes, Lixeira e conector conferidos em leitura.
- Conferências em transação somente leitura às 22h33, 22h39 e 22h43 UTC: contagens e resumos idênticos para 19
  conversas, 64 contextos, 17 execuções, 93 mensagens, 69 eventos, 16 recibos comerciais, 69 chamadas, 282 lançamentos
  e 246 eventos de uso. Nenhuma execução ativa, reserva ou liberação pendente; todas as chamadas liquidadas.

**Histórico v1.** As duas perguntas de 05/11 pertencem ao mesmo titular ativo, com reservas de R$ 5,00 liberadas
integralmente naquele dia e execuções em `WAITING_USER` sem trabalhador ou admissão pendente. A publicação manteve
a política v3 e o leitor v2/v3 da origem; as conversas v1 seguem fora de Recentes e da Lixeira. Não reclassificar a
autorização para retomá-las.

### Evidência da publicação de 05/12

**Aprovação.** Boni autorizou em 04/12/2026 a PR #237, o merge e a publicação. Sem migração desde `d7d262a`. CI de `main`
verde em `b6474ee` e `-DryRun` sem impedimentos.

**Publicação.** `deploy-from-main.ps1`: build `0a277ea3-6857-4427-9aa0-f64fcec88f49`, digest `sha256:9111872b…`. As
revisões `forgelex-api-prod-b6474ee-0a277ea3` e `forgelex-closure-hml-private-b6474ee-0a277ea3` recebem 100%
([recibo](docs/operations/deploy-receipts/2026-12-05-0025Z-b6474ee-publicado.md)). As fichas nos bastidores seguem ligadas.

**Verificação feita.** `/health`, `/readyz` e `/app` 200.
**Não verificado:** um pedido real de petição até a entrega, com as fichas ligadas.

**Desligar as fichas.** `gcloud run services update forgelex-api-prod
--update-env-vars=FORGELEX_DESK_BACKGROUND_SKILLS_ENABLED=false` e conferir se a revisão nova recebe o tráfego. Vale para
execuções novas.

## Pendências prioritárias da retomada

A ordem e os critérios de aceite estão no [plano](docs/PLANO.md#índice-de-etapas-abertas).

<a id="historico-v2"></a>

### Histórico comercial · etapa 17

**Publicado na #241 e mantido nas #242 e #243.** [Testes da etapa 17](docs/architecture/2026-11-10-mesa-guiada-execucao.md#etapa-17).
O filtro em [execution-routes.ts](apps/api/src/agentic-workspace/execution-routes.ts#L492) usa
[canReadHistory](apps/api/src/agentic-workspace/commercial-runtime.ts#L115) para o histórico e preserva a política
vigente para comandos de execução. Antes de trocar ou reverter política,
[concluir trabalhos na política de origem](docs/operations/agentic-workspace/commercial-execution.md#troca-de-política-comercial-e-reversão).

<a id="simulacao"></a>

### Simulação de consumo · etapa 18

**Correção integrada na #241.** O [comando](scripts/reconcile-commercial-call.mjs) recusa excesso de tokens nos
modos de prévia e aplicação. A [validação em SQLite e PostgreSQL](docs/architecture/2026-11-10-mesa-guiada-execucao.md#etapa-18)
usou dados sintéticos. A consulta da etapa 20 confirmou a liquidação anterior.

<a id="exclusao"></a>

### Exclusão e retenção · etapa 19

**Correção integrada na #241 e publicada.** A [verificação compartilhada](packages/persistence/src/repositories/agentic-purge.ts)
reconhece trabalhos já conciliados e detecta resíduos pelos identificadores das execuções durante a transação. A
restauração também respeita retenções vigentes. [Testes e limites](docs/architecture/2026-11-10-mesa-guiada-execucao.md#etapa-19).

Ainda falta a comprovação com diário real. A recuperação depende do próximo início do serviço e o diário não é
compactado. Órfãos antigos cujo vínculo já se perdeu continuam fora dessa verificação. A migração 0044 consta no
recibo de 01/12.

<a id="incidente-consumo"></a>

### Incidente de consumo de 05/12 · etapa 20

**Conferido em produção em 16/12, somente leitura.** As dez chamadas de `c279c1ab` estão `SETTLED`. Uma delas já
registrava conciliação em 05/12 às 02h44 UTC. A execução e o recibo ficaram em `FAILED`, com R$ 11,50 liberados e
cobrança zero. Os quatro trabalhos com marcador `RECONCILIATION` têm execução e recibo em `FAILED`, sem
trabalhador ativo nem liberação pendente. Nenhuma conciliação repetida.

### Operação e validação · etapas 21–24

- [Publicação da Mesa 21.2.6 (#242) e do clipe único (#243)](docs/PROGRESSO.md) concluída em 16/12. A #244
  (`e5db78b`, integrada em 26/12) ainda aguarda publicação ou conferência da revisão em tráfego. Não houve teste de
  cobrança nem de modelo real.
- Ainda faltam a validação com leitor de tela real e o ensaio de reversão entre imagens. A
  [preparação da etapa 21](docs/architecture/2026-11-10-mesa-guiada-execucao.md#etapa-21) identificou a região sem
  nome nos avisos de anexos e corrigiu o rótulo localmente. A medição estática de contraste agora lista 0 pares abaixo de 4,5 para 1 após a V7. Após a primeira exclusão de conversa, não
  voltar a uma revisão anterior a `f3da757`. Verificar trabalhos v17 antes de qualquer reversão para versão sem
  suporte às fichas.
- **Etapa 22 (prioridade real seguinte):** executar o cenário 1 real (peça completa com provedor real, fichas ativas,
  fontes, exportação e recibo) e, se aprovado, a bateria dos dez cenários antes de decidir a direção na etapa 23.
- **Estudo separado de 16/12 (pendente de decisão):** a auditoria arquitetural comercial e a proposta D0–D5 para
  autos extensos foram preservadas em
  [2026-12-16-auditoria-comercial-e-autos-extensos.md](docs/architecture/2026-12-16-auditoria-comercial-e-autos-extensos.md).
- **Dependências / segurança:** os 2 alertas reportados pelo Dependabot em 29/12/2026 (`postcss-selector-parser`
  `GHSA-67xj-gfww-g738` e `hono` `GHSA-fchq-xxfc-3c5m`) foram corrigidos em `pnpm-workspace.yaml` (`7.2.1` e
  `4.13.28`) na PR #245.
- **Limpeza Cloud Run (29/12/2026):** removidas as 10 tags públicas antigas (set–nov/2026, anteriores ao Daybreak)
  em `forgelex-api-prod` e 128 revisões pré-dezembro (78 em `api-prod`, restando 9 de dezembro; 50 em `closure`,
  restando 8 de dezembro). Tráfego preservado 100% em `80de4a5-bbe28305`, `/health` e `/readyz` 200.
- **Etapa 03 / V7 (29/12/2026):** concluída na branch `frente/v-limpeza-classico` (tema clássico, flag
  `VITE_FORGELEX_THEME`, `MatterWorkspaceScreen` e tons legados removidos; `theme-contrast.mjs` com 0 pares abaixo
  de 4,5:1).
- Verificar o risco de pausa do Supabase (etapa 06).
- Mudança de domínio, M4/M5 e Ratione seguem como decisões posteriores. As obrigações fiscais permanecem na
  [seção própria](#pendências-humanas-e-externas).

---

**Histórico de publicações.** As condições e pendências abaixo referem-se à data de cada recibo.

## Publicação anterior — 04/12/2026: SHA `d7d262a` (fichas nos bastidores ligadas)

**Aprovação.** Boni autorizou em 03/12/2026 a publicação e a ligação das fichas ("pode publicar e ligar as fichas").
Inclui #231 (flags do build), #233 (etapa 15), #234 (correção do roteiro de publicação) e #235 (`cross-spawn` 7.1.1).
Sem migração entre `f3da757` e `d7d262a`. CI de `main` verde em `d7d262a` e `-DryRun` sem impedimentos.

**Publicação (22:49 UTC).** `deploy-from-main.ps1`, flags de build iguais às anteriores: build
`ebb637d7-c4ac-4467-9d0b-c633716d33ad`, digest `sha256:c202aee1…`
([recibo](docs/operations/deploy-receipts/2026-12-04-2249Z-d7d262a-publicado.md)).

**Fichas ligadas (22:50 UTC).** Revisão `forgelex-api-prod-d7d262a-fichas`, igual à `forgelex-api-prod-d7d262a-ebb637d7`
exceto por `FORGELEX_DESK_BACKGROUND_SKILLS_ENABLED=true`; recebe 100%. O encerramento está em
`forgelex-closure-hml-private-d7d262a-ebb637d7`.

**Verificação feita.** `/health` e `/readyz` 200, Mesa aberta no navegador sem erro de console e logs da revisão sem erro.
**Não verificado:** um pedido real na Mesa com as fichas em produção.

**Desligar.** `gcloud run services update-traffic forgelex-api-prod --to-revisions=forgelex-api-prod-d7d262a-ebb637d7=100`
volta à mesma versão sem as fichas (vale para execuções novas). Voltar para `f3da757` exige não haver execução v17 em
andamento nem aguardando resposta.

## Publicação anterior — 01/12/2026: SHA `f3da757`

**Aprovação.** Boni autorizou em 01/12/2026, depois de ler a inspeção das migrações e o `deploy-from-main.ps1 -DryRun`
(CI de `main` verde em `f3da757`), o backup, a aplicação da `persistence-0044` e a publicação. Inclui #229 (aceite do
gelo, Mesa sem Pasta, "Excluir de vez" de caso pela lixeira) e #230 (exclusão definitiva de conversa sem caso).

**Migração.** Imagem de inspeção gerada pelo `build-from-main.ps1` (build `f90e5228-d9d0-4f5b-80b4-89e9467cb4c5`).
`inspect`: 57 aplicadas, só `persistence-0044-conversation-purge-operations` faltando, nenhuma desconhecida. Backup sob
demanda `1796167465010` (`SUCCESSFUL`, 23:26 UTC). `apply -Allow persistence-0044-conversation-purge-operations` e
`verify`: 58 aplicadas, nada faltando. Contagens iguais antes e depois (4 casos, 6 minutas, 161 lançamentos, 13 jobs).

**Primeira publicação com flags erradas (23:38 UTC), revertida.** O `deploy-from-main.ps1` parte das substituições do
último build bem-sucedido, que era o da inspeção; o `build-from-main.ps1` não leva tema, casca, anexos, chips nem modelo
público. Saiu com tema `classico` e site antigo
([recibo](docs/operations/deploy-receipts/2026-12-01-2338Z-f3da757-publicado.md), build `829de26d`). Nenhuma exclusão de
conversa ocorreu no intervalo (logs conferidos); o tráfego voltou para `ccf866a-a6d39891` em poucos minutos.

**Publicação correta (23:50 UTC).** `deploy-from-main.ps1` com as flags explícitas do build `a6d39891` (`-Theme gelo
-PublicModelEnabled true -DeskShellEnabled true -AttachmentsEnabled true -MatterChipsEnabled true -OcrEnabled false
-SavedResearchEnabled true -AgenticWorkspaceEnabled true -CaseWorkspaceEnabled true`): build
`459a5f62-a0d1-429c-866e-fb3fba6c0680`, digest `sha256:2d654600…`. As revisões `forgelex-api-prod-f3da757-459a5f62` e
`forgelex-closure-hml-private-f3da757-459a5f62` recebem 100%
([recibo](docs/operations/deploy-receipts/2026-12-01-2350Z-f3da757-publicado.md)).

**Verificação feita.** Script: `/health`, `/readyz`, `/mcp` sem token (401) e logs sem 5xx. Depois: página inicial no
gelo com o título do site novo, sem o bloco da Pasta, texto "Excluir de vez esta conversa" no pedaço da Mesa e
`POST /api/agentic/executions/:id/purge` sem token responde 401.
**Não verificado:** uso autenticado por Boni (seção 8), exclusão de ponta a ponta em produção.

**Atenção.** Depois da primeira exclusão de conversa em produção, não reverter para revisão anterior a `f3da757` (o
diário passa a ter intenção de conversa e a revisão anterior bloquearia a API). Hoje a reversão para `ccf866a` ainda é
segura só enquanto nenhuma conversa tiver sido excluída.

## Publicação anterior — 28/11/2026: SHA `ccf866a`

**Aprovação.** Boni autorizou a publicação em 28/11/2026, depois de ler o resultado do `deploy-from-main.ps1 -DryRun
-Theme gelo -PublicModelEnabled true` (sem impedimentos; CI de `main` verde em `ccf866a`; sem migration entre `2f4cc7e`
e `ccf866a`). Publicado pelo roteiro oficial às 19:02 UTC de 28/11: build `a6d39891-85fc-4e5a-add8-cb020ac9ff1b`,
digest `sha256:a5a93d7e…`. As revisões `forgelex-api-prod-ccf866a-a6d39891` e
`forgelex-closure-hml-private-ccf866a-a6d39891` recebem 100% do tráfego. Flags de build iguais às de `2f4cc7e` (tema
`gelo`, modelo público ligado, sem `-PublicOrigin`: o domínio do site não mudou). Recibo e comandos de reversão:
[recibo](docs/operations/deploy-receipts/2026-11-28-1902Z-ccf866a-publicado.md). Inclui #222 (redirecionamento do
domínio antigo, inerte enquanto `FORGELEX_LEGACY_HOSTS` não for definida), #223 (estrutura do caso só nos bastidores),
#224 (encerramento da Frente A) e #225 (estrutura Claude Code/Codex).

**Verificação feita.** A verificação do script passou em `https://nexojuris.ia.br` depois da troca de tráfego.
**Não verificado:** a seção 8 do checklist (uso do site autenticado por Boni).

**Regra da seção 0, item 6:** a virada de domínio (item 14, D2) não sai na mesma semana do tema gelo; não antes de
04/12/2026.

## Publicação anterior — 28/11/2026, 01:34 UTC: SHA `2f4cc7e` (tema gelo e site novo ligados)

**Aprovação.** Boni autorizou a publicação em 27/11/2026, depois de ler o resultado do `deploy-from-main.ps1 -DryRun
-Theme gelo -PublicModelEnabled true` (sem impedimentos; CI de `main` verde em `2f4cc7e`; sem migration entre `81d0557`
e `2f4cc7e`). Publicado pelo roteiro oficial às 01:34 UTC de 28/11: build `78d162ae-c43d-48bb-9bb3-59ae6979f57a`,
digest `sha256:06869725…`. As revisões `forgelex-api-prod-2f4cc7e-78d162ae` e
`forgelex-closure-hml-private-2f4cc7e-78d162ae` recebem 100% do tráfego; o script conferiu que só a imagem e
`FORGELEX_SOURCE_SHA` mudaram. Flags trocadas de propósito: `_VITE_FORGELEX_THEME=gelo` (V6) e
`_VITE_FORGELEX_PUBLIC_MODEL=true` (V5A). Recibo e comandos de reversão:
[recibo](docs/operations/deploy-receipts/2026-11-28-0134Z-2f4cc7e-publicado.md). Inclui #219 (ajustes do gelo, logo),
#220 (documentação) e #221 (imagem de prévia social).

**Verificação feita.** Página inicial de `https://nexojuris.ia.br` aberta depois da troca, com o logo novo e o título do
modelo novo. **Não verificado:** a seção 8 do checklist (uso do site autenticado por Boni).

## Publicação anterior — 25/11/2026: SHA `9ccb9e7`

**Aprovação.** Boni autorizou a publicação em 25/11/2026, depois de ler o resultado do `deploy-from-main.ps1 -DryRun`
(sem impedimentos; CI de `main` verde em `9ccb9e7`; sem migration entre `6fe4f75` e `9ccb9e7`). Publicado pelo roteiro
oficial, com fim às 23:45:41 UTC: build `91643cad-d0a3-408e-914f-cfaff315e449`, digest `sha256:25dd5c1a…`. As revisões
`forgelex-api-prod-9ccb9e7-91643cad` e `forgelex-closure-hml-private-9ccb9e7-91643cad` recebem 100% do tráfego; o script
conferiu que só a imagem e `FORGELEX_SOURCE_SHA` mudaram. Tema `classico`, demais flags iguais às do build anterior.
Recibo, revisões anteriores e comandos de reversão:
[recibo](docs/operations/deploy-receipts/2026-11-25-2345Z-9ccb9e7-publicado.md). Inclui todo o código de 17/11 a 25/11
(lista abaixo; item 18 da seção 1A do plano unificado) e a correção do conector. O journal de migrations segue em 57.

**Verificação feita.** Depois da troca: `/readyz` 200; `/mcp` sem token em 401 com `resource_metadata`; registro OAuth em
201. Boni reconectou o conector no Claude, e `forgelex.connection_status` respondeu `authenticated: true` com
`oauth_access_token` às 23:51:46 UTC. **Não verificado:** a seção 8 do checklist (uso do site autenticado por Boni) não
foi feita nesta publicação.

**Incidente do conector (25/11/2026).** O projeto Supabase de produção estava pausado (`INACTIVE`), e o registro OAuth
respondia 503. Com autorização de Boni, o projeto foi reativado. Em seguida, o Auth do Supabase passou a recusar tokens de
cliente OAuth em `GET /auth/v1/user/oauth/grants` (403), e todo `/mcp` respondia 401. Correção no #213: a API consulta a
autorização vigente pela função `forgelex_api.oauth_grant`
([`supabase-oauth-grant-lookup.sql`](ops/gcp/production/supabase-oauth-grant-lookup.sql), já aplicada), só com a chave
secreta. Boni configurou a Data API para expor **somente** o schema `forgelex_api`, sem tabelas: a chave pública recebe
401 na função e 406 em `public`. Se o projeto estiver no plano gratuito, nova pausa por inatividade derruba o login do
site e o conector.

**Publicado em `9ccb9e7`** (de 17/11 a 25/11; detalhes no [registro único de execução](docs/architecture/2026-11-10-mesa-guiada-execucao.md)):

- **Frente V (tema gelo):** V0 a V5A e a preparação da V6, atrás de `VITE_FORGELEX_PUBLIC_MODEL` e da flag do tema; produção
  continua no tema clássico. Aceite visual A19 dado por Boni em 17/11.
- **Frente U:** U1 e U3 fechadas em 19/11; U7 partes 1 a 4 (#196 e seguintes). Em 19/11, a **trava de produto** do
  `AGENTS.md` eliminou "Dados do caso" no gelo: `/app/casos` abre a Mesa e a exclusão definitiva vive dentro dela.
- **Estrutura do caso** (desenho em [docs/architecture/2026-11-19-estrutura-do-caso.md](docs/architecture/2026-11-19-estrutura-do-caso.md);
  fatias E1 a E4, que não se confundem com a Etapa E de estabilização do plano): aba Estrutura (#202), disparo automático
  pelo relato colado e antiduplicação (#203, #204), ajuste pela conversa no contrato v13 (#208), estrutura na redação e na
  orientação guiada no v14 (#209) e PDF direto com soma das análises e divisão em trechos no v15 (#210). Só exercitada
  com agente simulado.
- **Frente A:** prompts revisados e perfis por papel selecionáveis por `workflowVersion: 16` (perfil `1.17.0`, #205); o
  padrão comercial não mudou. Avaliação jurídica e execuções pagas de cache e schemas seguem com Boni.
- **Correções:** achados da revisão editorial sem repetição (#206); diagnóstico das três falhas intermitentes do
  `e2e-product` (19/11: `database is locked` corrigida, `matter-lifecycle.spec.ts:48` com teste corrigido, porta 55432
  mitigada com porta aleatória no job).
- **Documentação:** ativação editorial e execução comercial datadas (#207); roteiro do ensaio da chave inválida do provedor
  (#211, [roteiro](docs/operations/stabilization/2026-11-24-e3-ensaio-chave-provedor-roteiro.md)).
- **Conector MCP:** autorização OAuth consultada pela função `forgelex_api.oauth_grant` (#213, incidente acima).

Nenhuma flag nova foi ligada nesta publicação: gelo, Estrutura do caso com o modelo real e perfil `1.17.0` seguem como
pendências da 1A. Plano e ordem de retomada:
[seção 1A do plano unificado](docs/PLANO.md#1a-pendências-abertas-da-mais-antiga-para-a-mais-recente-25112026).

Seções anteriores a 16/11/2026 (publicações de 03/11 a 14/11, MCP no Claude, campanha v9, correções encerradas) estão em
[docs/historico/pendencias-ate-2026-11-16.md](docs/historico/pendencias-ate-2026-11-16.md).

## Publicação anterior — 16/11/2026: SHA `6fe4f75` (Daybreak, registro corrigido)

Boni autorizou commit, push e deploy. Os PRs #153–#158 (um por subsistema) e os de acompanhamento da revisão
(#159–#162, #164, #165) foram integrados em `main` (último: #165, SSE, em 15/11/2026 05:20 UTC; `main` em `bbda500`).
Junto entrou o #163 (`research memo` por apps conectados via OAuth, só dentro do MCP), que não é correção Daybreak. Em
16/11 entraram o #168 e o #169 (Codex, busca STJ). Checklist de deploy:
[docs/operations/daybreak/2026-11-16-deploy-checklist.md](docs/operations/daybreak/2026-11-16-deploy-checklist.md).

**O Daybreak está em produção.** Em 16/11/2026 (UTC): backup sob demanda às 13:14:40 (`1794834880818`, `SUCCESSFUL`); as
migrations `persistence-0042`, `persistence-0043` e `billing-ledger-0011-refund-recovery` aplicadas às 13:17:20–21 por um
Job temporário, que depois foi apagado (journal **54 → 57**; **nenhum dado afetado**: 0 entregas de webhook, 0 corpos de
resposta gravados, 0 pedidos de reembolso); `af13b1c` (inclui o #168) publicado das 15:11 às 15:13 e `6fe4f75` (inclui o
#169) das 18:13 às 18:15. A revisão era `forgelex-api-prod-6fe4f75-92e59198`, com 100% do tráfego e
`FORGELEX_SOURCE_SHA=6fe4f75…`. Registro completo, com horários e fontes:
[docs/operations/daybreak/2026-11-16-execucao-migrations-e-publicacao.md](docs/operations/daybreak/2026-11-16-execucao-migrations-e-publicacao.md).

**Correção deste registro.** Este bloco dizia que nada estava publicado, e isso era falso desde as 15:11 UTC. Os PRs #170 e
#171 também afirmaram que a contagem 54 → 57 do checklist estava errada; **era erro meu**, e o Job mostrou 54 → 57 (a lista
completa tem 57 IDs: persistência 43, a 0041, ledger 11 e análise 2). O checklist foi corrigido.

**Não verificado:** a verificação manual da seção 8 do checklist (feita por Boni, sem compra nem reembolso reais); quem
executou (as ações aparecem na conta do gcloud de Boni, sem distinguir humano de ferramenta); a saída do script de
publicação; o percentual de tráfego do serviço de encerramento. Compras e reembolsos reais e o encerramento dos achados no
Daybreak seguem fora da autorização.

**Busca STJ (#168 e #169, Codex), em produção desde `af13b1c` e `6fe4f75`.** Se a classificação por relevância estoura o
prazo, a busca devolve os julgamentos mais recentes com os mesmos filtros e `ordering=JUDGMENT_DATE_DESC`; termos de um
dígito deixam de ser descartados; o ranking tem 6 s quando o plano estima 10.000 candidatos ou mais; a minuta salva não pede
mais descarte de edição ao versionar. Sem migration. Conferido sobre `6fe4f75`: build, ESLint e Prettier do CI, suíte
completa (2.405 testes) e a busca em PostgreSQL 16 real (28 passaram, 1 pulado). Latência com o corpus de produção não
medida aqui. O pior caso do banco, 30 s de ranking mais 8 s da alternativa, cabe no limite de 45 s da ferramenta; se a
alternativa também estourar, a chamada falha, sem segunda alternativa.

**CI de `main` (push, conferida em 16/11/2026):** passou em `bbda500`, `d42337d`, `af13b1c`, `6fe4f75`, `17f05ac`, `5de4813`,
`4396713`, `a4cf69f`, `cc2250e` e `039f5eb`. O push do merge do #155 (`910ba13`, 15/11) falhou no `e2e-product`: o teste
`agentic-commercial-flow.spec.ts:328` recebeu `database is locked` ao escrever direto no SQLite enquanto o servidor segurava
a trava. A mesma árvore passou no CI do PR e os pushes seguintes passaram; **a causa (escrita do teste concorrendo com o
servidor) não foi corrigida**, e o sucesso posterior não a prova: a falha é intermitente.

**Segunda instabilidade (16/11/2026, #175).** No head `94b4b82` o `e2e-product` falhou em
`tests/e2e/matter-lifecycle.spec.ts:48` (campo "Texto do documento" desabilitado, `fill` estourou os 60 s); numa única nova
execução do job, sem mudança de código, passou. O diff não tocava interface e `main` estava verde. **Causa não encontrada**;
a repetição verde não a prova. Se reaparecer, investigar o `refresh` atrasado que o teste simula, sem repetir às cegas.

## Ferramentas de publicação e de migrations (16/11/2026, em `main`)

Duas ferramentas substituem trabalho que, no Daybreak, foi feito à mão. Ambas entraram em `main` pelos PRs
[#174](https://github.com/junior-aguiar-eng/ForgeLex/pull/174) (`cc2250e`) e
[#175](https://github.com/junior-aguiar-eng/ForgeLex/pull/175) (`039f5eb`), com a CI de `main` verde nos dois pushes. Uso e
armadilhas: `ops/gcp/production/README.md` (seções "Publicação em um comando" e "Migrations em produção").

- **Recibo de publicação (#174).** `deploy-from-main.ps1` grava `docs/operations/deploy-receipts/AAAA-MM-DD-HHMMZ-<sha7>-<resultado>.md`
  (SHA, build, digest, revisões antes e depois, flags lidas, motivo da falha, reversão). **Não commita**: Boni revisa e
  commita o arquivo junto com a aprovação. O recibo não prova migrations, verificação manual, autoria nem aprovação. Falhas
  antes do passo 7 não geram recibo.
- **Ferramenta de migrations (#175).** `apps/api/src/operations/migration-command.ts`, na imagem da API, com `inspect`,
  `apply --allow=<id>` e `verify`; `migrate-production.ps1` cria, executa e apaga o Job temporário. `apply` só roda com todas
  as faltantes autorizadas, sem ID desconhecido no journal, no banco e host esperados e com backup `SUCCESSFUL` de menos de
  120 min; o Job não tenta de novo sozinho. A imagem do Job vem do `build-from-main.ps1`, não de um `-NoTraffic` com migration
  pendente (a revisão nova recusa subir com `MIGRATIONS_PENDING`).

**Não verificado (vale ler antes do primeiro uso real).** Não havia `pwsh` onde foram escritos; a parte PowerShell só foi
exercitada pela CI. O `gcloud` em si **nunca foi exercitado**: criar, executar e apagar o Job, o formato real de
`sql backups list` e de `logging read`, e a gravação do primeiro recibo numa publicação de verdade. Antes de depender deles:
`deploy-from-main.ps1 -DryRun`; `migrate-production.ps1 -Mode inspect -DryRun` e depois `-Mode inspect`, lendo a saída antes
de qualquer `apply`. As ferramentas não autorizam por si publicar, aplicar migration ou ligar flag: isso continua sendo
decisão e execução de Boni.

**Primeiro uso real (27/11/2026).** `migrate-production.ps1 -Mode inspect -DryRun` e, em seguida, `-Mode inspect`, com a
imagem de produção `forgelex-api@sha256:78402997…` (revisão `forgelex-api-prod-81d0557-f4629475`). O Job
`forgelex-migrate-inspect-20261127163344` foi criado, executado (saída 0) e apagado; o `gcloud run jobs list` confirmou a remoção.
Resultado: banco `forgelex`, journal com 57 entradas, `missing` e `unknown` vazios; contagens `agentic_execution_jobs` 13,
`billing_refund_requests` 0, `drafts` 6, `ledger_entries` 161, `matters` 4, `webhook_deliveries` 0. Os modos `apply` e
`verify` continuam sem uso real.

## Pendências humanas e externas

Boni avalia os ensaios operacionais e decide sobre as [comprovações fiscais e comerciais](docs/operations/stabilization/2026-10-10-fiscal-decision.md).
Conferir situação e classificação municipal, conciliação dos R$ 25, contratos efetivos e evidência de venda
quando houver evento real. A preparação foi aprovada em 10/10. O estado fiscal atual não foi consultado.

**Encerradas por Boni em 27/11.** Ensaios residuais da coleção MCP, alerta de braces e acompanhamento da lacuna
oficial do STJ. Preservar o registro da lacuna na fonte e a mitigação de dependências.
[Histórico MCP](docs/operations/stabilization/2026-10-12-mcp-live-validation.md) ·
[Conferência de dependências](docs/operations/stabilization/2026-10-24-security-dependencies.md).

Reconferência de 27/11/2026: o registry continua em braces 3.0.3 (sem versão
nova) e o `pnpm audit` não acusa braces. O audit acusou outro alerta, baixo:
`fast-xml-parser` 5.11.1 (GHSA-474x-hrwr-fgx4, CPU quadrática), dependência do
`@google-cloud/storage` 8.2.0; o lockfile passou a resolver 5.12.1, dentro da
faixa `^5.3.4` declarada, e o audit ficou sem alertas. O recurso STJ
`20240229.json` foi baixado de novo (HTTP 200, 599 bytes) com o mesmo SHA-256
`ea2537c3…7da9b46`: a lacuna segue inalterada na fonte.

## Manutenção contínua

Conferir ingestão, limpeza, exceções, contagens, backups e CI. As medições de outubro e os horários de automação
daquela época são históricos. Verificar a última execução antes de afirmar cobertura ou atualização da base.
Acompanhar latência de consultas amplas em uso representativo e conferir uma aba aberta durante a próxima promoção.

Referências:
[encerramento técnico e recibo](docs/operations/stabilization/2026-10-09-technical-pending-closure.md),
[retenção e mitigação](docs/operations/stabilization/2026-10-09-audit-residual-closure.md),
[remediação publicada](docs/operations/stabilization/2026-10-07-audit-remediation-publication.md),
[provas humanas](docs/operations/stabilization/2026-10-07-operational-proof-checklist.md),
[dependências](docs/operations/stabilization/2026-10-07-build-dependencies.md).
