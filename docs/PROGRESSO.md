# Progresso (bastão entre sessões)

- **Etapa atual:** 14 (exclusão definitiva de conversa sem caso) concluída no código em 01/12/2026, sem publicação. As
  etapas 01 e 13 entraram no `main` pela PR #229 (`1b3aefd`). A etapa 02 segue em conferência pós-publicação.
- **Branch:** `frente/x-exclusao-conversa`, a partir do `main` em `1b3aefd`. Tem o commit da etapa 14, sem push e
  sem PR.
- **Feito:**
  - Rota `POST /api/agentic/executions/:id/purge`, só pela sessão do site, só o dono, só conversa sem caso e já na
    lixeira.
  - Usa o mesmo diário e a mesma reaplicação após backup da exclusão de caso.
  - Migração `persistence-0044`.
  - "Excluir de vez" na Mesa também para a conversa sem caso.
  - Revisão de segurança feita, e os achados corrigidos no mesmo commit.
  - Registro: [etapa 14](architecture/2026-11-10-mesa-guiada-execucao.md#etapa-14--exclusão-definitiva-de-conversa-sem-caso-01122026).
- **Decisões:** caminho 1 de Boni (01/12): conversa sem caso com o rigor da exclusão de caso, em etapa própria.
- **Pendências:**
  - Publicar exige aplicar `persistence-0044` antes (a API recusa subir sem ela) e autorização de Boni.
  - Depois da primeira exclusão de conversa em produção, não voltar o deploy para revisão anterior a esta etapa.
  - Dívidas: conciliação periódica das operações pendentes, compactação do diário e órfãos das tabelas presas à execução.
  - Continuam abertos: leitor de tela real, região `status` sem nome e as conferências da etapa 02.
- **Próximo passo:** push da branch e PR da frente para o `main`, com a CI verde (inclui o `pg_dump`/`pg_restore`
  que não roda nesta máquina). Depois, a publicação `[local]` com migração, sob autorização de Boni.
- **Arquivos-chave:** `packages/persistence/src/repositories/conversation-purge-repository.ts`,
  `apps/api/src/agentic-workspace/conversation-purge-service.ts` e `conversation-purge-routes.ts`,
  `apps/api/src/matters/purge-recovery.ts` e `matter-purge-journal.ts`, `apps/web/src/desk/case-purge.ts`,
  [plano](PLANO.md) (etapa 14).
