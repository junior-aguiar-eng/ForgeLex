# Progresso (bastão entre sessões)

- **Etapa atual:** etapas 01, 13 e 14 publicadas em 01/12/2026 (`f3da757`, 23:50 UTC), com a `persistence-0044`
  aplicada. A etapa 02 segue em conferência pós-publicação.
- **Branch:** `docs/registro-publicacao-f3da757`, a partir do `main` em `f3da757`. Só o registro da publicação, local,
  sem push e sem PR. Pela regra de PR por bloco, entra no PR do próximo bloco funcional.
- **Feito:**
  - Inspeção, backup `1796167465010`, aplicação e verificação da `persistence-0044`.
  - Publicação de `f3da757`. A primeira tentativa saiu com o tema clássico, porque o build de inspeção virou a base das
    flags. O tráfego foi revertido em minutos e a publicação refeita com as flags explícitas.
  - Registro: [estado publicado](../PENDENCIAS.md#estado-publicado-atual--01122026-sha-f3da757) e os dois recibos de
    01/12. O cuidado com as flags foi anotado em `ops/gcp/production/README.md`.
- **Decisões:** Boni autorizou backup, migração e publicação em 01/12.
- **Pendências:**
  - Uso autenticado por Boni em produção (seção 8): Mesa sem Pasta e "Excluir de vez" de conversa.
  - Não reverter para antes de `f3da757` depois da primeira exclusão de conversa.
  - Dívidas da etapa 14: conciliação periódica, compactação do diário e órfãos das tabelas presas à execução.
  - `build-from-main.ps1` herdando as flags do último build: PR #231 (`frente/y-build-herda-flags`), aguardando integração.
  - Ainda abertos: leitor de tela real e a região `status` sem nome.
  - Contêiner PostgreSQL local de teste ainda no ar (`docker compose down`).
- **Próximo passo:** Boni confere a produção autenticado. Depois, a etapa 03 (limpeza do tema clássico), que só pode
  começar a partir de 12/12/2026 às 01:34 UTC.
- **Arquivos-chave:** [PENDENCIAS](../PENDENCIAS.md), `docs/operations/deploy-receipts/2026-12-01-2350Z-f3da757-publicado.md`,
  `ops/gcp/production/README.md`, [plano](PLANO.md).
