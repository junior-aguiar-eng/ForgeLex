# Progresso (bastão entre sessões)

- **Etapa atual:** 13 (Pasta de casos fora da Mesa) concluída em 01/12/2026, com as capturas aceitas por Boni. A
  próxima é a 14, exclusão definitiva de conversa sem caso. A etapa 01 foi concluída antes, e a 02 segue em
  conferência pós-publicação.
- **Branch:** `frente/v-aceite-visual-gelo`, a partir do `main` em `674ee88`. Tem os commits das etapas 01 e 13, sem
  push e sem PR.
- **Feito:**
  - No gelo, saíram a Pasta, "Novo caso" e "No caso: …".
  - "Recentes" lista todas as conversas.
  - No celular, "Conversas" e "Nova conversa" ficam só na gaveta.
  - Em "Conversas excluídas", a conversa de um caso tem "Excluir de vez", com confirmação, e leva o caso inteiro
    (`apps/web/src/desk/case-purge.ts`).
  - Saiu do site o bloco da Pasta.
  - Registro: [etapa 13](architecture/2026-11-10-mesa-guiada-execucao.md#etapa-13--pasta-de-casos-fora-da-mesa-01122026).
- **Decisões:** Boni decidiu em 01/12 pela opção B (exclusão definitiva continua dentro da Mesa) e pelo caminho 1. A
  conversa sem caso fica para a etapa 14, com o rigor da exclusão de caso.
- **Pendências:**
  - Leitura com leitor de tela real.
  - Região `status` sem nome na Mesa.
  - `accessibility.spec.ts` exige `docker compose up -d postgres`.
  - Exclusão definitiva de ponta a ponta não testável localmente (o journal responde "indisponível").
  - Ainda abertas da etapa 02: homologação, reversão e cadastro do ambiente de nuvem.
- **Próximo passo:** `/etapa 14` nesta branch, ou `/revisar` e PR da frente se Boni preferir fechar antes. Começar lendo
  `apps/api/src/matters/matter-purge-service.ts` e `apps/api/src/account/account-closure-purge-service.ts`, que
  mostram o que se apaga e o que se retém. Revisão do `revisor-seguranca` obrigatória.
- **Arquivos-chave:** [plano](PLANO.md) (etapas 13 e 14), [regras da Mesa](../apps/web/AGENTS.md),
  `tests/e2e/shell-gelo.spec.ts`, `apps/web/src/desk/ConversationHistory.tsx`.
