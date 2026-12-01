# Progresso (bastão entre sessões)

- **Etapa atual:** 01 (aceite visual do gelo) concluída em 01/12/2026. A próxima é a 13: tirar a Pasta de casos e o
  "Nova conversa" duplicado da Mesa. A etapa 02 segue em conferência pós-publicação.
- **Branch:** `frente/v-aceite-visual-gelo`, a partir do `main` em `674ee88`. Tem só o commit da etapa 01, sem push e
  sem PR.
- **Feito:** 15 capturas do gelo (`mesa-gelo`, 360, 768 e 1440 px), axe sem violação, `shell-gelo` 22/22, títulos
  conferidos e região "Andamento" (`aria-live=polite`) anunciando o fim do trabalho. Boni aceitou capturas e título. O
  registro está no [registro de execução](architecture/2026-11-10-mesa-guiada-execucao.md#etapa-01--aceite-visual-do-gelo-01122026).
- **Decisões:** Boni aceitou o gelo em 01/12, com o leitor de tela conferido só de forma estrutural. Mandou abrir a
  etapa 13 pela regra do mínimo.
- **Pendências:** leitura com leitor de tela real; região `status` sem nome e vazia na Mesa; `accessibility.spec.ts`
  não rodou (exige `docker compose up -d postgres`). Continuam abertas as evidências de homologação e de reversão da
  etapa 02 e o cadastro do ambiente de nuvem.
- **Próximo passo:** começar a etapa 13 a partir do `main` atualizado. Primeiro, mapear em `apps/web` o que a Pasta
  usa (peça salva sem caso, `case-history:`, `CaseAiAccessRepository.syncAutomatic`). Depois remover a Pasta e o botão
  duplicado e reescrever os testes `shell-gelo`.
- **Arquivos-chave:** [plano](PLANO.md) (etapas 01 e 13), [regras da Mesa](../apps/web/AGENTS.md), testes
  `tests/e2e/shell-gelo.spec.ts`, [estado publicado](../PENDENCIAS.md#estado-publicado-atual).
