# Progresso

_Atualizado em 2026-12-04._

## Etapa atual

15 - Fichas do catálogo aplicadas nos bastidores (status: concluída, publicada e ligada em produção)

## Branch

`frente/z-busca-no-limite`: correção do pedido que estourava o limite depois da busca de jurisprudência.

## O que foi feito

- PRs #233, #234 e #235 no `main`; produção em `d7d262a` com `FORGELEX_DESK_BACKGROUND_SKILLS_ENABLED=true`.
- `minimatch` 11.0.10 (alerta 27 do Dependabot, gravidade baixa); auditoria local sem vulnerabilidades.
- Primeiro pedido real (04/12): `COMMERCIAL_REQUEST_TOO_LARGE` no pesquisador (134.588 de 128.000 bytes). Causa: o
  resultado da busca levava dez ementas, cada uma duas vezes. As fichas não vão para esse agente. Agora cada busca leva só
  as decisões que cabem, com a ementa uma vez, e o agente não recebe de novo texto que já tem.

## Decisões

- Boni, 03/12/2026: aplicar as fichas nos bastidores, sem tela, botão, pergunta nem aviso ao usuário; e deixar a escolha
  com a IA que planeja o pedido.

## Pendências

- Publicar a correção e repetir o pedido real de Boni. As etapas depois da pesquisa (redação, revisão e conferência)
  ainda não foram vistas com modelo real e fichas; o teto de custo por trabalho é o próximo limite a observar.
- `e2e-public` (`datajud.spec.ts:138`) falhou uma vez no `main` em 04/12 e passou na execução seguinte; observar.
- Herdadas: uso autenticado de Boni em produção (Mesa sem Pasta e "Excluir de vez"); não reverter para antes de
  `f3da757` depois da primeira exclusão de conversa; dívidas da etapa 14; leitor de tela real e região `status` sem nome;
  contêiner PostgreSQL local de teste (`docker compose down`); etapa 03 só a partir de 12/12/2026 às 01:34 UTC.

## Próximo passo

Publicar a correção; Boni repete o pedido real na Mesa. A etapa 03 fica para 12/12/2026.

## Arquivos-chave

- [PENDENCIAS.md](../PENDENCIAS.md), "Estado publicado atual": como desligar as fichas.
- [plano](PLANO.md), etapa 15.
