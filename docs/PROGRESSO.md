# Progresso

_Atualizado em 2026-12-07._

## Etapa atual

15 - Fichas do catálogo aplicadas nos bastidores (status: concluída, publicada e ligada em produção)

## Branch

Sem frente aberta. `frente/z-redacao-completa` já está no `main` (PR #238, `a8ab660`); a sessão atual parte dele.

## O que foi feito

- PRs #233, #234 e #235 no `main`; produção em `d7d262a` com `FORGELEX_DESK_BACKGROUND_SKILLS_ENABLED=true`.
- PR #237 (`b6474ee`): busca de jurisprudência cabe no pedido da Mesa; publicada em 05/12 às 00:25 UTC
  ([recibo](operations/deploy-receipts/2026-12-05-0025Z-b6474ee-publicado.md)).
- PR #238 (`a8ab660`), no `main` em 04/12: redação da peça sem corte aos 30 s e política comercial v3
  (`commercial-brl-2026-12-05-v3`) junto do registro da publicação de `b6474ee`. **Não há recibo de publicação:** o
  estado publicado em `PENDENCIAS.md` segue em `b6474ee`, sem a v3.
- `minimatch` 11.0.10 (alerta 27 do Dependabot, gravidade baixa); auditoria local sem vulnerabilidades.
- Primeiro pedido real (04/12): `COMMERCIAL_REQUEST_TOO_LARGE` no pesquisador (134.588 de 128.000 bytes). Causa: o
  resultado da busca levava dez ementas, cada uma duas vezes. As fichas não vão para esse agente. Agora cada busca leva só
  as decisões que cabem, com a ementa uma vez, e o agente não recebe de novo texto que já tem.
- Segundo pedido real (05/12): a pesquisa passou; a redação foi cortada aos 30 s e a chamada ficou UNCERTAIN, o que
  bloqueia novos trabalhos da conta. Correção (#238): 90 s por chamada e 4.096 tokens de saída para o redator; preço,
  reserva de R$ 11,50 e tetos não mudam. Em produção ainda vale o limite de 30 s até a publicação do `a8ab660`.

## Decisões

- Boni, 03/12/2026: aplicar as fichas nos bastidores, sem tela, botão, pergunta nem aviso ao usuário; e deixar a escolha
  com a IA que planeja o pedido.
- Boni, 05/12/2026: política comercial v3 (ver etapa 15 do plano), com PR, merge e publicação autorizados.

## Pendências

- Conciliar a chamada UNCERTAIN da execução `c279c1ab` com a evidência de uso da OpenAI (decisão de Boni; seção
  "Conciliação de chamada incerta" de `docs/operations/agentic-workspace/commercial-execution.md`). Sem isso, a conta
  não aceita novo trabalho. `[local]`, não depende da publicação do `a8ab660`. Roteiro:
  1. Backup e conferência de que `DATABASE_URL` aponta para o banco de produção.
  2. Listar sem alterar: `node scripts/reconcile-commercial-call.mjs --tenant <tenant>`. Confirmar a chamada
     UNCERTAIN de `c279c1ab` e que não há outra pendente; anotar `userId`, `executionId` e `callId`.
  3. Buscar no painel de uso da OpenAI a requisição do redator em 05/12, no horário do corte (cerca de 30 s).
  4. Resolver, sempre com `--evidence <referência da prova>`. Com requisição e tokens: `--resolve usage` mais
     `--input <n>`, `--output <n>` e, se houver, `--cached <n>`. Com prova de que nada chegou ao provedor:
     `--resolve not-dispatched`. Na dúvida, não usar `not-dispatched`. O corte foi do nosso lado, então `usage` é o
     desfecho mais provável.
  5. Rodar sem `--apply`, ler o plano e repetir com `--apply`. O script não chama a OpenAI nem cobra o cliente.
  6. Listar de novo (deve vir vazio) e testar um pedido novo na Mesa. Registrar aqui a evidência e o resultado.
- Publicar o `a8ab660` (`-DryRun` antes, sem migração desde `d7d262a`), com autorização de Boni. Sem isso a v3 não
  vale em produção e o novo pedido real esbarraria no mesmo corte.
- Depois, Boni repete o pedido real. A redação, a revisão e a conferência
  ainda não foram vistas com modelo real e fichas; o teto de custo por trabalho é o próximo limite a observar.
- `e2e-public` (`datajud.spec.ts:138`) falhou uma vez no `main` em 04/12 e passou na execução seguinte; observar.
- Herdadas: uso autenticado de Boni em produção (Mesa sem Pasta e "Excluir de vez"); não reverter para antes de
  `f3da757` depois da primeira exclusão de conversa; dívidas da etapa 14; leitor de tela real e região `status` sem nome;
  contêiner PostgreSQL local de teste (`docker compose down`); etapa 03 só a partir de 12/12/2026 às 01:34 UTC.

## Próximo passo

Conciliar a chamada, publicar o `a8ab660` e Boni repetir o pedido real na Mesa. A etapa 03 fica para 12/12/2026.

## Arquivos-chave

- [PENDENCIAS.md](../PENDENCIAS.md), "Estado publicado atual": como desligar as fichas.
- [plano](PLANO.md), etapa 15.
