---
name: passagem
description: Passa o bastão entre sessões do ForgeLex atualizando docs/PROGRESSO.md na branch da frente. Use ao concluir ou interromper uma etapa, antes de encerrar a sessão, ou quando Boni digitar /passagem.
disable-model-invocation: true
---

# /passagem

1. Confira a branch, o worktree e o diff. Escreva somente no worktree cuja branch ativa seja a da frente.
   Em outra branch ou HEAD destacado, localize o worktree correto e confira a branch nele. Se não o encontrar, pare.
   Confronte a etapa com o índice e a seção de origem de `docs/PLANO.md`. Para publicação, confira o recibo e o estado em
   `PENDENCIAS.md`. Para PR e proteção de branch, confira o GitHub quando disponível. Identifique o que ficou sem verificação.
2. **Reescreva** `docs/PROGRESSO.md` inteiro (não acrescente ao fim; não é registro). Mantenha o cabeçalho e use
   exatamente estes campos, cada um com no máximo três linhas:
   - **Etapa atual:** número, título e status no plano, ou a frente autorizada fora do índice.
   - **Branch:** nome da branch.
   - **Feito:** resultado, verificações executadas e referência disponível (commit, PR ou recibo).
   - **Decisões:** decisões tomadas e por quem (Boni ou proposta a confirmar).
   - **Pendências:** o que falta, inclusive verificações não feitas e o que depende de Boni.
   - **Próximo passo:** a próxima ação concreta, para outra sessão começar sem contexto externo.
   - **Arquivos-chave:** os caminhos que a próxima sessão deve abrir primeiro.
   Nunca inclua valores de segredos, tokens, URLs com credenciais ou dados de clientes.
3. Ao fechar a etapa, prepare a passagem antes do commit autorizado. Confira os arquivos selecionados e inclua a passagem
   no mesmo commit da etapa. Ao interromper a sessão ou receber apenas `/passagem`, deixe o texto no worktree. Se Boni
   pedir um commit só da passagem, limite-o a `docs/PROGRESSO.md` e preserve as mudanças já preparadas de outros trabalhos.
4. Faça push apenas da branch da frente quando Boni autorizar sua publicação ou pedir para abrir ou atualizar a PR.
   A mesma regra vale em sessão local e na nuvem. Quando chamada por `/etapa`, devolva o controle com a passagem preparada;
   `/etapa` cuida do commit e do eventual push. Em passagem avulsa, confira que a passagem está no commit autorizado
   da branch antes de enviá-lo. Se continuar apenas no worktree, informe esse estado.
5. Responda com o conteúdo novo de `docs/PROGRESSO.md` em poucas linhas.
