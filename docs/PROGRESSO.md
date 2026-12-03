# Progresso

_Atualizado em 2026-12-03._

## Etapa atual

15 - Fichas do catálogo aplicadas nos bastidores (status: concluída no código; flag desligada em produção)

## Branch

`frente/z-fichas-nos-bastidores`, PR #233 em rascunho.

## O que foi feito

- Etapa 15: pedido sem orientação recebe fichas do catálogo sem tela, botão nem pergunta (v17 e guiadas sem orientação),
  atrás de `FORGELEX_DESK_BACKGROUND_SKILLS_ENABLED`.
- Correção da escolha (03/12): a seleção por palavras acertou 2 de 7 pedidos com o catálogo real. Agora o planejador
  consulta a lista de fichas da área e indica as que servem, ou nenhuma; o servidor confere a indicação.
- O guarda de texto público deixou de barrar ficha cujo id é palavra comum (`teletrabalho`), que faria a entrega falhar.
- Verificação: Vitest de `legal-agents`, `legal-workflows`, `apps/api/src/agentic-workspace` e fronteira, typecheck e lint
  limpos.
- Modelo real, catálogo verdadeiro, 14 pedidos: fichas pertinentes nos 13 jurídicos e nenhuma na saudação; 2 sem Forma.
  Custo extra de cerca de US$ 0,03 por pedido.

## Decisões

- Boni, 03/12/2026: aplicar as fichas nos bastidores, sem tela, botão, pergunta nem aviso ao usuário; e deixar a escolha
  com a IA que planeja o pedido.

## Pendências

- Push da correção e descrição da PR #233 (ainda descreve a escolha por palavras), com autorização de Boni.
- Merge, deploy e flag em produção (`[local]`, autorização de Boni). Desligar vale só para execuções novas; voltar o
  deploy para antes desta etapa exige não haver execução v17 em andamento.
- Herdadas: uso autenticado de Boni em produção (Mesa sem Pasta e "Excluir de vez"); não reverter para antes de
  `f3da757` depois da primeira exclusão de conversa; dívidas da etapa 14; leitor de tela real e região `status` sem nome;
  contêiner PostgreSQL local de teste (`docker compose down`); etapa 03 só a partir de 12/12/2026 às 01:34 UTC.

## Próximo passo

Com a autorização de Boni: push, descrição da PR #233 atualizada, CI verde e merge; depois, deploy e flag.

## Arquivos-chave

- `packages/legal-workflows/src/desk-guidance/background-skills.ts`: lista e conferência das fichas.
- `packages/legal-workflows/src/agentic-case-task/case-task.ts`: `task.list_references`, `referencePolicy` e vínculo.
- `packages/legal-agents/src/agentic-desk-skills.ts`: perfil `1.18.0`.
- `apps/api/src/agentic-workspace/execution-routes.ts`: a flag.
- [plano](PLANO.md), etapa 15.
