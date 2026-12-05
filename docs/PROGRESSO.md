# Progresso

_Atualizado em 2026-12-05._

## Etapa atual

15 - Fichas do catálogo aplicadas nos bastidores (status: concluída, publicada e ligada em produção)

## Branch

`frente/z-redacao-completa`: redação da peça sem corte, política comercial v3 e registro da publicação de `b6474ee`.

## O que foi feito

- PRs #233, #234 e #235 no `main`; produção em `d7d262a` com `FORGELEX_DESK_BACKGROUND_SKILLS_ENABLED=true`.
- `minimatch` 11.0.10 (alerta 27 do Dependabot, gravidade baixa); auditoria local sem vulnerabilidades.
- Primeiro pedido real (04/12): `COMMERCIAL_REQUEST_TOO_LARGE` no pesquisador (134.588 de 128.000 bytes). Causa: o
  resultado da busca levava dez ementas, cada uma duas vezes. As fichas não vão para esse agente. Agora cada busca leva só
  as decisões que cabem, com a ementa uma vez, e o agente não recebe de novo texto que já tem.
- Segundo pedido real (05/12): a pesquisa passou; a redação foi cortada aos 30 s e a chamada ficou UNCERTAIN, o que
  bloqueia novos trabalhos da conta. Correção: 90 s por chamada e 4.096 tokens de saída para o redator.

## Decisões

- Boni, 03/12/2026: aplicar as fichas nos bastidores, sem tela, botão, pergunta nem aviso ao usuário; e deixar a escolha
  com a IA que planeja o pedido.
- Boni, 05/12/2026: política comercial v3 (ver etapa 15 do plano), com PR, merge e publicação autorizados.

## Pendências

- Conciliar a chamada UNCERTAIN da execução `c279c1ab` com a evidência de uso da OpenAI (decisão de Boni; roteiro em
  `docs/operations/agentic-workspace/commercial-execution.md`). Sem isso, a conta não aceita novo trabalho.
- Depois, Boni repete o pedido real. A redação, a revisão e a conferência
  ainda não foram vistas com modelo real e fichas; o teto de custo por trabalho é o próximo limite a observar.
- `e2e-public` (`datajud.spec.ts:138`) falhou uma vez no `main` em 04/12 e passou na execução seguinte; observar.
- Herdadas: uso autenticado de Boni em produção (Mesa sem Pasta e "Excluir de vez"); não reverter para antes de
  `f3da757` depois da primeira exclusão de conversa; dívidas da etapa 14; leitor de tela real e região `status` sem nome;
  contêiner PostgreSQL local de teste (`docker compose down`); etapa 03 só a partir de 12/12/2026 às 01:34 UTC.

## Próximo passo

Conciliar a chamada, e Boni repete o pedido real na Mesa. A etapa 03 fica para 12/12/2026.

## Arquivos-chave

- [PENDENCIAS.md](../PENDENCIAS.md), "Estado publicado atual": como desligar as fichas.
- [plano](PLANO.md), etapa 15.
