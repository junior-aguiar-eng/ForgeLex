# ForgeLex — Histórico de auditoria e validações

> As evidências abaixo valem para as datas indicadas. Consulte o [progresso](docs/PROGRESSO.md) e o
> [último estado publicado](PENDENCIAS.md#estado-publicado-atual) para a retomada.

## Estado publicado — 05/11/2026

PR #103 integrada e SHA `a5d97628f0a63e26f3c6eb72ba5cd4444a332ee9` publicado
após os seis checks da CI. API e serviço de encerramento recebem 100% do tráfego
nas revisões `forgelex-api-prod-a5d9762` e
`forgelex-closure-hml-private-a5d9762`, com o mesmo digest.
Backup manual `1793909132283` concluído; migrations 0037 e 0038 aplicadas;
journal remoto conferido com 51 entradas, sem pendências ou IDs inesperados.

**Editor comercial desativado nos dois serviços**, conforme decisão de Boni:
`FORGELEX_EDITORIAL_COMMERCIAL_ENABLED=false`. Auto-migration permanece
`false`. As flags comerciais preexistentes foram preservadas.
Readiness e rotina de encerramento responderam 200 nas novas revisões.
[Recibo, digest, verificações e limites](docs/operations/agentic-workspace/2026-11-05-publication.md).

A ativação editorial, novos ensaios pagos e a avaliação de patches não vazios
continuam separados. Não houve teste autenticado completo da interface nem de
aba previamente aberta neste deploy. Avisos de listeners na inicialização
estão registrados no recibo, sem diagnóstico de vazamento de memória.
Os estados locais e sem publicação abaixo são históricos das respectivas etapas.


## Publicação do `025f6dd` — 01 e 02/11/2026

Fonte `025f6dd438ecfd78079b4688fd076e476da74ce9` (PR #101), seis checks da CI
aprovados. Build `8bac55c3-c246-4bff-9e31-9174836cd9a9` (`git archive` do SHA),
imagem `sha256:4a5cec7d55e248e01ccca52f6da64ae0f895c068c9a93b3464c1cb0393fdf3c9`.
API `forgelex-api-prod-025f6dd-r2` e serviço privado
`forgelex-closure-hml-private-025f6dd-r2` a 100% desde 02/11 às 16:34–16:35Z
(primeira promoção às 01:21Z, desfeita por Boni por interpretação equivocada,
sem problema técnico). Só `FORGELEX_SOURCE_SHA` mudou na configuração; nenhuma
flag, nenhuma migration, `FORGELEX_AUTO_MIGRATE=false`.

Verificado: na API candidata, por rota temporária aditiva removida ao final e
confirmada nos logs da própria revisão, `/readyz` `status=ready`, `GET /mcp` 405
e `POST` de `initialize` sem credencial 401; `/hub`, `/ratione` e o domínio
iguais antes/durante/depois; URL map final idêntico à cópia de restauração;
rotina de encerramento com HTTP 200 na revisão nova; sem `ERROR` na janela
consultada. **Não verificado:** o 200 autenticado do serviço privado na revisão
promovida (aceita a evidência da revisão anterior com a mesma imagem). Sem
chamada paga, sem execução agêntica ou comercial de ponta a ponta.
[Recibo, linha do tempo e limites](docs/operations/agentic-workspace/2026-11-02-publication.md).

## Migration `persistence-0036` — 31/10/2026

`persistence-0036-agentic-admission-deadline` aplicada ao banco publicado após o
backup manual `1793470643209` (`SUCCESSFUL`), em uma transação com `lock_timeout`
de 3 s e auto-migration desligada; journal de 48 para 49 entradas, contagens de
tabelas iguais antes e depois. A `billing-ledger-0010-commercial-inference` já
estava registrada desde 30/10. O backfill dos prazos e o índice parcial não
foram demonstrados no banco publicado, só no ensaio local.
[Registro](docs/operations/agentic-workspace/2026-10-31-migration-0036-aplicada.md) ·
[plano e ensaio](docs/operations/agentic-workspace/2026-10-31-migration-0036-plano.md).

## Revisão `commercial-7abf606` — 30/10/2026 (sem recibo próprio)

Build `4dda49b5-a366-461d-90a5-82d7d535ad2a` (fonte
`7abf60625e3ee81d21b685ecd4fcceb74f3c5a6a`, imagem
`sha256:f7650ba610f007b6381bf3d5f2f3f2481dc7f589b23da15876aa0581ef9c0945`);
revisões `commercial-7abf606` da API e do serviço privado criadas em 30/10 às
20:54Z e 20:52Z. Esta entrada vem de inspeção em 01/11, não de recibo: o
repositório não traz backup, verificações nem ensaio dessa publicação. A API
tinha as flags agêntica e comercial ligadas, interface agêntica no build e
instância sempre ativa; o serviço privado, tudo desligado. Ver o recibo
pendente em [PENDENCIAS.md](PENDENCIAS.md) e o
[manual da execução comercial](docs/operations/agentic-workspace/commercial-execution.md).

## Publicação da reconciliação — 30/10/2026

Fonte `dc68fcb0fb0cf8fc892157842829e5b1a5cd0d00` (PR #81), CI pós-merge
aprovada. Build `bf7e7a9f-c504-4303-8256-8cd142cb4ab1`; backup manual
`1793372457666` antes de sete migrations aditivas (journal de 40 para 47);
revisões `forgelex-api-prod-agents-dc68fcb` e
`forgelex-closure-hml-private-agents-dc68fcb`, flags agêntica e de piloto
desligadas; alertas de disponibilidade e 5xx; backup restaurado em instância
isolada e removida. Aprovação do ensaio sintético e da base comercial por Boni
no mesmo dia, sem ativação de interface.
[Registro](docs/operations/agentic-workspace/2026-10-30-publication.md) ·
[recibo verificável](docs/operations/agentic-workspace/2026-10-30-publication-proof.json).

## Dependências de segurança — publicadas em 24/10/2026

PR #78 integrada em main `6499eb0`; seis checks aprovados na PR e
pós-merge. Zod 4.6.7 com conversão nativa e regressões dos contratos, SDKs MCP
e dependências corrigidas. 948 testes aprovados, 18 ignorados, sem novos skips;
audits de produção e completo sem alertas conhecidos na consulta desta entrega.

API `forgelex-api-prod-deps-6499eb0` e worker
`forgelex-closure-hml-private-deps-6499eb0` em 100%, após inventário/testes
no container, candidata e revisão comercial sem tráfego. Oito probes públicos
aprovados após a limpeza; IAM, configuração e Scheduler preservados.
Nenhuma migration reaplicada, AUTO_MIGRATE=false e 47 arquivos locais intactos.
O advisory de braces foi retirado pelo upstream em 23/10; a mitigação permanece.
[Recibo, provas e limites](docs/operations/stabilization/2026-10-24-security-dependencies-publication.md). Homologação nos hosts reais e avaliação
jurídica continuam com seus limites anteriores.

## Correção do Hono — registro da publicação de 20/10/2026

Main `e93a508`, PR #76 e seis checks pós-merge aprovados. Build
`1565888e-a88b-43ff-ac50-4124d734dac2` concluído; inventário do artefato
confirmou 183 manifests de pacotes e Hono ausente no runtime. O lockfile usado
no build resolve Hono 4.13.11. Candidata pública e revisão comercial passaram
por oito probes cada antes da promoção, com traces nas revisões corretas.
Worker privado: readiness autenticada 200 e acesso anônimo 403.

API `forgelex-api-prod-hono-e93a508` e worker
`forgelex-closure-hml-private-hono-e93a508` atenderam 100% até a publicação de 24/10. Oito probes públicos
passaram após a limpeza; IAM e Scheduler preservados, três requisições
regulares do Scheduler com 200. Nenhuma migration reaplicada, AUTO_MIGRATE=false
e 47 arquivos locais preservados. Recursos temporários removidos.
[Recibo, limites e evidências](docs/operations/stabilization/2026-10-20-hono-publication.md).

## Camada analítica — publicação (18/10), conferência final (20/10/2026)

PR #75 integrada em `cabf504040833ffd1af3f134761b0cb9f6eb6e32`; seis jobs
aprovados na PR e em main. Build `63bd9baf-2c4b-4734-81b6-e4a4f7506572`
concluído; imagem `sha256:c9d7e344f8db9d326f4348902ce033c9f774d7c2ca58702ede36f63b6c85202c`.
Backup manual `1792347340554` SUCCESSFUL antes das duas migrations analíticas;
40 migrations no banco produtivo, sem aplicação automática no startup.

Candidata e revisão comercial passaram por 13 checks autenticados cada,
incluindo isolamento, cobrança promocional, replay e combo. Conteúdo privado
sintético expurgado, chaves removidas e perfis desabilitados; recibos financeiros
sintéticos conservados. Nenhuma compra ou cobrança de dinheiro real realizada.
Worker privado atualizado para expurgar as tabelas analíticas, com IAM preservado.
Promoção pública em 18/10 às 18:45:23 UTC; 100% do tráfego confirmado em 20/10.
Seis probes públicos aprovados novamente, assets idênticos à candidata.

[Recibo, evidência estruturada e limites](docs/operations/stabilization/2026-10-18-analise-publication.md).
Ensaios técnicos por API key não homologam a camada analítica dentro dos hosts
ChatGPT/Claude nem a qualidade jurídica dos resultados.

## Camada analítica — preparação local para publicação (18/10/2026)

Base `3657a63`, worktree isolado `analise-publication-readiness/SDK`.
Controle `apply`/`verify` propagado pela API, migrations analíticas opcionais no
comando explícito, CI PostgreSQL em banco dedicado e procedimento de
reconciliação manual. Testes de interrupção conservam a proteção contra nova
execução/cobrança. Evidências, comandos e limites no
[registro desta preparação](docs/operations/stabilization/2026-10-18-analise-publication-readiness.md).

`pnpm test`: saída zero, 923 aprovados e 18 ignorados. Build, lint e tipos
aprovados. PostgreSQL 18.6 temporário: dez testes de cobrança/interrupção e
smoke de migrations/expurgo aprovados. CI configurada com PostgreSQL 16;
o resultado remoto fica registrado na PR abaixo. Nenhum skip foi adicionado.

Boni autorizou commit, push, PR e integração em main condicionada à aprovação
de todos os checks em 18/10. Implementação `dd87fc3`, enviada na
[PR #75](https://github.com/junior-aguiar-eng/ForgeLex/pull/75), que registra
o resultado remoto e a integração. Não houve migration remota, deploy,
ativação ou ensaio faturável nesta entrega. Os registros seguintes conservam
o escopo de suas datas.

## Camada analítica — correções e estabilização (14/10/2026)

Branch `codex/fix-analise-six-issues` sobre `a3af1f6`, em worktree isolado.
Correções dos seis achados no módulo analítico e encerramento de conta, com testes
de regressão e PostgreSQL temporário. Sem alteração de produção.
Entrega Git na [PR #74](https://github.com/junior-aguiar-eng/ForgeLex/pull/74),
com commit, push e integração autorizados por Boni nesta conversa em 14/10.
Suíte geral local aprovada após correção dos workers: `pnpm test`, saída zero,
912 testes aprovados e 18 ignorados; build, lint e tipos aprovados.
[Evidências, verificações e limites](docs/operations/stabilization/2026-10-14-analise-six-fixes.md).

## Leitor e pesquisas salvas nos aplicativos reais — 12/10/2026

Ensaio ChatGPT encerrado em 12/10 às 01:53:32 UTC (11/10, 22:53:32 em
Maceió). Boni autorizou uma pesquisa de R$ 0,20 e seu salvamento; 20 decisões,
uma vaga, reabertura no site/ChatGPT, salvamento repetido pelo MCP sem duplicar,
resultados completos e ordem conservados. Leitor embutido, painel e tela cheia,
navegação, fonte e cópia manual confirmados; cópia automática falhou. Cancelar
exclusão conservou o item, sem executar exclusão. Boni aprovou a apresentação
real do ChatGPT: “ficou perfeito no chatgpt”.

Em 12/10, Boni comprovou leitor no Claude Web e Desktop; no Desktop, precisou
pedir expressamente o painel. A investigação no Web confirmou três conexões
Claude sem permissão de coleção. Após autorização expressa somente para a
mais recente, listagem e reabertura das 20 decisões funcionaram; permissão
persistiu após recarregar o site, preservando ChatGPT e mantendo as outras
duas Claude desligadas. O aviso do painel antigo desapareceu ao reabrir a
coleção. Escrita no Claude e coleção no Desktop ainda não foram ensaiadas.

Boni autorizou a publicação destes registros em 12/10. Incremento documental,
sem nova migração, deploy, pesquisa faturável ou concessão de acesso. Os
registros abaixo conservam os limites históricos da data de cada publicação.
[Recibo consolidado e limites](docs/operations/stabilization/2026-10-12-mcp-live-validation.md).

## Pesquisas salvas e leitor MCP — publicado (11/10/2026)

Autorização expressa de Boni para vistoria, commit, push, integração, migração
e deploy desta entrega. PR #68 integrada em `5be473d0e1566f1956971247cf26da9cd9224415`;
seis checks aprovados na PR e em main. Build `d51805f1-581b-4d92-a231-8a7d7a94a269`
SUCCESS, digest `sha256:61a12a3fba72bc726cb15d61455d8db45e43fa0238dafcd8052c212a2a2b13d1`.
Revisão `forgelex-api-prod-saved-5be473d0`, 100% do tráfego e cobrança normal.

Backup manual concluído antes da migração aditiva 0030: PostgreSQL 16.15,
38 migrações, nenhuma pendente, três novas tabelas. Candidata sem tráfego e
versão promovida passaram nos 15 probes previstos; readiness com oito checks
verdadeiros e leitor idêntico ao build aprovado. Navegador mostrou a nova
apresentação. Nenhum erro grave nos registros da janela observada.

Local: 839 testes aprovados, 18 ignorados, 21 de persistência/concorrência,
cinco de pesquisas salvas/MCP Apps e 38 de acessibilidade; regressões dos
fluxos preservados aprovadas. Os 47 arquivos locais anteriores estão intactos.
Não foram executadas pesquisas pagas nem concedidas permissões a contas reais.
CRUD autenticado em produção e leitor dentro do ChatGPT/Claude não foram
ensaiados; o conector disponível pediu nova autenticação. Desativação por
controles preserva coleções; rollback precisa conservar o tratamento das novas
tabelas no encerramento e na restauração.
[Registro e evidências](docs/operations/stabilization/2026-10-11-saved-research-publication.md).

## Site focado em MCP — publicado (11/10/2026)

Boni autorizou commit, push, PR, integração e deploy. PR #66 integrada em
`a6672d49eb167bc0b2c43b6da728ae946feb2b03`; seis jobs da CI da PR e desse main
aprovados. Build canônico `2815de4e-5d39-4f21-b329-745d4ae068f1` SUCCESS;
digest `sha256:5526af77173638a1dd6e259e02e11b3121837c2f8db7139be209c6e262145b5d`.
Revisão `forgelex-api-prod-site-a6672d49`, 100% do tráfego. Promoção 5/25/100
com 470 probes sem erros; readiness final com oito checks verdadeiros.

Navegador em produção: seis aliases redirecionados a Conectar IA, dez telas
preservadas renderizadas e 376 requisições sem fila/casos ou erros de console,
com captura completa. Mobile em 390 px sem overflow. Aba anterior ao deploy
recuperou pelo botão Atualizar página após 404 de chunks antigos.
Status MCP gratuito/OAuth comprovado no Codex na nova revisão; ChatGPT/Claude
validados antes da publicação, sem novo ensaio desses hosts após o deploy.

Backend, conexão Cloud SQL, configuração Supabase e grants preservados;
sem migration, restore, operação financeira ou execução de retenção nesta
publicação. Os 47 arquivos locais protegidos continuam intactos. Recursos
temporários próprios removidos; revisão anterior disponível para rollback.
[Registro, limites e recibo](docs/operations/stabilization/2026-10-11-site-mcp-publication.md).

## Braces/STJ após aprovação fiscal — 10/10/2026

Boni aprovou FISCAL-2026-10-10.v1 expressamente no escopo descrito;
aprovação registrada sem presumir execução de cadastro ou apuração.
Consulta externa às 14:00:17 UTC: braces latest 3.0.3, alerta #11 aberto e
sem versão corrigida; STJ com os mesmos 599 bytes inválidos. Audit prod:
zero alertas; audit completo: somente braces na exceção vigente, zero outros
acionáveis. 51 testes aprovados em cinco arquivos (patch/audit, manifest,
skip de ingestão e freshness). Sem nova correção executável identificada,
atualização de dependência, deploy ou ingestão; correção upstream em acompanhamento.
[Tratamento e limites](docs/operations/stabilization/2026-10-10-external-pending-review.md)
e [recibo](docs/operations/stabilization/2026-10-10-external-pending-review-proof.json).

## Análise fiscal para decisão de Boni — 10/10/2026

Base main `8c1820a`, após PR #64. Boni confirmou autoria, propriedade,
exploração direta, ausência de empregados e de registro empresarial/MEI.
Inscrição municipal de autônomo não foi confirmada por essa declaração.
Preparada [proposta FISCAL-2026-10-10.v1](docs/operations/stabilization/2026-10-10-fiscal-decision.md)
com fontes oficiais consultadas, distinção entre regra/exceções de equiparação,
IR, ISS, transição IBS/CBS e conservação dos comprovantes por categoria.
O recibo histórico comprova cobrança real de homologação de R$ 25;
ausência declarada de pagamentos de clientes não equivale a movimento financeiro zero.

Boni aprovou expressamente FISCAL-2026-10-10.v1 no escopo descrito em 10/10;
decisão de preparação encerrada. Não foram atribuídos enquadramento
definitivo, cadastro municipal, isenção ou tributo apurado. Sem alteração de
saldo, cadastro, declaração, retenção técnica ou política publicada. Braces e
STJ não foram reavaliados nesta frente. Alterações documentais locais.

## Priorização humana e consulta externa — 10/10/2026

Base main `105cf77a3962a1ff09dfdcfa4528eb235f52bbe6`, após integração da
PR #63. Boni declarou operação como pessoa física e ausência de pagamentos
de clientes. Preparado roteiro fiscal, contratual e de ensaios humanos, sem
certificar classificação tributária, aceite contratual ou execução de ensaio.
Boni revogou expressamente a exigência interna de segundo revisor em 10/10:
é o único avaliador e aprovador humano em todas as frentes, incluindo ações
sensíveis, decisões jurídicas/fiscais, contratos e segurança. A regra está em
[AGENTS.md](AGENTS.md) e substitui gates antigos de avaliação por terceiros.
Protocolos de suporte e retenção foram adequados; evidências continuam
necessárias e são avaliadas pelo próprio Boni. Busca nos fontes da API, web,
packages, scripts e CI não identificou gate de executor/revisor distintos.
A referência a uma Ltda. foi retirada do README; termos aprovados preservados.

Consulta somente leitura às 13:21:35 UTC: braces latest 3.0.3, alerta #11 aberto
e versão corrigida não indicada; STJ respondeu 206 e informou recurso de
599 bytes, hash idêntico ao registro de 09/10 com erro na linha 24.
Sem atualização de dependências, ingestão, operação financeira ou deploy.
Alterações desta frente são documentais; não houve nova suíte de produto.
[Roteiro e critérios](docs/operations/stabilization/2026-10-10-human-external-pending-priority.md)
e [recibo externo](docs/operations/stabilization/2026-10-10-human-external-pending-proof.json).

## Reconciliação documental e higiene local — 10/10/2026

Base `117b7d0` de `origin/main`; revisão documental em
`codex/docs-repository-hygiene`, no checkout original do SDK. README, índice,
plano mestre, continuidade e backlog reconciliados com as entregas publicadas
e o encerramento técnico de 09/10. Evidências antigas conservam suas datas e
escopos; não foram tratadas como novas homologações.

Conferência somente leitura: CI de main `38004022329`, seis jobs aprovados;
runtime `forgelex-api-prod-audit-5aca51e`, 100%; readiness e shell DataJud
autenticado responderam 200. O shell não comprova consulta real ao CNJ.
Sem execução nova de testes de produto, operação faturável ou mutação remota.

Inventário de 58 branches salvo em bundle com histórico completo verificado.
54 branches locais integradas e sem worktree associado retiradas; restam cinco,
incluindo a nova branch documental e os dois históricos exclusivos. Quatro
worktrees preservados; `document-reader` pertence a outro chat e não pôde ser
vinculado para arquivamento. Commit e push da documentação autorizados por
Boni na branch indicada. Sem remoção de branches remotas, arquivos locais,
PR, merge, migration ou deploy nesta manutenção.
[Registro e recuperação](docs/operations/stabilization/2026-10-10-documentation-repository-hygiene.md).

## Encerramento técnico — 09/10/2026

PR #61, código `720e23c`, integrada em `86156a0`; seis checks aprovados na CI
`38002383045`, 794 unitários, 17 condicionais ignorados, 130 E2E e 25 testes
específicos PostgreSQL. Validação local adicional com 33.759 candidatos passou.
Revisão independente sem Critical/Important; assertion nova de metadados
isolados tem escopo explicitado no registro.

Migration 0029 aplicada às 23:09:04 UTC, backup concluído, mesmo advisory lock
da ingestão, DDL/journal atômicos, timeouts limitados. Índice válido/pronto;
zero migrations pendentes após aplicação. O plano produtivo usa Index Only
Scan nos metadados, zero Heap Fetches; a mesma consulta passou de 20,3 s para
13,3–16,5 s nas amostras, mantendo os resultados. Não equivale a p95/cache frio.
Fonte oficial malformada reconferida no prefixo, linha 24; sem alteração do
corpus. Readiness/shell 200, runtime `forgelex-api-prod-audit-5aca51e`, 100%,
sem deploy HTTP ou alteração de capacidade/custo da instância.
[Registro e recibo](docs/operations/stabilization/2026-10-09-technical-pending-closure.md).

## Pendências residuais — 09/10/2026

Mitigação local versionada de braces 3.0.3, com prewalk iterativo e limite de
profundidade antes de compile/expand/stringify; audit completo incluído na CI.
Alerta upstream não descartado. Revisão independente identificou dois Important
no filtro de audit, corrigidos com RED/GREEN; 30 testes focados aprovados.

Boni autorizou explicitamente a política de limpeza 90/180/1827 dias. Inspeção
imediata, configuração e execuções apply manual e pelo Scheduler comprovadas;
zero conteúdo removido nas duas execuções. Job diário às 8h; worker HTTP
desabilitado; 12 backups listados dentro da janela de 35 dias. Automação de
acompanhamento recriada às 15h, somente leitura de recibos e configuração.

Boni opera sozinho e ainda não dispõe das comprovações fiscais/contratuais/
comerciais. Não declarar esses gates concluídos. Runtime do site permanece
`forgelex-api-prod-audit-5aca51e`, 100%; esta mitigação altera ferramentas de
build e CI, sem mudança no comportamento da API ou da interface.
[Registro e limites](docs/operations/stabilization/2026-10-09-audit-residual-closure.md).

PR #60, CI `37991979881` no código `c0a2d3c`: seis checks aprovados, 794
unitários e 130 E2E, 17 condicionais ignorados. PostgreSQL isolado comprova
cortes/exceções, preservação financeira e restauração. Os serviços de CI usam
o espelho Docker Official Image no ECR Public após duas falhas de download
por limite anônimo do Docker Hub; não foi mudança de banco em produção.

Os blocos abaixo são históricos; o estado atual está em [PENDENCIAS](PENDENCIAS.md).

## Remediação da auditoria de 07/10 — integrada e publicada

Base `8ba33e0`, branch `codex/audit-remediation`. Bloqueio de filtros durante
lifecycle, preservação de diagnósticos, dois advisories corrigidos, Pesquisa →
Caso e inspeção segura de retenção implementados. `pnpm test`: 764 aprovados e
17 ignorados; research 10/10; lifecycle 5/5; complemento mobile/Axe/reutilização
1/1. Inspeção remota somente leitura: zero elegíveis e reserva histórica sem
débito correspondente. Revisão independente do núcleo sem achados P0–P2.
PR #58 integrada em `5aca51e52cd315822e80bff7d29eaa7a48960724`. CI da PR
`37685459561` e de main `37686335218`: seis jobs aprovados; main com 764
unitários aprovados, 17 condicionais ignorados e 130 E2E. Smoke PostgreSQL
isolado comprova inspeção somente leitura, cutoff exato, correspondência com
purge e preservação de saldo. Job diário às 8h com OAuth; duas inspeções reais
aprovadas, zero elegíveis; apply e worker público desabilitados.
Runtime `forgelex-api-prod-audit-5aca51e`, 100%, digest/tráfego/readiness
verificados após promoção 5/25/100; sem migration. O job de inspeção adicionado
ao final teve parse e execução verificados pelo executor; não integra o recorte
do parecer independente do núcleo. Os limites humanos permanecem abertos.
[Publicação e recibo](docs/operations/stabilization/2026-10-07-audit-remediation-publication.md).
[Registro](docs/operations/stabilization/2026-10-07-audit-remediation.md) ·
[Backlog vigente](PENDENCIAS.md). Os blocos abaixo preservam evidências históricas.

## Consolidação documental e Git — registro anterior à publicação (07/10/2026)

O checkout de main foi atualizado até `origin/main` (`9439524`). Todo trabalho
pendente foi versionado e enviado em branches separadas: incremento de conexões,
correções históricas dos P2 e cópias originais dos planos de 03/10. O desenho
aprovado e o plano de conferência agora apontam para as publicações efetivas
das PRs #46/#47/#49, sem tratar implementação concluída como pendência.
Não houve merge, migration ou deploy nesta consolidação.
[Branches, estados e limites](CONTINUIDADE.md).

## Identificação das conexões de IA — publicado (07/10/2026)

Branch `codex/case-ai-connection-identity`, base `9439524`, checkout isolado
`C:/Users/Boni Jr/.codex/worktrees/document-reader/SDK`. Nome/data distinguem
autorizações; identificação técnica sob demanda, situação de acesso por caso
e instrução de reconexão. Não escolhe conexão automaticamente nem transfere
permissão. Refresh com renovação/remoção invalida a prévia e conserva material.
Revogação identifica a autorização antiga pela data.

Build, lint e typecheck aprovados; Vitest frontend **155 aprovados**, 29 arquivos,
com `pnpm exec vitest run apps/web --exclude 'tmp/**'` para excluir o clone
temporário da publicação anterior. Dois novos cenários E2E RED antes/GREEN
depois; três novas E2E com nomes/datas idênticos, renovação/remoção e permissão
antiga revogável. Revisão independente sem achados P0–P2.

Suíte completa final `pnpm test:e2e:case-ai`: **8 E2E aprovados**, com arquivo
SQLite exclusivo por execução e sem instrumentação adicional. Experimento
anterior com arquivo exclusivo também passou nos oito testes. Execuções com
SQLite em memória apresentaram consultas falhando após conflito de adoção e
no bootstrap; causa indeterminada, não corrigida no produto. Adoção passou
isoladamente. Instrumentação removida. Os diretórios sintéticos do ensaio ficam
na pasta temporária do sistema. A limpeza automática foi concluída antes da
integração: oito E2E reexecutados e nenhum novo diretório remanescente.
Sem ensaio novo em host externo real;
o diretório renovado é simulado no navegador, com grants/negativas MCP locais.
Código commitado em `85d1c22` e enviado ao GitHub na branch indicada.
Integrado pela PR #56 em `a23cc07` e publicado na revisão `forgelex-api-prod-connection-a23cc07`,
com 100% do tráfego. CI da PR e de main aprovada, sem migration.
[Registro operacional](docs/operations/stabilization/2026-10-07-case-ai-connection-publication.md).

[Comportamento e limites](docs/product/case-ai-connection-identity.md).

## Leitura de documentos e fontes — publicado (07/10/2026)

Para retomar o projeto, começar pelo [resumo de continuidade](CONTINUIDADE.md).

Branch `codex/document-reader`, base `a5543239b0fb26c9ce10ac0e82276a2762525fc5`,
checkout `C:/Users/Boni Jr/.codex/worktrees/document-reader/SDK`. O checkout
antigo `codex/p2-search-chunk-recovery` e suas alterações foram preservados.

Casos oferece **Abrir documento**, com texto integral salvo, versão, busca e
navegação por parágrafos. Rascunhos oferece **Conferir fonte** por referência
documental da versão salva; **Ver ponto** documental abre o mesmo painel.
O leitor usa a versão citada, destaca a âncora e preserva título/texto/citações
em edição. Arquivo/lixeira continuam legíveis pelo acesso web retido;
exclusão definitiva e ausência de versão recebem indicação de indisponibilidade.
Reutiliza GETs existentes, sem alterar APIs, banco, MCP ou permissões.

Validação local confirmada:

- `pnpm test` (inclui build): **761 aprovados, 17 ignorados**, 147 arquivos
  aprovados e dois ignorados. `pnpm lint` e `pnpm -r run typecheck`: sem erros.
  `git diff --check`: sem problemas.
- Vitest direcionado: **41 testes aprovados**, em cinco arquivos, incluindo
  os sete novos testes de texto/busca, DOCX, acesso documental, recebimento
  de referências e serviço de conferência.
- `pnpm test:e2e:document-reader`: **4 aprovados**. Inclui API/MCP locais
  reais com sessão sintética, edição preservada, versão fixada sem consulta
  à atual, zero escritas ao ler fontes, busca, teclado, estados de ciclo de
  vida, falhas/repetição e respostas tardias. Axe sem violações no painel;
  screenshots de celular/desktop e âncora citada inspecionados.
- Conferência: **9 aprovados**, incluindo reprodução determinística do painel
  sem fato após contexto desatualizado. RED antes da correção; GREEN após abrir
  o rascunho com atualização do contexto e guardas de seleção. A ordem exata
  das respostas na primeira falha intermitente não foi reconstruída.
- Regressões finais: documentos **4** e case-ai **5** aprovados. Com leitor
  e conferência, **22 E2E** aprovados nesta rodada.
- Revisão independente, incluindo correção de contexto: sem achados P0–P2.
  Cobertura completada para citação não salva e término da resposta tardia.

[Comportamento, contratos e limites](docs/product/document-reader.md).

PR #54 integrada em `0dc9ec5230099b2a28a3f1423a0bf39bf0694950`. Seis jobs
aprovados na PR e em main. Backup `1791387692996` concluído; Cloud Build
`b7ebff93-dcae-4687-93e5-b08334e9f16a` aprovado. Revisão
`forgelex-api-prod-reader-0dc9ec5`, 100% do tráfego após dez verificações
identificadas e promoção 5/25/100: 157/157/156 sondas, janelas de 133/132/132
segundos. Na etapa final, somente a revisão nova foi observada. Configuração
preservada, sem migration. Recursos temporários removidos às `16:13:44Z`.
Rollback: `forgelex-api-prod-lifecycle-ui-326a96e`.

Percurso real no Claude: documento totalmente sintético autorizado, leitura
por MCP e novo rascunho com duas seções/seis referências fixadas. Na interface
publicada, fonte abriu a versão 1/parágrafo 2; busca, Escape e edição preservada
confirmados. Edição salva como versão 2, mantendo seis referências à versão
documental original. Conferência registrou documentos localizados e sinalizou
ausência de fatos/fontes jurídicas; aprovação jurídica não foi concedida.
Leitura integral também confirmada pela entrada de Casos.

O DOCX real, indicado pelo usuário na área de trabalho, foi inspecionado por
ZIP/XML: versão 2, edição de teste salva, duas seções, seis fontes fixadas na
versão documental 1 e revisão humana pendente. O evento de download não foi
capturado pelo controle do navegador; a confirmação veio do arquivo salvo.
Não houve avaliação visual de paginação no Word. Ambas as permissões sintéticas
foram revogadas e uma nova chamada real `case.get_context` recebeu
`CASE_CONTEXT_NOT_AUTHORIZED`, sem nova leitura. Caso, documento e rascunho
preservados. O ensaio também identificou duas conexões “Claude” após reconexão:
selecionar a conexão nova resolveu a leitura inicialmente vazia. Esse é o
próximo incremento de UX proposto, sem transferir permissões automaticamente.

[Registro operacional](docs/operations/stabilization/2026-10-07-document-reader-publication.md).
[Recibo sem segredos](docs/operations/stabilization/2026-10-07-document-reader-publication.json).

## Arquivo, lixeira e exclusão — publicado e homologado (06/10/2026)

PR #51 integrada em 26c6b8c; PR #52 esclarece apenas mensagens de listas vazias. Código publicado 326a96e2569d17e6462674f684197e02f03cdd98, revisão forgelex-api-prod-lifecycle-ui-326a96e, com 100% do tráfego em https://nexojuris.ia.br. Rollback forgelex-api-prod-lifecycle-26c6b8c. Seis jobs aprovados nas CIs finais de ambas as PRs e de main; PostgreSQL 16 com oito verificações e pg_dump/pg_restore real antes da reaplicação das exclusões. Backup anterior, migration explícita 0028, journal externo/âncora e promoção 5/25/100 comprovados. Recursos temporários removidos.

Menus discretos permitem arquivar, enviar à lixeira, restaurar e excluir definitivamente. Revisão independente sem achados abertos; quatro E2E locais e ensaio móvel/Escape aprovados. ChatGPT e Claude recusaram acesso após arquivo/lixeira e permaneceram bloqueados após restauração sem nova autorização. Somente o documento sintético expressamente confirmado foi excluído definitivamente; banco, journal e verificação de resíduos corroboraram a conclusão. Caso e outro documento preservados, permissões IA revogadas, rascunho na versão 4 e zero operações financeiras durante o ensaio.

[Matriz e limites](docs/product/matter-lifecycle-validation.md); [registro operacional](docs/operations/stabilization/2026-10-06-matter-lifecycle-publication.md) e [recibo sem segredos](docs/operations/stabilization/2026-10-06-matter-lifecycle-publication.json). A homologação nativa ocorreu em 26c6b8c; o código posterior altera somente mensagens. As seções antigas abaixo registram publicações anteriores.

## Recebimento de textos da IA — publicado e homologado (06/10/2026)

A terceira frente foi integrada pela PR #49, SHA `ebad9b2`, e publicada em
`https://nexojuris.ia.br`. Revisão `forgelex-api-prod-draft-ai-ebad9b2`, com
100% do tráfego; rollback `forgelex-api-prod-case-ai-def36af`. Os seis jobs
passaram na CI da PR e de main, incluindo as 13 verificações PostgreSQL de
recebimento/concorrência. Backup concluído antes da migration explícita 0027;
`FORGELEX_AUTO_MIGRATE=false` preservado. Candidata identificada em logs e
promoção 5/25/100 concluídas. Recursos temporários desta rodada removidos.

ChatGPT e Claude, em suas conexões existentes, enviaram um texto sintético
cada e repetiram a chave sem duplicação. A versão humana atual foi preservada
até a adoção explícita de cada recebimento. Fontes documentais na versão 1,
conferência pendente de revisão humana e histórico preservado no editor.
Após revogação, ambos recusaram uma nova chamada real com a chave original.
A auditoria PostgreSQL corroborou dois recibos, quatro chamadas bem-sucedidas,
duas adoções, duas recusas, permissões revogadas na revisão 4 e zero operações
financeiras desde o início do ensaio. Nenhum material real ou pesquisa paga.

Evidências, correção do gate de dependências e limites dos ensaios:
[registro operacional](docs/operations/stabilization/2026-10-06-draft-ai-publication.md)
e [recibo](docs/operations/stabilization/2026-10-06-draft-ai-publication.json).
O ponto menor do nome específico do aplicativo no editor permanece adiado.
As seções locais abaixo registram etapas anteriores à publicação.

## Recebimento de textos da IA — implementação local (06/10/2026)

Checkout isolado `C:/Users/Boni Jr/.codex/worktrees/draft-review/SDK`, branch
`codex/retorno-producao-ia`, base `9e74b7f29ccc2be04d0a702c541149ea0d789875`.
As Tasks 1–5 implementam permissão explícita/destino, recibos transacionais,
`draft.save_from_ai` gratuito, referências fixadas e adoção consciente no editor.
Commits: `ce2a021`, `3ffbd78`, `a05a919`, `47619e2` e `d20cbd5`.
A Task 6 acrescenta o smoke PostgreSQL, restore gate, cobertura do envelope MCP
e documentação. Especificação e plano aprovados ficam em `docs/superpowers`.

Provas locais: `pnpm lint`, `pnpm build` e `pnpm -r run typecheck` concluídos.
`pnpm test:e2e:case-ai`: 5 aprovados; `pnpm test:e2e:draft-review`: 8 aprovados;
`pnpm test:e2e:documents`: 4 aprovados. Esses ensaios cobrem sessão sintética,
recebimento/replay, texto seguro, edição preservada, conflito/adoção, novo
rascunho sem revisão automática e DOCX com fonte documental.

`node scripts/smoke-draft-ai-postgres.mjs`: 13 verificações aprovadas no
PostgreSQL 16 de container exclusivo desta tarefa, porta local 55439, com
tenant sintético e limpeza escopada. Inclui migrations idempotentes,
permissão antiga desabilitada, envio simultâneo idempotente, conflito de chave,
versão documental fixada/derivação humana, versão aprovada preservada,
numeração concorrente humana/externa, adoção comparada, rollback de insert,
cancelamento aguardando bloqueio real, ambas as ordens de revogação/commit
e restauração/exclusão dos recibos. O job `postgres` da CI passa a executar
esse runner no serviço de testes existente.

`pnpm exec vitest run`: 711 aprovados e 17 ignorados, 131 arquivos aprovados
e dois ignorados. A primeira rodada apresentou EPERM na exclusão de uma
fixture SQLite no Windows; a repetição isolada confirmou a falha e o teste
de consulta passou a usar SQLite em memória, sem mudança no armazenamento
do produto. A repetição completa passou. A revisão independente do intervalo
`9e74b7f..7cb239c` encontrou três pontos importantes: proveniência entre
usuários, identidade do buffer após conflito e ordinal da citação. Foram
corrigidos em `aeeabb14b67c118591cb76bd4ad707bdeb0b8502`, com testes RED→GREEN
e nova regressão completa. O ensaio adicional também corrigiu a abertura
pelo recibo antes de completar o carregamento das fontes do caso.
O nome específico do aplicativo no editor permanece como ponto menor adiado.
Registro completo: [execução e decisões](docs/product/draft-ai-receiving-validation.md).
Este registro não afirma CI remota, integração,
migration de produção, publicação ou homologação do retorno nos hosts reais.
Esses gates continuam pendentes para esta frente. As provas anteriores das
frentes 1/2 abaixo não homologam esta nova escrita.

Uso e limites: [recebimento de textos](docs/product/draft-ai-receiving.md).

## Revisão e contexto do caso — publicação e ensaios reais (05/10/2026)

As frentes 1 e 2 foram integradas pela PR #46 e publicadas no domínio
`https://nexojuris.ia.br`, SHA `7a216a8b0266a005e2438862140a106eac99ae23`,
revisão `forgelex-api-prod-case-ai-7a216a8`, com 100% do tráfego.
As seis verificações da CI da PR e de main passaram. PostgreSQL 16 aprovou
as migrations 0025/0026 e o smoke de 14 verificações, incluindo review runs
e concorrência de leitura/revogação. A CI de main aprovou 681 testes unitários
(17 ignorados) e 113 testes de navegador. Backup e migrations explícitas
precederam a promoção 5/25/100; AUTO_MIGRATE continua desativado.

ChatGPT e Claude, com suas conexões OAuth existentes e catálogo atualizado,
leram documento sintético em nove páginas e um fato selecionado, recusaram
documento excluído e novas leituras/cursores antigos após revogação pelo site.
A auditoria de produção corroborou 18 leituras documentais, duas permissões
revogadas na revisão 2 e nenhuma operação financeira desde o início do ensaio.
Não foram usados documentos reais nem pesquisa faturável. A concessão OAuth
nativa não foi refeita nesta rodada; sua proteção contra reaproveitamento
continua coberta pelos testes automatizados, sem alegar ensaio nativo.

**Correção da PR #47 integrada, publicada e ensaiada:** os seis jobs da CI
da PR (`37372822624`, head `3f0f808`) e de main (`37380834265`, SHA `def36af`)
passaram, incluindo PostgreSQL e produto. Os cancelamentos anteriores por
falta de runner foram superados. O Cloud Build `aea2107e-98d1-4ce6-a5ef-f4b729fffaab`
produziu a imagem validada na candidata sem tráfego e promovida em 5/25/100.
A revisão atual é `forgelex-api-prod-case-ai-def36af`, com 100% do tráfego.
O rollback é `forgelex-api-prod-case-ai-7a216a8`; não houve nova migration.
Nas novas chamadas reais, ChatGPT e Claude receberam `CASE_CONTEXT_NOT_AUTHORIZED`
e a orientação para conferir "Usar este caso na IA", sem conteúdo do caso.
Lista vazia e recusas de manifesto/documento, com e sem cursores antigos,
confirmadas nos dois hosts. A mensagem opaca do Claude foi substituída pelo
corpo explicativo; seus cartões de ferramentas corroboraram os retornos.
Nenhum erro de servidor encontrado na janela final consultada; identidade,
100% do tráfego e remoção da tag temporária confirmados no recibo.

Jobs, rota/backends/NEG e tag temporários foram removidos. O caso sintético
permanece com ambos os acessos revogados. Evidências e limites:
[registro operacional](docs/operations/stabilization/2026-10-05-case-ai-publication.md)
e [recibo](docs/operations/stabilization/2026-10-05-case-ai-publication.json).
As seções locais abaixo descrevem a etapa anterior à publicação.

## Contexto autorizado do caso na IA — implementação local (05/10/2026)

Segunda frente do plano aprovado: em Casos, **Usar este caso na IA** permite
escolher uma conexão autorizada, selecionar documentos/fatos/provas/teses/fontes,
conferir a prévia e permitir acesso. **Permissões da IA** permite revogar.
Não há seleção inicial automática. A prévia identifica a versão documental;
novos documentos e versões não ampliam a autorização automaticamente.

OAuth ativo autentica o aplicativo; o grant de contexto é separado, por
tenant, usuário, aplicativo, concessão `granted_at`, caso e revisão. Gerenciar
exige sessão web. As três ferramentas `case.list_shared`, `case.get_context`
e `case.read_item` só leem a seleção e filtram também vínculos indiretos.
Leitura usa política FREE, sem carteira, chave idempotente, replay privado ou
débito. O caso não precisa ter consumido créditos. Pesquisa mantém a política
existente. Não há recebimento de minutas nesta frente.

Worktree: `C:\Users\Boni Jr\.codex\worktrees\draft-review\SDK`;
branch `codex/contexto-caso-ia`, base
`7c075ec6830899a50be3bea7a7a2b9fcb113afe8`. Alterações locais, ainda sem commit.
Checkout original com trabalho P2 preservado.

Validações locais:

- `pnpm test`: build aprovado; 668 testes aprovados e cinco ignorados,
  124 suítes aprovadas e duas ignoradas.
- `pnpm lint` e `pnpm -r run typecheck`: aprovados.
- E2E contexto: 3 aprovados, com navegador/API/SQLite/Auth sintética;
  seleção, prévia, chamadas MCP gratuitas, exclusão de novos documentos,
  outro aplicativo, revogação/cursor antigo e persistência após reload.
- Conflito real entre abas mantém escolha e exige atualização; escrita
  duplicada bloqueada. Resposta atrasada não atravessa o caso. ESC/foco,
  390/1280 px, ausência de overflow e Axe sem violações no painel.
- Regressões E2E: documentos 4, conferência de rascunhos 8 e onboarding
  MCP 28 aprovados. Rodada de onboarding com colisão de artefatos descartada;
  repetição isolada aprovada.
- Revisão independente: dois Important e um Minor corrigidos e encerrados,
  sem achados remanescentes nos deltas. Revalidação de concessão/grant após
  auditoria, envelope MCP inteiro limitado a 24 KiB, número de versão visível.
  Revisor executou 8 testes focados; coordenador verificou 17 testes focados,
  inclusive fontes selecionadas, vínculos filtrados e versão anterior fixa.
- `node --check` dos servidores/smoke modificados: aprovado. Smoke PostgreSQL
  inclui grants concorrentes, leitura, revogação e cleanup. Execução PG pendente:
  Docker daemon ausente e nenhuma URL de banco de teste isolado disponível.
  Job PostgreSQL existente em CI executa `pnpm test:postgres`; precisa passar
  antes de integrar. SQLite não comprova PostgreSQL.

Evidências locais: `.superpowers/sdd/2026-10-05-contexto-caso-ia/` contém logs,
ledger e capturas. Contrato/uso/ensaio real: `docs/product/case-ai-access.md`.
Migration aditiva `persistence-0026-case-ai-access` testada localmente;
permissões incluídas no purge de encerramento de conta.

Nenhum novo commit, push, migration remota, deploy ou chamada de geração paga.
ChatGPT e Claude reais não foram homologados com esta branch. O roteiro para
ensaio gratuito em cada aplicativo está documentado e requer endpoint atualizado
publicado e confirmação pontual antes da concessão OAuth real. Validação local,
PostgreSQL, integração, publicação e uso no host são gates distintos.

## Conferência de rascunhos — implementação local (03/10/2026)

Primeira frente do plano aprovado: conferência explicável de referências,
fatos/provas e estrutura, com execuções por versão, histórico recolhido e
correção contextual no editor. O servidor reconsulta referências cadastradas
no acervo persistido; localização automática e confirmação humana são distintas.
Ausência no acervo não demonstra inexistência; indisponibilidade gera execução
incompleta. Aprovação exige conferência ALL mais recente completa, sem bloqueadores,
da versão e contexto correspondentes, com revalidação transacional.

Proteção de edição inicial/não salva, respostas antigas e falha de salvamento;
fontes diretas e por provas, ESC/foco, apresentação em 390/1280 px e histórico
sem substituir a edição. Vínculo gravado permanece confirmado se sua releitura
falhar. Decisões simultâneas têm um vencedor e erro de domínio para o perdedor;
leituras do resultado permanecem na transação para evitar retry após commit.

Worktree: `C:\Users\Boni Jr\.codex\worktrees\draft-review\SDK`;
branch `codex/conferencia-rascunho`, base
`ac4af32ba1368d35a413759cda6747b368979aeb`.
Commit local autorizado por Boni em 05/10/2026; o hash da entrega consta do Git.
Checkout original com trabalho P2 preservado.

Validação final depois das correções da revisão independente:

- `pnpm test`: build aprovado; 651 testes aprovados e cinco ignorados,
  118 suítes aprovadas e duas ignoradas.
- `pnpm lint` e `pnpm -r run typecheck`: aprovados.
- `pnpm test:e2e:draft-review`: oito aprovados, navegador Chromium local,
  autenticação/acervo sintéticos e persistência SQLite real.
- `pnpm test:e2e:documents`: quatro aprovados, regressão PDF/DOCX.
- Axe sem violações nos recortes testados; capturas mobile/desktop inspecionadas.
- Revisão independente por inspeção: sem Critical/Important pendentes.
- `node --check scripts/smoke-postgres.mjs` e `git diff --check`: aprovados.

Migration aditiva `persistence-0025-draft-review-runs` e expurgo de conta
incluem as execuções. Smoke PostgreSQL ampliado para revisão, reexecução,
histórico e decisões concorrentes. **PostgreSQL não executado localmente**:
daemon Docker indisponível e nenhuma URL de banco de teste isolado identificada.
O check PostgreSQL existente em CI deve passar antes da integração.

Entrega local: sem push, PR, migration remota ou publicação; sem chamadas
a modelo pago. Frentes de contexto pelo MCP e retorno da produção não implementadas.
Guia: `docs/product/draft-review.md`; desenho e plano aprovados em
`docs/superpowers/`. Logs locais em
`.superpowers/sdd/2026-10-03-conferencia-rascunho/release-local-*.log`.

## Consulta processual — navegação interna publicada (03/10/2026)

Menu autenticado agora abre `/app/consulta-processual` dentro do workspace,
reutilizando o formulário gratuito, com sessão, menu e navegação preservados.
Página pública `/consulta-processual` continua disponível sem cadastro.
55 testes unitários e 16 E2E locais aprovados; build/lint/typecheck.
PR #43/main com seis checks aprovados. Fonte `dbaf5cd156b680e564d0b3e7cb974c0456a8fb2b`.
Cloud Build `05626dee-570c-481d-98c3-45848d4b0801`: SUCCESS;
digest `sha256:6353563902d06b5e261b3bee85a60dd2b65a8e6a9762e47fd136f42adb65d430`;
revisão `forgelex-api-prod-datajud-dbaf5cd` a **100%**.
16 E2E na candidata e 16 no domínio normal (fixtures), com teclado,
reload, voltar/avançar, menu mobile e acessibilidade. Inspeção visual
375/1440 px. 57 readyz 200 em 120 s, com logs da nova revisão.
Configuração preservada, helpers removidos, sem migration/consulta real.
Rollback: `forgelex-api-prod-datajud-b639b57`. P2 original preservado.
Evidência: `docs/operations/stabilization/2026-10-03-datajud-workspace-navigation.md` e prova JSON correspondente.

## Consulta processual — seletor publicado (03/10/2026)

Página e navegação gerais, seletor `TJAL — Alagoas` e configuração central
dos tribunais integrados. A seleção não consulta nem cobra; resultado
identifica seu tribunal. Outros tribunais exigem integrar seu endpoint e
acrescentar a configuração, preservando a mesma tela. API TJAL, banco,
faturamento, autenticação e prazos de 60/75 s preservados.
12 testes unitários e 14 E2E locais aprovados; build/lint/typecheck.
PR #41/main com seis checks aprovados. Fonte `b639b5755292841a708cb2549eabb979411ee359`.
Cloud Build `ea830490-b7cc-48c5-aec0-743bc3045547`: SUCCESS;
digest `sha256:3cfb253cf9706e69cbc6040adf33d48812af12084366837dae30d147ed730448`;
revisão `forgelex-api-prod-datajud-b639b57` a **100%**.
14 E2E na candidata e 14 no domínio normal aprovados (fixtures), com
teclado, acessibilidade/layout e inspeção visual em 375/1440 px.
57 readyz 200 em 120 s, logs da revisão publicada. Configuração
preservada e helpers removidos. Sem migration ou novas consultas reais.
Rollback: `forgelex-api-prod-datajud-8f19255`. P2 original preservado.
Evidência: `docs/operations/stabilization/2026-10-03-datajud-court-selector.md`.

## DataJud — correção publicada (03/10/2026)

Incidente confirmou formato incompleto legítimo na fonte e lentidão,
sem evidência de interrupção por horário. Metadados nulos/ausentes e
códigos textuais normalizados; prazos API/navegador 60/75 s, uma chamada
gratuita e sem retry automático. Número, sigilo e identidade estritos.
46 testes específicos e 14 E2E locais aprovados; build/lint/typecheck.
Suíte integral serial anterior ao último ajuste: 631 aprovados/cinco
ignorados. PR #39/main com os seis checks aprovados.

Fonte de código `8f19255ae16b84f5fa2d256d717b07ad9d6bfc55`;
Cloud Build `489bdc49-6df4-461f-a7f2-8f36d9d4ee27`: SUCCESS.
Digest `sha256:9db89ed4a2f27b316e22f16cf78b5e363068e74a0f71aa28748f77bf27e47530`;
revisão `forgelex-api-prod-datajud-8f19255` a **100%**.
14 E2E na candidata e 14 no domínio normal aprovados (fixtures).
Consulta preenchida real HTTP 200, 3 registros em 7.681 s,
FREE/zero créditos/no-store, sem conteúdo processual nos recibos.
Readiness observado por 122 s com logs da nova revisão;
configuração preservada e helpers temporários removidos. Sem migration.
Rollback: `forgelex-api-prod-datajud-bd5d224`. P2 original preservado.
Evidências e limites: `docs/operations/stabilization/2026-10-03-datajud-response-compatibility.md`.

## DataJud TJAL — consulta gratuita integrada e publicada (03/10/2026)

Tela pública `/consulta-processual` implementada em `codex/datajud-tjal`,
com menu público/workspace, resultado identificado e cliente anônimo,
independente de cadastro ou saldo. Limite por IP reconhece somente o
balanceador explicitamente configurado, com ingress restrito.
13 E2E públicos aprovados, com fixtures e acessibilidade responsiva.
Suíte integral: 627 testes aprovados/cinco ignorados, exit 0; build,
lint e typecheck aprovados. PR #36 integrada em
`bd5d224d140ae93b8e83db7d8247149a92f88f3e`, com seis checks aprovados
na PR e em main. Cloud Build `ddc1855a-af81-4405-932c-4383428b2855`:
SUCCESS; digest `sha256:6fa2906a8c584d4a12c7f6559224eda7e7e10cb5f977579d55af68154c560eac`.
Revisão `forgelex-api-prod-datajud-bd5d224` a **100%** em
https://nexojuris.ia.br/consulta-processual. Sem migration nova.
Configurações preexistentes preservadas; chave pública CNJ somente no
backend e balanceador `34.160.73.22` explicitamente confiável.

13 E2E no frontend remoto da candidata e 13 novamente no domínio normal,
com respostas fictícias, aprovados. Cloud Run → CNJ: `match_none` HTTP 200
às `2026-10-03T04:41:21.995Z`, zero processos/nenhuma operação faturável.
Primeiras tentativas da fonte tiveram 429 e timeout; não contam como sucesso.
Observação a 100%: 58 readyz 200 em 121,946 s, todos confirmados na nova
revisão. API gratuita rejeita entrada inválida com 400/FREE/zero créditos;
histórico, conta financeira e status MCP sem credencial continuam 401.
Rollback: `forgelex-api-prod-audit-30c94de`. Checkout P2 original preservado.
Rota/backend/NEG/tag temporários e job de verificação removidos; revisão
mantida a 100%, zero logs ERROR na conferência final. Recibo sanitizado:
`docs/operations/stabilization/2026-10-03-datajud-publication-proof.json`.
Evidências e limites: `docs/operations/stabilization/2026-10-03-datajud-public-interface.md`.

## DataJud TJAL — endpoint gratuito em branch isolada (02/10/2026)

Primeira etapa de backend em `codex/datajud-tjal`, baseada em main
`a1e717a554f3d03be9c3cffcc711b43902ce0536`. Nova consulta pública
`POST /api/v2/datajud/tjal/process`, sem conta, saldo, assinatura,
operação financeira ou armazenamento permanente. OpenAPI e configuração
da chave pública somente no backend. Checkout P2 original preservado.

Build, lint e typecheck aprovados. `pnpm test --maxWorkers=1` passou:
618 testes aprovados/cinco ignorados, exit 0. A primeira execução geral
teve erro de worker e foi descartada como gate de aprovação.
35 testes específicos aprovados com dados fictícios; verificação gratuita
do endpoint oficial por `match_none` retornou HTTP 200, sem processos.
Interface e publicação ainda pendentes nesta etapa. Evidências e limites:
`docs/operations/stabilization/2026-10-02-datajud-tjal-endpoint.md`.

## Auditoria corretiva do estado atual — integrada e publicada (02/10/2026)

PR #34 integrada em `30c94de67dfc0a4a95420f079bdac46eaa0ee5d4`, com os
seis checks da PR e de main aprovados. Corrigidos classificação de timeout
como pagamento, vínculo da chave ao usuário/filtros e replay REST/MCP,
aprovação por versão e recuperação de telas lazy. Checkout P2 original
preservado. Suíte local: 583 testes aprovados/cinco ignorados; build, lint,
typecheck e testes PostgreSQL aprovados.

Cloud Build `b51683ea-9a36-4877-a4ad-6ae2ed8955b4`: SUCCESS; digest
`sha256:a504e57f7b0e783a7276cef2f168b5430b76d969c19ef4eb791b5a437201d485`.
Revisão `forgelex-api-prod-audit-30c94de` a **100%** em
https://nexojuris.ia.br. Migration aditiva
`billing-ledger-0008-request-fingerprint` aplicada antes da aplicação,
às `2026-10-03T01:13:32.245Z`, preservando contagens de histórico,
operações e débitos. Rollback: `forgelex-api-prod-research-01fedab`,
podendo manter a coluna adicional.

Projeção compacta e prazos SQL/ferramenta/reserva de 40/45/60 s.
Consulta direta somente leitura com a imagem nova: 20 julgados de 2025
em 16,819 s, sem operação faturável. O incidente anterior tinha zero
débitos associados. Oito E2E passaram no frontend remoto da candidata
e oito novamente no domínio normal; Auth/API/saldo eram fictícios e locais.
Observação a 100%: 162 readyz 200 em 121,459 s, confirmados na nova revisão;
14 rotas finais retornaram 200. Configuração operacional preservada.

Evidências, limpeza dos recursos temporários e limites:
`docs/operations/stabilization/2026-10-02-current-state-audit.md` e recibo
JSON associado. Sem alteração de infraestrutura, estorno ou novo
armazenamento permanente dos resultados.

## Pesquisa, histórico e ano do julgamento — integrados e publicados (02/10/2026)

PR #32 integrada em `01fedabe1daf366ffb7a2508df73876e731dc8a7`, com os seis
checks da PR e de main aprovados. Cloud Build
`6d4cbc00-c018-4e4c-bd7e-979bbc97ab11`: SUCCESS; digest
`sha256:9bbaaf29abe153e8381162a6d4d10ad1b9eb28e2662a2222e5101cfe19ea129e`.
Revisão `forgelex-api-prod-research-01fedab` a **100%** em
https://nexojuris.ia.br. A migration aditiva
`persistence-0024-research-judgment-year` foi aplicada antes da aplicação,
às `2026-10-02T23:16:34.892Z`; coluna nullable e contagens de histórico e
débitos preservadas. Rollback: `forgelex-api-prod-documents-fbe32b2`,
podendo manter a coluna adicional.

Sete E2E passaram no frontend remoto da candidata e dois fluxos principais
passaram novamente no domínio normal após a promoção. Auth/API, SQLite,
saldo e jurisprudência desses ensaios foram locais e fictícios; nenhuma
consulta paga foi executada em produção. Observação a 100%: 162 respostas
readyz 200 em 121,6 segundos, confirmadas nos logs da nova revisão;
14 rotas finais retornaram 200. Configuração operacional preservada;
rota, backend, NEG, tag e job temporários removidos. Inventário e logs
conferidos às `2026-10-02T23:48:30Z`, sem entradas ERROR da nova revisão.
Checkout P2 original preservado, sem novo armazenamento permanente de
resultados ou estorno automático.

Evidências e limites:
`docs/operations/stabilization/2026-10-02-research-publication.md` e recibo
JSON associado. O registro local abaixo descreve a etapa anterior; seus
gates de integração e publicação foram cumpridos nesta etapa.

## Pesquisa, histórico e ano do julgamento — entrega local (02/10/2026)

Plano implementado na branch `codex/research-history-year`, isolada de
`origin/main` em `dd8ce234fece8b02dac4c1f2827af33935b7f17f`, no worktree
`C:\Users\Boni Jr\.codex\worktrees\document-io\SDK`. Checkout P2 original
preservado. Histórico e exemplos somente recuperam filtros; Consultar
inicia outra cobrança. Agrupamento mantém contagem e última consulta;
extrato mantém cada débito. Ano opcional integrado nas duas telas, REST e
MCP, pela data de julgamento antes do limite. Avisos, tarifa da API e cópia
confirmada; bloqueio compartilhado e retry com a mesma chave, inclusive ao
navegar. Resultados carregados permanecem em memória até encerrar a sessão.

Verificação local: 562 testes aprovados/quatro ignorados na suíte geral;
sete E2E específicos da pesquisa e 29 de MCP/fluxo principal aprovados;
38 verificações existentes de acessibilidade aprovadas. PostgreSQL 18
descartável: nove checks específicos e 12 gerais aprovados. Build, lint,
typecheck e auditoria de dependências aprovados. Sem consultas pagas em
produção nem participação de terceiros.

Esta etapa não inclui push, integração em main ou deploy. Para publicar,
aplicar primeiro `persistence-0024-research-judgment-year` (coluna nullable
aditiva), depois a aplicação. O rollback pode conservar essa coluna.
Não houve armazenamento permanente adicional de resultados nem estorno
automático. Evidências, regressões corrigidas e limites:
`docs/operations/stabilization/2026-10-02-research-history-year.md`.

## PDF textual e DOCX — integrados e publicados (02/10/2026)

PR #30 integrada em `fbe32b2ed41488c56509f8cb35dbb36609f6f582`, com os seis checks da PR e de
main aprovados. Deploy posterior autorizado por Boni: Cloud Build
`ef753b00-eeea-4505-8884-3cacd718465b` SUCCESS; digest `sha256:9a9a1a935ccc9f5d84ca5f7ac1d277b316748b873b5b615919131f7fd52996f8`.
Revisão `forgelex-api-prod-documents-fbe32b2` a **100%** em https://nexojuris.ia.br,
confirmada nos logs e no inventário de tráfego, às `2026-10-02T21:06:11.7675209Z`.
Fallback `forgelex-api-prod-a11y-b6c893c4` preservado.

Quatro E2E passaram no frontend da candidata e dois fluxos principais foram
repetidos no domínio normal após a promoção final; Auth/API e dados desses
ensaios foram locais e descartáveis, sem escrita em contas reais. Worker PDF
200/JavaScript. Promoção 5/25/100 com 645 sondas readyz 200, incluindo
nova observação de 100% após corrigir o cabeçalho HTML do smoke que havia
acionado rollback. Doze rotas finais 200 com o contrato HTTP correto.
Banco, segredos, configuração operacional e ingresso preservados; sem migration.
Recursos temporários de ensaio removidos. Checkout P2 original preservado.

Evidência e limites: `docs/operations/stabilization/2026-10-02-document-io-publication.md`
e recibo JSON associado. Os registros locais abaixo descrevem a etapa anterior
à integração e à publicação; seus gates Git/runtime foram cumpridos nesta etapa.

## PDF textual e DOCX — entrega local concluída (02/10/2026)

Escopo aprovado por Boni para execução individual e incremental: importação
de PDF textual com prévia editável e exportação DOCX da versão persistida do
rascunho. Implementado na branch `codex/document-io`, worktree
`C:\Users\Boni Jr\.codex\worktrees\document-io\SDK`, a partir de
`ace7b7a487845e2f7b3098b138037b2641a51952`. Integração à `main`, commit e push
autorizados em 02/10/2026. A entrega mantém o checkout P2 separado e compõe
um commit de funcionalidade; publicação do runtime não faz parte desta etapa.

PDF.js extrai no navegador, com limites de tamanho/páginas/texto/tempo,
tratamento de arquivos sem texto e cancelamento ao trocar de caso. O usuário
confere e salva pelo endpoint textual existente. Não há retenção do binário,
OCR, mudança de schema ou âncora PDF nativa. DOCX contém seções, citações e
identificação da versão salva; exclui edições não salvas e sinaliza revisão
pendente. O download não exige aprovação e não altera o estado da minuta.
Rascunhos carrega os casos automaticamente ao abrir.

Validação local em Node 24.19.0/pnpm 11.19.0:

- `pnpm test`: build completo aprovado; 109 arquivos de teste aprovados e
  um ignorado, 551 testes aprovados e quatro ignorados. Baseline anterior:
  548 aprovados/quatro ignorados; os três testes adicionais validam o DOCX.
- `pnpm test:e2e:documents`: 4/4 no Chromium, com API real, SQLite em memória,
  Auth local e dados sintéticos. Verificados importação/edição/persistência,
  arquivos inválidos/sem texto, limites e páginas vazias, download DOCX e
  exclusão de edição não salva. Execução final em 43,2 segundos.
- `pnpm lint`, `pnpm -r run typecheck` e build do web aprovados.
  `pnpm audit --prod --audit-level moderate`: sem vulnerabilidades conhecidas.
- Capturas do importador em 390 px e do controle DOCX inspecionadas.
  Evidências locais: `document-io-tests.log`, `document-io-e2e.log`,
  `document-io-lint.log`, `document-io-typecheck.log`, `document-io-audit.log`
  e capturas em `test-results/` (artefatos ignorados pelo Git).

O comando E2E foi acrescentado ao job existente `e2e-product` do CI, sem
criar outro serviço. Esse CI atualizado ainda não foi executado remotamente.

Critério de fechamento cumprido com verificações locais executáveis pelo
próprio autor. Testes com terceiros, Word instalado, Postgres remoto,
pagamento real e janela temporal não são gates desta entrega. Não se afirma
fidelidade em todo leitor DOCX, toda diagramação PDF ou operação publicada.
Limites e reprodução: `docs/product/document-io.md`.

Revisão de integração visual e funcional na mesma data: seletor de PDF
padronizado com `btn-secondary`, texto em português, alvo de pelo menos
44 px e indicador de foco. Os quatro E2E passaram novamente (38,7 s),
incluindo abertura do seletor e download DOCX por teclado. Axe não encontrou
violações automáticas WCAG 2.1 A/AA em `#documentos` e no conteúdo principal
do rascunho carregado. Capturas em desktop e 390 px inspecionadas, sem
overflow horizontal nos cenários testados. Lint e build web passaram após
o acabamento. O worker PDF do build foi servido pelo servidor estático real
com HTTP 200 e MIME JavaScript. Evidência: `document-io-integration-review.log`
e anexos/capturas em `test-results/`. A revisão é local e limitada a estas
superfícies; não equivale a certificação integral de acessibilidade do site.

Pré-integração Git: build e suíte completa repetidos com 551 testes aprovados,
quatro ignorados e exit code zero; houve aviso de encerramento de um worker
do Vitest. Lint, typecheck e os quatro fluxos E2E novamente aprovados.
Proteção da `main` exige os seis checks existentes, sem revisão de terceiro
obrigatória; a integração segue por PR e não inclui publicação do runtime.

## Acompanhamento não bloqueante e continuidade do projeto (02/10/2026)

Boni substituiu o gate temporal da fase 8 por acompanhamento operacional
contínuo. A fase 7 e o marco entregue permanecem fechados; não é necessário
aguardar sete dias para continuar o projeto. DataJud foi registrado como
integração futura no backlog de evolução, sem ampliar o contrato STJ atual.

Verificação diária de leitura configurada no Codex às 15h (America/Fortaleza).
Agendamento ativo não comprova execução, cobertura contínua ou sete dias
observados. Backlog P2 preservado com responsável e revisão até 09/10.
Bloqueio operacional exige P0/P1 ou divergência material comprovados e aplica-se
à release/operação afetada, sem impedir automaticamente frentes independentes.

Registro: `docs/operations/stabilization/2026-10-02-phase8-start.md`.

## Fase 7 concluída — conexão real, cobrança e acessibilidade (02/10/2026)

Guia Claude da PR #24 publicado no runtime c722b382 após CI/build e promoção
5/25/100. Defeito posterior comprovado: a recarga produtiva enviava callbacks
para localhost:3000. Corrigido na PR #25, commit 68b55fe, merge e origem runtime
`2355ce4d1e52cc637590e7997718368b20292197`; seis checks da PR e CI de main verdes.
Cloud Build `0e8ede46-5404-404a-9769-b7785b4281e2` SUCCESS; digest
`sha256:fc043005b98e6771394b28e1f83c51eb2ed9e2326d4077326f594e7f98525752`.
Revisão `forgelex-api-prod-checkout-2355ce4d` a **100%**, após 5/25/100 com
120 segundos mínimos por etapa, 473 respostas readyz 200 e oito rotas finais 200.
Fallback `forgelex-api-prod-guide-c722b382` preservado. FORGELEX_WEB_URL aponta
explicitamente para https://nexojuris.ia.br; nenhuma migration remota.

Novo Checkout de R$ 25,00 criado pela UI após a promoção a 100%:
success/failure/pending confirmados pela API no domínio público, opção Pix
visível e selecionada. Conta compradora da primeira tentativa coincide com
recebedora; botão Pagar/Gerar código desabilitado nessa sessão, sem causa
específica retornada pelo provider. Ao reabrir o Checkout sem sessão, a opção
“Sem conta Mercado Pago” permitiu selecionar Pix e gerar o código de R$ 25,00,
com vencimento exibido em 03/10 às 11h29. Outra conta não é necessária nesse
fluxo. Código e página de pagamento entregues a Boni; pagamento e crédito
ainda não comprovados nesse momento. Nenhum pagamento executado pelo agente.

Atualização financeira: Pix aprovado pelo Mercado Pago em 02/10 às 12h31min23s
(America/Fortaleza). Webhook de confirmação chegou com HTTP 200, mas foi
deduplicado indevidamente: notificações sem ID usavam somente o ID da order,
já registrado no estado processing. Conciliação baseada em leitura autenticada
da order processada, pelo BillingOperationsService existente, concluiu a compra
às 15:36:25Z. Replay da conciliação confirmou um único crédito de 2.500 centavos;
saldo de R$ 25,00, recibo e lançamento conferidos na UI. Correção do fallback
inclui status no identificador; teste reproduziu o defeito antes da alteração,
29 testes de billing passaram após a alteração, lint/typecheck aprovados.
Commit 6c03266 e PR #26 integrados após seis checks verdes. CI de main
37028940509 aprovado, origem `0f1ce2fe9ca91e507d22eb0baa90360c9cffdfc8`.
Build a3348491-5d29-47b2-8e25-de55ef15b7b4 SUCCESS; digest
`sha256:b13d0a013fe3c1db52e2110dadf57ebc113582ac3fdf633fdbb7800c39c2d98f`.
Revisão `forgelex-api-prod-webhook-0f1ce2fe` promovida a 100% após 5/25/100,
com observação mínima de 120 segundos por etapa e oito verificações finais.
Fallback `forgelex-api-prod-checkout-2355ce4d` preservado, sem migration.

Regressão do retorno observada falhar antes da correção; 17 testes de billing
aprovados, suíte completa 547 aprovados/quatro ignorados, lint/typecheck verdes.
Matriz de acessibilidade atual 38/38 e encerramento 4/4, com inspeção manual
Edge e espaçamento ampliado em seis telas. Leitor/zoom declarados por Boni
preservados; auditoria discrimina limitações por critério, sem declaração AA.
Uma aba antiga falhou ao importar chunk durante o deploy e recuperou ao
recarregar; resiliência a esse cenário permanece registrada, sem alegar correção.

Backup automático de 02/10 SUCCESSFUL e dois schedulers ENABLED: fotografia
operacional preparatória, não sete dias completos nem reconciliação financeira.
**Fase 7 concluída:** cadeia real no ChatGPT comprovada em 02/10,
search/get/verify, dois replays e um único débito de R$ 0,20; saldo R$ 24,80.
Revogação bloqueou o acesso e reconexão autorizada voltou a autenticar, gratuita.
Auditoria ampliada encontrou e corrigiu localmente overflow de espaçamento no
Hero e no acompanhamento do encerramento; 38/38 + 4/4 regressões aprovadas.
Publicação e focal produtivo concluídos: Home de 346 para 320 px e acompanhamento em 320 px
sob espaçamento ampliado. Revisão a11y-b6c893c4 a 100%, fonte b6c893c,
build `71836f10` SUCCESS e CI main `37035505975` aprovado;
457 respostas readyz e oito rotas finais com HTTP 200.
Cobertura integral WCAG não demonstrada e não alegada; P2 de busca ampla
e resiliência de aba antiga classificados com responsável/prazo no relatório. **Fase 8 como acompanhamento não bloqueante**, iniciada em 02/10 às
13h01min57s (America/Fortaleza). A referência de sete dias até 09/10 não
condiciona a entrega ou evolução e não foi declarada observada. Registro:
`docs/operations/stabilization/2026-10-02-phase8-start.md`.
Evidências: `docs/operations/stabilization/2026-10-02-phase7-continuation.md`,
recibo JSON associado e `2026-10-02-accessibility-audit.md`.

## Onboarding MCP — ChatGPT e Claude conectados (02/10/2026)

PR #22 integrada após seis checks verdes. CI do SHA integrado
`80ef69a5417431b190bb7320350ed2e44ee8b933` aprovada na tentativa 2.
Cloud Build `2a7ade8a-7e26-4042-8488-1c0090f9454b` aprovado; digest
`sha256:5778b9a594b6bab950b77778f088a41f546ac1ef9de7f63494d5f7bd634cda4d`.
Revisão `forgelex-api-prod-mcp-80ef69a5-r2` atende **100% do tráfego** após
promoção 5/25/100, com pelo menos 120 segundos por etapa e 433 respostas readyz
200. O primeiro ensaio restaurou o fallback por um cabeçalho HTML ausente no
verificador; a segunda execução concluiu as oito verificações HTTP finais.
Nenhuma migration remota. Ingress, DNS e balanceador preservados.

Supabase OAuth ativo com consentimento em `/oauth/consent`; DCR nativo
**desativado**. O gateway registra clientes confidenciais e entrega envelopes
restritos a `https://nexojuris.ia.br/mcp`; segredos e tokens nativos ficam no
servidor. Smoke anterior com gateway local/Supabase hospedado: 34 verificações.
Ensaio **HTTPS público** após promoção: **50 verificações aprovadas**, incluindo
handshake, ferramentas, conexão gratuita, refresh, revogação, isolamento do
recurso e recusa de administração da conta pelo OAuth. Saldo sintético zero;
nenhuma pesquisa jurídica ou compra. Fixtures Auth e aplicativos removidos/404;
conta SQL sintética encerrada com acesso bloqueado/401.

Lint, build e typecheck aprovados; 546 testes unitários aprovados (quatro
ignorados), matriz Chromium/axe e onboarding 63/63 e seis verificações posteriores
aprovadas. Nenhum 5xx encontrado nos logs da revisão entre 07:25:39Z e a consulta
às 07:33:03Z. Página Conectar IA observada no Edge produtivo, com a sessão original.
ChatGPT Pro/Edge instalado, conta original conectada e grant confirmado na UI
ForgeLex. Chamada real `forgelex.connection_status` pelo host retornou
`authenticated=true`, `authMethod=oauth_access_token` e `billable=false` às
07:36:46.579Z, corroborada por **Uso confirmado** na UI ForgeLex (04:36:46 local).
Nenhuma pesquisa jurídica faturável. Claude Web Pro/Edge também conectado,
com cinco ferramentas visíveis; `forgelex.connection_status` retornou acesso
OAuth válido e `billable=false` às 14:21:01.046Z, corroborado por uso auditável
às 11:21:01 local. Sua configuração usa Entrar agora e Registrar automaticamente.

Boni declarou em 02/10/2026 funcionamento esperado do leitor e do zoom. Essa
validação manual pelo responsável está registrada no escopo informado; software,
percentual e páginas não especificados. Não há declaração de conformidade AA.
A fase 7 conserva os limites da cadeia faturável no host e da auditoria completa.
Evidência: `docs/operations/stabilization/2026-10-02-claude-validation.md` e recibo JSON.

Evidências e incidentes:
`docs/operations/stabilization/2026-10-02-mcp-publication.md` e recibo JSON associado.
O commit documental posterior não muda a origem declarada do runtime.

## Fase 7 da estabilização — em andamento (01/10/2026)

Na primeira tentativa de validação no ChatGPT Pro/Edge, a descoberta OAuth
falhou: os metadados anunciavam `auth.forgelex.ai`, sem resolução DNS, e o recurso
`mcp.forgelex.ai`. Esse defeito foi corrigido na publicação de 02/10/2026 descrita
acima. A instalação no ChatGPT e a chamada gratuita foram comprovadas na mesma
execução. Em 02/10/2026, Boni informou que realizou pessoalmente a validação.
O critério foi alterado para validação individual pelo responsável do produto;
cinco participantes externos deixam de ser requisito desta fase. Não há
medição independente de tempo ou notas por item.

Auditoria local em Chromium/axe-core encontrou defeitos de contraste, nomes
acessíveis, teclado e landmarks; matriz final 38/38 e encerramento 4/4 aprovados.
Lint/build/typecheck e 534 testes unitários aprovados (quatro ignorados).
Correções e regressões estão na branch
`codex/phase7-external-validation`. Boni declarou o teste manual do leitor e
do zoom aprovado em 02/10/2026; seu escopo e os limites de auditoria completa
estão no adendo Claude. Não há declaração de conformidade AA.
Produção agora atende a origem runtime `80ef69a5417431b190bb7320350ed2e44ee8b933`;
a evidência local anterior permanece registrada com seu escopo e data.
Evidência e limites: `docs/operations/stabilization/2026-10-01-phase7.md`.
**Gate da Fase 7 aberto; Fase 8 ainda não iniciada por esta execução.**

## Fase 6 da estabilização — concluída (01/10/2026)

Execução autorizada por Boni. Correção de recuperação integrada na PR #17 após
seis checks verdes; origem runtime `0268ffcbb5bd0a3f8f6bfd15cb3bdd2875b477fa`.
Cloud Build `7c4fac25-5358-4943-982f-2f68ce70e065` aprovado, digest
`sha256:e3a31359372134b26a610a2eee6f2c228f7f4fa6951f67a04776a24774cbdf70`.
Revisão `forgelex-api-prod-phase6-0268ffcb` com 100% após promoção 5/25/100,
rollback para `forgelex-api-prod-00003-moc` e retorno observado à nova revisão.
Janela mínima de 120 segundos por etapa. Billing/encerramento habilitados;
auto migration desabilitada, ingress e balanceador preservados.

Recuperação com link novo, troca de senha, login posterior e solicitação de outro
link aprovados no navegador produtivo. REST/MCP e revogação 401 aprovados, saldo
e eventos de uso sintéticos preservados. Encerramento sintético aceito com 202,
acesso bloqueado com 401. Nenhuma compra real ou migration remota.
Local: 534 testes aprovados e 4 ignorados, público 8/8, lint/build/typecheck
aprovados; CI do SHA integrado com seis checks verdes. Nenhum 5xx encontrado
na janela consultada. Auth das fixtures removido/404, sessões rejeitadas/401.
Job temporário removido; subnet pendente da Fase 5 excluída e ausência confirmada.

Supabase Site URL corrigida para `https://nexojuris.ia.br`. Resend Free conectado,
domínio verificado e três registros DNS autorizados salvos. SMTP próprio habilitado
no projeto produtivo, remetente `ForgeLex <acesso@nexojuris.ia.br>`, porta 465 e
intervalo de 60 segundos. Escopo organizacional Auth/Projects READ + WRITE autorizado.
Recuperação pela UI e cadastro pelo método público geraram mensagens Delivered.
Boni clicou na confirmação do alias de teste; Auth confirmou o e-mail, e o login
com a senha original, bootstrap e sessão passaram. Saldo zero, encerramento 202,
acesso 401 e remoção Auth/404 comprovados; conta original preservada. Incidentes
do helper e limites de entrega/reconciliação estão registrados no adendo SMTP.
**Gate da Fase 6 fechado; validação externa e acessibilidade seguem na Fase 7.**

Evidências: `docs/operations/stabilization/2026-10-01-phase6.md`,
`docs/operations/stabilization/2026-10-01-phase6-proof.json`,
`docs/operations/stabilization/2026-10-01-phase6-smtp-proof.json` e capturas.
Os registros seguintes preservam o estado histórico da Fase 5 e fases anteriores.

## Fase 5 da estabilização — candidata validada (01/10/2026)

PRs #12–#15 integrados separadamente após os seis checks obrigatórios.
SHA integrado da matriz e da imagem: `d1e22ed370e73770b3085feefeeab076ba78152b`.
CI de main, lint, build, typecheck e audit aprovados; 533 testes aprovados e 2
integrações de providers reais ignoradas; PostgreSQL 12 controles; E2E 8/1/21/2.
A primeira suíte teve erro de worker e foi reprovada; repetição completa passou.

Cloud Build `c30673f3-6644-432d-98c0-267a56d2efbc` concluído. Digest
`sha256:b12b7be89078765c113ba42cf6e0818cf6243571a85f1ddb206e69302d913b7f`.
Candidata `forgelex-api-prod-phase5-d1e22ed3-r2`, Ready e 0% de tráfego;
`forgelex-api-prod-00003-moc` permanece com 100%. Billing, encerramento e
migrations automáticas desligados na candidata; ingress preservado.

Ensaio remoto: 28 verificações, Auth/REST/MCP e páginas aprovados, busca sem saldo
402, saldo e uso preservados, chave revogada 401. Auth sintético removido e sessão
rejeitada pela candidata com 401. Ensaio por balanceador HTTPS temporário exclusivo
da tag, já removido; URLs diretas run.app retornaram Google 404 e sua causa específica
não foi demonstrada. Job, secret, router/NAT e VM removidos; subnet ainda aguarda
liberação da reserva gerenciada (job removido até 21:48:53 UTC; janela documentada
de 1–2 horas a partir dessa remoção). Limpeza integral ainda não declarada. SBOM indisponível,
sem scan remoto afirmado.

Evidência: `docs/operations/stabilization/2026-10-01-phase5.md` e recibo saneado
`docs/operations/stabilization/2026-10-01-phase5-candidate-proof.json`.
O registro posterior é documental e não muda a origem declarada da imagem.
Fase 6: promoção pública, configuração produtiva e rollback exigem autorização própria.
As seções seguintes preservam registros históricos anteriores à integração da Fase 5.
## Fase 4D da estabilização — validação local concluída

A Fase 4C aprovada foi commitada e enviada ao remoto como `ca59c77` na branch
`codex/phase4c-legal-support`. A 4D segue na branch
`codex/phase4d-public-hardening`, sem merge, deploy ou mudança de tráfego.
O site público foi dividido em cabeçalho, rodapé, páginas e seções compartilhadas,
preservando copy, tokens e prompt mestre. Metadados por rota, Open Graph/Twitter
globais, robots, sitemap institucional e links gerais de Termos/Privacidade foram
adicionados. O ciclo de foco ignora links ocultos no menu em 768 px.

Validação: E2E público 8/8, sete páginas nas quatro resoluções previstas; build,
lint e suíte geral com 530 testes aprovados e 4 ignorados. O teste do Fastify usa
o build real e verifica assets, fallback, documentos legais e superfícies técnicas.
Scan de padrões de credenciais no JS distribuído passou, sem constituir auditoria
universal de segredos. QA humano visual e indexação remota não foram demonstrados.
Evidência e limites: `docs/operations/stabilization/2026-09-30-phase4d.md`.

Em 01/10, o slogan antigo também foi corrigido na `LandingScreen.tsx` de `/app`.
O teste de copy passou a cobrir essa tela: 12 testes de copy/site público aprovados
e novo build web concluído. A alteração permanece local, sem publicação remota.

## Fase 4C da estabilização — documentos aprovados (30/09/2026)

Termos gerais, Privacidade, matriz de retenção e protocolo de suporte preparados
na branch `codex/phase4c-legal-support`, versão documental `2026-09-30.v1`.
O contrato técnico de encerramento permanece `2026-09-22.v1`. Não houve nova
publicação remota. Boni autorizou endereço físico e eletrônico e determinou
continuar sem CPF; o endereço e o novo e-mail foram incorporados aos documentos.
O CEP 57063-000 foi confirmado por Boni e incorporado, sem preenchimento inferido.
Em 30/09, Boni declarou “revisado e aprovado!” para esta versão documental,
com aceite separado por alcance nas quatro áreas do registro. Não se trata
de pareceres profissionais independentes ou comprovação de controles remotos.
O aceite histórico não foi reaproveitado. As provas operacionais e a qualificação
fiscal específica permanecem restrições das afirmações afetadas.
Registro, limites e validação: `docs/operations/stabilization/2026-09-30-phase4c.md`.
A Fase 4C está concluída no escopo documental; integração na Fase 4D liberada,
sem deploy ou nova publicação autorizados por este aceite.

## Fase 4B da estabilização — promoção e isolamento (30/09/2026)

O Cloud SQL e o Supabase existentes permanecem autoridade dos dados reais.
As PRs #7, #8, #9 e #10 foram mescladas em `main` após os seis checks de CI
no SHA final de cada uma. A imagem da promoção foi construída do commit
`8a0577acab8066964f200278a4c78229020eface` e implantada por digest em
`forgelex-api-prod`; o novo `forgelex-api-hml-isolated` usa o Cloud SQL privado
`forgelex-hml-isolated-pg` e o Supabase `hhemvrxygfzbzpgmohfj`, com somente
contas sintéticas e uma fixture. Os serviços, identidades, segredos, backends e
host rules são distintos. O serviço antigo `forgelex-api-hml` continua ligado
aos dados reais como fallback, apesar do nome histórico.

Em 30/09, os dois domínios passaram por validação pública de Auth, REST e MCP.
O ensaio de rollback de cada host foi observado no backend anterior e a regra
dedicada foi restaurada. Na raiz, a busca sem saldo retornou 402 sem alterar
a carteira sintética e o webhook sem assinatura foi rejeitado. O Cloud SQL HML
é operado sob demanda e deve permanecer `STOPPED` fora dos ensaios; assim, o
subdomínio HML fica indisponível quando o banco está parado. O orçamento de
R$ 100/mês cobre toda a conta e apenas alerta; a despesa real não foi apurada.
O Supabase HML no plano Free precisou ser restaurado após ficar `INACTIVE`,
logo sua disponibilidade contínua não foi demonstrada. Evidência, digests,
limites e comandos de retomada estão em
`docs/operations/stabilization/2026-09-26-phase4b.md`.

A correção autorizada no Supabase produtivo permanece registrada: 46/46
tabelas `public` com RLS, nenhuma com `SELECT` para `anon` ou `authenticated`,
e `service_role` preservada. Os privilégios padrão de `supabase_admin`
continuam fora do alcance da migration aplicada.

## Fase 4A da estabilização — ingestão STJ diária em homologação (26/09/2026)

O Cloud Run Job dedicado `forgelex-stj-ingestion-hml` foi executado duas vezes
em sequência com sucesso. O relatório read-only registrou, antes e depois,
544 manifestos, 874.450 documentos e 874.516 versões; zero pendências ou
falhas transitórias e uma lacuna oficial terminal. A última execução completa
foi em `2026-09-26T16:51:46.134Z`. O alerta de falha disparou em ensaio
controlado e o recebimento do e-mail foi confirmado por Boni. O Scheduler
diário está ativo para 09:00 `America/Fortaleza`, com primeira execução prevista
para 27/09/2026. Evidência, digest e limites estão em
`docs/operations/stabilization/2026-09-26-phase4a.md`.

Naquele ensaio, a imagem havia sido construída da branch local e identificada
por digest no registro de evidência. O código foi integrado posteriormente em
`main` pela PR #7, com a exceção de publicação autorizada por Boni.

## Fase 2 da estabilização — documentação reconciliada (26/09/2026)

O prompt mestre integral do frontend foi copiado para
`docs/product/frontend-master-prompt.md`, com proveniência e hash registrados em
`docs/README.md`. A evidência documental da fase está em
`docs/operations/stabilization/2026-09-26-phase2.md`. README, plano
progressivo e plano de experiência agora
distinguem três estados: o produto STJ das Fases 0–8 e 14 está concluído; o
encerramento de conta foi publicado e habilitado; o novo site público está
implementado na branch, ainda sem release da sua revisão. Outros tribunais
continuam `FROZEN_STRATEGICALLY`.

Consulta de leitura em 26/09/2026: `forgelex-api-hml-00021-max` recebia 100% do
tráfego, com imagem `closure-release-f10e13f` e
`FORGELEX_ACCOUNT_CLOSURE_ENABLED=true`. A prova de implantação e o ensaio
sintético estão em `docs/operations/account-closure/validation.md`; a consulta
atual de configuração não demonstra operação contínua futura. O CI da branch
e o release do novo site seguem pendentes dos gates posteriores.

## Fase 1 da estabilização — validação local (26/09/2026)

O limite de dois workers do Vitest, a correção transitiva de `uuid` e a
ampliação do CI foram implementados localmente sobre o HEAD-base `6850290`.
`pnpm test` passou inicialmente três vezes com quatro workers, cada uma com
496 testes aprovados e quatro ignorados. Na Fase 2, uma repetição com o novo
teste editorial registrou erro de saída de fork; o limite foi reduzido a dois
workers e o gate repetido. `pnpm audit --prod --audit-level moderate`,
`pnpm lint`, `pnpm typecheck` e os E2E locais de site público, produto,
onboarding MCP e encerramento passaram. Evidência, escopo das fixtures e
limitações: `docs/operations/stabilization/2026-09-26-phase1.md`.

O workflow atualizado ainda não foi executado pelo GitHub Actions; sua
validação remota depende de commit/push após a terceira fase concluída, conforme
a cadência definida por Boni. Nenhum commit, push, deploy ou mutation remota
integra esta Fase 1.

## Baseline da estabilização pós-auditoria (26/09/2026)

A Fase 0 do plano de estabilização fixou o estado de Git, GitHub e Google Cloud
observado em 26/09/2026. A branch `feat/incremento-7-1-encerramento` está em
`6850290eda8c404504366d3ca75c526ce3a4a4ef`, vinte commits à frente de
`origin/main` (`4f9bdce927a3911027cbd15957487c9d4b030575`), sem PR ou checks
para esse HEAD. O serviço público ainda serve a revisão
`forgelex-api-hml-00021-max`, com a imagem `closure-release-f10e13f`. Esses
estados são distintos: o HEAD da branch não foi comprovado como publicado.

A matriz de componentes, ambiente, evidência e próximo gate está em
`docs/operations/stabilization/2026-09-25-baseline.md`. Este registro não
substitui as validações históricas abaixo nem constitui autorização de release.

## Incremento 7.8 — validação local do encerramento (22/09/2026)

Checkout `C:\Users\Boni Jr\.antigravity-ide\SDK`, branch
`feat/incremento-7-1-encerramento`, HEAD-base publicado
`eee4bd363d19167feb51416d77019835340e1681`. A implementação 7.8 e esta
matriz técnica integram o checkpoint da subfase. Os testes destrutivos usaram
somente usuário/tenant sintéticos, SQLite em memória no E2E e PostgreSQL 18
local em cluster isolado na porta 15432. Os bancos temporários prefixados de
smoke, E2E MCP e restauração foram removidos após cada execução. Não houve
acesso a Supabase real, migration remota, deploy nem habilitação da flag em
produção.
O servidor PostgreSQL privado da validação foi desligado; seus arquivos
gerados (aprox. 59 MB) permanecem no diretório ignorado
`.superpowers/sdd/2026-09-22-incremento-7-encerramento-conta-plans/pg-test-cluster`
porque a remoção recursiva foi bloqueada pelo ambiente. Nenhum banco de
teste prefixado permanece nele.

`pnpm typecheck` passou; `pnpm test` passou com 92 arquivos, 450 testes
aprovados e 4 ignorados; os builds de API e web passaram. O E2E MCP passou
8/8 em banco descartável após configurar porta de Auth local fora da faixa
reservada pelo Windows. A suíte Playwright padrão passou 9/9 em série, isolando
a fixture compartilhada. O E2E de encerramento passou 2/2, cobrindo conclusão,
bloqueio do JWT, falha do provedor e retomada. `pnpm test:postgres` passou 12
checks; o smoke focado passou concorrência/replay, bloqueio, expurgo,
minimização e preservação de tenant-controle e corpus global. A restauração
passou com dois bancos temporários, tombstone, cinco etapas concluídas,
retenção minimizada e bootstrap negado com `ACCOUNT_CLOSED`. Também passaram
`pnpm format:check`, `pnpm lint` e `git diff --check`. Evidência detalhada:
`docs/operations/account-closure/validation.md`.

Implementação local: **VALIDADA tecnicamente no escopo acima**. Em 24/09/2026,
Boni confirmou expressamente que suas aprovações dos documentos abrangem as
revisões jurídica, contábil/fiscal e de segurança da 7.8; também percorreu e
aprovou a UX destrutiva com conta sintética. Participante, versão, perguntas,
decisões e limite da observação manual constam em
`docs/operations/account-closure/validation.md`. O incremento 7.8 está
**ACEITO no escopo local do plano**; a publicação externa das minutas e a
operação remota eram gates distintos. Migration remota: **NÃO EXECUTADA naquele
checkpoint local**. Deploy: **NÃO EXECUTADO naquele checkpoint local**. Feature
flag: padrão do código **DESABILITADO** (`false`); configuração remota **não
revalidada naquela execução** e não alterada por ela. A implantação e ativação
posteriores estão registradas no topo deste status e na matriz operacional. O
aceite local não era autorização operacional nem prova de encerramento real.

Revalidação do fechamento documental em 24/09/2026: `pnpm format:check`,
`pnpm lint`, `pnpm typecheck`, `pnpm test` e `git diff --check` passaram;
o teste geral registrou 463 aprovações e 4 ignorados. O E2E focado não
iniciou nessa repetição porque a prévia local ocupava as portas 3000/3001;
a evidência E2E anterior permanece identificada na matriz, sem afirmar nova
execução dos cenários.

## Registro histórico anterior

Auditoria de 2026-09-21 na branch `main`; as declarações abaixo se referem
àquele checkout e não substituem a validação local do incremento 7.8 acima.

## Estado consolidado — produto STJ concluído

As Fases 0 a 8 e a Fase 14 estão `COMPLETED` no escopo aprovado do ForgeLex:
produto comercial limitado ao STJ, domínio canônico, Cloud Run restrito ao
balanceador, REST/MCP/Agent Core, billing e webhook produtivos. As Fases 9 a
13 estão `FROZEN_STRATEGICALLY`; não constituem incompletude nem bloqueio.

A Fase 14 processou e reconciliou uma única cobrança produtiva controlada de
R$ 25,00, com saldo pago de `2500` centavos. A chave de validação foi revogada,
o uso posterior retornou `401` e a versão de seu segredo temporário foi
desabilitada. A evidência saneada está em
`docs/operations/phase14/controlled-charge-evidence.md`.

## Marco posterior — experiência do produto e ativação MCP

O plano `docs/historico/planos/2026-09-21-melhorias-experiencia-produto-forgelex.md`
teve implementação técnica local concluída nos incrementos 0–8. Ele cobre
navegação endereçável, ativação MCP por plataforma, estado verificável, gestão
de chaves, conta operacional e documentação segmentada. A ativação remota do
encerramento ocorreu depois do checkpoint local e está registrada acima. O
plano de experiência não demonstra conexão real com Claude, homologação do
novo site público ou publicação do HEAD desta branch.

## Fase 8 — homologação Google Cloud: gates concluídos

O domínio canônico `hml.nexojuris.ia.br` foi revalidado na revisão
`forgelex-api-hml-00010-n8d`: `/health` retornou 200, a URL `run.app` retornou
404 e o ingress do Cloud Run está em `internal-and-cloud-load-balancing`.
REST, OpenAPI, métricas, cobrança jurídica e replay, MCP remoto, Agent Core,
host Codex externo e carga limitada (25 buscas, concorrência 5) passaram pelo
domínio. A chave sintética e o MCP temporário foram removidos; a credencial
revogada foi comprovada com 401 em rota autenticada. A evidência saneada está
em `docs/operations/phase8/final-validation.md`.

A ativação produtiva do Mercado Pago e o domínio público definitivo foram
concluídos na Fase 14. Esta seção permanece como registro dos gates técnicos
da Fase 8; a reconciliação financeira final está na evidência da Fase 14.

## Fase 8 — homologação Google Cloud: gate A histórico

O gate A foi aprovado no projeto `project-bbbe1209-c295-4720-867`: Cloud Run
`forgelex-api-hml`, revisão `forgelex-api-hml-00004-q72`, digest
`sha256:e76b8e91ed4b5fa52b7514d34bfb471e705a841182661327b9929edbde88ee49`,
e Cloud SQL PostgreSQL 16 zonal `forgelex-hml-pg`. REST, MCP e Agent Core
remotos passaram; replay foi gratuito; a carga limitada de 25 buscas passou
sem 5xx, com p50 de 734,37 ms e p95 de 1.177,35 ms. A promoção transacional do
corpus integral está em processamento pelo import nativo do Cloud SQL. O gate B,
DNS/TLS e host MCP externo permanecem condicionados à integridade do corpus.
A evidência detalhada do gate A está em `docs/operations/phase8/gate-a.md`.

## Fase 8 — preflight de homologação Google Cloud

O preflight local da Fase 8 foi aprovado sobre o HEAD-base `95032e2`, com as
alterações ainda não commitadas. A imagem `forgelex-api:95032e2`, image ID local
`sha256:9354f8a662827588b2cec79610f5936b57455d3797d1ded46a912bbb96aa6508`,
tem 413.005.974 bytes e passou nos smokes locais contra PostgreSQL 16.

O corpus integral medido no banco `forgelex_phase1` contém 874.450 documentos,
874.516 versões e 544 manifestos. O banco ocupa 7.285.799.959 bytes; a projeção
em 10 GiB preserva margem de 32,15%. A calculadora oficial estimou o gate A em
R$ 82,76/mês: R$ 82,68 para Cloud SQL PostgreSQL zonal `db-f1-micro`, SSD de
10 GiB, e R$ 0,08 para Cloud Run com escala a zero.

No Edge foram confirmados o projeto `project-bbbe1209-c295-4720-867` (`My First
Project`), billing trial, orçamento mensal de R$ 100, APIs essenciais e
inventário vazio para Cloud Run, Cloud SQL, Artifact Registry e Secret Manager.
O domínio correto é `nexojuris.ia.br`; `hml.nexojuris.ia.br` não tinha registro
A público conflitante. Nenhum recurso, secret ou DNS foi criado ou alterado.

Gates: `pnpm typecheck` PASS nos 15 projetos; `pnpm test` PASS com 71 arquivos
e 326 testes, além de 1 arquivo e 4 testes ignorados; build web PASS com 1.652
módulos; `pnpm test:postgres` PASS nos 12 checks; validação do runbook PASS; e
`git diff --check` PASS. A evidência detalhada está em
`docs/operations/phase8/preflight.md`.

## Fase 0 — baseline exclusivo do STJ

A Fase 0 do plano progressivo foi concluída localmente e consolidada no commit
`b7f1a84`. API REST, MCP e
interface agora tratam o STJ como o único tribunal comercialmente pesquisável
nesta etapa. O catálogo permanece capaz de listar STF, TST, TJSP, TJRJ e TRF3,
mas esses registros retornam `searchable: false`, `verifiable: false` e
`status: UNAVAILABLE` até que uma fase posterior homologue seus providers.

O catálogo de capabilities é derivado do registro efetivo de providers. Busca
sem provider elegível não é tratada como consulta vazia: REST responde
`UNSUPPORTED_COURT` com HTTP 422 antes do ledger e o MCP rejeita a chamada
equivalente. `q` e `Idempotency-Key` são obrigatórios nas operações REST
faturáveis; uma busca STJ sem resultados permanece válida e é debitada uma
única unidade de R$ 0,20. O MCP exige chave explícita e não cria chave
determinística baseada nos argumentos.

Os contratos OpenAPI, snippets da documentação, `.env.example` e seletores da
interface foram alinhados ao escopo STJ. O MCP continua recebendo apenas a
chamada autenticada e os argumentos da ferramenta, sem acesso a conversas,
arquivos ou histórico do usuário. Não foram executados migration remota,
deploy ou push.

## Fase 1 — fundação persistida do data plane jurisprudencial

A fundação técnica da fase foi implementada e validada localmente para o
corpus histórico definido pelo STJ Open Data. A migration incremental
`persistence-0013-jurisprudence-data-plane` cria o corpus global do STJ sem
`tenant_id`, suas versões e execuções de ingestão. A nova
`persistence-0014-stj-source-manifest` adiciona manifestos de recurso e
staging. As migrations `persistence-0015-compact-jurisprudence-search` e
`persistence-0016-native-jurisprudence-full-text` removem a tabela relacional
de um registro por termo e implantam FTS5 ponderado no SQLite e `tsvector` com
GIN no PostgreSQL. As migrations `persistence-0017-canonical-jurisprudence-version`,
`persistence-0018-version-source-manifest-link` e
`persistence-0019-explicit-version-publication-status` normalizam a raiz do
documento, vinculam versões novas ao manifesto e distinguem explicitamente a
compatibilidade histórica da publicação nova. Nenhuma migration foi executada
remotamente.

O repositório preserva processo, classe, relator, órgão julgador, datas,
ementa, íntegra quando existente, URL individual verificável quando existente,
hash, dedupe key, proveniência, primeira e última captura e status de
verificação. O upsert é idempotente, cria versão somente quando o hash muda e
a publicação do recurso ocorre após validação integral.

O caminho comercial da API e do MCP agora pode receber um
`JurisprudenceSearchService` persistido. No runtime da API, a pesquisa lê o
repositório próprio; o provider oficial continua reservado à aquisição,
verificação e atualização. A rejeição de tribunal não habilitado continua
ocorrendo antes da consulta persistida e antes do débito.

A fonte histórica oficial e o critério de cobertura foram registrados em
`docs/jurisprudencia/stj-historical-source.md`. A descoberta local do catálogo
foi executada contra a API oficial: 10 datasets, 530 recursos enumeráveis, 10
snapshots históricos e 12 recursos não classificáveis (dicionários ou arquivos
sem data no nome), sem alerta de ausência de snapshot. O provider
`provider_stj_open_data`, o parser ZIP/JSON com `fflate`, o hash do recurso, o
manifesto, o staging e a publicação transacional foram implementados e
testados. A carga local já existente contém 874.450 documentos e 874.516
versões; após a normalização, não há ponteiro de versão atual quebrado nem hash
atual divergente. O staging lógico está zerado. A raiz do documento deixou de
duplicar ementa, metadados jurídicos e proveniência: a tabela raiz foi
compactada de 7.739 MB para 3.571 MB, e o diretório PostgreSQL local caiu de
11,9 GB para 7,8 GB após `VACUUM FULL`. A consulta persistida pelo repositório
retornou documentos `provider_stj_open_data`; o índice GIN é usado para a busca
por `responsabilidade`. As versões do corpus já carregado estão marcadas
explicitamente como `LEGACY_COMPATIBILITY`; cargas futuras usarão vínculo direto
ao manifesto e só serão visíveis quando esse manifesto estiver concluído.

O único manifesto ainda marcado como `FAILED` foi reavaliado contra a URL
oficial: `20240229.json`, incremental da Segunda Seção, manteve o SHA-256
`ea2537c36c1e11d5206f7cee7b82178fc455cb8832cd7110a1acc807b7da9b46` e é um
JSON malformado de 599 bytes, com chave de fechamento extra na linha 24,
coluna 1. Ele contém apenas o aviso oficial de ausência de lançamentos para
fevereiro de 2024; continua sem staging, documento ou versão publicada. A
lacuna foi registrada no próprio manifesto, sem alterar o parser ou corrigir o
conteúdo de origem.

O job de ingestão foi coberto por fixture local de idempotência: uma execução
com manifesto já concluído e essa lacuna terminal não criou documentos ou
versões, reportou os estados `SKIPPED_ALREADY_COMPLETED` e
`SKIPPED_TERMINAL_SOURCE_GAP` e não chamou o provider para o recurso
malformado.

A Fase 1 está concluída localmente para o corpus histórico definido pelo STJ
Open Data: a enumeração atual confirmou 10 datasets, 530 recursos
classificáveis (10 snapshots e 520 incrementais) e 12 não classificáveis. Há
10 snapshots concluídos, 519 incrementais concluídos e uma única lacuna oficial
terminal, sem registros jurídicos, formalmente documentada. A repetição foi
validada em fixture local representativa, sem download do recurso malformado e
sem novas versões. Isso não declara que o ForgeLex reproduz toda a base interna
do STJ; declara somente a cobertura do corpus oficial definido nesta fase. A
Fase 3 deixa de estar bloqueada pelo gate da Fase 1.

## Fase 2 — Legal Tool Gateway e contratos agênticos

O gateway canônico local foi adicionado em
`packages/legal-tools/src/gateway/legal-tool-gateway.ts`. As capabilities
`research.search_case_law`, `research.get_authority` e
`research.verify_authority` passaram a ter contrato `1.0.0` com descrição
semântica, scopes, schemas Zod, pré-condições, limites, cancelamento,
classificação de impacto, política de aprovação humana, erros estruturados,
billing próprio e proveniência do índice ForgeLex/STJ Open Data. Todas são
operações de observação (`L0_OBSERVATION`), sem aprovação humana; qualquer
efeito futuro deverá seguir a policy de impacto já existente.

O gateway restringe as três capabilities ao STJ antes da execução. Somente
`research.search_case_law` é `METERED`, em uma busca STJ por R$ 0,20;
obtenção e verificação permanecem `FREE`, sem `UsageEvent` ou débito. A
validação de saída passou a ser obrigatória no `ToolRegistry`.

REST e MCP projetam o mesmo contrato, respectivamente em
`x-forgelex-tool-contract` e `x-forgelex-contract`; o MCP devolve erros
estruturados com código e possibilidade de repetição. As instruções e o
workflow de pesquisa de autoridade estão versionados em
`packages/legal-workflows/src/agentic-contracts.ts`: exigem pesquisa,
obtenção e verificação sucessivas e vedam inventar autoridade. O contrato é
agnóstico de host e declara paridade para ChatGPT/OpenAI, Claude/Anthropic e
REST. O ForgeLex não recebe chaves desses providers, não hospeda modelo e não
gera cobrança por tokens.

A Fase 2 está concluída localmente. Nenhuma entrega da Fase 3 foi iniciada;
não houve migration remota, deploy, push ou commit.

## Fase 3 — API REST e MCP equivalentes

Os adapters REST e MCP continuam encaminhando as três capabilities do
`LegalToolGateway` ao mesmo `ToolRegistry`, ledger e registro de auditoria. A
API REST autentica a integração por credencial Bearer/API key; MCP resolve
tenant e identidade no servidor. Ambos exigem `Idempotency-Key` para as
operações jurídicas e só `research.search_case_law` é faturável, por R$ 0,20.
Rejeições de tribunal, capability ou entitlement ocorrem antes do ledger.

O OpenAPI passou a referenciar schemas concretos para todos os corpos de
requisição publicados, incluindo pesquisa, authority, tribunal/capability e
erro estruturado. A documentação registra idempotência, headers comerciais e
respostas 400, 401, 402, 403, 409, 422 e 503. Os metadados OAuth do recurso
protegido são derivados de `FORGELEX_MCP_RESOURCE_URL` e
`FORGELEX_OAUTH_AUTHORIZATION_SERVERS`, preservando defaults locais seguros.

O cancelamento HTTP é propagado como `AbortSignal` ao MCP e às três tools
REST; o `ToolRegistry` rejeita sinal já cancelado com `SESSION_CANCELLED` antes
da execução e sem criar uso financeiro. O MCP permanece limitado às três tools
jurisprudenciais, recebe apenas argumentos declarados e não recebe conversa,
arquivos ou histórico de ChatGPT/OpenAI, Claude/Anthropic ou outro host. Esses
hosts fornecem modelo, raciocínio e contexto; ForgeLex fornece somente tools,
dados, proveniência, autorização e billing da operação própria.

Validação local da Fase 3 no checkout `main` em `0f895dd`:

- `pnpm typecheck`: PASS, 15 projetos;
- `pnpm test`: PASS, 49 arquivos aprovados, 1 condicional ignorado, 227 testes
  aprovados e 4 condicionais ignorados;
- testes focalizados de OpenAPI, OAuth, cancelamento REST/MCP e registry: PASS,
  4 arquivos e 49 testes;
- `git diff --check`: PASS.

Não houve migration remota, deploy, push ou commit. Nenhum tribunal além do
STJ foi iniciado; não houve Agent Core como requisito comercial, provider de
modelo, chave OpenAI/Anthropic ou cobrança por token. A Fase 4 não foi
iniciada.

## Fase 4 — primeiro fluxo agêntico verificável pelo MCP

O fluxo verificável foi exercitado por host externo simulado sem modelo, runtime
de agente, chave OpenAI/Anthropic ou billing de tokens no ForgeLex:
`research.search_case_law` no STJ, seguida de `research.get_authority` e
`research.verify_authority` para a autoridade retornada. O MCP devolve somente
dados estruturados, status e proveniência; a síntese pertence ao host.

A busca concluída custa R$ 0,20; obtenção e verificação são gratuitas. Replay,
ausência de idempotência, tribunal não habilitado, provider indisponível e
cancelamento seguem os contratos do gateway sem débito indevido. REST usa o
mesmo gateway, corpus, proveniência e billing; não há implementação jurídica
exclusiva do MCP. O MCP rejeita conversa, arquivos e histórico antes de
executar ou registrar a chamada.

Os prompts e o workflow em `packages/legal-workflows/src/agentic-contracts.ts`
mantêm no host a seleção de tool, modelo, raciocínio e síntese, vedando
invenção de autoridade. As três capabilities são de observação e não exigem
aprovação humana; impacto futuro continua sujeito à política aplicável.

## Fase 5 — Agent Core opcional e paridade de providers

O `AgentRuntime` permanece vendor-neutral e agora expõe retomada somente para
providers que a suportem; provider sem continuidade falha de forma estruturada
com `SESSION_RESUME_UNSUPPORTED`. O `FakeAgentProvider` preserva uma ação L4
pendente, valida o token de aprovação na `SessionStateMachine`, executa a ação
uma única vez após a retomada e normaliza erro planejado sem expor o detalhe
sensível. Cancelamento, timeout de tool, limite de turnos, aprovação humana e
erro de provider continuam cobertos pelos contratos e streams falsos.

Os adapters opcionais OpenAI e Anthropic seguem equivalentes nos eventos
normalizados e não pertencem ao runtime comercial. A paridade integrou o mesmo
`research.search_case_law` do Legal Tool Gateway para ambos: o metadado de
uso externo é emitido em `lifecycle:completed`, mas o ledger registra somente
a operação jurídica, com `provider: forgelex_index`, uma unidade e R$ 0,20.
Não há modelo, token, provider externo, custo técnico, preço, margem ou
conversão no lançamento financeiro. As sessões SDK também não são sessões
comerciais persistidas da REST API nem conexões MCP.

Validação local da Fase 5 no checkout `main` em `be8a088`:

- `pnpm typecheck`: PASS, build e typecheck dos 15 projetos;
- `pnpm test`: PASS, 50 arquivos aprovados, 1 condicional ignorado, 233 testes
  aprovados e 4 condicionais ignorados;
- `pnpm --filter @forgelex/web build`: PASS, 1.648 módulos;
- `pnpm --filter @forgelex/api test -- provider-parity.test.ts`: PASS, 2 testes;
- `pnpm --filter @forgelex/agent-core test`: PASS, 3 arquivos e 6 testes;
- `pnpm --filter @forgelex/agent-provider-openai test` e
  `pnpm --filter @forgelex/agent-provider-anthropic test`: PASS, 9 testes em
  cada adapter;
- `git diff --check`: PASS.

Não houve credential live, migration remota, deploy, commit ou push. REST,
MCP, ingestão, busca STJ e billing jurídico continuam operacionais sem carregar
os adapters opcionais.

## Fase 6 — Workflows jurídicos e integração com matters

O `legal-research-memo` foi consolidado na capability canônica
`workflow.legal_research_memo`, versão `3.0.0`. A definição publica schemas de
entrada e saída, capabilities jurídicas permitidas, limite de resultados,
tribunal habilitado, steps ordenados e política explícita de revisão humana.
Não existe uma segunda implementação do memo na rota REST: REST, MCP e Agent
Core executam a mesma tool registrada no `ToolRegistry`.

O executor valida tenant, matter, questões jurídicas e idempotência antes da
execução. Ele compõe intake, issues, busca no índice ForgeLex, verificação,
síntese, checagem adversarial, persistência do memo e revisão humana pendente.
Falha do índice registra checkpoint de falha e não cria memo. Replay devolve o
mesmo registro; reutilização da chave com parâmetros diferentes falha com
`IDEMPOTENCY_CONFLICT`.

Checkpoints são persistidos por execução, tenant, matter, workflow/versão e
step. Authorities usadas no memo são salvas como snapshots, e cada verificação
é acrescentada ao histórico em registro próprio. Revalidação conflitante não
sobrescreve a authority histórica nem o memo já persistido. A decisão humana
continua sendo a única transição de `PENDING_HUMAN_REVIEW` para `APPROVED` ou
`REJECTED`.

Validação local da Fase 6 no checkout `main` sobre `1a6f4e1`:

- `pnpm typecheck`: PASS, build e typecheck dos 15 projetos;
- `pnpm test`: PASS, 50 arquivos aprovados, 1 condicional ignorado, 233 testes
  aprovados e 4 condicionais ignorados;
- `pnpm --filter @forgelex/web build`: PASS, 1.648 módulos;
- testes focados de persistence, legal-workflows, billing-ledger, MCP,
  Agent Core e API: PASS;
- `git diff --check`: PASS.

Não houve migration remota, deploy, commit ou push. O workflow não fornece
modelo, não cobra tokens e permanece gratuito; a política comercial da busca
jurisprudencial continua isolada em `research.search_case_law`.

## Fase 7 — Frontend, PostgreSQL e operação comercial

A Fase 7 foi concluída localmente em 2026-09-20, no branch `main`, sobre o
HEAD `a9e3b240b19ecf4870a3413fcffc352b97e46799`, com alterações ainda não
commitadas. A API recusa fallback silencioso para SQLite em produção; conta
Supabase confirmada, retenção operacional, histórico de pesquisa e fila de
revisão passaram a ter contratos persistidos. A busca da interface consome o
catálogo remoto e expõe somente tribunais pesquisáveis, distinguindo
indisponibilidade, resultado vazio, cobrança e replay.

O PostgreSQL 16 local em `127.0.0.1:55432` recebeu somente migrations locais.
`pnpm test:postgres` passou nos 12 checks previstos:
`migrations_idempotent`, `corpus_global`, `tenant_isolation`,
`billing_reservation_concurrency`, `refund_concurrency`,
`matter_workflow`, `research_history`, `review_queue`,
`outbox_two_workers`, `worker_restart`, `readiness` e `metrics`.
O teste usa prefixo único e remove somente os registros do próprio tenant,
sem apagar corpus global.

O E2E Chromium passou com Supabase e pagamento simulados localmente, sem
Mercado Pago ou Supabase live. Ele cobriu login pela tela real, bootstrap,
catálogo somente STJ, busca com resultado, busca vazia, verificação gratuita,
compra `PENDING` seguida de confirmação `PAID`, fila persistida e decisão
humana. A carga básica executou 25 intenções, concorrência 5 e 3 retries:
zero erros, zero 5xx, 3 replays, débito de 500 centavos, p50 333,34 ms e p95
567,24 ms. Essas latências descrevem apenas a execução local e não constituem
SLA.

Gates finais: `pnpm typecheck` PASS nos 15 projetos; `pnpm test` PASS com
58 arquivos e 271 testes aprovados, 1 arquivo e 4 testes condicionais
ignorados, sem queda de worker; build web PASS com 1.652 módulos; e
`git diff --check` PASS. A CI agora mantém o job padrão e inclui jobs
isolados para PostgreSQL e E2E local, sem APIs pagas ou secrets reais.

Não foram executados migration remota, deploy, credenciais live, homologação
pública, commit ou push.

## Estado implementado

- A superfície pública comercial foi removida. `/` entrega somente o painel
  consolidado de autenticação; `LandingScreen` continua sendo uma ferramenta
  interna após o login.
- Autenticação Supabase, bootstrap, sessão persistida, CORS local e tratamento
  distinto para indisponibilidade da API estão implementados.
- As ferramentas autenticadas, MCP, contratos da API e backend jurídico foram
  preservados. Os adapters opcionais de providers não fazem parte do runtime
  comercial nem do billing do ForgeLex.
- O billing pré-pago local está implementado com Mercado Pago ativo:
  pacotes de R$ 25, R$ 50 e R$ 80, valor personalizado entre R$ 25 e R$ 500,
  custo de R$ 0,20 por busca, ledger, lotes, extrato, faturas internas,
  solicitações de reembolso e idempotência.
- O retorno aprovado do Mercado Pago é interpretado pelo frontend, que
  consulta a compra até o webhook concluir o processamento; saldo só é
  apresentado como atualizado após a compra estar `PAID`.
- A tela de Conexões informa que o advogado usa o MCP dentro da própria conta
  ChatGPT/Claude e que o desenvolvedor usa a API REST no próprio software. O
  ForgeLex não fornece modelo, não recebe chaves OpenAI/Anthropic e não cobra
  tokens.
- A recarga automática permanece disponível apenas quando o provider ativo a
  suporta. Como o adapter atual do Mercado Pago não oferece cobrança
  `off_session`, a UI exibe a função como indisponível e mantém a recarga
  manual. O contrato abstrato continua coberto por testes locais.
- O Mercado Pago é o único provider de pagamento ativo. O adapter de pagamento
  anterior foi removido da aplicação, do OpenAPI e do `.env.example`.
- A política de billing é fechada por capability: somente
  `research.search_case_law` é `METERED` por R$ 0,20; obtenção, verificação e
  memo são `FREE`, sem `DEBIT`, `UsageEvent` financeiro ou webhook de billing.
  As operações gratuitas exigem chave de idempotência para rastreabilidade,
  sem replay financeiro.
- Os identificadores persistidos de cliente, checkout e pagamento foram
  renomeados para nomes neutros ao provider por migração incremental; os dados
  existentes são preservados.

## Validações locais

| Gate | Resultado | Evidência |
|---|---|---|
| Fase 2 — gateway, MCP, REST e contratos agênticos | PASS | 48 arquivos de teste aprovados, 222 testes aprovados e 4 condicionais ignorados em `pnpm test` |
| `pnpm test` | PASS | 45 arquivos aprovados; 215 testes aprovados; 1 arquivo e 4 testes condicionais ignorados |
| `pnpm typecheck` | PASS | todos os 15 projetos verificaram tipos |
| `pnpm --filter @forgelex/web build` | PASS | 1.648 módulos; bundle inicial de 408,43 kB |
| `git diff --check` | PASS | apenas avisos normais de conversão LF/CRLF |
| Migration/repositories PostgreSQL local | PASS | PostgreSQL 16 saudável; migrations até `persistence-0019-explicit-version-publication-status` aplicadas somente em `localhost:55432`; integridade de 874.450 documentos/874.516 versões comprovada |
| `GET /readyz` | PASS | HTTP 200; persistência e billing prontos |
| `GET /metrics` | PASS | HTTP 200; erros e falhas de webhook em zero |
| Teste de reembolso duplicado | PASS | segunda solicitação pendente rejeitada por compra e tenant |

## Evidência externa já obtida

Foi concluído um Checkout de teste do Mercado Pago com pagamento aprovado e
acreditado. A compra `12649c79-7fba-4616-9529-c3d59cc6e6cb` foi reconciliada
como `PAID`, creditada uma única vez no ledger e consultada novamente na API do
Mercado Pago. O replay do evento não duplicou o crédito.

O processamento local do webhook com assinatura HMAC foi validado usando o ID
real do pagamento. A entrega efetiva Mercado Pago → URL pública não foi
confirmada porque os túneis locais expiraram; portanto isso não equivale a
homologação externa do webhook.

## Correções desta auditoria

1. O callback de pagamento aprovado não era interpretado pelo frontend; agora
   ele direciona para Créditos e acompanha o estado real da compra.
2. A tela de créditos ainda mencionava o provider de pagamento anterior em um
   fluxo que usa Mercado Pago; os textos foram alinhados ao provider ativo.
3. A API declarava recarga automática sem informar sua disponibilidade real;
   agora o contrato expõe `autoRecharge.available` e a UI não oferece um
   controle que falharia no Mercado Pago.
4. O estado legado de conexões e funções de API key foi removido do contexto
   global porque não possuía consumidores.
5. Uma mesma compra podia receber solicitações de reembolso pendentes
   duplicadas; a segunda agora é rejeitada de forma idempotente por tenant e
   compra.
6. O catálogo de pricing de modelos, a cobrança por tokens, a margem sobre
   providers e a conversão USD/BRL foram removidos do billing ativo, da conta
   de billing e da configuração de exemplo.
7. API REST e MCP foram documentados como canais para a mesma infraestrutura
   jurisprudencial, sem acesso do MCP a conversas, arquivos ou histórico do
   host.

## Correlação com o plano original

Atendido localmente: autenticação, ledger e persistência de billing, Mercado
Pago como provider único, Checkout, processamento HMAC e idempotente de
webhook, conta, extrato, compra, fatura, reembolso, cobrança por operações
jurídicas próprias, canais REST/MCP sobre a mesma infraestrutura e login
público consolidado.

Parcial: data plane histórico completo do STJ, entrega externa do webhook, atualização visual do saldo após o teste
real na sessão do navegador, Pix pendente, falha de pagamento, recarga
automática real e reembolso real. Os adapters opcionais Anthropic/OpenAI não
foram executados contra APIs externas; isso não é requisito do runtime
comercial do ForgeLex.

Não existe billing de modelos no ForgeLex. A API key do desenvolvedor
autentica a integração REST; o software dele recebe os dados jurídicos e
assume qualquer modelo e billing de terceiros. No MCP usado dentro do ChatGPT
ou Claude, a assinatura do usuário paga a inferência e o ForgeLex cobra
somente as operações jurídicas executadas com os créditos pré-pagos. O MCP não
acessa conversas, arquivos ou histórico do host.

O plano de UI pública com `/para-advogados`, `/para-desenvolvedores` e
`/documentacao` foi superado pela decisão posterior de manter apenas o login
público. O arquivo `docs/historico/planos/2026-09-17-forgelex-ui-publica.md`
foi preservado como histórico.

## Limites operacionais

Não foi executado `pnpm db:migrate`, migration remota, deploy, push ou commit.
As migrations de data plane `0013` e `0014` foram apenas adicionadas/testadas
localmente e ainda não foram aplicadas a banco remoto. O
arquivo raiz `.env` continua ignorado pelo Git e não deve ser incluído em
commit. A configuração real de Mercado Pago depende de uma URL pública HTTPS
estável e de credenciais externas válidas. Não foram feitas chamadas reais aos
providers Anthropic/OpenAI.

## Estado do repositório

As alterações anteriores de billing estão em `50878e1`, `ba9925d` e
`6b3c8c5`. A Fase 0 não altera as ferramentas jurídicas nem executa migration
remota.


## 11/10/2026 — ocultação do fluxo de casos: execução local

Implementação autorizada por Boni sobre main `f5f9316`, no worktree
`C:/Users/Boni Jr/.codex/worktrees/site-mcp-scope-freeze/SDK`.
[Escopo e reversão](docs/product/site-mcp-scope-freeze.md).
[Resultados e limites](docs/operations/stabilization/2026-10-11-site-mcp-scope-freeze.md).
Backend, banco, catálogo MCP e OpenAPI preservados; trabalhos anteriores em
outro checkout. Aprovação visual de Boni e publicação permanecem separadas.

## 11/10/2026 — vistoria externa antes de commit e push

Produção atual `forgelex-api-prod-audit-5aca51e` confirmada com 100% do tráfego,
readiness completa, 12 probes HTTP 200 e dez telas autenticadas sem erros de
console. PostgreSQL real 16.15 inspecionado somente leitura: 37 migrations
registradas, nenhuma conhecida ausente, índice de busca válido e backups
automáticos concluídos. Em PostgreSQL descartável, 39 testes e 55 checks
aprovados; lifecycle usou clientes 16 por incompatibilidade do restore 18 do
Windows. Status gratuito OAuth confirmado em ChatGPT, Claude e Codex, com
requisições correlacionadas aos logs. Sem commit, push, deploy ou mutação de
produção; o novo site enxuto continua sem publicação.
[Evidências e limites](docs/operations/stabilization/2026-10-11-site-mcp-external-validation.md).
