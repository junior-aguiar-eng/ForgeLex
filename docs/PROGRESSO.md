# Progresso

_Atualizado em 2026-12-03._

## Etapa atual

15 - Fichas do catálogo aplicadas nos bastidores (status: concluída no código; flag desligada em produção)

## Branch

`frente/z-fichas-nos-bastidores`, a partir do `main` em `1b8d51b`. Local, sem push e sem PR.

## O que foi feito

- Diagnóstico (03/12): o catálogo (2.086 fichas, 1.780 de Matéria) está montado em produção, mas não chegava à Mesa do
  gelo, porque só era aplicado com a orientação do botão "Me ajude a começar", oculto pela regra do mínimo.
- Etapa 15: o servidor escolhe as fichas sem perguntar nada (`desk-guidance/background-skills.ts`): a Forma da peça só
  em `create_document`, desempatada pela área das Matérias e, sem área, só a transversal; até 3 Matérias, uma por
  questão do plano. Pedido sem orientação na v10 roda como v17 (perfil `1.18.0`); nas v11, v12, v14 e v15 sem
  orientação, o mesmo vínculo. Flag `FORGELEX_DESK_BACKGROUND_SKILLS_ENABLED` (API), no relatório de flags do deploy.
- Revisão de segurança (agente com as regras do `revisor-seguranca`): 7 achados; corrigidos o guarda de texto público
  na v17, a retomada das guiadas sem orientação, a conferência do vínculo na v17, o limite de tamanho, a Forma de outra
  área e o rastro da ficha que falha (código no checkpoint). O cuidado com reversão foi registrado no plano.
- Verificação: build, typecheck, lint e formatação limpos; Vitest de `legal-agents`, `legal-workflows`, `apps/api` e
  fronteira com 1.416 testes passando (um estouro de tempo sob carga em `execution-routes.test.ts`, que passa isolado);
  roteiro de deploy 68/68. Na suíte completa no Windows, `scripts/phase8/export-global-stj.test.ts` falha por exigir
  POSIX; o arquivo não foi tocado.

## Decisões

- Boni, 03/12/2026: aplicar as fichas nos bastidores (opção 2), sem tela, botão, pergunta nem aviso ao usuário.
- v17 nova, e não reaproveitar a v11: a v11 faz perguntas guiadas, que a regra do mínimo proíbe.

## Pendências

- Incluir `FORGELEX_DESK_BACKGROUND_SKILLS_ENABLED=false` no `.env.example` (Boni: o `deny` do projeto bloqueia `.env*`).
- Push da branch e PR da frente, com autorização de Boni.
- Ligar a flag em produção (`[local]`, autorização de Boni). Desligar vale só para execuções novas; voltar o deploy
  para antes desta etapa exige não haver execução v17 em andamento.
- Herdadas: uso autenticado de Boni em produção (Mesa sem Pasta e "Excluir de vez"); não reverter para antes de
  `f3da757` depois da primeira exclusão de conversa; dívidas da etapa 14; leitor de tela real e região `status` sem nome;
  contêiner PostgreSQL local de teste (`docker compose down`); etapa 03 só a partir de 12/12/2026 às 01:34 UTC.

## Próximo passo

Boni autoriza o push de `frente/z-fichas-nos-bastidores` e a abertura da PR; com a CI verde e o merge, decide quando
ligar `FORGELEX_DESK_BACKGROUND_SKILLS_ENABLED=true` na API de produção.

## Arquivos-chave

- `packages/legal-workflows/src/desk-guidance/background-skills.ts`: a escolha das fichas.
- `packages/legal-workflows/src/agentic-case-task/case-task.ts`: v17, vínculo, retomada e guarda do texto público.
- `packages/legal-agents/src/agentic-desk-skills.ts`: perfil `1.18.0`.
- `apps/api/src/agentic-workspace/execution-routes.ts`: a flag.
- [plano](PLANO.md), etapa 15.
