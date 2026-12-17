# Progresso do ForgeLex

**16/12/2026 · Conversas, recuperação e documentos extensos na Mesa jurídica**

## Ponto de retomada

A [PR #244](https://github.com/junior-aguiar-eng/ForgeLex/pull/244) parte de `80de4a5` (#243).
Boni pediu que as correções ficassem na mesma PR, sem integração nem publicação até sua revisão.

O registro de produção indicou `TURN_LIMIT_EXCEEDED` após uma pergunta. A Mesa exibia indisponibilidade
genérica e ocultava o campo de pedido. A PR usa a última rodada da sequência de ferramentas para solicitar
`task.submit`, com as validações e os limites existentes. A mensagem específica depende do motivo gravado
em novas execuções. O histórico anterior não foi reescrito. Uma nova conversa exige confirmação própria.

A conversa usa o espaço livre na ausência de peça, preserva a leitura ao alternar painéis e distingue
o texto do anexo, o documento guardado no caso e a versão da peça. A conferência verifica o contexto escrito
por caracteres e bytes. O teste com PDF sintético de 100 páginas seleciona 61–100 e sinaliza a página 71
sem texto. A seleção é feita após a extração local e não altera os limites de leitura ou do provedor.

Passaram os 12 cenários da Mesa no Chromium com dados sintéticos. Nenhum pedido real foi repetido. A qualidade
de uma peça extensa com o provedor real continua pendente na etapa 22.

### Ajuste inicial das respostas

Os seletores de resposta única usam o mesmo tamanho das caixas de seleção. O campo de resposta livre
fica abaixo do rótulo. A regressão em
`tests/e2e/legal-desk.spec.ts` reproduziu o seletor com 453 px de largura antes da correção.
As opções foram conferidas em 1440 e 360 px.

## Histórico da #243

A #242 foi publicada em 16/12 às 22h43 UTC. A API e o encerramento receberam 100% do tráfego em
`61167a6-2400dc8a`, com a nova Mesa, tema gelo e marca oficial. A conferência em leitura da etapa 20
confirmou a liquidação anterior. As duas perguntas v1 foram preservadas sem cobrança ou cancelamento.

Na branch `frente/m-materiais-pedido`, o clipe abre a seleção de materiais. O botão “Anexar arquivo”
fica dentro da janela. O teste em `tests/e2e/legal-desk.spec.ts` cobre o seletor único, a revisão do texto
e a remoção do anexo. Boni autorizou a integração e a publicação após os testes e a CI verde.
Preservar `-Theme gelo -LegalDeskEnabled true` na simulação e no deploy.

## Preparação da #242

Branch `frente/m-mesa-juridica`, base `3b9d9bd`. As [seis entregas](PLANO.md#2126--nova-mesa-jurídica)
usam o protótipo aprovado `ForgeLex-Mesa-21.2.5.html`. Para testar localmente com dados sintéticos, execute
`VITE_FORGELEX_THEME=gelo VITE_FORGELEX_LEGAL_DESK=true pnpm dev:mesa` e acesse `/app/trabalho` após entrar.
Sem essa ativação, a Mesa anterior permanece disponível.

A revisão visual de 21.2.6 aprovada por Boni atualizou apenas a marca na Mesa e o campo do agente. O foco do pedido agora
acompanha o contorno arredondado. Os botões internos conservam o foco individual por teclado.
O build e o deploy de produção aceitam `-LegalDeskEnabled true` para ativar a nova Mesa no tema gelo.

O logo da revisão 2 passa a ser a [marca oficial](../README.md#identidade-visual), inclusive no favicon,
nas páginas legais e nas prévias de compartilhamento. A ativação da Mesa não interfere no logo.
Boni autorizou a integração com CI verde e o deploy. O primeiro `-DryRun` parou no passo 3 de 7.
A CLI do Google Cloud não tinha conta ativa. Retomar a partir do SHA integrado, com CI verde,
checkout limpo e acesso ao projeto. Executar `./ops/gcp/production/deploy-from-main.ps1 -DryRun -Theme gelo -LegalDeskEnabled true`
e conferir os [critérios da etapa 21](PLANO.md#índice-de-etapas-abertas) antes de publicar.
O [último recibo](../PENDENCIAS.md#estado-publicado-atual) continua sendo a referência de produção.

A API lê versões da peça no escopo do caso. O agente pode propor ajustes a uma versão salva sem alterá-la.
O usuário decide por seção e confirma a gravação. Restaurar uma versão também cria outra, preservando o histórico.
A suíte `playwright.legal-desk.config.ts` cobre esses fluxos, conflitos, documentos, painéis e acessibilidade.
Os cinco cenários passaram no Chromium com API local, SQLite e provedor simulado. Os 21 testes da interface
anterior também passaram. Faltam validação manual com leitor de tela e revisão integrada antes da publicação.

A [etapa 20](PLANO.md#índice-de-etapas-abertas) continua aberta. Confirmar o ambiente e consultar em
leitura o [incidente de 05/12](../PENDENCIAS.md#incidente-consumo). Se persistir a dúvida, preservar a pendência.
Qualquer aplicação exige prova do provedor, backup, simulação e autorização específica.

## Histórico anterior

Na preparação da [etapa 21](architecture/2026-11-10-mesa-guiada-execucao.md#etapa-21), o ensaio de reversão
foi atualizado e a região de avisos de anexos ganhou nome acessível. O `-DryRun` parou no passo 3,
sem `gcloud`. O resultado da CI da base `1cb9063` antecede as correções e a nova Mesa.

A [etapa 19](architecture/2026-11-10-mesa-guiada-execucao.md#etapa-19) corrigiu a exclusão após conciliação,
inclusive na restauração. Os testes usaram SQLite e PostgreSQL descartáveis e um diário em memória.

A [etapa 18](architecture/2026-11-10-mesa-guiada-execucao.md#etapa-18) alinhou prévia e aplicação da conciliação.
A simulação não grava. A aplicação reconfere a pendência na transação. A prova externa continua indispensável.

O histórico comercial v2 e v3 fica visível ao titular em Recentes e na lixeira. A autorização de novos gastos
continua restrita à política da execução vigente. [Evidência e limites](architecture/2026-11-10-mesa-guiada-execucao.md#etapa-17).

## Antes da publicação

Concluir trabalhos pendentes na versão de origem. Uma execução aguardando resposta pode não ter reserva aberta.
A reversão exige uma imagem com leitura compatível. Seguir o [procedimento de troca](operations/agentic-workspace/commercial-execution.md#troca-de-política-comercial-e-reversão).

O [último recibo](../PENDENCIAS.md#estado-publicado-atual) antecede a correção do tempo de redação. Não houve
consulta à conta ou ao consumo real, conciliação, chamada paga ou publicação nas etapas 18, 19 e na preparação da 21. Ainda falta demonstrar
a peça completa com fichas e modelo real.
