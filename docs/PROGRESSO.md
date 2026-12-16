# Progresso do ForgeLex

**16/12/2026 · Plano v4 aprovado por Boni · Etapa 21 em preparação, sem publicação**

## Ponto de retomada

Boni pediu o avanço para a [etapa 21](architecture/2026-11-10-mesa-guiada-execucao.md#etapa-21).
O ensaio de reversão foi atualizado e a região de avisos de anexos ganhou nome acessível.
O `-DryRun` apontou alterações locais e parou no passo 3, sem `gcloud`. A CI verde corresponde
à base `1cb9063`, anterior às correções da retomada. Ainda não há revisão integrada para publicar.

A [etapa 20](PLANO.md#índice-de-etapas-abertas) continua aberta. Confirmar o ambiente e consultar em
leitura o [incidente de 05/12](../PENDENCIAS.md#incidente-consumo). Se persistir a dúvida, preservar a pendência.
Qualquer aplicação exige prova do provedor, backup, simulação e autorização específica.

## Branch de retomada

Base `1cb9063` de 07/12, branch `frente/r-retomada-documental`. Em 16/12, Boni autorizou os commits
das etapas 16–19 e da preparação da 21, incluindo a alteração de [faturamento](../packages/billing-ledger/AGENTS.md),
o envio da branch e a abertura da PR. A próxima frente é a etapa 20. A integração e a publicação seguem pendentes.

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
