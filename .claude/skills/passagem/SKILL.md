---
name: passagem
description: Passa o bastão entre sessões do ForgeLex reescrevendo docs/PROGRESSO.md e fazendo commit na branch atual. Use ao concluir ou interromper uma etapa, antes de encerrar a sessão, ou quando Boni digitar /passagem.
disable-model-invocation: true
---

# /passagem

1. Confirme a branch: `git branch --show-current`. Se for `main` ou `master`, pare: a passagem nunca é commitada no
   `main`.
2. **Reescreva** `docs/PROGRESSO.md` inteiro (não acrescente ao fim; não é registro). Mantenha o cabeçalho e use
   exatamente estes campos, cada um com no máximo três linhas:
   - **Etapa atual:** número e título do índice de `docs/PLANO.md`, com o status.
   - **Branch:** nome da branch.
   - **Feito:** o que esta sessão concluiu, com os commits.
   - **Decisões:** decisões tomadas e por quem (Boni ou proposta a confirmar).
   - **Pendências:** o que falta, inclusive verificações não feitas e o que depende de Boni.
   - **Próximo passo:** a próxima ação concreta, para outra sessão começar sem contexto externo.
   - **Arquivos-chave:** os caminhos que a próxima sessão deve abrir primeiro.
   Nunca inclua valores de segredos, tokens, URLs com credenciais ou dados de clientes.
3. Commit só desse arquivo: `git add docs/PROGRESSO.md` e `git commit -m "docs: passagem da etapa NN"`.
4. **Na nuvem** (clone sem `.env`, entrega por branch): `git push -u origin <branch>`. Localmente, só faça push se Boni
   pedir.
5. Responda com o conteúdo novo de `docs/PROGRESSO.md` em poucas linhas.
