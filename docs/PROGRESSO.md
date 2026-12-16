# Progresso do ForgeLex

**16/12/2026 · Mesa jurídica 21.2.6 implementada localmente, sem publicação**

## Ponto de retomada

Branch `frente/m-mesa-juridica`, base `3b9d9bd`. As [seis entregas](PLANO.md#2126--nova-mesa-jurídica)
usam o protótipo aprovado `ForgeLex-Mesa-21.2.5.html`. Para testar localmente com dados sintéticos, execute
`VITE_FORGELEX_THEME=gelo VITE_FORGELEX_LEGAL_DESK=true pnpm dev:mesa` e acesse `/app/trabalho` após entrar.
Sem essa ativação, a Mesa anterior permanece disponível.

A revisão visual de 21.2.6 aprovada por Boni atualizou apenas a marca na Mesa e o campo do agente. O foco do pedido agora
acompanha o contorno arredondado. Os botões internos conservam o foco individual por teclado.
O build e o deploy de produção aceitam `-LegalDeskEnabled true` para ativar a nova Mesa no tema gelo.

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
