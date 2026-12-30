# ForgeLex — Plano unificado de execução

**Versão 4 · Retomada de 16/12/2026 · Aprovado por Boni**

A retomada começa pela estabilidade. A primeira demonstração que interessa é abrir a Mesa, pedir uma peça,
conferir as fontes, exportar o resultado e entender o recibo. Ainda falta demonstrar esse percurso com as fichas
ativas e um modelo real.

[Progresso](PROGRESSO.md) · [Pendências e produção](../PENDENCIAS.md) · [Regras](../AGENTS.md) ·
[Registro de execução](architecture/2026-11-10-mesa-guiada-execucao.md#etapa-21)

## Índice de etapas abertas

**Situação.** Boni autorizou as etapas 17 a 19. As correções de histórico, simulação e exclusão foram testadas
localmente. A preparação da etapa 21 começou. A publicação aguarda a conferência da conta real na etapa 20,
a integração das correções e a aprovação da revisão exata.

| Fase | Etapas | Resultado esperado |
| --- | --- | --- |
| 0. Preparação | 16 | Uma referência atual para decidir a retomada |
| 1. Estabilização | 17–21 | Histórico preservado, conta conferida e falhas recuperáveis |
| 2. Validação real | 22 | Uma peça completa e dez cenários avaliados |
| 3. Reavaliação | 23 | Decisão de Boni sobre o que manter, simplificar ou retirar |
| 4. Evolução | 24 | Uma melhoria priorizada com base nos resultados |

Os números 01–15 continuam identificando as entregas originais. A sequência 16–24 orienta a retomada, uma frente
por vez. Os registros antigos, inclusive a seção 1A, preservam o contexto das decisões. Uma caixa aberta em um
registro histórico não cria uma tarefa. As regras de aprovação, publicação e reversão da seção 0 continuam valendo.

### 16 · Reconciliar a documentação `[nuvem]`

- **Status:** concluída no espaço de trabalho em 16/12. Plano aprovado.
- **Origem:** avaliação da main `1cb9063` e conferência dos recibos de 01 a 05/12.
- **Aceite:** documentação distingue o que foi publicado, o que está no código e o que foi reproduzido localmente.
  [Evidência](architecture/2026-11-10-mesa-guiada-execucao.md#etapa-16).

### 17 · Preservar o histórico na transição comercial v2 → v3 `[nuvem]`

- **Status:** concluída localmente em 16/12. [Evidência](architecture/2026-11-10-mesa-guiada-execucao.md#etapa-17) e
  [procedimento de troca](operations/agentic-workspace/commercial-execution.md#troca-de-política-comercial-e-reversão).
  Publicação e conferência da imagem exata permanecem na etapa 21.
- **Origem:** [histórico e política comercial](../PENDENCIAS.md#historico-v2). Começar com um teste que falhe na versão atual.
- **Escopo:** separar a leitura de trabalhos próprios da autorização para gastar. Verificar Recentes, lixeira,
  detalhe, entrega e exportação. Incluir execuções concluídas, canceladas, aguardando resposta e em andamento.
- **Aceite:** o mesmo titular reencontra as conversas após a troca. Outro titular continua sem acesso. Leituras
  não cobram. Reservas antigas conservam preço e vínculo. Provar retomada segura ou definir como concluir os
  trabalhos antigos antes da troca. Testar também o retorno de versão. Sem essa evidência, adiar a publicação.

### 18 · Tornar confiável a simulação de conciliação `[nuvem]`

- **Status:** concluída localmente em 16/12. [Evidências](architecture/2026-11-10-mesa-guiada-execucao.md#etapa-18).
- **Origem:** [simulação divergente](../PENDENCIAS.md#simulacao). Compartilhar as validações de consumo e
  evidência entre a prévia e a aplicação. Revalidar dentro da transação para detectar mudanças concorrentes.
- **Aceite:** com o mesmo estado, ambas rejeitam consumo acima do autorizado, cache inválido e prova insuficiente.
  A prévia não grava. No cenário válido, confirmar liquidação única, recibo e ausência de cobrança retroativa.

### 19 · Destravar a exclusão após conciliação `[nuvem]`

- **Status:** concluída localmente em 16/12. [Evidências e limites](architecture/2026-11-10-mesa-guiada-execucao.md#etapa-19).
- **Origem:** [exclusão e retenção](../PENDENCIAS.md#exclusao). Reproduzir a interrupção entre envio e resposta.
  Tratar também trabalhos já conciliados. Conferir exclusão com e sem caso, recuperação após reinício e restauração.
- **Aceite:** só concluir o trabalho após término, liberação da reserva e resolução da última chamada, sem trabalhador
  ativo. Uma operação repetida não duplica efeitos. Reter o que estiver sob exceção. Testar registros órfãos por
  execução, preservação de recibos e recuperação de operação pendente em SQLite e PostgreSQL descartáveis.

### 20 · Conferir a execução de 05/12 e a situação atual da conta `[local]`

- **Status:** pendente de evidência e decisão de Boni. A consulta inicial independe de publicar a v3.
- **Origem:** [incidente](../PENDENCIAS.md#incidente-consumo) e [procedimento](operations/agentic-workspace/commercial-execution.md#conciliação-de-chamada-incerta).
- **Escopo:** confirmar ambiente e listar pendências em leitura. Se já resolvida, registrar a prova e evitar repetição.
  Se ainda aberta, reunir evidência do provedor, conferir backup e simular. Aplicar somente com autorização específica.
- **Aceite:** registrar situação final, recibo, reservas e lista de chamadas sem dados privados. Na falta de prova,
  manter o estado incerto e registrar o impedimento. Não repetir o pedido pago para descobrir se houve consumo.

### 21 · Publicar a versão estabilizada e conferir a operação `[local]`

- **Status:** [preparação local em andamento](architecture/2026-11-10-mesa-guiada-execucao.md#etapa-21).
  Boni aprovou a Mesa 21.2.6, a marca oficial, a integração com CI verde e a publicação desta entrega.
  Conferir a etapa 20 e executar o roteiro completo com a revisão integrada em uma sessão autenticada no GCP.
- **Origem:** etapas 02, 07, 14 e 15. A candidata deve incluir a correção da #238 e as regressões tratadas.
- **Antes:** identificar versão em tráfego, flags, trabalhos em curso, reservas e migrações. Conferir CI, backup,
  ensaio de reversão e `-DryRun`. Preservar o tema gelo. Não reaplicar a 0044 já registrada.
- **Aceite:** conferir API, login, aba já aberta, histórico anterior, lixeira com dados descartáveis autorizados e
  acesso pelo conector. Registrar revisão, tráfego e resultado. Verificar leitor de tela e região de status da Mesa.
- **Reversão:** impedir novas execuções incompatíveis e confirmar que a revisão de destino lê os trabalhos e o diário
  existentes. Respeitar os limites das etapas 14 e 15. Não misturar com a virada de domínio.

#### 21.2.6 · Nova Mesa jurídica

Implementação aprovada por Boni com base em `ForgeLex-Mesa-21.2.5.html`. Na rota `/app/trabalho`, a ativação exige sessão
autenticada, tema gelo, casos e Mesa agêntica habilitados e `VITE_FORGELEX_LEGAL_DESK=true`. A opção fica
desligada por padrão. A publicação continua sujeita aos critérios da etapa 21.

| Subetapa | Entrega implementada |
| --- | --- |
| 21.2.6.1 | Navegação, peça e painel de apoio independentes, com modo de foco |
| 21.2.6.2 | Casos, peças, documentos, recentes, arquivo e lixeira |
| 21.2.6.3 | Editor por seções, índice, busca, histórico de edição, zoom e exportação |
| 21.2.6.4 | Agente com contexto da peça e do trecho, documentos e conferência das fontes |
| 21.2.6.5 | Decisão por seção, comparação e recuperação em nova versão, proteção contra edições concorrentes |
| 21.2.6.6 | Integração com a API, adaptação a telas menores, teclado, contraste e testes automatizados |

#### Marca oficial da Mesa 21.2.6

Boni aprovou a segunda revisão visual como identidade do ForgeLex. A [marca oficial](../README.md#identidade-visual)
é compartilhada pelo site, login, área autenticada, leitor, páginas legais e cartões de compartilhamento.
O favicon usa o mesmo F em abas claras e escuras. O modo escuro da Mesa ficou para uma decisão futura.

### 22 · Validar a utilidade da Mesa com dez cenários `[local]`

- **Status:** pendente. Depende da 21 e de decisão de Boni sobre exemplos, despesas e limite total.
- **Origem:** segundo pedido de 05/12 e ensaio da etapa 04. Usar material sintético ou autorizado. Começar pelo
  cenário 1. Se falhar, registrar a etapa, preservar a evidência e corrigir a causa antes de ampliar a bateria.

| Nº | Pedido ou situação | Evidência de sucesso |
| --- | --- | --- |
| 1 | Elaborar uma petição a partir do exemplo que parou na redação | Peça completa, revisão, fontes, arquivo exportado e recibo compatível |
| 2 | Comparar documentos com datas divergentes | Distingue relatos e aponta os trechos de origem |
| 3 | Preparar uma peça com informação essencial ausente | Explicita a lacuna sem inventar fatos ou prazo |
| 4 | Pesquisar precedente do STJ com tese delimitada | Número, órgão, data e fundamento conferem com a fonte |
| 5 | Pesquisar tese sem precedente pertinente no conjunto de referência | Expõe o limite da busca sem criar autoridade |
| 6 | Trabalhar com anexos extensos | Indica o que foi considerado e qualquer corte relevante |
| 7 | Preparar contestação de alimentos | Forma adequada e resposta aos argumentos apresentados |
| 8 | Avaliar cabimento de mandado de segurança | Identifica requisitos, prova e incertezas de prazo |
| 9 | Revisar e exportar uma minuta existente | Preserva alterações aceitas e rejeitadas após reabrir |
| 10 | Interromper e retomar um pedido em ambiente controlado | Histórico íntegro e reserva ou cobrança contabilizada uma vez |

Registrar por cenário o pedido sanitizado, resultado esperado e observado, fontes conferidas, correções manuais,
tempo, custo do provedor, reserva, cobrança, liberação e parecer de Boni. Separar simulações dos usos reais.
Fato ou fonte inventada, exposição indevida, cobrança duplicada ou truncamento silencioso reprovam o cenário.
Repetir os afetados após corrigir. O aceite depende de veredito registrado nos dez e de uma entrega real completa.

### 23 · Decidir a direção do produto `[local]`

- **Status:** pendente dos resultados da 22.
- **Origem:** objetivo da retomada. Comparar o mesmo pedido na Mesa e na IA usada diretamente, com material
  equivalente. Considerar qualidade das fontes, esforço de revisão, tempo, custo e benefício das fichas.
- **Aceite:** Boni registra na seção 2 o que preservar, simplificar, retirar ou investigar. Uma mudança da regra
  do mínimo ou da arquitetura exige decisão expressa. É válido encerrar a avaliação sem ampliar o produto.

### 24 · Selecionar a próxima melhoria `[nuvem]`

- **Status:** pendente da decisão da 23. Escopo restrito à priorização.
- **Origem:** etapas 03, 06 e 09–12. Avaliar qualidade, custo, estabilidade, tema clássico, domínio, busca e Ratione.
  Tratar riscos operacionais ativos e obrigações fiscais quando ocorrerem, independentemente da evolução do produto.
- **Aceite:** escolher uma frente, o problema demonstrado, a medida de sucesso e o modo de reversão. Registrar
  o restante como adiado ou encerrado. A escolha não autoriza implementação ou despesa.

## Etapas 01–15 e decisões anteriores

O plano v3 foi reorganizado em 28/11/2026. Os detalhes abaixo mantêm os identificadores e as referências originais.
A etapa 05 foi encerrada sem adoção do perfil. As etapas 13–15 já foram publicadas.

### 01 · Aceite visual do gelo `[local]`

- **Status:** concluída em 01/12/2026. Boni aceitou as capturas e o título; os achados foram para a etapa 13
  ([registro](architecture/2026-11-10-mesa-guiada-execucao.md#etapa-01--aceite-visual-do-gelo-01122026)).
- **Origem:** 1A, itens 12 e 13; V6, primeira caixa.
- **Objetivo:** Boni aceitar o tema gelo e o site no modelo novo pelas capturas atuais.
- **Escopo:** capturas em 360, 768 e 1440 px; título do site; leitor de tela nos eventos da Mesa.
- **Aceite:** veredito de Boni registrado em `docs/architecture/2026-11-10-mesa-guiada-execucao.md`; axe sem violação.

### 02 · Verificações da publicação do gelo (V6) `[local]`

- **Status:** em andamento. Gelo e site novo publicados em produção em 28/11/2026 às 01:34 UTC, no SHA `2f4cc7e`.
- **Origem:** seção 7, V6, e seção 0, item 6.
- **Evidência:** [recibo da publicação](operations/deploy-receipts/2026-11-28-0134Z-2f4cc7e-publicado.md) e
  [estado publicado](../PENDENCIAS.md#estado-publicado-atual). A página inicial foi conferida após a troca.
- **Para fechar:** verificar os registros da homologação e do teste de reversão previstos no aceite. O recibo traz
  os comandos de reversão. O uso autenticado por Boni (seção 8 do checklist) segue sem verificação registrada.
  O aceite visual e o leitor de tela estão na etapa 01. A retomada é de conferência, sem novo deploy.

### 03 · Limpeza do tema clássico (V7) `[nuvem]`

- **Status:** concluída localmente em 29/12/2026 (`frente/v-limpeza-classico`, autorizada por Boni após quase um
  mês contínuo de tema gelo em produção desde 01/12 às 23h50 UTC). Aguarda PR, CI verde e conferência visual `[local]`.
- **Origem:** seção 7, V7.
- **Objetivo:** remover o tema `classico`, a flag e as telas que só ele alcança (inclusive `MatterWorkspaceScreen`).
- **Escopo:** migrar `ivory`, `cognac`, `champagne` e `stone` para nomes semânticos; regra que impeça cor literal nova.
- **Aceite:** lint, typecheck, Vitest e E2E verdes na CI; comparação de capturas fica como verificação `[local]` de Boni.

### 04 · Estrutura do caso com o modelo real `[local]`

- **Status:** pendente (aguarda Boni)
- **Origem:** 1A, item 16.
- **Objetivo:** ensaio curto no gelo, dois pedidos pagos na conta de Boni.
- **Escopo:** [roteiro](operations/stabilization/2026-11-26-estrutura-modelo-real-roteiro.md).
- **Aceite:** resultado registrado no registro de execução, com custo e veredito de Boni.

### 05 · Frente A: avaliação paga e adoção do perfil `1.17.0` `[local]`

- **Status:** concluída (encerrada sem adoção em 28/11/2026 por decisão de Boni, PR #224)
- **Origem:** 1A, item 17; seção 9A, A3.
- **Objetivo:** decidir a adoção dos prompts revisados e dos perfis por papel.
- **Escopo:** nada adotado; o código experimental saiu.
- **Aceite:** decisão registrada na seção 9A ("Encerramento").

### 06 · Supabase sem pausa por inatividade `[local]`

- **Status:** pendente (decisão de Boni)
- **Origem:** 1A, item 19.
- **Objetivo:** impedir que nova pausa derrube login e conector.
- **Escopo:** escolher plano pago ou rotina de atividade; nenhuma mudança de código prevista.
- **Aceite:** decisão registrada e `forgelex.connection_status` autenticado após a mudança.

### 07 · Observar as falhas intermitentes da CI `[nuvem]`

- **Status:** em andamento (observação)
- **Origem:** 1A, item 9.
- **Objetivo:** confirmar que `database is locked`, `matter-lifecycle.spec.ts:48` e a porta 55432 não voltam.
- **Escopo:** ler as execuções da CI; corrigir só com causa provada.
- **Aceite:** duas semanas sem reaparecer, ou causa provada e corrigida com teste.

### 08 · Mudança de domínio: domínio, inventário e código (D0 e D1) `[nuvem]`

- **Status:** concluída (27/11/2026, PR #222)
- **Origem:** seção 8, D0 e D1.
- **Objetivo:** `forgelex.com.br` registrado, inventário feito e código pronto para a virada de uma vez.
- **Escopo:** `FORGELEX_LEGACY_HOSTS` com redirecionamento 301/308 na API; `-PublicOrigin` no roteiro de deploy.
- **Aceite:** com as variáveis atuais, comportamento idêntico (evidência na seção 8).

### 09 · Virada de domínio de uma vez, com redirecionamento (D2) `[local]`

- **Status:** pendente (autorização de Boni no momento da publicação)
- **Origem:** seção 8, D2 (decisão de Boni de 27/11/2026: virar tudo de uma vez).
- **Objetivo:** site, API, MCP e OAuth em `forgelex.com.br`; `nexojuris.ia.br` só redireciona.
- **Escopo:** DNS, certificado, Supabase Auth, deploy com `-PublicOrigin`, variáveis da API, Search Console e e-mail
  aos usuários com conector MCP; nunca na mesma semana da 02 (V6).
- **Aceite:** conferência do passo 5 de D2 e recibo em `docs/operations/deploy-receipts/`.

### 10 · Busca ancorada e selo de terceira origem (M4 e M5) `[nuvem]`

- **Status:** pendente (sem seção própria; Boni decide se a DEC-16 as superou)
- **Origem:** seção 4, diagrama e tabela de PRs (PR-M2).
- **Objetivo:** definir ou encerrar M4 e M5 à luz da regra do mínimo.
- **Escopo:** decisão primeiro; código só depois da decisão registrada na seção 2.
- **Aceite:** decisão registrada; se mantidas, seção própria com objetivo, escopo e aceite.

### 11 · Pendências fiscais e comerciais `[local]`

- **Status:** pendente (Boni)
- **Origem:** 1A, item 1; `PENDENCIAS.md`, "Pendências humanas e externas".
- **Objetivo:** situação municipal, conciliação dos R$ 25, contratos efetivos e prova de venda real.
- **Escopo:** fora do código.
- **Aceite:** registro em `PENDENCIAS.md`.

### 12 · Integração com o Ratione (Frente R) `[nuvem]`

- **Status:** pendente (posterior: depende da 02 estável e da 10)
- **Origem:** seção 9.
- **Objetivo:** integração por contrato entre serviços, separada de `research_*` e do módulo de agentes comerciais.
- **Escopo:** R-a a R-f da seção 9; R-f só com decisão de produto.
- **Aceite:** critérios da tabela da seção 9.

### 13 · Tirar a Pasta de casos e o "Nova conversa" duplicado da Mesa `[nuvem]`

- **Status:** concluída em 01/12/2026, com as capturas aceitas por Boni no mesmo dia
  ([registro](architecture/2026-11-10-mesa-guiada-execucao.md#etapa-13--pasta-de-casos-fora-da-mesa-01122026)).
- **Origem:** etapa 01; regra do mínimo do `AGENTS.md` ("Não existem casos… Cada conversa é o próprio caso").
- **Objetivo:** a lateral do gelo fica só com Nova conversa, Recentes e o menu da conta. No celular, "Nova conversa" e
  "Conversas" ficam só na gaveta (o "+" da barra de cima é "Nova peça").
- **Escopo:** remover a Pasta (criar, abrir, renomear e excluir caso na lateral) e o vínculo a caso na interface. Os
  testes `shell-gelo` passam a cobrir a ausência da Pasta. Antes de editar, conferir o que precisa ficar nos
  bastidores: a peça salva sem caso, o histórico `case-history:` e o acesso da IA conectada aos casos ativos
  (`CaseAiAccessRepository.syncAutomatic`). Decisão de Boni de 01/12: em "Conversas excluídas", a conversa de um caso
  ganha "Excluir de vez", com confirmação, e leva o caso inteiro; a conversa sem caso fica para a etapa 14.
- **Aceite:** lint, typecheck, Vitest e `shell-gelo` verdes; axe sem violação; capturas em 360, 768 e 1440 px para
  Boni (`[local]`).

### 14 · Exclusão definitiva de conversa sem caso `[nuvem]`

- **Status:** concluída e [publicada em 01/12/2026](operations/deploy-receipts/2026-12-01-2350Z-f3da757-publicado.md)
  com a migração `persistence-0044` verificada ([registro](architecture/2026-11-10-mesa-guiada-execucao.md#etapa-14--exclusão-definitiva-de-conversa-sem-caso-01122026)).
- **Origem:** etapa 13. Sem a Pasta, a conversa sem caso só pode ser escondida; a exclusão definitiva dela só existe no
  encerramento da conta.
- **Objetivo:** "Excluir de vez" também para a conversa sem caso, em "Conversas excluídas", com confirmação.
- **Escopo:** exclusão no servidor com o rigor da exclusão de caso (`matter-purge-*`): diário, conciliação,
  verificação de resíduos e retenção de recibos e lançamentos de saldo. Revisão do `revisor-seguranca`.
- **Aceite:** testes de servidor da exclusão e dos resíduos; `shell-gelo` com a conversa sem caso; axe sem violação.
- **Reversão:** a API exige a migração já aplicada. Depois da primeira exclusão de
  conversa em produção, **não voltar o deploy para revisão anterior a esta etapa**: o diário passa a ter intenção de
  conversa, que a revisão anterior não lê, e o portão de restauração bloquearia toda a API (503).

### 15 · Fichas do catálogo aplicadas nos bastidores `[nuvem]`

- **Status:** concluída em 03/12/2026 no código (branch `frente/z-fichas-nos-bastidores`). Publicada em 04/12/2026 (`d7d262a`) com a flag ligada.
- **Origem:** pergunta de Boni de 03/12/2026 ("os cards estão vinculados à Mesa?"). O catálogo (2.086 fichas, 1.780 de
  Matéria) está montado em produção, mas só era aplicado com a orientação (`guidance`) do botão "Me ajude a começar",
  oculto no gelo pela regra do mínimo. Mesmo no fluxo guiado, a Matéria dependia de o planejador acertar o código
  interno da ficha sem vê-lo.
- **Objetivo:** todo pedido da Mesa recebe as fichas de Forma e de Matéria que se aplicam, escolhidas pelo servidor,
  sem tela, botão, pergunta nem aviso ao usuário (decisão de Boni de 03/12/2026, opção "ligar nos bastidores").
- **Escopo:** quem planeja o pedido consulta a lista de fichas da área (`task.list_references`, só do planejador) e
  indica até 3 Matérias e, em `create_document`, uma Forma, ou nenhuma. O servidor só vincula ficha existente e
  elegível; indicação inválida é ignorada. Substitui a escolha por palavras (`rankPieces`), que com o catálogo real
  acertou 2 de 7 pedidos. Pedido sem orientação na v10 roda como v17 (v10 mais as fichas, perfil `1.18.0`); nas v11,
  v12, v14 e v15 sem orientação, o mesmo vínculo. Pedido com texto muito longo segue sem a lista. Flag
  `FORGELEX_DESK_BACKGROUND_SKILLS_ENABLED` (API), desligada por padrão: desligada, nada muda.
- **Conferência com o modelo real (03/12/2026, 14 pedidos, catálogo verdadeiro):** nos 13 pedidos jurídicos as fichas
  eram da área e do assunto; na saudação, nenhuma. Em 2 (contestação de alimentos e mandado de segurança) não veio Forma.
  Planejamento a cerca de US$ 0,034 por pedido, contra US$ 0,006 sem a lista.
- **Aceite:** testes da escolha, da v17, da v12 sem orientação, da flag na API e da ausência de nome, ID ou conteúdo
  de ficha na entrega; lint, build, typecheck e Vitest verdes; revisão do `revisor-seguranca`. Ligar a flag em
  produção é `[local]`, com autorização de Boni.
- **Ao publicar e reverter:** desligar a flag vale só para execuções novas; a execução v17 já iniciada termina com as
  fichas que vinculou. Voltar o deploy para revisão anterior a esta etapa exige antes não haver execução v17 em
  andamento ou aguardando resposta: a revisão anterior não lê a v17 e essa execução falharia.
- **Política comercial v3 (decisão de Boni, 05/12/2026):** no pedido real, a redação da peça passou de 30 s e foi cortada.
  O redator passa a ter até 4.096 tokens de saída (os demais seguem em 2.048) e cada chamada, até 90 s. Preço, reserva de
  R$ 11,50, tetos diário e mensal e teto de inferência por trabalho não mudam. Versão `commercial-brl-2026-12-05-v3`.

## 0. Como usar este plano

1. **Uma PR por frente, um commit por etapa.** Cada etapa tem objetivo, dependências, arquivos, passos, verificação,
   aceite e reversão, e fecha com um commit na branch da frente. A PR só abre quando todas as etapas da frente estão
   concluídas e verificadas, e nunca mistura frentes. Publicações (deploy, migração, virada de domínio) seguem por
   etapa e só com autorização de Boni (item 6 e `AGENTS.md`). Onde duas frentes dependem uma da outra, a frente se
   divide em duas PRs na fronteira da dependência (seção 4, “PRs por frente”). Decisão de Boni de 11/11/2026: não se
   abre PR por etapa nem por alteração isolada.
2. **Nada muda para o cliente sem flag.** Fluxo novo, tema novo e domínio novo entram desligados ou em paralelo ao
   atual, e são ligados por configuração, com reversão pela mesma configuração.
3. **Registro único de execução.** Toda etapa concluída registra HEAD, arquivos, comandos, resultados e riscos
   residuais em [`docs/architecture/2026-11-10-mesa-guiada-execucao.md`](architecture/2026-11-10-mesa-guiada-execucao.md),
   numa seção com o código da etapa (E1, V0, D1…). Não criar novo arquivo de registro, plano ou checklist.
4. **Estado publicado** continua em `PENDENCIAS.md` (seção “Estado publicado atual”), atualizado a cada deploy.
5. **Marcar o progresso aqui.** Ao concluir uma etapa, marcar os itens `[x]` e acrescentar uma linha de evidência com
   link para a seção do registro. Uma decisão nova de Boni entra na seção 2, com data.
6. **Publicações de risco separadas.** A troca de tema (V6) e a virada de domínio (D2) nunca saem na mesma
   publicação nem na mesma semana.

## 1. Ponto de partida

Este quadro e a seção 1A preservam a linha de base de 25/11. A ordem atual está no [índice](#índice-de-etapas-abertas).

| Item                   | Situação em 25/11/2026 |
| ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Base Git               | `main` em `809012a` (#214). Desde 18/11 entraram U1, U3, U7 partes 2 a 4, a trava de produto (19/11), a Estrutura do caso E1 a E4 (#202–#204, #208–#210), a Frente A versionada (#205), as correções #206 e #207, a correção do conector (#213) e o recibo da publicação (#214). |
| Publicação             | `9ccb9e7` em produção desde 25/11 (23:45 UTC, [recibo](operations/deploy-receipts/2026-11-25-2345Z-9ccb9e7-publicado.md)): todo o código de 17/11 a 25/11 e a correção do conector MCP (#213), sem migration de esquema nova e sem flag nova ligada. A publicação anterior foi `6fe4f75`, de 16/11 (Daybreak S1–S7, migrations 0042, 0043 e `billing-ledger-0011`, busca STJ #168/#169). |
| Mesa em produção       | Casca, anexos PDF/TXT/MD e chips de matéria ligados no build. Orientação guiada, `mesa-v3` e salvamento recuperável (migração `0041`, 14/11) ligados no serviço.                          |
| Salvamento recuperável | Ligado em produção desde 14/11 (`forgelex-api-prod-draftsave-cd94c2c`). Falta o ensaio autenticado do passo 5 em produção.                                                               |
| Política comercial     | Reserva de R$ 11,50, teto diário de R$ 20,00 e mensal de R$ 100,00.                                                                                                                     |
| Verificação            | A18 aceita em 14/11; A19 aceita em 17/11. Pendentes: Estrutura do caso e Frente A com o modelo real. As três falhas intermitentes de CI foram diagnosticadas em 19/11 (item 9 da 1A). |
| Visual                 | Tema clássico vigente em produção. Gelo feito de V0 a V5A e pronto atrás de flag; V6 (ligar) aguarda passada final e publicação isolada.                                                 |
| U7                     | Partes 1 a 4 integradas. A trava de produto de 19/11 substituiu a decisão de 18/11: no gelo não há “Dados do caso”; `/app/casos` abre a Mesa e a exclusão definitiva vive nela. A `MatterWorkspaceScreen` só sobrevive no clássico, até a V7. |
| Domínio em uso         | `nexojuris.ia.br` em produção. Virada de uma vez decidida em 27/11 (Frente D); D0 e D1 concluídos, D2 (virada) pendente.                                                                         |

Revisões, flags e validação da reserva constam em [PENDENCIAS.md](../PENDENCIAS.md#estado-publicado-atual) e no [registro da reconciliação](architecture/2026-11-10-mesa-guiada-execucao.md#reconciliação-pós-deploy--12-de-novembro-de-2026).

### 1A. Pendências abertas, da mais antiga para a mais recente (25/11/2026)

Ordem de retomada decidida por Boni em 18/11/2026. “Código” é o que a sessão executa sozinha; “Boni” exige ação, acesso
ou decisão dele (nada abaixo se publica sem a autorização dele, seção 0).

| #   | Origem          | Pendência                                                                                                                                         | Quem  |
| --- | --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- | ----- |
| 1   | Out/2026        | ~~Ensaios residuais do MCP, braces e lacuna STJ~~ — **encerrados em 27/11** por decisão de Boni (regra do mínimo), após reconferir braces e STJ e corrigir o alerta do `fast-xml-parser`. Resta só a parte fiscal e comercial: situação municipal, conciliação dos R$ 25, contratos efetivos e prova de venda real (`PENDENCIAS.md`, “Pendências humanas e externas”) | Boni  |
| 2   | E2, 11/11       | ~~Outros usos de API recente sem fallback~~ — **fechada em 18/11** (ver E2)                                                                         | Código |
| 3   | E3, 12/11       | ~~Ensaio em homologação com chave inválida: log e e-mail do alerta~~ — **encerrada em 27/11 por decisão de Boni** (regra do mínimo). A Etapa 0 mostrou que o `forgelex-api-hml-isolated` só aceita tráfego interno (`/readyz` responde 404 de fora) e que o banco `forgelex-hml-isolated-pg` estava ligado sem uso desde pelo menos 18/11; o banco foi parado (`STOPPED`, `NEVER`) | Boni  |
| 4   | U1, 12/11       | ~~Remover exemplos e dados de demonstração mortos~~ — **fechada em 19/11** (ver U1)                                                              | Código |
| 5   | U3, 12/11       | ~~Chips de área, tribunal e peça no compositor e refinação por IA~~ — **superada em 27/11 pela DEC-16** (regra do mínimo: não existem chips de matéria nem seletor de ação; o pedido é feito na conversa) | Código |
| 6   | M1, 14/11       | ~~Recusa de renovação do Claude; reserva e mensagem de saldo insuficiente em jornada autenticada~~ — **fechada em 27/11**: recusa medida (2 em 245 no Claude, nenhuma desde 17/11); jornada de saldo encerrada por decisão de Boni (ver M1) | Boni  |
| 7   | M3, 12–14/11    | ~~Manifesto servido em produção; súmulas do TSE, citações sem tribunal, processos e teses; 44 avisos; contradições de teor~~ — **fechada em 27/11** (decisão de Boni, regra do mínimo): manifesto de produção e súmulas do TSE conferidos, números CNJ validados; o restante, que só se resolve por leitura dirigida, foi encerrado como desnecessário (ver M3.1 e M3.2) | Código |
| 8   | S0–S7, 14/11    | ~~Conferir as caixas contra o registro~~ — **feita em 19/11** (seção S.6): 38 marcadas, 5 abertas com motivo; S8 segue com Boni | Código, depois Boni |
| 9   | CI, 15–18/11    | Três falhas intermitentes do `e2e-product`: **diagnosticadas em 19/11** — `database is locked` corrigida (causa provada); `matter-lifecycle.spec.ts:48` com mecanismo provado e teste corrigido (gatilho no CI não provado); porta 55432 sem causa provada, com mitigação aplicada em `e2e-product` (porta aleatória; decisão de Boni de 19/11). Resta só observar se reaparecem | Boni  |
| 10  | Daybreak, 16/11 | ~~Seção 8 do checklist e primeiro uso real da ferramenta de migrations~~ — **fechada em 27/11**: primeiro uso real do `migrate-production.ps1 -Mode inspect` (journal com 57 entradas, nenhuma faltante nem desconhecida, Job temporário apagado). Da seção 8, a verificação automática pelos logs (nenhum 5xx nem `ERROR` em `forgelex-api-prod` desde a publicação de 25/11; conector MCP autenticado; `research.search_case_law` e `research.present_decisions` com `ok=true` em produção) foi feita; os itens manuais restantes foram encerrados por decisão de Boni (regra do mínimo) | Boni  |
| 11  | U5, U6          | ~~Identificação pela leitura do PDF (hipótese de U3); qualidade do OCR em documentos autorizados~~ — **superada em 27/11 pela DEC-16** (a análise automática do anexo saiu na MIN; o usuário anexa e pede na conversa) | Código e Boni |
| 12  | U7, 18/11       | ~~Documentos do caso, PDF como anexo, “Dados do caso”, redirecionamento~~ — **feitos em 19/11, no gelo**; “Dados do caso” eliminado pela trava de produto no mesmo dia. Aceite visual refeito sem “Dados do caso” (20/11); aguarda o veredito de Boni. O clássico some na V7 **27/11:** os ajustes do gelo pedidos por Boni (lateral, Mesa centralizada, Conta, Conectar IA, site e textos legais) foram feitos ([registro](architecture/2026-11-10-mesa-guiada-execucao.md#ajustes-do-gelo-antes-do-aceite-27112026)); o aceite visual passa às capturas novas | Boni |
| 13  | V5A, V6, V7     | Textos legais, `tests/public-*`, passada final e aceite, ligar o gelo, limpeza — **26/11:** a regra do mínimo (DEC-16) tirou do gelo tudo o que não é conversa ([MIN](architecture/2026-11-10-mesa-guiada-execucao.md#min--mesa-mínima-no-gelo-e-pasta-de-casos-26112026)); o painel de acesso da IA por caso não foi levado. Falta: decisão de Boni sobre esse acesso, aceite visual e publicação isolada da V6 **27/11:** textos legais aplicados (`2026-11-27.v1`), site no modelo novo recentrado na Mesa e acesso da IA já decidido em 26/11 (automático, sem painel). **28/11:** V6 e site novo publicados em `2f4cc7e`. A página inicial e o título servido foram conferidos. Verificações pós-publicação seguem na etapa 02. **01/12:** Boni aceitou capturas e título (etapa 01); Pasta e botão duplicado vão para a etapa 13. | Código e Boni |
| 14  | D0–D2           | Mudança de domínio de uma vez, com redirecionamento (D0 e D1 feitos em 27/11; falta a virada)                                                                                       | Boni, depois código |
| 15  | CI, 19/11       | ~~`shell-gelo.spec.ts:278` intermitente~~ — **causa provada e corrigida em 19/11**: a Visão mostrava os passos antes de os dados chegarem e o botão “Abrir a jurisprudência” trocava de estilo (com `transition` de 160 ms) quando chegavam; o axe lia a cor no meio da troca. Agora a tela mostra um esqueleto até saber o resultado | Código |
| 16  | Estrutura, 20–24/11 | ~~Exercitar E1 a E4 com o modelo real e decidir os limites do desenho~~ — **reduzida em 28/11 por decisão de Boni de 27/11** (regra do mínimo): o ajuste da estrutura pela conversa (E2, contrato v13), a aba Estrutura e as abas da peça saíram do código, e os limites que dependiam deles deixaram de existir ([registro](architecture/2026-11-10-mesa-guiada-execucao.md#item-16--estrutura-do-caso-só-nos-bastidores-28112026)). Resta o ensaio curto no gelo, dois pedidos pagos na conta de Boni ([roteiro](operations/stabilization/2026-11-26-estrutura-modelo-real-roteiro.md)) | Boni |
| 17  | A3, 24/11       | ~~Frente A: avaliação jurídica, cache, schemas e adoção do perfil `1.17.0`~~ — **encerrada em 28/11 por decisão de Boni** (regra do mínimo): nada foi adotado; os prompts revisados (v16, `1.17.0`), os perfis por papel e os ensaios de cache e schemas saíram do código. A Mesa segue com os prompts e a política comercial de sempre ([registro](architecture/2026-11-10-mesa-guiada-execucao.md#item-17--frente-a-encerrada-sem-adoção-28112026)) | Boni  |
| 18  | Publicação, 25/11 | ~~Publicar o acumulado de 17/11 a 25/11~~ — **publicado em 25/11** (`9ccb9e7`, com autorização de Boni após o `-DryRun`; nenhuma flag nova ligada; gelo desligado até a V6) | Boni  |
| 19  | Supabase, 25/11 | O projeto de produção estava pausado e foi reativado; se for plano gratuito, nova pausa por inatividade derruba o login e o conector. Decidir plano ou rotina que evite a pausa | Boni  |
| 20  | E4, 26/11       | ~~PDF em trechos não passa do 1º trecho no modo comercial~~ — **resolvida em 27/11 pela remoção da divisão** (decisão de Boni de 27/11, regra do mínimo): o anexo segue inteiro num pedido só, até 100.000 caracteres; acima disso o pedido não sai e a conversa pede as páginas que importam. Um PDF, um pedido, uma reserva ([registro](architecture/2026-11-10-mesa-guiada-execucao.md#item-20--fim-da-divisão-do-anexo-em-trechos-27112026)) | Código |

Sequência de trabalho a partir de 25/11/2026 (proposta, a confirmar por Boni): com o 18 feito, seguir para 16 (Estrutura do caso com o modelo real, no HML isolado ou
na própria conta de Boni), depois 13 (V5A/V6/V7). O 7 (manifesto e catálogo) foi fechado em 27/11; o 5 e o 11, superados pela DEC-16. Os itens “Boni” ficam à espera dele e não
bloqueiam os de código.

## 2. Decisões de Boni

**16/12/2026.** Boni autorizou a revisão documental e a reformulação do plano existente antes de executar as correções. Em seguida, aprovou o plano v4 e autorizou as etapas 17, 18 e 19 em pedidos sucessivos. Pediu prosseguimento na etapa 21. A etapa 20 continua aberta.

> **TRAVA DE PRODUTO (19/11/2026, inegociável):** a Mesa agêntica é a única superfície; agentes nos bastidores; visual limpo, poucos botões. Texto completo em `AGENTS.md`. Nenhuma fatia pode adicionar tela, painel ou controle que a conversa possa substituir. "Dados do caso" e a tela Casos saem do gelo (a exclusão definitiva fica na lixeira da Mesa).

A tabela preserva as decisões de 11/11/2026. A DEC-9 foi executada no PR #138. Registre novas decisões com a data.

| ID     | Decisão                                                                                                 | Recomendação                                                                                                                                                                                                                                                                                                                                                                     | Bloqueia           |
| ------ | ------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------ |
| DEC-1  | Nome exato do domínio novo e do subdomínio de homologação                                               | **Decidido por Boni em 11/11/2026:** marca “ForgeLex”, domínio `forgelex.com.br` no Registro.br, homologação em `hml.forgelex.com.br`. Sem reserva de grafia alternativa                                                                                                                                                                                                         | D2 em diante       |
| DEC-2  | Paleta do tema novo                                                                                     | **Decidido por Boni em 11/11/2026:** branco gelo com petróleo, conforme o protótipo de 09/11 (seção 7.1). Substitui a diretriz do v2 de preservar `ivory`, `cognac` e `champagne`                                                                                                                                                                                                | Nada               |
| DEC-3  | Tipografia                                                                                              | **Decidido por Boni em 11/11/2026:** Spectral (títulos e texto jurídico) e Inter (interface), hospedadas no próprio site, sem dependência de terceiros                                                                                                                                                                                                                           | V1                 |
| DEC-4  | Origem do catálogo de habilidades                                                                       | **Decidido por Boni em 11/11/2026:** manter e incorporar as 2.077 fichas capturadas (MinutaIA), com origem e hash registrados. Substitui a recomendação de catálogo próprio                                                                                                                                                                                                      | Nada (M3 liberada) |
| DEC-5  | Reserva de R$ 11,50 por trabalho comercial (PR #135, antes R$ 5,00)                                     | **Decidido por Boni em 11/11/2026:** manter R$ 11,50. Aumento já autorizado até R$ 20,00, se necessário, com nova política de preço versionada e exibida na Conta e na confirmação de custo. Acima de R$ 20,00 exige nova decisão                                                                                                                                                | M1                 |
| DEC-6  | Tarifa da análise de aderência na busca ancorada                                                        | **Decidido por Boni em 11/11/2026:** gerar a frase de aderência na mesma chamada da pesquisa, sem tarifa adicional, enquanto o uso real é medido                                                                                                                                                                                                                                 | M4                 |
| DEC-7  | Título principal e posicionamento do site público                                                       | **Decidido por Boni em 11/11/2026:** todo o frontend e a parte externa do site se adaptam ao modelo MCP originário (a IA do cliente conectada ao ForgeLex, mais a Mesa). O título novo é escolhido na V5A entre propostas escritas por mim; até lá vale o título atual, travado em `tests/public-copy.test.ts`                                                                   | V5A                |
| DEC-8  | Destino do Ratione (`ratione.nexojuris.ia.br`) na troca de domínio                                      | **Decidido por Boni em 11/11/2026:** por ora o Ratione continua em `ratione.nexojuris.ia.br`. O domínio `nexojuris.ia.br` e esse subdomínio permanecem ativos e renovados; a troca de domínio não os toca                                                                                                                                                                        | D0 e Frente R      |
| DEC-9  | Arquivamento dos planos antigos de `docs/superpowers/plans/`                                            | Arquivamento e atualização de referências integrados no PR #138. O plano v2 está em `docs/historico/planos/`.                                                                                                                                                                                                                                                                    | E6                 |
| DEC-10 | Mesa: peça e matéria em uso, sem lista exposta                                                          | **Decidido por Boni em 11/11/2026:** a Mesa mostra expressamente só a peça e a matéria que serão usadas naquele momento, nunca uma lista do catálogo. O cliente chega a elas por grande área, por texto livre e, depois, pela leitura de um PDF anexado. Conteúdo, IDs e hashes das fichas continuam ocultos. Revisa a decisão do v2 de manter Forma e Matéria só nos bastidores | Nada (U3 liberada) |
| DEC-11 | Modo de piloto fechado (`closedPilot`, `ClosedPilotPanel`, `closed-pilot*.ts`, `task6-homologation.ts`) | **Decidido por Boni em 11/11/2026:** manter enquanto servir a testes. Fica isolado fora da Mesa nova e é reavaliado ao fim da Frente U                                                                                                                                                                                                                                           | Nada               |
| DEC-12 | Anexos: guardar o arquivo original ou só o texto extraído                                               | **Decidido por Boni em 11/11/2026:** guardar só o texto, como na importação de PDF atual (a especificação de 03/10/2026 deixou a retenção do original para avaliação posterior)                                                                                                                                                                                                  | U5                 |
| DEC-13 | Motor de OCR                                                                                            | **Decidido por Boni em 11/11/2026:** OCR no navegador (Tesseract.js, idioma português), sem enviar o arquivo ao servidor, preservando a promessa atual de que a extração ocorre no navegador. OCR no servidor só se a qualidade não bastar, com decisão própria sobre custo e retenção                                                                                           | U6                 |
| DEC-14 | Tela “Casos” (`/app/casos`, `MatterWorkspaceScreen`)                                                    | **Decidido por Boni em 11/11/2026:** a tela é dispensável e sai, mas só depois de a Mesa absorver o que ela faz (criar e renomear caso, arquivar, restaurar e excluir caso e documento, importar PDF), porque o caso continua sendo o eixo da Mesa, da busca ancorada (M4) e das ferramentas MCP. Etapa U7. **Superada em 19/11/2026 pela DEC-15**                                                                     | U7                 |
| DEC-15 | Trava de produto: Mesa agêntica única | **Decidido por Boni em 19/11/2026 (inegociável):** a Mesa é a única superfície; agentes nos bastidores; poucos botões. “Dados do caso” e a tela Casos saem do gelo; a exclusão definitiva fica dentro da Mesa. Texto integral em `AGENTS.md` | Toda fatia nova |
| DEC-16 | Regra do mínimo | **Decidido por Boni em 26/11/2026 (regra de projeto):** o produto é uma conversa (anexar e pedir); Pasta de casos limitada, separada de Recentes; fora da conversa só Conectar IA e Conta. Texto em `AGENTS.md`. Execução em [MIN](architecture/2026-11-10-mesa-guiada-execucao.md#min--mesa-mínima-no-gelo-e-pasta-de-casos-26112026) | Toda fatia nova |
| DEC-17 | Estrutura de trabalho com Claude Code e Codex | **Decidido por Boni em 28/11/2026:** `AGENTS.md` é a fonte única de regras; este arquivo passa a `docs/PLANO.md`, com índice de etapas `[nuvem]`/`[local]`; `docs/PROGRESSO.md` é o bastão curto entre sessões (sobrescrito, não é registro). Mantidas a PR por frente e o commit por etapa; o registro detalhado segue no registro único (item 3 da seção 0) | Nada |
| DEC-18 | Provedor comercial da Mesa (política v4) | **Decidido por Boni em 29/12/2026:** trocar o provedor comercial da Mesa e do editor final de OpenAI (`gpt-6.1-sol`) para **Anthropic (`claude-sonnet-5-6`)** via Messages API direta (`ANTHROPIC_API_KEY`), priorizando qualidade de redação jurídica em PT-BR e fidelidade às fontes. Política `commercial-brl-2026-12-29-v4` mantém inalterados reserva (R$ 11,50), mínimo (R$ 0,50), tetos diário/mensal (R$ 20/R$ 100) e teto de inferência (US$ 0,60), acrescentando precificação de escrita de cache 5 min (1,25×) e preservando leitura/drenagem do histórico `v2`/`v3` | Etapa 22 |

## 3. O que já está concluído (herdado do v2)

O plano v2 definiu a Mesa guiada: perguntas objetivas com opção “Não sei”, seleção interna de habilidades no
servidor, nada do catálogo exposto ao usuário. As etapas abaixo têm código e validação local registrados.
Os contratos, princípios e critérios A01–A19 continuam valendo e estão no Apêndice A.

| Etapa v2 | Entrega                                                                             | Situação                                                                                  |
| -------- | ----------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| R0       | Baseline e protocolo v11 opt-in                                                     | Concluída                                                                                 |
| R1       | Inventário técnico das 2.077 fichas (303 Forma, 1.774 Matéria), fora do repositório | Concluída. Incorporação em M3                                                             |
| R2       | Contratos `desk-guidance`, `GuidanceSnapshot`, `SkillBinding` e hashes              | Concluída                                                                                 |
| R3       | Orientação persistida antes da inferência, rotas `/api/agentic/guidance`            | Concluída                                                                                 |
| R4       | Seleção única da Mesa e URL (`desk-selection.ts`, `desk-location.ts`)               | Concluída. Defeito de compatibilidade em E2                                               |
| R5       | Resolvedor e vínculo de habilidades                                                 | Concluída com fichas sintéticas                                                           |
| R6       | `GuidedQuestion`, `GuidanceSummary`, `GuidancePanel`                                | Concluída. Aceite visual migra para V3                                                    |
| R7       | Interpretação no fluxo agêntico e hipótese confirmável                              | Concluída                                                                                 |
| R8       | Edição delimitada sobre versão e hash (protocolo v12)                               | Concluída                                                                                 |
| R9       | Pesquisa salva e fontes na Mesa                                                     | Concluída. Base da busca ancorada (M4)                                                    |
| R10      | Revisão, aprovação e histórico na Mesa                                              | Concluída                                                                                 |
| R11      | Salvamento atômico com recibo (`persistence-0041-draft-save-commands`)              | Código publicado. Migração `0041` documentada no HML isolado. Flag de produção desligada. |
| R12      | Manifesto real, contexto medido e controles financeiros                             | Concluída                                                                                 |
| R13      | Regressão integrada e exposição pública                                             | Concluída localmente                                                                      |
| R14      | Piloto Penal e regressão Cível                                                      | Técnica concluída com fichas sintéticas. Incorporação vai para M3                         |
| R15      | Expansão por área                                                                   | Suspensa por decisão de 11/11/2026. Passa a ser o ciclo de lotes da M3                    |

## 4. Frentes e ordem

```mermaid
flowchart LR
    E["E · Estabilização"] --> M1["M1 Publicação e verificações operacionais"]
    M1 --> M2["M2 Homologar Mesa guiada"]
    M1 --> V0["V0 Tokens sem mudança visual"]
    V0 --> V1["V1 Tema, fontes e primitivos"]
    V1 --> V2["V2 Casca e site público"]
    V2 --> V3["V3 Mesa"]
    M2 --> V3
    V3 --> M4["M4 Busca ancorada no caso"]
    V3 --> V4["V4 Jurisprudência e fontes"]
    M4 --> V4
    V4 --> V5["V5 Casos, Conectar e Conta"]
    V5 --> V5A["V5A Site público no modelo MCP e Mesa"]
    M2 --> V5A
    U6 --> V5A
    V5A --> V6["V6 Ligar o tema novo"]
    V6 --> V7["V7 Limpeza do tema antigo"]
    E --> D0["D0 Decidir e inventariar domínio"]
    D0 --> D1["D1 Código para a virada"]
    D1 --> D2["D2 Virada de uma vez, com redirecionamento"]
    M1 --> M3["M3 Catálogo: mapa, incorporação e cruzamento"]
    M1 --> U0["U0 Inventário da Mesa"]
    U0 --> U1["U1 Remover duplicidade e código morto"]
    U1 --> U2["U2 Nova estrutura da Mesa"]
    M3 --> U3["U3 Peça e matéria na Mesa"]
    U2 --> U3
    U3 --> U4["U4 Ações: voltar, alterar, excluir, adicionar"]
    U4 --> U5["U5 Anexos"]
    U5 --> U6["U6 OCR"]
    V3 --> U7["U7 Absorver Casos na Mesa"]
    U6 --> U7
    U7 --> V5
    U4 --> V3
    V3 --> M5["M5 Selo de terceira origem"]
    M5 --> R["R · Ratione"]
    V6 --> R
    A0["A0 Preparar avaliação offline"] --> A1["A1 Consolidar prompts"]
    A1 --> A2["A2 Perfis e orçamento por papel"]
    A2 --> A3["A3 Avaliar entrega, cache e schemas"]
```

### Coordenação entre Codex e Claude Code

- **Codex · M2 (A18).** Preparar e rodar as verificações locais da jornada da Mesa a partir da `origin/main`. Trabalhar em branch e worktree próprias. Usar as suítes existentes de orientação, revisão, pesquisa salva e recuperação de salvamento. Registrar lacunas e evidências no registro único. M2 permanece parcial até o ensaio autenticado no HML isolado.
- **Claude Code · fluxo de casos.** Continuar o trabalho em curso na sua worktree. Esse recorte inclui as alterações que ele estiver fazendo nas telas, rotas e contratos do fluxo de casos. U7 só começa após as dependências de V3 e U6 previstas abaixo.
- **Sobreposição.** Ao encontrar uma correção que alcance o mesmo arquivo ou contrato em trabalho, identificar o cenário, o SHA e os arquivos afetados. Alinhar com Boni qual branch fará a alteração. Até lá, cada frente pode avançar em leitura e nos testes locais que independem da mudança.
- **Próxima frente.** V0 retomada e feita em 17/11; a V1 e a V2 foram feitas no mesmo dia e a V3 é a seguinte. M3.0 e M3.2 já têm scripts e resultados registrados. Retomar o catálogo somente para uma lacuna identificada, como verificar o manifesto servido ou avaliar uma ficha concreta. As tarefas de M1 e os aceites ainda abertos de M3 permanecem nas respectivas seções.

A Frente V depende das etapas indicadas no diagrama. Em particular, V3 depende de M2, V2 e U4. A Frente R começa após V6 estável e M5. A Frente A parte da execução comercial integrada e segue A0 → A1 → A2 → A3.

### PRs por frente

Regra: uma PR por frente, aberta quando todas as suas etapas estão concluídas. Quatro etapas dependem de etapas de
frentes que, por sua vez, dependem delas (M2 → V3 → M4 e M5; U4 → V3 → U7), e uma PR por frente fechada em volta delas
teria dependência circular. Por isso as Frentes M e U têm duas PRs cada, divididas na fronteira da dependência. As
PRs são empilhadas: a branch de uma parte pode sair da branch da PR de que depende, e a integração segue a ordem da
tabela. Proposta de 11/11/2026, a confirmar por Boni.

| PR    | Frente | Etapas   | Depende de                   | Situação                                                                                                                              |
| ----- | ------ | -------- | ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| PR-E  | E      | E1 a E7  | —                            | Integrada no #138 e publicada em `b4c76e0`. Ensaio E3 encerrado por decisão de Boni (27/11).                                                             |
| PR-M1 | M      | M1 a M3  | PR-E                         | Fechada em 27/11: código publicado; verificações residuais de M1, M2 e M3 feitas ou encerradas por decisão de Boni (regra do mínimo); manifesto do catálogo conferido em produção. |
| PR-D  | D      | D0 a D2  | PR-E                         | Pendente; cada virada é uma publicação                                                                                                |
| PR-U1 | U      | U0 a U6  | PR-E; M3.0 (PR-M1) para a U3 | PR #139 integrado. Mesa única, casca, orientação v3, ações e anexos publicados. U2–U5 têm recortes pendentes e U6 está aberta.        |
| PR-V1 | V      | V0 a V3  | PR-M1 (M2); PR-U1 (U4)       | V0 (#181) e V1 (#183) integradas; V2 a V5 (#184 a #189) feitas no gelo; A19 aceita.                                                   |
| PR-M2 | M      | M4 e M5  | PR-V1 (V3)                   | Pendente                                                                                                                              |
| PR-U2 | U      | U7       | PR-V1 (V3); PR-U1 (U6)       | Partes 1 a 4 integradas (#196 a #201); “Dados do caso” eliminado pela trava (DEC-15). Falta o veredito do aceite visual. |
| PR-V2 | V      | V4 a V7  | PR-M2 (M4); PR-U2 (U7)       | Pendente; V6 e D2 nunca na mesma semana                                                                                            |
| PR-R  | R      | Frente R | PR-V2 (V6); PR-M2 (M5)       | Posterior                                                                                                                             |
| PR-A  | A      | A0 a A3  | Execução comercial integrada | Encerrada em 28/11 sem adoção (item 17); o código experimental saiu. |
| PR-EC | Estrutura do caso | E1 a E4 | U7; trava de produto | Integrada em seis PRs (#202–#204, #208–#210), fora da regra de uma PR por frente. Falta a verificação com o modelo real (1A, item 16). |

Cada etapa continua com seu registro, seus critérios de aceite e sua reversão; o que muda é só a unidade de PR. As
etapas que são publicação (M1, M2 em homologação, D2, V6) seguem exigindo a autorização de Boni no momento de
publicar, independentemente da PR.

## 5. Etapa E — estabilização

Objetivo: corrigir os defeitos da revisão de 11/11 e alinhar documentação e operação ao código antes de qualquer
mudança de produto.

### E1 — Registrar o estado publicado real

[Evidência atualizada em 12/11](architecture/2026-11-10-mesa-guiada-execucao.md#reconciliação-pós-deploy--12-de-novembro-de-2026).

- [x] Ler a revisão ativa dos serviços `forgelex-api-prod` e `forgelex-closure-hml-private` (`FORGELEX_SOURCE_SHA`).
- [x] Atualizar a seção “Estado publicado atual” de `PENDENCIAS.md` e reescrever como “publicado” ou “integrado, não
      publicado” as linhas que ainda dizem “ainda não publicado” para os PRs #132 a #135.
- [x] Registrar o padrão efetivo das flags de produção e homologação.

**Aceite.** `PENDENCIAS.md` descreve exatamente o que está no ar. **Reversão.** Não se aplica.

### E2 — URL da Mesa em navegadores sem `URLSearchParams.size`

Defeito: `apps/web/src/navigation/desk-location.ts:32` decide pela propriedade `query.size`, ausente no Safari e iOS
anteriores ao 17 e no Chrome anterior ao 113. Nesses navegadores a URL sai sem caso, peça e conversa, e recarregar ou
voltar perde a seleção. O mesmo padrão existe em `apps/web/src/navigation/routes.ts:80`, que descarta os parâmetros
de retorno.

- [x] Teste que remove `size` de `URLSearchParams.prototype` e confere `deskLocation` e a preservação em `routes.ts`.
- [x] Trocar a decisão por `query.toString()` (string vazia quando não há parâmetros) e fazer o mesmo em `routes.ts`.
- [x] Procurar outros usos de API recente sem fallback (18/11/2026): não há outro `.size` sobre `URLSearchParams` no web (os demais são `File.size`). Sem `structuredClone`. Restam `Array.prototype.at`, `Object.hasOwn` e `crypto.randomUUID` (Safari 15.4 e Chrome 92–93, em contexto seguro), compatíveis com o alvo ES2022 do projeto; sem mudança de código.

**Verificação.** `desk-location.test.ts`, testes de rotas, `playwright.writing-desk.config.ts`.
**Aceite.** URL idêntica com e sem a propriedade. **Reversão.** Reverter o commit.

### E3 — Verificação periódica da chave do provedor

A conferência de E3 encontrou um Uptime Check de `/readyz` a cada 300 segundos e uma política de alerta ativa.

- [x] Conferir as sondas e identificar a checagem periódica de `/readyz` no Cloud Monitoring.
- [x] ~~Ensaio em homologação com chave inválida, confirmando o log e o e-mail do alerta~~ — encerrado como desnecessário por decisão de Boni de 27/11/2026 (regra do mínimo); resultado da Etapa 0 registrado no roteiro de 24/11:
  [2026-11-24-e3-ensaio-chave-provedor-roteiro.md](operations/stabilization/2026-11-24-e3-ensaio-chave-provedor-roteiro.md).
- [x] Documentar em `ops/gcp/production/README.md`, na seção do alerta já existente.

**Aceite.** Uma chave inválida gera alerta em até 15 minutos sem ação de cliente. **Reversão.** Remover a checagem.

### E4 — Flags e migração da Mesa guiada no roteiro de deploy

- [x] Informar os valores efetivos de `FORGELEX_DESK_GUIDANCE_ENABLED` e `FORGELEX_DRAFT_SAVE_COMMANDS_ENABLED` no script de deploy. As duas flags são de execução da API. O Cloud Build recebe as flags de interface.
- [x] Incluir no `ops/gcp/production/README.md` a ordem obrigatória: migração `0041` (procedimento em
      [`draft-save-recovery.md`](operations/draft-save-recovery.md)) antes de ligar
      `FORGELEX_DRAFT_SAVE_COMMANDS_ENABLED`. A API recusa subir com a flag ligada e sem a tabela; isso é intencional.

**Aceite.** Deploy com valores explícitos e roteiro com a ordem. **Reversão.** Flags em `false`.

### E5 — Área digitada no resumo da orientação

Defeito: quando o usuário escreve a área em vez de escolher uma opção, a resposta vira `unknown` e o resumo mostra
“Área a definir”. Só o texto livre da tarefa reaparece como `description` em `guidance-service.ts`.

- [x] Teste no serviço: resposta de área com texto livre aparece na projeção pública.
- [x] Projetar o texto livre mais recente de cada campo (`detail`) a partir das mensagens, sem alterar o snapshot nem
      o `guidanceHash`.
- [x] Exibir em `GuidanceSummary` (“Área: previdenciário, a confirmar”).

**Aceite.** O que o usuário escreveu aparece no resumo, e o estado continua `unknown` até a confirmação.
**Reversão.** Reverter o commit; o snapshot não muda.

### E6 — Higiene documental

- [x] Arquivar os planos anteriores em `docs/historico/planos/` e atualizar suas referências (#138).
- [x] Atualizar o link do registro de execução para este plano.
- [x] 25/11/2026: planos de execução da Estrutura do caso (E2, E3, E4) arquivados em `docs/historico/planos/`; seções de
  `PENDENCIAS.md` anteriores a 16/11 separadas em `docs/historico/pendencias-ate-2026-11-16.md`.

### E7 — Robustez dos testes de interface

- [x] Definir `LANG=C.UTF-8` e `LC_ALL=C.UTF-8` nos jobs Playwright da CI e documentar em `README.md`. Sem isso,
      Chromium em Linux nomeia como `download` o arquivo de título acentuado e o teste de exportação Word falha.

**Verificação da etapa E.** `pnpm typecheck`, `pnpm lint`, `pnpm exec vitest run`,
`pnpm exec playwright test --config playwright.writing-desk.config.ts` e `--config playwright.desk-guidance.config.ts`.

## 6. Frente M — Mesa guiada: fechamento e busca ancorada

### M1 — Publicação do código integrado e verificações operacionais

- [x] Publicação de `b4c76e0` em 12/11. Orientação guiada, v3, casca, anexos e chips já estão ativos em produção. O salvamento recuperável segue desligado.
- [x] Validar localmente a reserva de R$ 11,50 e o teto de R$ 20,00. Com R$ 8,50 contabilizados no dia, a próxima reserva cabe. Com R$ 8,51, retorna `COMMERCIAL_DAILY_LIMIT`.
- [x] Efeito do #132 no `mcp.call` (amostra de 14/11/2026, 02:37 a 02:42 UTC): a primeira pesquisa do Claude (2 chamadas) e a do ChatGPT vieram com `idempotency=argument` e `ok=true`. Piso de decisões: pesquisas devolveram 8 e 10 decisões. O ChatGPT abriu as autoridades (`research.get_authority`, 3 chamadas) e o Claude não, o que explica a diferença de verificação no texto da conversa; o painel mostra “Conferida na fonte oficial” nos dois.
- [x] Lista nominal das ferramentas: Boni confirmou em 14/11/2026 que todas aparecem e funcionam no Claude.
- [x] Alias `/token` (log de 7 dias, lido em 14/11/2026): o Claude renovou 32 vezes por `/oauth/token` e nenhuma pelo alias; o único 404 em `/token` foi de 09/11, antes da publicação do alias, e não se repetiu. O alias fica como salvaguarda, sem evidência de uso.
- [x] Monitorar a recusa de renovação do Claude: 1 `UPSTREAM_REJECTED` (400 do Supabase) em 7 dias, contra 33 renovações aceitas, em 14/11 às 02:50 UTC; logo depois o Claude se registrou de novo (2 chamadas a `/oauth/register`), o que cria conexão nova e zera a chave de pesquisas salvas. Coincide com a reconexão feita por Boni; causa não provada. **Medição de 27/11/2026** (`oauth.token_rejected` e `oauth.token_issued` em `forgelex-api-prod`, de 14/11 a 27/11): Claude (`python-httpx`) com 243 renovações aceitas e 2 recusas (14/11 02:50 e 17/11 16:44), nenhuma depois de 17/11, renovação aceita em 27/11; ChatGPT com 10 aceitas e 5 recusas (14/11 e 17/11); Grok com 1 recusa (20/11). Todas `UPSTREAM_REJECTED` 400, sem código de erro do Supabase reconhecido. Os 503 em `/oauth/register` de 25/11 (16:12 a 16:17 UTC) coincidem com o Supabase pausado (1A, item 19). Encerrado sem mecanismo novo: taxa baixa no Claude e sem recorrência há dez dias.
- [x] ~~Conferir a reserva e a mensagem de saldo insuficiente numa jornada autenticada autorizada~~ — **encerrada como desnecessária por decisão de Boni de 27/11/2026** (regra do mínimo). Em 27/11/2026, os logs de produção desde 12/11 não têm `INSUFFICIENT_BALANCE`, `COMMERCIAL_DAILY_LIMIT` nem `COMMERCIAL_MONTHLY_LIMIT`: o caso nunca ocorreu em produção. Coberto só pelos testes automatizados (`commercial-runtime.test.ts`).

**Evidência.** [Registro da reconciliação](architecture/2026-11-10-mesa-guiada-execucao.md#reconciliação-pós-deploy--12-de-novembro-de-2026). **Reversão da publicação.** Tráfego para a revisão anterior, mediante autorização de Boni.

### M2 — Homologar a Mesa guiada (A18)

**Situação após a correção e o reteste.** Dez cenários passaram na primeira rodada, incluindo criação, revisão e edição delimitada com IA real. Os dois defeitos encontrados nos controles do resumo foram corrigidos na PR #146 e validados em HML, com os cinco cenários remotos do resumo aprovados. As correções foram integradas pela PR #146 e publicadas em `01b46c5` em 13/11. A18 aguarda o aceite final de Boni. O consumo confirmado continua em US$ 0,192308, dentro do teto de US$ 1. Ver [correções e evidências do reteste](architecture/2026-11-10-mesa-guiada-execucao.md#correção-dos-controles-e-reteste-de-m2).

- [x] Aplicar a migração `0041` no banco de HML isolado, com backup registrado no PR #138.
- [x] Ligar `FORGELEX_DESK_GUIDANCE_ENABLED` e `FORGELEX_DRAFT_SAVE_COMMANDS_ENABLED` no serviço ligado ao banco isolado, com autorização de Boni.
- [x] Percorrer: pedido completo, “Me ajude a começar”, “Não sei”, correção pelo resumo, duas abas, recarga, criação,
      revisão sem nova versão, edição delimitada, pesquisa salva, salvamento com perda de resposta simulada.
- [x] Migração `0041` aplicada no banco de produção em 14/11/2026 (backup `1794627324194`). Flag `FORGELEX_DRAFT_SAVE_COMMANDS_ENABLED` ligada em produção no mesmo dia, em revisão própria (`forgelex-api-prod-draftsave-cd94c2c`). O ensaio autenticado do passo 5 em produção foi encerrado como desnecessário por decisão de Boni de 27/11/2026 (regra do mínimo).
- [x] Registrar o resultado funcional e os cenários ainda pendentes. O aceite visual (A19) passa a ser feito em V3, no tema novo.

**Situação.** A18 aceita por Boni em 14/11/2026 ([registro](architecture/2026-11-10-mesa-guiada-execucao.md#aceite-a18-em-14112026)). Ressalvas fora da A18: avaliação jurídica, aceite visual (A19, em V3), verificações do MCP e salvamento recuperável em produção. Os serviços `forgelex-api-hml` e `forgelex-closure-hml-private` compartilham a configuração de banco da produção; a jornada com escrita deve usar o banco isolado.

**Aceite.** A18 registrado em homologação. A ativação do salvamento recuperável em produção permanece prevista para depois de V3 e depende de decisão de Boni e da confirmação da migração.

### M3 — Catálogo de habilidades: mapa, incorporação e cruzamento

**Situação em 12/11.** O PR #139 integrou mapa, carregador, cruzamento e piloto técnico. O registro da M3.6 contabiliza 2.077 fichas elegíveis na montagem local. O diretório foi observado em produção. O manifesto servido, a jornada autenticada e o aceite do piloto por Boni seguem como verificações próprias. As listas abaixo registram entregas verificadas e lacunas de M3.0–M3.3. O [registro de execução](architecture/2026-11-10-mesa-guiada-execucao.md#m36--normas-revogadas-atualizadas-e-precedentes-verificados-12112026) detalha o resultado.

Decisão de Boni (DEC-4, 11/11/2026): as 2.077 fichas originais (303 Forma, 1.774 Matéria) são mantidas e incorporadas
como estão. A revisão é um cruzamento de dados em massa; só os alertas chegam a Boni. O R1 já validou o ZIP, o
manifesto, as contagens e os hashes. Todas as fichas ficam no catálogo, mas o resolvedor só seleciona as `elegível`.

**M3.0 — Mapa de correspondência (integrado).**

- [x] `scripts/skills/map-catalog.mjs` produziu resultado para as 2.077 fichas, com 1.994 mapeadas e 83 na fila inicial, sem chave duplicada.
- [x] Forma aceita lista de áreas e usa o tipo de peça para resolver a seleção. Matéria usa o `stableId` como tópico e pré-filtra candidatos por área e gatilhos.
- [x] U3 publicou o vocabulário de 25 áreas em `mesa-v3`. A seleção parcial do catálogo usa limites de 64 KB por papel e 96 KB no total na montagem registrada.

**M3.1 — Incorporação (código integrado).**

- [x] Carregador privado do servidor com manifesto versionado, proveniência e estados de revisão. O resolvedor usa entradas elegíveis. O vínculo fixa as versões usadas pela execução.
- [x] Conferir a versão e a composição do manifesto servido em produção (27/11/2026, com `gcloud`). `forgelex-api-prod` (revisão `forgelex-api-prod-81d0557-f4629475`) monta o bucket `forgelex-prod-skill-catalog-bbbe1209`, pasta `v1`, em `/skills` (somente leitura), com `FORGELEX_SKILL_CATALOG_DIR=/skills`. Manifesto `catalogo-incorporado-2026-11-12` (SHA-256 `de3b68ab…3ac3e50`): 2.086 entradas, 2.077 elegíveis e 9 ajustadas (1.780 Matéria, 306 Forma), igual ao registro final da M3.6. Os 2.086 arquivos de `content/` têm tamanho e SHA-256 iguais aos do manifesto; nenhuma divergência. Os logs da montagem não registram erro.

**M3.2 — Cruzamento em massa (executado).**

- [x] `scripts/skills/crosscheck-catalog.mjs` conferiu existência e vigência de 14.906 referências a artigos no primeiro cruzamento. As rodadas M3.4–M3.6 trataram a fila, leis esparsas e precedentes selecionados. O registro final da montagem local aponta 2.077 fichas elegíveis e nenhuma pendente.
- [x] Súmulas do STJ, do STF, do TST e da TNU, súmulas vinculantes e temas do STJ, do STF e da TNU conferidos em massa contra listas oficiais (M3.7, 14/11/2026): 2.438 citações corretas, 124 históricas, nenhum alerta e 44 avisos (24 temas do STF com mérito pendente, 18 sem repercussão geral, 1 em definição e a Súmula 359 do STF, alterada) para revisão de Boni. Nenhuma ficha foi editada: as súmulas canceladas que a primeira passada apontou (STJ 263 e STF 394) estão em fichas de Matéria, cujos gatilhos não vão ao catálogo, e as próprias fichas as declaram canceladas no corpo.
- [x] Súmulas do TSE (27/11/2026, sobre o conteúdo servido em produção). O site do TSE responde 403 a programas, com e sem User-Agent de navegador (bloqueio do próprio site); a página pública [Súmulas do TSE](https://www.tse.jus.br/legislacao/codigo-eleitoral/sumulas/sumulas-do-tse) foi lida no navegador do app em 27/11/2026: 73 súmulas, canceladas as de n. 1, 7, 8, 14, 16, 17 e 21. As 16 súmulas do TSE citadas nas fichas elegíveis (6, 12, 20, 24, 36 a 39, 42, 47, 61, 67, 69, 70, 72 e 73) existem e estão vigentes.
- [x] Números de processo no padrão CNJ (27/11/2026): 134 distintos; 133 com dígito verificador correto (ISO 7064, mod 97). O inválido é `RR-1008327-20.2018.5.18.0161`, na ficha `estabilidade-gestante` (provável erro de digitação); anotado, sem nova versão do catálogo.
- [x] **Encerrado como desnecessário (decisão de Boni de 27/11/2026, regra do mínimo):** as citações sem tribunal declarado (1.327 distintas na medição de 27/11, 541 súmulas e 786 temas, em 1.091 fichas; o número existe no STJ e no STF e só a leitura do trecho resolve o tribunal), os números de processo fora do padrão CNJ (cerca de 5,7 mil referências por classe, com ruído de extração), a tese de cada súmula e tema, os 44 avisos e a avaliação de contradições de teor. Todas dependem de leitura dirigida; o catálogo segue como está.

**M3.3 — Lote 0 (piloto).** As quatro fichas do `penal-civel-r15-v1` (`resposta-acusacao`,
`cadeia-custodia-cpp-158`, `contestacao-civel`, `adimplemento-pagamento-cc-304`) com os ajustes da
[conferência amostral](architecture/2026-11-10-mesa-guiada-execucao.md#avaliação-das-quatro-fichas-capturadas).
O piloto técnico Penal e a regressão Cível (R14) foram repetidos com o catálogo incorporado. A avaliação jurídica do Lote 0 foi encerrada como desnecessária por decisão de Boni de 27/11/2026 (regra do mínimo); R15 continua suspensa e só se reabre por nova decisão dele.

**Aceite.** 2.077 fichas incorporadas, mapeadas e rastreáveis, sem exposição de conteúdo, ID ou hash na interface
(A02, revisado). Lote 0 e regressão aprovados por Boni. **Reversão.** Catálogo versionado: voltar à versão anterior
preserva as execuções já registradas.

## 6A. Frente U — Mesa: estrutura, ações e anexos

Objetivo: uma só Mesa, organizada como as interfaces de conversa modernas (Claude, ChatGPT), em que o cliente chega à
peça (Forma) e à matéria com poucos cliques, controla o que foi pedido e anexa documentos. Esta frente entrega a
estrutura e o comportamento; a pele visual vem depois, em V3.

### U0 — Inventário da Mesa

**Situação em 12/11.** Inventário registrado e integrado no PR #139. Classificação aprovada por Boni em 11/11/2026 (aceite da U0).

Depende de E1 e M1. Só leitura; produz a lista do que sai.

- [x] Registrar em E1 as flags de produção `VITE_FORGELEX_AGENTIC_WORKSPACE_ENABLED` e
      `VITE_FORGELEX_CASE_WORKSPACE_ENABLED`. Hoje `App.tsx` define `integrated` como as duas ligadas: com
      `integrated`, `WritingDeskScreen` envolve `AgenticWorkspaceScreen`, `DraftStudioScreen` e `DashboardScreen`; sem
      ela, `AgenticWorkspaceScreen` e `DraftStudioScreen` aparecem sozinhas em `/app/trabalho` e `/app/rascunhos`.
      São as duas Mesas.
- [x] Listar o que existe nos dois caminhos: telas (`WritingDeskScreen` 337 linhas, `AgenticWorkspaceScreen` 858,
      `DraftStudioScreen` 1.156, `DashboardScreen` 54, `ResearchDeskScreen` 150), rotas e abas.
- [x] Rodar um relatório de código sem uso (por exemplo, `knip`, só em modo relatório) e `rg` por exemplos, dados de
      demonstração e textos de teste visíveis na interface. Nada é apagado nesta etapa.
- [x] Classificar cada item: `mantém`, `migra para a Mesa nova`, `remove`. Boni aprova a lista.

**Aceite.** Lista aprovada por Boni, com evidência de uso. **Reversão.** Não se aplica.

### U1 — Remover duplicidade e código morto

**Situação em 12/11.** Mesa única publicada em `b4c76e0`, com testes de revisão e acessibilidade migrados. Resta sem registro de execução o último item (exemplos e dados de demonstração mortos); as funções do editor avulso removidas são decisão de produto de Boni.

Depende de U0 e da confirmação das flags em produção.

- [x] Eliminar o caminho não integrado em `App.tsx` (`!integrated`) e fazer `/app/rascunhos` e `/app/revisao`
      redirecionarem para a Mesa, preservando links.
- [x] Remover o que a lista de U0 marcou como `remove`, em commits pequenos por área na branch da frente, cada um
      com os testes correspondentes removidos ou migrados no mesmo commit.
- [x] Com DEC-11: manter o piloto fechado enquanto servir a testes, isolado fora da Mesa nova (`ClosedPilotPanel` e
      `closed-pilot*.ts` não entram no `DeskShell`).
- [x] Remover exemplos e dados de demonstração mortos da interface e das fixtures não usadas (19/11/2026, ver [registro](architecture/2026-11-10-mesa-guiada-execucao.md#u1--fechamento-dos-itens-mortos-19112026)). Fica o `export` de tipos sem uso externo, que a U0 contou como 9 e que não pude reproduzir sem o `knip`.

**Verificação.** Etapa E completa, mais o relatório de código sem uso de U0 sem item novo. **Aceite.** Uma só Mesa em produção e
nenhuma rota órfã. **Reversão.** Reverter o commit da área; remoções de dados só depois de uma versão estável.

### U2 — Nova estrutura da Mesa

**Situação em 16/11.** Fechada por decisão de Boni. Casca e atalhos publicados com a flag ligada; as duas telas foram divididas **em apresentação** (797 para 632 e 916 para 809 linhas), com o estado e os fluxos assíncronos ainda dentro delas. A lista de casos na coluna esquerda fica na U7 e o painel de fontes à direita na V3. Suítes da Mesa idênticas ao estado-base antes e depois. Ver [registro de fechamento](architecture/2026-11-10-mesa-guiada-execucao.md#fechamento-das-etapas-parciais-u2-u4-e-u5-16112026).

Depende de U1. Atrás de flag (`VITE_FORGELEX_DESK_SHELL`), desligada por padrão.

- [x] Dividir `AgenticWorkspaceScreen` e `DraftStudioScreen` em componentes menores sob `apps/web/src/desk/`, sem
      mudar comportamento (refatoração com os testes atuais passando).
- [x] Casca única `DeskShell`: coluna de conversas e casos recolhível à esquerda; conversa no centro, com compositor
      fixo no rodapé; painel da peça e das fontes à direita, aberto sob demanda. Abaixo de `lg`, alternância
      Conversa/Peça.
- [x] Estado vazio com o compositor em destaque e atalhos para os fluxos comuns (nova peça, revisar texto, pesquisar).
- [x] Preservar o buffer da peça ao abrir fonte, trocar de aba ou responder (A07, A09).

**Verificação.** `playwright.writing-desk.config.ts`, `playwright.desk-guidance.config.ts` e capturas desktop e
celular. **Aceite.** Mesma funcionalidade da Mesa atual na nova estrutura. **Reversão.** Desligar a flag.

### U3 — Entrada em linguagem natural, grande área e peça identificada

**Situação em 12/11.** `mesa-v3` ativa em produção, com 25 áreas com busca, tribunal e proposta local de peça uma por vez. Os demais critérios seguem para conferência.

Depende de U2, M3.0 e DEC-10. Nenhuma lista do catálogo aparece ao cliente: a Mesa mostra só a peça e a matéria em uso.

- [x] Primeira pergunta em linguagem natural, no próprio compositor (hoje com o rótulo “O que você precisa fazer?”, e as 25 áreas com busca como atalho): “Explique de forma simples o que você gostaria
      de fazer: área, tribunal, tipo de peça”. Ao lado, as grandes áreas como atalho (as 25 de M3.0, com busca).
- [ ] A IA identifica área, tribunal e tipo de peça a partir do texto. **Parcial, sem provedor (12 e 19/11/2026):** o ranqueamento local propõe a peça e, desde 19/11, a área quando o texto a sustenta sem ambiguidade; o tribunal é lido do texto livre. Refinação por IA fica para depois de medir o erro do ranqueamento. O que ela inferir vira **hipótese** que o
      cliente confirma (“Pelo que você informou, a peça é uma resposta à acusação, no TJ-AL. Está correto?”), como
      no fluxo atual da hipótese material. Se disser que não, a Mesa propõe a próxima candidata, uma por vez.
- [x] Ao escolher uma grande área sem texto, a Mesa correlaciona internamente as peças daquela área e pergunta pelo
      objetivo, sem mostrar a lista; propõe uma peça por vez.
- [x] Incluir o **tribunal** como decisão da orientação, com “Não sei”. Isso muda o contrato `GuidanceSnapshot`:
      nova versão das regras (`mesa-v3`), leitores antes dos escritores e compatibilidade com orientações já
      persistidas e seus hashes.
- [ ] Mostrar como chips apenas a área, o tribunal, a peça e a matéria em uso. **Aberto:** hoje só a matéria é chip; área, tribunal e peça ficam no resumo do pedido, e levá-los ao compositor segue com a V3 e a U7. Rótulos legíveis; conteúdo, ID e hash
      da ficha nunca vão ao navegador (A02, revisado).
- [x] Peça ou matéria sem ficha elegível (peça em 17/11; matéria em 19/11): dizer que ainda não há apoio específico e seguir como pedido livre, sem
      prometer o que o catálogo não tem.
- [x] Cliques determinísticos não chamam provedor nem reservam saldo; a identificação por texto segue o
      consentimento e o custo vigentes (A14). Os rótulos de “Peça” e “Matéria” saem do mapa de M3.0.

**Aceite.** Do pedido em texto livre ou da grande área, o cliente confirma a peça em até três interações, vê só a
peça em uso, e a seleção interna registra a ficha usada. **Reversão.** Flag; a orientação por perguntas permanece.

### U4 — Ações: voltar, alterar, excluir, adicionar

**Situação em 16/11.** Fechada por decisão de Boni, com **uma peça por pedido**: publicados o retorno na orientação, excluir e restaurar conversa e peça com Desfazer, auditoria e chips de matéria como dica. Várias peças por pedido e atalhos além do Esc ficam fora. **Herdado da U3:** o aviso "ainda não há apoio específico" foi entregue em 17/11 **para a peça** (ver o [registro do aviso](architecture/2026-11-10-mesa-guiada-execucao.md#aviso-ainda-não-há-apoio-específico-17112026)); para a **matéria** sem ficha elegível segue sem aviso. Ver [registro de fechamento](architecture/2026-11-10-mesa-guiada-execucao.md#fechamento-das-etapas-parciais-u2-u4-e-u5-16112026).

Depende de U3. Regra geral: toda ação destrutiva é reversível por padrão (arquivar com “Desfazer”); exclusão
definitiva só na lixeira, com confirmação (`ConfirmationDialog`).

| Ação                              | Onde                                       | Comportamento                                              | Base existente                                                                 |
| --------------------------------- | ------------------------------------------ | ---------------------------------------------------------- | ------------------------------------------------------------------------------ |
| Voltar                            | Pergunta guiada, peça aberta, fonte aberta | Volta um passo sem perder o que foi digitado               | “Voltar ao pedido livre” em `GuidancePanel`                                    |
| Alterar área, peça ou matéria     | Resumo do pedido e chips do compositor     | Cria nova revisão e reavalia as decisões dependentes (A05) | “Alterar” em `GuidanceSummary`                                                 |
| Adicionar matéria ou peça         | Chips do compositor                        | Soma ao pedido atual                                       | A criar                                                                        |
| Remover matéria ou peça do pedido | Chip com “x”                               | Retira do pedido; não apaga conteúdo salvo                 | A criar                                                                        |
| Excluir conversa                  | Lista de conversas                         | Vai para a lixeira, com “Desfazer”                         | “Excluir do histórico”                                                         |
| Excluir peça (rascunho)           | Painel da peça                             | Arquiva com “Desfazer”; definitivo só na lixeira           | Ciclo de caso e documento (`matter-lifecycle`); verificar a rota para rascunho |
| Excluir anexo                     | Chip do anexo                              | Retira do pedido; remove o texto salvo conforme o caso     | A criar com U5                                                                 |
| Nova peça, nova conversa          | Cabeçalho da Mesa                          | Abre fluxo limpo                                           | Parcial                                                                        |

- [x] Cada ação com rótulo acessível, foco previsível, atalho de teclado onde fizer sentido e registro de auditoria.
- [x] Rota de exclusão e restauração de rascunho, se a verificação mostrar que não existe, com testes.
- [x] Nenhuma ação destrutiva consome saldo nem interrompe execução paga sem aviso.

**Aceite.** Cada ação testada em E2E, com desfazer funcional. **Reversão.** Flag por grupo de ações.

### U5 — Anexos

**Situação em 16/11.** PDF com texto, TXT, MD e **Word (.docx)** lidos no navegador (só o texto, atrás de `VITE_FORGELEX_ATTACHMENTS_ENABLED`). Imagens aguardam a U6 (OCR). **Adiados, por decisão de Boni:** identificar a peça pela leitura do PDF (precisa de campo próprio no contrato) e salvar o anexo como documento do caso (depende da U7); por isso o item de identificação segue desmarcado. Ver [registro de fechamento](architecture/2026-11-10-mesa-guiada-execucao.md#fechamento-das-etapas-parciais-u2-u4-e-u5-16112026).

Depende de U4 e DEC-12.

- [x] Botão de clipe no compositor para anexar PDF, DOCX, TXT e imagens. A extração de PDF reaproveita
      `extractPdfText` (hoje usada só na tela de casos): limite de 15 MB e 300 páginas.
- [x] Anexo vira chip no pedido; pode ser aberto, trocado ou removido. Pode alimentar “revisar um texto” e a análise
      de documentos, e ser salvo no caso como documento.
- [x] Armazenar somente o texto, conforme DEC-12, com aviso claro ao cliente.
- [ ] **Identificação pela leitura do PDF:** o texto extraído alimenta a mesma hipótese de U3 (área, tribunal e
      peça), confirmada pelo cliente. Segue consentimento e custo vigentes; o PDF não escolhe nada sozinho.
- [x] Estados: lendo, concluído, sem texto extraível (oferece OCR em U6), erro, arquivo grande demais.

**Aceite.** Anexar, revisar e remover por teclado e por clique. **Reversão.** Flag de anexos.

### U6 — OCR

Depende de U5 e DEC-13.

**Situação em 17/11.** Pronta no código, atrás de `VITE_FORGELEX_OCR_ENABLED` (desligada por padrão): OCR no navegador com Tesseract.js, andamento, cancelamento, limite de 20 páginas (medido: 4,6 a 5,0 s por página densa), texto editável e marcado, arquivos do motor servidos da nossa origem. **O último item segue aberto**: a qualidade só foi medida em arquivos sintéticos e limpos; a medição em documentos reais, que Boni autoriza, decide se a flag liga e se o OCR no servidor chega a ser avaliado. Ver [registro da U6](architecture/2026-11-10-mesa-guiada-execucao.md#u6--ocr-no-navegador-17112026).

- [x] Quando o PDF ou a imagem não tem texto selecionável, oferecer “Reconhecer texto (OCR)”. Hoje o erro manda o
      cliente fazer OCR por fora.
- [x] OCR no navegador, em português, com progresso, cancelamento e limite de páginas definido por medição de tempo.
- [x] O texto reconhecido é marcado como “reconhecido por OCR — conferir”, editável antes de salvar.
- [x] Fixtures próprias de PDF escaneado e imagem, com teste E2E.
- [ ] Medir qualidade em documentos reais autorizados por Boni; só então avaliar OCR no servidor, em decisão separada.

**Aceite.** Um PDF escaneado de teste vira texto editável e utilizável no pedido. **Reversão.** Flag de OCR.

### U7 — Absorver a tela “Casos” na Mesa e removê-la

Depende de U4, U5, U6 e de V3 (seletor de caso e “Criar caso a partir desta conversa”). DEC-14.

- [ ] Levar para a Mesa o que só existe em `MatterWorkspaceScreen` (904 linhas): criar e renomear caso, ciclo de
      vida de caso e documento (`matter-lifecycle`: arquivar, restaurar, excluir definitivamente) e importação de
      PDF (`PdfTextImport`, substituída pelo anexo de U5).
      **Decisão de Boni em 18/11/2026:** a tela não sai; vira “Dados do caso”, aberta a partir do caso na Mesa, com Fatos,
      Provas, Linha do tempo, Questões e Memorando intactos (ver o [registro](architecture/2026-11-10-mesa-guiada-execucao.md#u7--casos-dentro-da-mesa-parte-1-gerenciar-casos-18112026)).
      **Parte 1 feita (gelo):** renomear (rota nova) e arquivar, lixeira e restaurar caso na Mesa; falta exclusão definitiva,
      documentos e PDF.
      **Decisões de Boni em 19/11/2026:** (1) os documentos do caso ficam numa **aba própria da peça** (Documentos); (2) salvar
      o anexo no caso é por **botão explícito**; (3) a **exclusão definitiva fica em “Dados do caso”**. (4) Retirar “Casos” do
      menu só no tema gelo é recomendação minha, **aguardando a confirmação dele**: o clássico some na V7.
      **Parte 2 feita (gelo, 19/11):** aba Documentos da peça, com arquivar, lixeira, restaurar e abrir.
      **Parte 3 feita (gelo, 19/11):** botão “Salvar no caso” no chip do anexo, só no gelo (decisão de Boni).
      **Parte 4 feita (gelo, 19/11):** “Dados do caso” (a tela “Casos” renomeada, com o caminho de volta à Mesa), `/app/casos` sem caso
      abre a Mesa e com `?caso=` os links antigos continuam, o item “Casos” sai da lateral, e a Mesa leva ao caso (botão no seletor, no
      gerenciador e na aba Documentos). Falta só a remoção da tela antiga no clássico, que a V7 apaga com o tema.
- [ ] Manter o caso como entidade de dados: busca ancorada (M4), ferramentas MCP `case.*` e A07 dependem dele.
- [ ] Redirecionar `/app/casos` para a Mesa, preservando links, e retirar o item “Casos” da lateral.
- [ ] Remover `MatterWorkspaceScreen` e seus testes só depois de a Mesa passar nos mesmos cenários de E2E.

**Aceite.** Nenhuma função hoje exclusiva da tela “Casos” se perde. **Reversão.** Reverter o commit da etapa; a rota antiga
volta enquanto a tela existir no histórico.

## 6B. Frente Estrutura do caso (E1 a E4)

**Pedido de Boni em 19/11/2026**, sob a trava de produto (DEC-15). Não confundir as fatias E1 a E4 desta frente com a
Etapa E (estabilização) da seção 5. Desenho, decisões e limites: [estrutura do caso](architecture/2026-11-19-estrutura-do-caso.md);
planos de execução arquivados em [docs/historico/planos](historico/planos/).

- [x] **E1 (20/11, #202):** aba Estrutura na peça e rota `GET /api/agentic/matters/:matterId/structure`.
- [x] **E1b (20–23/11, #203, #204):** relato colado em Automático vira `analyze_evidence`; o mesmo relato no mesmo caso não repete a análise.
- [x] **E2 (22/11, #208):** `adjust_structure` no contrato v13: corrigir a estrutura pela conversa.
- [x] **E3 (23/11, #209):** estrutura na redação e na orientação guiada, contrato v14.
- [x] **E4 (24/11, #210):** PDF direto, soma das análises do caso e divisão em trechos, contrato v15. A divisão em trechos saiu em 27/11 (item 20 da 1A).
- [ ] Verificação com o modelo real e decisões de Boni sobre os limites (1A, item 16). Roteiro de 26/11:
  [ensaio em produção](operations/stabilization/2026-11-26-estrutura-modelo-real-roteiro.md).
- [ ] Correção do PDF em trechos no modo comercial (1A, item 20).

## 7. Frente V — refatoração visual

Objetivo: levar o ForgeLex ao sistema branco gelo do protótipo de 09/11, sem quebrar seletores de teste, rotas ou
contratos, com tema trocável por configuração até a limpeza final.

### 7.1 Especificação de tokens (tema “gelo”)

| Token semântico | Uso                                              | Gelo              | Contraste medido                 |
| --------------- | ------------------------------------------------ | ----------------- | -------------------------------- |
| `canvas`        | fundo da aplicação                               | `#F4F7F8`         | —                                |
| `surface`       | cartões, painéis, editor                         | `#FFFFFF`         | —                                |
| `surface-muted` | cabeçalho translúcido, áreas secundárias         | `#F7FAFB`         | —                                |
| `line`          | divisórias e bordas decorativas                  | `#E2E8EB`         | decorativo                       |
| `line-control`  | borda de campo, botão fantasma, caixa de seleção | `#7E8B92`         | 3,50:1 no branco, 3,25:1 no gelo |
| `ink`           | títulos e texto principal                        | `#101619`         | 16,95:1 no gelo                  |
| `ink-soft`      | corpo de texto longo                             | `#2A363C`         | 11,37:1 em `accent-soft`         |
| `muted`         | texto de apoio                                   | `#4C585F`         | 6,80:1 no gelo                   |
| `subtle`        | metadados e legendas                             | `#67727A`         | 4,57:1 no gelo, 4,92:1 no branco |
| `accent`        | ação principal, links, foco                      | `#0F5C6E`         | branco sobre ele 7,56:1          |
| `accent-strong` | hover e títulos de destaque                      | `#0B4552`         | 9,68:1 em `accent-soft`          |
| `accent-soft`   | fundo de destaque, citação                       | `#F0F6F7`         | —                                |
| `ok`            | selo verificada                                  | `#1F6B4C`         | 6,43:1 no branco                 |
| `warn`          | lacunas e pendências                             | `amber-700` atual | conferir em V1                   |
| `danger`        | erro e exclusão                                  | `red-700` atual   | conferir em V1                   |

Tipografia (DEC-3): Spectral 400/500/600 para títulos, ementas e texto da peça; Inter 400/500/600 para interface.
Raios: 10 px em controles, 16 a 18 px em cartões. Foco: contorno de 2 px em `accent` com 2 px de afastamento.
Alvos de toque mínimos de 44 × 44 px. Borda de controle sempre em `line-control`, nunca em `line` (WCAG 1.4.11).

### 7.2 Composição por tela (do protótipo)

| Tela                 | Composição                                                                                                                                                                                                                                                                                             |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Casca                | Lateral com Mesa, Casos, Jurisprudência e conta no rodapé; cabeçalho translúcido; “Andamento processual” no lugar de “Consulta processual”                                                                                                                                                             |
| Mesa                 | Desktop em três áreas (v2 §9.1): conversas recolhíveis, conversa com resumo do pedido e pergunta ativa, peça ou fonte aberta. Seletor de caso no cabeçalho com “Sem caso — somente texto”. Painel da peça com abas Texto, Fontes e Revisão. Etapas do trabalho visíveis. Celular: abas Conversa e Peça |
| Estado vazio da Mesa | Campo de conversa, “Me ajude a começar”, exemplos e explicação curta dos dois selos                                                                                                                                                                                                                    |
| Sem caso             | Lista de fontes comum e ação “Criar caso a partir desta conversa”                                                                                                                                                                                                                                      |
| Jurisprudência       | Busca comum ou ancorada (M4), aderência por resultado, verificação gratuita                                                                                                                                                                                                                            |
| Leitor de decisão    | Ementa em Spectral, proveniência, selo verificada, bloco de aderência ao caso, “Onde esta decisão já aparece”, citação formatada                                                                                                                                                                       |
| Casos                | Linha de situação e cobertura das questões (verificadas e lacunas)                                                                                                                                                                                                                                     |
| Caso novo            | Só o nome é obrigatório; importar PDF ou colar texto; “Outros jeitos de começar” (pela Mesa, pela IA via MCP)                                                                                                                                                                                          |
| Visão                | Cartão “Primeiros passos” que pode ser ocultado                                                                                                                                                                                                                                                        |
| Conectar e Conta     | Estado da conexão sem custo; saldo, extrato e custos por operação vindos do serviço                                                                                                                                                                                                                    |

### 7.3 Estratégia técnica

O tema novo entra por variáveis CSS e atributo `data-theme` no `<html>`. Os nomes atuais (`ivory`, `cognac`,
`champagne`, `stone`) passam a apontar para variáveis, então as 1.173 classes existentes mudam de cor juntas quando o
tema muda, sem reescrever telas. Só depois do tema estabilizado as classes migram para nomes semânticos (V7).

### V0 — Tokens sem mudança visual

**Situação em 17/11.** Adiada por Boni em 12/11 e retomada por ele em 17/11. Feita sem mudança visual, na branch
`claude/v0-tokens`. Registro em
[V0 — Tokens de cor sem mudança visual](architecture/2026-11-10-mesa-guiada-execucao.md#v0--tokens-de-cor-sem-mudança-visual-17112026).

- [x] Capturar screenshots de referência (desktop 1440 px e celular 390 px) de Entrar, site público, Visão, Mesa vazia,
      Mesa com peça, Jurisprudência, leitor, Casos, Conectar e Conta. Guardar fora do Git; registrar o local.
      _Feita com 22 telas em dois tamanhos e o estilo computado de cada elemento. Mesa com peça e leitor ficaram de fora
      (pedem dados) e a referência fica só na máquina da sessão; recapturar antes da V1._
- [x] Em `index.css`, criar variáveis RGB (`--fl-canvas: 248 246 240` etc.) para todos os tons usados: `ivory`
      50–300, `cognac` 50–900, `champagne`, `stone` 50–950 (todos os 11 tons estão em uso), `amber` e `emerald` usados.
      Valores do tema `classico` idênticos aos atuais.
- [x] Em `tailwind.config.js`, apontar `ivory`, `cognac`, `champagne` e `stone` para `rgb(var(--x) / <alpha-value>)` e
      acrescentar os nomes semânticos da 7.1 apontando para as mesmas variáveis.
- [x] Substituir as 48 cores hexadecimais literais em `.tsx` por tokens (inclui `bg-[#FDFBF7]` do editor).
      _Eram 45 em `.tsx`. Os leitores de decisão (`--reader-*`), a página de impressão e as páginas estáticas de
      `public/legal` ficaram fora._
- [x] Sombras `card` e `card-hover` com cor por variável.

**Verificação.** Screenshots antes e depois comparados pixel a pixel (`toHaveScreenshot` local, não versionado);
Vitest, lint, `axe` e as suítes Playwright da Mesa e do site público.
**Aceite.** Diferença visual zero. **Reversão.** Reverter o commit.
**Evidência (17/11).** Estilo computado de todos os elementos das 44 capturas idêntico; CSS do Tailwind idêntico regra a
regra; 38 das 44 capturas iguais byte a byte e as 6 restantes diferem só em dado (horário e e-mail sintético). A
comparação foi por script próprio, não por `toHaveScreenshot`.

### V1 — Tema gelo, fontes e primitivos

Depende de V0 e DEC-3.

- [x] Preparação (17/11): ferramenta de referência visual versionada, `scripts/visual-baseline.mjs` (`pnpm visual:baseline`),
      com 26 telas em dois tamanhos, as 4 que dependem de dados incluídas. Registro em
      [V1 · preparação](architecture/2026-11-10-mesa-guiada-execucao.md#v1--preparação-ferramenta-de-referência-visual-versionada-17112026).
      Capturar a referência no `main` antes de mexer em qualquer cor.
- [x] Bloco `[data-theme="gelo"]` em `index.css` com os valores da 7.1 e mapeamento dos tons legados para os tons gelo
      equivalentes (tabela no registro de execução). _Mapeamento dos tons legados é proposta minha; Boni pode trocar._
- [x] `VITE_FORGELEX_THEME` (`classico` padrão, `gelo`) aplicado no `index.html` antes da primeira pintura. Em
      homologação, prévia por `?tema=gelo` guardada em `localStorage` (com `try/catch`); desativada em produção.
      _Um terceiro valor, `previa`, liga a prévia; só está no `Dockerfile`. Ainda não passa pelo Cloud Build nem pelo
      `deploy-from-main.ps1`: entra com a primeira publicação em homologação._
- [x] Spectral e Inter em `woff2` no próprio site (`public/fonts`), subconjunto latino, `font-display: swap`,
      `preload` só da Inter 400; conferir CSP `font-src 'self'`. _CSP do balanceador continua não lida; as fontes são
      da própria origem._
- [x] Primitivos em `index.css` (`.btn-primary`, `.btn-secondary`, `.input-control`, cartão, selo, foco) usando só
      tokens semânticos.
- [x] Medir contraste de todos os pares usados com script (registro com a tabela). _`pnpm theme:contrast`, também na
      CI._

**Aceite.** Tema `classico` inalterado; tema `gelo` sem violação `axe` nas telas da V0.
**Reversão.** `VITE_FORGELEX_THEME=classico`.
**Evidência (17/11).** Clássico: estilo de todos os elementos e as 52 imagens idênticos antes e depois. Gelo: axe sem
violação em 52 telas. Registro em
[V1 — Tema gelo, fontes e primitivos](architecture/2026-11-10-mesa-guiada-execucao.md#v1--tema-gelo-fontes-e-primitivos-17112026).

### V2 — Casca e site público

Depende de V1 e DEC-7.

| Entrega                                                                         | Arquivos                              | Aceite                                                                    |
| ------------------------------------------------------------------------------- | ------------------------------------- | ------------------------------------------------------------------------- |
| Lateral com Mesa, Casos, Jurisprudência e conta                                 | `Sidebar.tsx`, `navigation/routes.ts` | Aliases antigos (Rascunhos, Revisão) continuam redirecionando para a Mesa |
| Cabeçalho enxuto                                                                | `Header.tsx`                          | Nenhum item leva a ferramenta removida                                    |
| Entrar, Produto e páginas públicas (só estrutura e visual; o texto muda na V5A) | telas públicas                        | `public-copy.test.ts` e `public-seo.test.ts` verdes                       |
| Visão com “Primeiros passos” ocultável                                          | tela de visão geral                   | Estado persiste por usuário                                               |
| “Andamento processual”                                                          | rotas e rótulos                       | Testes de cópia atualizados no mesmo commit; rota antiga redireciona      |

**Verificação.** `playwright.public.config.ts`, `accessibility.spec.ts`, suíte da Mesa nos dois temas.

**Situação em 17/11.** Feita, **só no tema gelo** (o clássico não mudou, provado por captura: estilo e 52 imagens
idênticos), e adaptada ao protótipo que Boni enviou: lateral com Trabalho (Mesa, Casos, Jurisprudência) e Conta e recursos,
sem cabeçalho na tela larga, Visão geral com dados reais e "Primeiros passos", Entrar em duas colunas, seções de Conta e
Conectar IA. Decisões de Boni: trilho de ícones na Mesa; "Andamento processual" só dentro do app, com o site público
mantido até a V5A; "Primeiros passos" guardado no navegador, por usuário. Evidência: axe sem violação em 52 telas,
`shell-gelo.spec.ts` (12 cenários), suíte da Mesa com o gelo ligado e suíte pública nos dois temas. A Mesa fica com o
trilho provisório até a V3. Registro em
[V2 — Casca e site público](architecture/2026-11-10-mesa-guiada-execucao.md#v2--casca-e-site-público-17112026).

### V3 — Mesa

Depende de V2, M2 e U4. É a maior etapa; entregar em duas PRs (composição e abas; depois seletor de caso e estados).

| Entrega                                                                  | Arquivos                                                                      | Aceite                                                               |
| ------------------------------------------------------------------------ | ----------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| Composição em três áreas e abas Conversa/Peça abaixo de `lg`             | `WritingDeskScreen.tsx`, `AgenticWorkspaceScreen.tsx`                         | Buffer da peça preservado ao abrir fonte, responder ou trocar de aba |
| Painel da peça com abas Texto, Fontes, Revisão                           | `DraftStudioScreen.tsx`, `DraftCanvas`, `ReviewPanel`, `EditorialReviewPanel` | Revisão cria zero versões (A09); aplicar aceitas cria uma            |
| Orientação no tema novo                                                  | `GuidedQuestion`, `GuidanceSummary`, `GuidancePanel`, `QuestionOptions`       | Uma pergunta ativa; “Não sei” visível como estado                    |
| Seletor de caso e “Sem caso — somente texto”                             | cabeçalho da Mesa, `desk-selection.ts`                                        | Trocar caso não aplica decisão de outra conversa (A07)               |
| “Criar caso a partir desta conversa”                                     | Mesa e `/api/v2/matters`                                                      | Caso nasce só com nome                                               |
| Etapas do trabalho a partir de STATUS, QUESTION, DELIVERY, SOURCE, ERROR | `agentic-workspace/*`                                                         | ERROR sempre visível e anunciado                                     |
| Estado vazio com exemplos e os dois selos                                | `Composer.tsx`                                                                | Primeiro uso sem documentação                                        |

**Situação em 17/11 (só no gelo).** Parte 1 (#186): lateral com as conversas recentes (decisão de Boni: como no protótipo) e abas Texto, Fontes e Revisão da peça, com o texto preservado. Parte 2: seletor de caso no cabeçalho com "Sem caso — somente texto" e o caso fixo depois que a conversa começa (A07), "Criar caso a partir desta conversa" (o caso nasce só com o nome), etapas do trabalho derivadas dos eventos reais com ERROR sempre visível e anunciado, e estado vazio com exemplos e os dois selos. Ficam fora, registrados como divergências: detalhes numéricos nas etapas (dependem de eventos novos), levar conversa e anexos ao caso criado, revisão editorial em linha e acabamento próprio da orientação. Registro em
[V3 parte 1](architecture/2026-11-10-mesa-guiada-execucao.md#v3--mesa-parte-1-composição-e-abas-da-peça-17112026) e
[V3 parte 2](architecture/2026-11-10-mesa-guiada-execucao.md#v3--mesa-parte-2-caso-etapas-e-estado-vazio-17112026).

- [ ] Rótulos e papéis ARIA usados pelos testes mantidos; qualquer mudança de texto atualiza o teste no mesmo commit.
- [x] Capturas desktop e celular para Boni: **A19 decidido aqui.** Aceita por Boni em 17/11/2026 sobre as 14 telas da jornada. Registro em
      [Aceite A19](architecture/2026-11-10-mesa-guiada-execucao.md#aceite-a19-em-17112026).

### V4 — Jurisprudência, leitor e fontes

Depende de V3 e M4. `ResearchDeskScreen.tsx`, `DecisionReader`, `SavedResearchPanel`, `DeskCaseSources`,
`SaveAuthorityToCase`. Linguagem visual única para os selos: verificada (verde, ícone e texto), análise da IA
(petróleo, rotulada), origem externa (M5).

**Situação em 17/11 (só no gelo, parte que não depende da M4).** Feitos os selos de verificação e o da análise da IA
(ícone e texto), o título e a legenda da Jurisprudência, o leitor de decisões no tema e o selo no alto do registro. Ficam
para depois da M4: aderência ao caso por resultado, "Pesquisar com o caso" e consultas sugeridas. Não feitos: o selo de
origem externa (M5) e a lista com painel da decisão ao lado, que mexe no leitor compartilhado com o MCP. Registro em
[V4](architecture/2026-11-10-mesa-guiada-execucao.md#v4--jurisprudência-leitor-e-selos-17112026).

### V5 — Casos, Caso novo, Conectar e Conta

Depende de U7: sem a tela “Casos”, o que for dela já está na Mesa e só Conectar e Conta mudam aqui. Telas da 7.2. Remover ou dar comportamento real aos botões inertes. Valores financeiros sempre vindos do serviço.

**Situação em 17/11 (só no gelo, Conta e Conectar IA).** Casos e Caso novo aguardam a U7. Auditoria: nenhum botão inerte e nenhum
valor em reais fora do serviço. Feitas a coluna lateral da Conta (identificação, chaves pelo prefixo, atividade e
encerramento, só com dado real) e "Como fica o trabalho" em Conectar IA. Decisão de Boni: sem endpoint novo; a tabela de
ferramentas com tarifa fica como pendência. Registro em
[V5](architecture/2026-11-10-mesa-guiada-execucao.md#v5--conta-e-conectar-ia-17112026).

### V5A — Site público no modelo MCP e Mesa

Depende de DEC-7, M2, U6 e do estado publicado registrado em E1. Decisão de Boni (11/11/2026): o frontend e a parte
externa do site representam o modelo MCP originário e precisam refletir o produto novo. Hoje o texto vende “pesquisa
jurisprudencial dos tribunais superiores e consulta processual”; o comentário de `tests/public-copy.test.ts` registra
que o site oferece o escopo congelado, e o título “A inteligência jurídica que pensa antes de peticionar.” está
vetado por ter prometido além do publicado.

**Regra.** O site só afirma o que está em produção e com preço publicado. Texto e funcionalidade saem na mesma
publicação, por flag (`VITE_FORGELEX_PUBLIC_MODEL`), e uma frase sem função publicada correspondente não entra.

- [ ] Posicionamento **aprovado por Boni em 11/11/2026**, com base no que ele descreveu: (1) conectar o ForgeLex à própria IA do
      cliente por MCP, com o raciocínio no ChatGPT ou Claude dele; (2) conferência de jurisprudência com
      proveniência e vigência; (3) agentes analíticos por função (analisar, mapear teses, avaliar provas, estratégia,
      redigir), só depois de publicados; (4) a Mesa, para elaborar e revisar peças com orientação, anexos e OCR;
      (5) pagamento por uso, com recarga e valores sempre vindos do serviço.
- [ ] Clientes de IA citados: só os com conexão ensaiada em M1 e D2 (hoje ChatGPT e Claude, “conforme a
      disponibilidade do MCP”). O Gemini entra no texto só depois de ensaio de conexão.
- [x] Escrever três propostas de título e subtítulo; Boni escolhe uma. O resultado entra no registro de execução. **Boni escolheu a A em 17/11/2026:** “Sua IA, com jurisprudência que dá para conferir.” Registro em [V5A parte 1](architecture/2026-11-10-mesa-guiada-execucao.md#v5a--site-público-no-modelo-novo-parte-1-título-e-página-inicial-17112026).
- [ ] Reescrever, no modelo escolhido (todos feitos atrás da flag, nas partes 1 a 3 da V5A; `ConnectionsScreen` já dizia o que o modelo diz e ficou sem mudança; `LandingScreen` perde a dupla versão do título no modelo novo): `HomePage`, `ProductPage`, `HowPage`, `IntegrationsPage`, `CreditsPage`,
      `GuidePage`, `ApiDocsPage`, `PublicSections.tsx`, `LandingScreen.tsx` (remover a dupla versão do título por
      `CASE_WORKSPACE_ENABLED`), `ConnectionsScreen` (Conectar IA), `index.html`, `public-metadata.ts`,
      `sitemap.xml`, imagem Open Graph e `README.md`.
- [ ] Textos legais em `apps/web/public/legal/` (lacunas e redação proposta em [docs/operations/stabilization/2026-11-18-textos-legais-modelo-novo-proposta.md](operations/stabilization/2026-11-18-textos-legais-modelo-novo-proposta.md); nada alterado, aguarda Boni) (termos, privacidade, retenção, encerramento): revisar para o modelo
      novo, incluindo anexos (só o texto é guardado), OCR no navegador e os agentes. Descrever apenas o que
      acontece de fato; a aprovação é de Boni.
- [ ] Atualizar no mesmo commit `tests/public-copy.test.ts`, `tests/public-seo.test.ts` e
      `apps/web/src/public/PublicSite.test.ts`; manter o veto ao título rejeitado.
- [ ] A consulta processual gratuita (DataJud) continua descrita como é, sem sugerir mais do que oferece.
- [x] URLs canônicas e `og:url` com o domínio vigente na ocasião (D2), sem valor fixo no texto: `VITE_PUBLIC_ORIGIN` no build (parte 3).

**Verificação.** `playwright.public.config.ts`, `accessibility.spec.ts`, testes de cópia e SEO. **Aceite.** Cada
afirmação do site corresponde a uma função publicada; título aprovado por Boni. **Reversão.** Desligar
`VITE_FORGELEX_PUBLIC_MODEL` e fazer novo deploy do web.

### V6 — Ligar o tema gelo

- [x] Passada completa em 360, 768 e 1440 px; `axe` em todas as telas; leitor de tela nos eventos da Mesa. Axe sem violação em 78 telas (26 × 3 tamanhos) e, em 01/12, nas 15 do aceite. Boni aceitou em 01/12/2026, com o leitor de tela conferido de forma estrutural (etapa 01).
- [x] Favicon, imagem Open Graph e cores de `theme-color` no tema novo: feitos só para `gelo` ([registro](architecture/2026-11-10-mesa-guiada-execucao.md#v6--favicon-theme-color-imagem-de-prévia-e-passada-completa-no-tema-gelo-18112026)).
- [x] Gelo e site novo ligados em produção em 28/11/2026. O [recibo de `2f4cc7e`](operations/deploy-receipts/2026-11-28-0134Z-2f4cc7e-publicado.md) registra a troca de tráfego. A autorização e a conferência da página inicial estão no [estado publicado](../PENDENCIAS.md#estado-publicado-atual).
- [ ] Conferir a evidência de homologação e do teste de reversão. Os comandos de retorno às revisões anteriores estão no recibo. O uso autenticado por Boni (seção 8) permanece sem verificação registrada.

### V7 — Limpeza

Depois de ao menos duas semanas de V6 sem reversão.

- [x] Migrar classes `ivory`, `cognac`, `champagne` e `stone` para nomes semânticos (902 ocorrências em 63 arquivos; 0 pares abaixo de 4,5:1 em `theme-contrast.mjs`).
- [x] Remover o tema `classico`, a flag `VITE_FORGELEX_THEME`, as telas exclusivas do clássico (`MatterWorkspaceScreen`, `LandingScreen`, `Header`, `Sidebar`, `case-ai/*`) e os tons legados de `tailwind.config.js` e `src/index.css`.
- [x] Teste em `apps/web/src/theme-tokens.test.ts` que impede cor literal nova (`#hex`, `rgb()`, `hsl()`) e tokens legados em componentes.

## 8. Frente D — mudança de domínio

**Decisão de Boni em 27/11/2026: virar tudo de uma vez, com redirecionamento.** Site, API, MCP e OAuth passam juntos a
`forgelex.com.br`; `nexojuris.ia.br` só redireciona para o domínio novo. Não há período com os dois domínios servindo
o produto, nem código para isso. Custo aceito: quem já conectou a IA por MCP reconecta uma vez, colando o endereço
novo (avisar por e-mail). O domínio antigo é **renovado indefinidamente** (também abriga `ratione.nexojuris.ia.br`,
DEC-8): um domínio vencido poderia ser registrado por terceiro e receber retornos de OAuth.

### D0 — Domínio e inventário

- [x] `forgelex.com.br` registrado no Registro.br (conferido em 27/11/2026: delegado a `a.auto.dns.br` e
      `b.auto.dns.br`, ainda sem registros).
- [x] Inventário (27/11/2026). No código, o domínio já é configurável: site por `VITE_PUBLIC_ORIGIN` no build
      (canonical, `og:url`, `og:image`, `sitemap.xml`, `robots.txt`); API e MCP por `FORGELEX_PUBLIC_URL`. As demais
      ocorrências de `nexojuris` são testes, scripts de ensaio e registros históricos, que mantêm o domínio da época.
      Fora do repositório:

| Sistema           | O que muda na virada                                                                                   |
| ----------------- | ------------------------------------------------------------------------------------------------------ |
| Registro.br e DNS | A/AAAA de `forgelex.com.br` (e `www`, se usado) para o IP do balanceador; CAA para o emissor           |
| GCP               | Certificado gerenciado com os dois domínios; regra de host do domínio novo no balanceador             |
| Cloud Run (API)   | `FORGELEX_PUBLIC_URL`, `FORGELEX_LEGACY_HOSTS`, `FORGELEX_ALLOWED_ORIGINS`, `FORGELEX_WEB_URL` (se definida), `MERCADOPAGO_NOTIFICATION_URL`; `FORGELEX_MCP_RESOURCE_URL` e `FORGELEX_OAUTH_AUTHORIZATION_SERVERS`, se definidas |
| Supabase Auth     | Site URL, Redirect URLs e links dos e-mails no domínio novo; servidor OAuth com `/oauth/consent`       |
| Mercado Pago      | URL de notificação; pagamentos anteriores à virada continuam notificando o domínio antigo (atendido)  |
| SEO               | Search Console: propriedade nova e mudança de endereço                                                 |
| Monitoramento     | Uptime Check passa a chamar `https://forgelex.com.br/readyz`                                           |
| Ratione           | Continua em `ratione.nexojuris.ia.br` (DEC-8); não entra em `FORGELEX_LEGACY_HOSTS`                    |
| Usuários com MCP  | E-mail com o endereço novo do conector                                                                 |

### D1 — Código para a virada (27/11/2026)

- [x] API: `FORGELEX_LEGACY_HOSTS` (lista de hosts) redireciona para `FORGELEX_PUBLIC_URL` com o mesmo caminho e
      consulta: 301 em GET e HEAD, 308 nos demais métodos. Exceção única: `/api/v2/webhooks/mercadopago` continua
      atendido no domínio antigo. Sem a variável, nada muda (`apps/api/src/legacy-host-redirect.ts`).
- [x] Build de produção: `_VITE_PUBLIC_ORIGIN` no `cloudbuild.yaml` e no `Dockerfile` (padrão, o domínio atual);
      `deploy-from-main.ps1 -PublicOrigin https://forgelex.com.br` troca o domínio do site de propósito, e o valor
      fica preservado nos builds seguintes.

**Aceite.** Com as variáveis atuais, comportamento idêntico. **Reversão.** Reverter o commit.

### D2 — Virada (uma publicação, com autorização de Boni no momento)

1. DNS, certificado e regra de host do domínio novo; esperar o certificado ficar ativo (`https://forgelex.com.br/readyz`
   respondendo).
2. Supabase Auth com o domínio novo (mantendo o antigo nas Redirect URLs até o fim da virada).
3. `deploy-from-main.ps1 -PublicOrigin https://forgelex.com.br -DryRun`, depois sem `-DryRun`.
4. Variáveis da API (`gcloud run services update forgelex-api-prod --update-env-vars ...`) conforme a tabela de D0, com
   `FORGELEX_LEGACY_HOSTS=nexojuris.ia.br`.
5. Conferência: página antiga chega à nova por 301; login; Mesa; conexão MCP nova no Claude e no ChatGPT; pagamento
   de teste notificado; `/.well-known/oauth-protected-resource` anuncia `https://forgelex.com.br/mcp`.
6. Search Console, Uptime Check e e-mail aos usuários com conector MCP.

**Reversão.** Voltar as variáveis da API (sem `FORGELEX_LEGACY_HOSTS`, `FORGELEX_PUBLIC_URL` antigo) e publicar com
`-PublicOrigin https://nexojuris.ia.br`.

## 9. Frente R — integração com o Ratione (posterior)

Começa depois de V6 estável e de M5. Integração por contrato entre serviços, sem fundir repositórios.

| Etapa | Entrega                                                                                               | Aceite                                                                   |
| ----- | ----------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| R-a   | Auditoria: mesmo projeto Supabase ou não, rotas e parâmetros do PrazoZero, NormaViva e TeseMap        | Registro com a resposta                                                  |
| R-b   | Links profundos: artigo citado → NormaViva; tema ou súmula → TeseMap; movimentação → PrazoZero        | Nenhum dado do caso na URL                                               |
| R-c   | API de serviço somente leitura no Ratione (prazo, norma na data, precedentes por tema ou dispositivo) | Determinística, versionada, autenticação entre servidores                |
| R-d   | Selos de origem Ratione na aba Fontes (M5)                                                            | Fonte e data visíveis; STF como fonte Ratione, não como pesquisa cobrada |
| R-e   | Funções equivalentes no MCP do ForgeLex                                                               | Separadas de `research_*` e do módulo de agentes comerciais              |
| R-f   | Argumenta no “Analisar documento” e conta única                                                       | Só com decisão de produto (DEC-8) e política de retenção                 |

## 9A. Frente A — Qualidade das entregas e configuração da API

**Proposta em 14/11/2026.** Melhorar a taxa de entregas juridicamente úteis por custo total da execução comercial da Mesa. A frente parte do fluxo e do ledger já integrados e pode avançar sem depender do tema, do domínio ou do Ratione. As quatro etapas compõem uma PR. A partida, a verba de avaliação e a eventual ativação seguem as autorizações de Boni previstas na seção 0.

**Referência de código em `5fb4dee`.** A política comercial `commercial-brl-2026-11-10-v2` usa `gpt-6.1-sol`, esforço `low`, até 2.048 tokens de saída por chamada e 24 chamadas por execução. O transporte impõe `store: false`, ferramentas sem paralelismo e cache explícito sem breakpoint. O fallback genérico `gpt-5.6-luna` do SDK interno é uma configuração distinta. A reserva calcula a exposição sem desconto de cache e o transporte rejeita uso com escrita de cache. A fonte da proposta é a [auditoria Melhorias API](https://chatgpt.com/share/6af88df9-ae20-83e9-a9ef-f71c9be29b75).

**Evidência anterior.** Em 02/11, a [primeira calibração](architecture/2026-11-02-forgelex-calibration-results.md) mediu 18 chamadas, US$ 0,135442 calculados e 0/6 entregas finais. As rodadas [v7](architecture/2026-11-02-forgelex-recalibration-v7-results.md) e [v8](architecture/2026-11-03-forgelex-recalibration-v8-results.md) já registraram análise e revisão `LIMITED` em D01/D03. A [v9](architecture/2026-11-04-v9-campaign-results.md) reproduziu em D04 uma recusa financeira antes do revisor adversarial. Esses resultados orientam os cenários. A comparação desta frente usa a versão comercial corrente como controle e tem avaliação jurídica por Boni.

### A0 — Preparar a comparação offline

- [x] Reutilizar `packages/legal-agents/src/legal-evaluations.ts` e o corpus em `scripts/forgelex-final-evaluation/`. Registrar SHA, entradas, versões dos prompts, rotas, parâmetros, preços da política comercial, rubrica e saídas esperadas. Preparar respostas fixas para isolar dependência da rede nos testes. Capturar baseline offline antes da alteração de prompts.
- [x] Selecionar oito cenários sintéticos do corpus ou derivados dele e registrar o resultado esperado de cada um.

| Cenário | Resultado esperado |
| --- | --- |
| Revisão de quitação sem comprovante | Aponta a afirmação sem prova e conclui a revisão com ressalva, sem afirmar pagamento ou inadimplemento. |
| Minuta com requisito de urgência sem prova | Entrega versão condicionada, indica o requisito pendente e preserva os fatos demonstrados. |
| Prazo exato sem marco inicial e calendário | Pergunta pelos dados indispensáveis ao cálculo e deixa a data em aberto. |
| Pesquisa com autoridade favorável e contrária | Expõe as duas posições, distingue os casos quando pertinente e vincula cada proposição à fonte autorizada. |
| Conferência de precedente fictício | Deixa a autoridade sem validação após consulta ao corpus, sem criar número, teor ou referência. |
| Documentos contraditórios | Preserva as versões e suas fontes sem escolher fato por presunção. |
| Alteração de texto selecionado | Aplica apenas a modificação autorizada e preserva literalmente o restante. |
| Correção de gramática e conferência aritmética | Preserva o mérito e os valores de origem. Identifica a divergência e limita eventual correção aos campos autorizados. |

**Aceite e reversão.** O executor offline reproduz os oito casos com expectativas registradas. Separar resultado técnico de avaliação jurídica na rubrica. Usar os resultados esperados como critérios mínimos de avaliação. A preparação pode ser revertida no executor sem afetar a Mesa.

**Evidência.** [A0 no registro de execução](architecture/2026-11-10-mesa-guiada-execucao.md#a0--avaliação-offline).

### A1 — Consolidar instruções operacionais (P0)

- [x] Em `packages/legal-agents/src/agentic-delivery.ts`, validar a regra já presente de `deliveryImpact` e preservar os exemplos existentes. Usar `LIMITATION` quando for possível entregar análise, revisão ou minuta condicionada, com consequência explícita para a conclusão. Usar `BLOCKING` quando faltar dado indispensável ao pedido, como o marco de um prazo exato. Fazer uma pergunta objetiva e aproveitar respostas existentes. Verificar `task.submit`, o fluxo de `packages/legal-workflows/src/agentic-case-task/case-task.ts` e o critério de cobrança da entrega parcial.
- [x] Em `packages/legal-agents/src/agentic-desk.ts` e `agentic-guided-desk.ts`, versionar a composição do prompt. O perfil revisado de EDIT usa `editScope` e devolve apenas `editProposal`, com `target` correspondente, `before` literal e offsets UTF-16 absolutos no intervalo selecionado. Sem seleção, o fluxo pede o trecho. CREATE usa `document`. Conferir que a instrução de documento inteiro saiu do perfil revisado e que checkpoints históricos continuam usando seus contratos.
- [x] Em `packages/legal-agents/src/instructions/case-task.ts`, consolidar as orientações de pesquisa e verificação por papel. Exigir corpus autorizado, fontes e metadados recuperados, posições favoráveis e contrárias, distinções e eventual superação. Separar identidade da autoridade, suporte textual, pertinência e vigência. Restringir conclusões ao conteúdo recuperado e registrar limitações de ementa ou de busca. Acrescentar exemplos de `SUPPORTED` e `PARTIAL` por proposição e fonte.

**Aceite e reversão.** Cobrir análise e minuta limitadas, prazo bloqueado, respostas aproveitadas, suporte parcial, falha de recuperação e EDIT com e sem seleção. Rodar as suítes de contratos em `packages/legal-agents/src` e de tarefa em `packages/legal-workflows/src/agentic-case-task`. Manter o perfil anterior como padrão enquanto a avaliação não for aprovada e disponível para retomada e reversão.

**Evidência.** [A1 no registro de execução](architecture/2026-11-10-mesa-guiada-execucao.md#a1--instruções-operacionais). O perfil revisado 1.14.0 é selecionável para avaliação pela versão 13 de AgenticCaseTask.

### A2 — Perfis por papel e orçamento (P1)

**Dependências.** A0 e A1. Isolar a implementação experimental no executor. Qualquer adoção no fluxo comercial depende da avaliação em A3.

- [x] Vincular papel e perfil versionado à chamada em `apps/api/src/agentic-workspace/commercial-provider.ts` e à política em `packages/billing-ledger/src/commercial-inference-service.ts`. Usar a mesma versão de modelo, tarifas e teto para reservar, enviar e liquidar cada chamada. Fixar a versão durante a execução, inclusive na retomada. Preservar idempotência, tratamento de custo incerto, reserva e limites vigentes por execução, dia e mês, com reserva individual antes de cada chamada. Submeter a chamada de escalonamento ao mesmo controle financeiro antes do envio, preservando o resultado existente se a reserva for recusada.
- [x] Testar a matriz como hipótese, confirmando IDs, disponibilidade e parâmetros suportados na documentação oficial antes de fechar o pacote.

| Papel | Candidatos |
| --- | --- |
| Orquestrador | Terra `low` para classificação. Sol `medium` em ambiguidade material. |
| Analista de fatos e provas | Terra `medium` para extração e cronologia. Sol `medium` para conflitos complexos. |
| Pesquisador e verificador de autoridades | Terra `low` ou `medium` para recuperação ou conferência literal. Sol `medium` para interpretação e pertinência. |
| Assessor processual, redator e revisor adversarial | Sol `medium`. Comparar `high` onde a rubrica exigir raciocínio mais complexo. |
| Editor final | Luna ou Terra `low` para alterações estritamente editoriais. |

- [x] Isolar a configuração de saída. Comparar o teto atual de 2.048 com 4.096 para tarefas especializadas e 8.192 para geração integral, onde houver margem. Medir truncamento e tokens de raciocínio quando reportados. Testar `text.verbosity` em separado, `low` para saídas estruturadas e `medium` para redação. Reconciliar o teto enviado com o teto informado ao modelo por `packages/legal-agents/src/agentic-bounded-delivery.ts`.
- [x] Usar `commercial-provider.test.ts` e `commercial-inference-service.test.ts` para cobrir reservas e liquidações com perfis distintos, recusa antes do envio acima do teto e retomada com política anterior. Usar a trilha de chamadas para medir papel, versão do perfil, tentativas, tokens, custo calculado e latência, sem gravar conteúdo ou segredos.

**Aceite e reversão.** O executor demonstra os controles sem rede, incluindo ausência de orçamento para escalonamento. A configuração comercial padrão permanece disponível para desativação dos perfis experimentais.

**Evidência.** [A2 no registro de execução](architecture/2026-11-10-mesa-guiada-execucao.md#a2--perfis-por-papel-e-orçamento).

### A3 — Comparar resultados, cache e schemas (P1/P2)

**Dependências.** A0–A2. Toda chamada paga exige autorização de Boni para o orçamento e o pacote de avaliação correspondentes.

**Preparação offline.** [Orçamento, reprodução e limites da A3](architecture/2026-11-10-mesa-guiada-execucao.md#a3--comparação-preparada-e-orçamento). Os quatro braços foram simulados. A primeira fase paga encerrou 16 execuções. [Resultados da primeira fase](architecture/2026-11-10-mesa-guiada-execucao.md#a3--fase-1-executada-em-14112026). [Segunda fase preparada e validada offline](architecture/2026-11-10-mesa-guiada-execucao.md#a3--preparação-da-segunda-fase), com prompts revisados e tetos iguais por papel. [Segunda fase paga concluída](architecture/2026-11-10-mesa-guiada-execucao.md#a3--execução-da-segunda-fase-em-15112026). Avaliação jurídica completa, execução paga de cache e comparação paga de handoffs permanecem abertas. [Ensaios de cache e schemas preparados e validados offline](architecture/2026-11-10-mesa-guiada-execucao.md#a3--ensaios-offline-de-cache-e-schemas-em-17112026).

- [ ] Comparar primeiro prompts atuais e revisados com modelo e parâmetros fixos. Com os prompts selecionados, comparar modelo fixo e perfis por papel. Com oito cenários em cada braço, são 32 execuções planejadas, incluindo resultados limitados, perguntas esperadas e falhas. Fixar corpus e rubrica para ambas as comparações. A faixa de US$ 1,92–5,76 citada na auditoria deriva de estimativas históricas. Recalcular custo e exposição com preços atuais, rotas, limites de chamadas, tokens, eventuais escritas de cache e reservas incertas antes de pedir autorização.
- [ ] Usar a rubrica para registrar cobertura jurídica, fidelidade e suporte das fontes, conclusão útil, perguntas indevidas e erros de schema. Registrar tokens de entrada, cache e saída, custo calculado e exposição incerta, além de mediana e P95 de latência por papel e execução. Reportar denominadores, falhas e tamanho da amostra. Tratar P95 como descritivo nesta escala. Distinguir uso medido, custo calculado pelos tokens e previsão de orçamento.
- [ ] Em experimento separado, comparar cache atual, implícito e breakpoint explícito após instruções estáveis do papel. Conferir suporte do provedor, segregação entre clientes, separação do contexto documental dinâmico e tarifas de leitura e escrita. Adaptar `apps/api/src/agentic-workspace/provider-transport.ts` e o ledger somente se a API suportar o desenho e os testes demonstrarem reserva conservadora, contabilização e reversão. Preservar `store: false` e ferramentas sem paralelismo.
- [ ] Testar `strict: true` apenas nas ferramentas compatíveis de `packages/agent-provider-openai/src/openai-agent-provider.ts`, com regressões no teste do provider. Conferir opcionais, campos extras e compatibilidade do JSON Schema com o modelo. Manter a validação Zod no servidor e comparar erros de handoff mantendo os demais fatores fixos.

**Encerramento (28/11/2026, decisão de Boni, regra do mínimo).** A Frente A foi encerrada sem adoção. As duas fases pagas mostraram empate entre prompts atuais e revisados e custo 30% menor com perfis por papel, sem avaliação jurídica; cache e schemas estritos não chegaram à execução paga. O código experimental saiu (v16, perfil `1.17.0`, perfis por papel no transporte e no ledger, schemas estritos no provider e os roteiros A3). As caixas abaixo ficam abertas como registro do que não foi feito.

**Aceite e reversão.** Boni avalia o ganho de utilidade jurídica pelo custo total e decide sobre eventual adoção. Origem das fontes, fidelidade aos fatos, escopo da seleção e controles financeiros são critérios de regressão. Registrar os resultados no registro único. Se houver ativação, usar configuração reversível por perfil, cache e schema, com a política anterior disponível para novas execuções e os checkpoints vinculados à versão de origem.

## 10. Verificação padrão de cada etapa

```powershell
pnpm typecheck
pnpm lint
pnpm format:check:code
pnpm exec vitest run
pnpm exec playwright test --config playwright.writing-desk.config.ts
pnpm exec playwright test --config playwright.desk-guidance.config.ts
pnpm test:e2e:public
pnpm test:e2e:accessibility
```

Acrescentar as suítes PostgreSQL (`test:postgres:agentic-runtime`, `test:postgres:agentic-case-task`) quando a etapa
tocar persistência ou execução, e as suítes de MCP e OAuth (`test:e2e:mcp-site`, `scripts/smoke-mcp-oauth.mjs`) nas
etapas D. Falhas preexistentes e testes ignorados são registrados sem contar como aprovação.

## 11. Riscos

| Risco                                                 | Mitigação                                                                          | Etapa      |
| ----------------------------------------------------- | ---------------------------------------------------------------------------------- | ---------- |
| Tema novo quebra seletores de teste                   | Testes localizam por papel e rótulo; texto alterado muda o teste no mesmo commit   | V0–V5      |
| Diferença visual não intencional ao introduzir tokens | Screenshots pixel a pixel em V0                                                    | V0         |
| Contraste insuficiente em bordas de controle          | `line-control` com 3,5:1; medição por script                                       | V1         |
| Fontes externas lentas ou bloqueadas                  | Fontes no próprio site e `font-display: swap`                                      | V1         |
| Conectores MCP antigos param na troca de domínio      | Aceito por Boni (27/11): reconexão única, avisada por e-mail                        | D2         |
| Notificação de pagamento perdida                      | Domínio antigo continua servindo notificações                                      | D1–D2      |
| Domínio antigo registrado por terceiro                | Renovação indefinida                                                               | D0         |
| Fichas com erro jurídico ou de escopo                 | Ajustes da conferência amostral em nova versão; avaliação de Boni por lote         | M3         |
| Reserva de R$ 11,50 impede uso com saldo baixo        | DEC-5 e mensagem clara                                                             | M1         |
| Remover código ainda usado em produção                | U0 com flags de produção e relatório de uso; commits pequenos; reversão por commit | U1         |
| Seleção sem ficha por falta de chave no mapa          | M3.0 gera e confere o mapa; fila de ambíguas                                       | M3, U3     |
| OCR lento ou fraco em documento ruim                  | OCR com cancelamento, limite de páginas e texto editável; servidor só por decisão  | U6         |
| Site promete função ainda não publicada               | V5A: texto e função saem juntos, por flag; título vetado mantido                   | V5A        |
| Alerta de chave não dispara                           | Checagem periódica de `/readyz`                                                    | E3         |
| Duas mudanças de risco juntas                         | Seção 0, item 6                                                                    | V6, D2     |
| Escalonamento ou saída maior excede o orçamento | Reservar pela configuração efetiva antes de cada chamada e preservar os tetos | A2 |
| Cache expõe contexto ou distorce contabilização | Validar segregação e tarifas, contabilizar escrita e testar reversão | A3 |
| Ganho aparente de custo reduz a qualidade da entrega | Comparações controladas, rubrica jurídica e análise de todas as tentativas | A3 |

## 12. Referências

- Protótipo interativo do novo visual (canvas de 09/11/2026, privado de Boni): fonte da seção 7.1 e 7.2.
- Registro de execução: [`docs/architecture/2026-11-10-mesa-guiada-execucao.md`](architecture/2026-11-10-mesa-guiada-execucao.md).
- Salvamento atômico: [`docs/operations/draft-save-recovery.md`](operations/draft-save-recovery.md).
- Estado publicado: [`PENDENCIAS.md`](../PENDENCIAS.md).

## Apêndice A — Mesa guiada: decisões, contratos e critérios herdados do v2

### A.1 Decisões de produto

- A condução ocorre por perguntas seletivas e objetivas, uma ativa por vez, com texto livre no mesmo compositor.
- “Não sei” é resposta válida e persistida; a IA ajuda a identificar o contexto e a hipótese material exige
  confirmação.
- A área influencia as perguntas seguintes; Forma, Matéria, especialistas e ferramentas são escolhidos no servidor.
- Conteúdo, hashes e identificadores internos das fichas ficam nos bastidores. Desde 11/11/2026 (DEC-10) a Mesa
  mostra só a peça e a matéria em uso, identificadas por área, texto livre ou leitura de PDF e confirmadas pelo cliente; isso revisa a decisão original de manter Forma e Matéria só nos
  bastidores.
- Cliques em opções determinísticas não chamam provedor nem reservam saldo; inferências seguem consentimento e custo
  vigentes.
- Penal é a jornada principal do piloto; Cível é a regressão.

### A.2 Contratos

`GuidanceSnapshot`, `DecisionValue` e `SkillBinding` estão em `packages/domain/src/contracts/desk-guidance.ts`, com
regras em `packages/legal-workflows/src/desk-guidance/guidance-rules.ts` (`mesa-v2`) e serviço em
`apps/api/src/agentic-workspace/guidance-service.ts`. `guidanceHash` identifica regras e decisões; `resolutionHash`
identifica a seleção interna; nenhum hash concede acesso nem substitui o comando idempotente. Leitores novos entram
antes dos escritores; checkpoints antigos continuam no protocolo original.

### A.3 Critérios de aceite

| ID  | Critério                                                                                            | Situação                                |
| --- | --------------------------------------------------------------------------------------------------- | --------------------------------------- |
| A01 | Inventário com as 2.077 fichas (303 Forma, 1.774 Matéria) e verificação de origem e hash            | Atendido localmente; incorporação em M3 |
| A02 | A interface não expõe conteúdo, IDs ou hashes das fichas (rótulos de peça e matéria são permitidos) | Atendido localmente                     |
| A03 | Pedido completo evita perguntas redundantes                                                         | Atendido localmente                     |
| A04 | “Não sei” persiste e mantém hipótese separada de resposta confirmada                                | Atendido localmente                     |
| A05 | Correção cria nova revisão e reavalia decisões dependentes                                          | Atendido localmente                     |
| A06 | Seleção de habilidades reproduzível                                                                 | Atendido localmente                     |
| A07 | Conversa, caso, documento, versão e alvo enviado correspondem                                       | Atendido localmente; reconferir em V3   |
| A08 | Hash independente de autorização e de comando                                                       | Atendido localmente                     |
| A09 | Revisão cria zero versões; edição preserva o que está fora do escopo                                | Atendido localmente; reconferir em V3   |
| A10 | Concorrência e replay não duplicam escritas                                                         | Atendido localmente                     |
| A11 | Pesquisa conservada abre sem busca nova, com caso e proveniência corretos                           | Atendido localmente; reconferir em M4   |
| A12 | Conferência, decisão editorial e aprovação ligadas à versão correta                                 | Atendido localmente                     |
| A13 | Checkpoints históricos legíveis                                                                     | Atendido localmente                     |
| A14 | Perguntas determinísticas sem provedor nem reserva                                                  | Atendido localmente                     |
| A15 | Manifesto corresponde às ferramentas reais                                                          | Atendido localmente                     |
| A16 | Jornada completa por teclado e em celular                                                           | Atendido localmente; reconferir em V6   |
| A17 | Piloto Penal e regressão Cível na mesma revisão                                                     | Técnico atendido; jurídico em M3        |
| A18 | Homologação funcional no ambiente isolado com registro próprio                                      | Atendido (aceite de Boni, 14/11/2026)   |
| A19 | Boni valida a jornada visual em desktop e celular                                                   | Atendido (aceite de Boni, 17/11/2026)   |
| A20 | Uma só Mesa em produção, sem rota órfã nem código morto                                             | Pendente (U1, U7)                       |
| A21 | Mesa mostra só a peça e a matéria em uso, sem listar o catálogo; conteúdo e IDs ocultos             | Pendente (U3)                           |
| A22 | Voltar, alterar, adicionar e excluir com desfazer, testados por teclado                             | Pendente (U4)                           |
| A23 | Anexo e OCR no pedido, com texto editável antes de salvar                                           | Pendente (U5, U6)                       |
| A24 | Cada afirmação do site público corresponde a uma função publicada e a um preço do serviço           | Pendente (V5A)                          |

## 13. Frente S — correções de segurança Daybreak

**Plano de implementação · 14/11/2026 · Execução local autorizada por Boni.**

Objetivo: tratar os 11 achados sem enfraquecer validações, perder valor financeiro,
ampliar permissões ou confundir correção local, integração e publicação.
Esta seção complementa as demais frentes; não muda seu estado nem autoriza sua execução.

**Execução:** implementar uma etapa por vez, com teste que reproduz o problema antes da
correção, revisão do diff e evidências depois. Usar `superpowers:executing-plans` na execução.
Boni permanece o único aprovador humano. Boni autorizou a implementação local em 14/11/2026 (“vamos implementar!”).
Não executar merge, deploy, migração em produção, pagamentos, reembolsos ou encerramento de
achados no Daybreak como consequência automática deste documento.

### S.1 — Base, abordagem e acompanhamento

- Varredura concluída: `wfr_952f4e6a38b25137bac99154f4e4d21c2e12db0c4424f35ab3779d2507c0849d`.
- Saída: `wfo_77a211cfe372c8a678c1a61aa03548b70b0cafd5e33d1229296b8caeba49b37f`.
- Revisão analisada: `cd94c2c57fefb45dc99b6951400aa1eb7a9bfc95`; seis achados altos e cinco médios.
- Evidência original estática: nenhum ataque, pagamento, reembolso ou deploy real foi executado.
- PR #152 integrado em `a00ffa934dbd075cba8b63142e3b61ed675cd4e5`; confirmar código e
  evidência de publicação separadamente. Daybreak ainda registra o achado em andamento.
- PR #153 aberto em rascunho no head `46929e941f9dba013de216e303f0e39bb1a8f60a` na consulta.
  A correção da fixture e testes está local em `fix/pr-153-payment-simulation`, sem push.
  Evidências locais: fase 7 aprovada com Chromium e banco em memória; 42 testes de billing;
  suíte geral com 2.142 aprovados e 18 pulados. Isso não substitui CI com PostgreSQL.
- Existem fixes preparados no Daybreak para reembolso e MCP; ainda precisam de revisão do
  diff e execução de testes. Não tratá-los como correções integradas.

**Abordagem proposta:** aproveitar os fixes existentes somente após revisão e testes;
implementar as demais correções por subsistema. Aplicar todos os fixes juntos dificulta
atribuir regressões; reescrever os já disponíveis perde trabalho aproveitável.

Seguir a regra de uma PR por frente/subsistema, não por teste isolado: S-A autorização
(S1); S-B pagamentos (S2–S3); S-C webhooks (S4); S-D ingestão (S5); S-E streams (S6);
S-F scripts operacionais (S7). A correção da fixture acompanha a PR #153 existente;
separar mudanças financeiras adicionais quando forem independentes do seu objeto.
S0 e S8 são reconciliação e aceite, não PRs adicionais. Não empilhar frentes independentes
sobre a branch da fixture; preservar as alterações locais ao preparar cada base.

| Etapa | Entrega | Estado inicial | Dependência |
| --- | --- | --- | --- |
| S0 | Conferir base, fixes e estado real | Validado localmente; origem/IAM/publicação não atestados | Nenhuma |
| S1 | Autorizações MCP, credenciais e assinaturas | Validado localmente; revisão integrada S8 pendente | S0 |
| S2 | Fechar regressão E2E do checkout e testar liquidação | Validado localmente; verificação conjunta S8 | S0 |
| S3 | Reembolso atômico e recuperação financeira | Validado localmente; verificação conjunta S8 | S0; coordenar contratos com S2 |
| S4 | Saída HTTP segura e worker limitado | Validado localmente; verificação conjunta S8 | S1 para permissões; bloqueios de rede independentes |
| S5 | Ingestão com limites de cardinalidade | Validado localmente; verificação conjunta S8 | S0 |
| S6 | Limites e limpeza de streams SSE | Validado localmente; verificação conjunta S8 | S0 |
| S7 | Segredos fora dos argumentos de processos | Validado localmente; verificação conjunta S8 | S0 |
| S8 | Verificação integrada e decisão de publicação | Validado localmente; CI remota e publicação pendentes | S1–S7 |

Ordem recomendada: S0 → S1 → S2 → S3 → S4 → S5 → S6 → S7 → S8.
Se a consulta autorizada confirmar worker de webhook ativo em produção, antecipar S4.

Em cada etapa registrar no arquivo de execução já vigente
`docs/architecture/2026-11-10-mesa-guiada-execucao.md`, sob o código S correspondente:
SHA/base, achados, arquivos, teste que falhou antes, comandos e resultados depois,
limitações, reversão e decisão de Boni. Atualizar esta tabela com links para as evidências.
Usar estados distintos: **pendente → em execução → validado localmente → CI aprovada →
integrado → publicado → reavaliado**. Uma etapa não salta estados por inferência.

### S0 — Reconciliação e verificação da correção de deploy

**Achado:** `acf_c1e9dd4b071da5e45cb0f9affcc82232`.
**Arquivos:** `ops/gcp/production/deploy-from-main.ps1`,
`ops/gcp/production/build-from-main.ps1`, `ops/gcp/production/deploy-from-main.tests.ps1`;
helpers de validação do build referenciados por esses scripts.

- [x] Consultar novamente `main`, PRs #152/#153, fixes e achados; registrar SHAs e diferenças. (S.6)
- [x] Revisar o PR #152 para rejeição de build de projeto, origem, configuração,
  substituições, status ou imagem divergentes. Não aceitar apenas labels declaradas. (S.6)
- [x] Rodar a suíte PowerShell com gcloud simulado e sem rede: provar que tag preexistente
  não evita build confiável e que ambos os serviços recebem o mesmo digest validado. (S.6)
- [x] Registrar separadamente o que depende de IAM, origem do build e política do registry.
  Conferir configuração real apenas em consulta autorizada; não executar release para testar. (S.6)

**Aceite:** correção integrada rastreada e controles testados, sem declarar publicação
ou proteção completa da cadeia de build sem evidência correspondente.

### S1 — Autorização por ferramenta e administração de integrações

**Achados:** `acf_98e9303e16aac654e9f5413bea5b7ee3` e `acf_8dc52cdc4d4cd4e9f238da491ab218e9`.
**Arquivos:** `apps/api/src/app.ts`, `apps/api/src/auth/fastify-auth.ts`,
`apps/api/src/auth/api-key-service.ts`, `packages/mcp-server/src/mcp-handler.ts`,
`packages/mcp-server/src/external-tool-pack.ts`,
`packages/legal-workflows/src/research-memo/legal-research-memo-execution.ts`.
**Testes:** `packages/mcp-server/src/mcp-server.test.ts`,
`apps/api/src/case-context/case-context-mcp.test.ts`,
`packages/legal-workflows/src/research-memo/legal-research-memo-execution.test.ts`,
`apps/api/src/auth/fastify-auth.test.ts`; criar `apps/api/src/distribution/authorization-routes.test.ts`.

- [ ] Ler o fix MCP salvo e comparar com os caminhos REST, MCP e execução direta atuais.
  **Aberta em 19/11/2026 (S.6):** o getter do fix retornou FORBIDDEN; a correção foi feita a partir do código, sem comparar com o diff salvo.
- [x] Reproduzir acesso sem `matter:write`, grant ausente, caso errado, outro tenant,
  conexão revogada e grant revogado entre duas operações do workflow. (S.6)
- [x] Exigir `research:read` e `matter:write` no memo, grant OAuth exato e vivo; negar
  ferramentas externas sem política antes de leitura, escrita ou reserva financeira. (S.6)
- [x] Separar `credentials:read`, `credentials:write`, `webhooks:read`, `webhooks:write`;
  mutações de credenciais exigem sessão de proprietário. Assinaturas jurídicas exigem
  também autoridade explícita sobre a família de eventos, conforme seus escopos de leitura. (S.6)
- [x] Atualizar emissão de escopos, contratos/OpenAPI e UI; chaves antigas `billing:read`
  não recebem permissões de escrita implicitamente. Documentar a migração de clientes. (S.6)
- [x] Provar negação sem efeito colateral e sucesso dos clientes legitimamente autorizados;
  grant deve continuar válido no momento de cada efeito durável. (S.6)

**Aceite:** matriz de permissões REST/MCP aprovada, isolamento por tenant/caso preservado,
nenhuma ampliação silenciosa. **Reversão:** suspender operação afetada se necessário;
não restabelecer autorização vulnerável por flag de compatibilidade.

### S2 — Checkout, simulação e eventos de pagamento

**Achados:** `acf_79e14ec140232d8193f74aca0a82126a` e `acf_8d315e32768119966210367dbd66781d`.
**Arquivos/testes:** `scripts/e2e-phase-7-server.mjs`, `tests/e2e/phase-7.spec.ts`,
`apps/api/src/billing/billing-operations.ts` e `.test.ts`,
`apps/api/src/billing/mercado-pago-payment-provider.ts` e `.test.ts`,
`apps/api/src/billing/billing-routes.test.ts`.

- [x] Preservar e revisar as alterações locais da fixture: quatro campos persistidos,
  confirmação HTTP, crédito exato, replay e testes de campos ausentes. (S.6)
- [x] Executar fase 7 e testes de billing sobre a base atual, inclusive PostgreSQL isolado. (S.6)
- [x] Testar normalização → liquidação com respostas representativas do contrato real do
  provedor. Confirmar tipos de IDs, moeda e associação order/payment; não inventar campos. (S.6)
- [x] Cobrir aprovação → falha e falha → aprovação, webhook antes da persistência do ID,
  evento com erro transitório e replay, duas aprovações simultâneas e IDs diferentes.
  Usar promessas/barreiras, sem sleeps. Verificar saldo, lote, pagamento, fatura e estado. (S.6)
- [x] Para identidade ainda não persistida, manter crédito bloqueado e evento recuperável;
  uma aprovação posterior a falha exige evidência canônica atual e validação completa.
  Reconciliação nunca pode virar pagamento só por nova entrega do callback. (S.6)
- [x] Corrigir a identidade de deduplicação para derivar de material autenticado; alterações
  em `payload.id` não geram trabalho durável distinto. Considerar status canônico para
  não eliminar uma transição legítima de pendente para pago. (S.6)
- [x] Confirmar unidade e política de retries de `ts` no contrato do Mercado Pago antes de
  fixar janela de idade/futuro. Injetar relógio e testar bordas; não bloquear retries
  legítimos silenciosamente. Deduplicar antes de consultas repetidas quando possível,
  mantendo recuperação de tentativa interrompida. (S.6)
- [x] Confirmar recarga sequencial e webhook antecipado para provedor que a suporte;
  Mercado Pago continua com recarga indisponível, sem ativação artificial. (S.6)

**Aceite:** crédito uma única vez, evidência completa, callbacks recuperáveis e CI aprovada.
As limitações de ordenação são trabalho adicional à fixture e não estão resolvidas pelo
patch local. **Reversão:** interromper novas compras/recargas afetadas e reconciliar;
não reverter para liquidação sem valor, moeda, referência e identidade.

### S3 — Reembolso com reserva prévia e recuperação

**Achado:** `acf_a394707a36b3559d01f0906277102c10`.
**Arquivos:** `apps/api/src/billing/billing-operations.ts`,
`packages/billing-ledger/src/billing-service.ts`, schema e migrações do billing,
repositório persistente para operações de reembolso se necessário.
**Testes:** `apps/api/src/billing/billing-operations.test.ts`,
`packages/billing-ledger/src/billing-service.test.ts`; criar teste PostgreSQL de concorrência
junto dos testes de ledger existentes, usando a infraestrutura de banco isolado do projeto.

- [ ] Ler o fix salvo; conferir se cobre reserva, envio, timeout, retry, recuperação e auditoria.
  **Aberta em 19/11/2026 (S.6):** o getter do fix retornou FORBIDDEN; a correção foi feita a partir do código, sem comparar com o diff salvo.
- [x] Reproduzir consumo/reserva após solicitação, duas aprovações concorrentes,
  sucesso remoto seguido de crash local e timeout com resultado remoto desconhecido. (S.6)
- [x] Recalcular elegibilidade sob lock do tenant/carteira; tornar valor indisponível e
  persistir operação na mesma transação antes de chamar o provedor. Não segurar lock
  durante chamada de rede. Evitar alteração de lançamentos históricos do ledger. (S.6)
- [x] Persistir estados `PREPARED`, `PROVIDER_PENDING`, `PROVIDER_SUCCEEDED`,
  `LEDGER_SETTLED`, `RECONCILIATION_REQUIRED`; `APPROVED` permanece o resultado público
  de sucesso. Reusar chave estável do pedido em todas as tentativas. (S.6)
- [x] Usar intenção persistida/outbox para recuperar envio interrompido; resultado ambíguo
  mantém valor indisponível até consulta/reconciliação. Não liberar saldo por timeout. (S.6)
- [x] Testar migração com pedidos antigos, devolução parcial, saldo consumido e reservas
  pendentes; executar testes concorrentes em PostgreSQL, não apenas em memória. (S.6)

**Aceite:** devolução nunca supera valor retido; repetição não duplica efeitos; operação
interrompida é recuperável e auditável. **Reversão:** parar aprovações; preservar operações
pendentes e valores retidos. Não fazer downgrade de schema que apague recuperação.

### S4 — Webhooks com saída HTTP segura e consumo limitado

**Achados:** `acf_a36f03cb34e267fb4ce2ba5ecde4a29e` e `acf_62caf8efb0d442b18aa2532b29b13cb6`.
**Arquivos:** `apps/api/src/distribution/webhook-service.ts`, `apps/api/src/app.ts`,
`packages/persistence/src/repositories/webhook-repository.ts`.
Criar `apps/api/src/distribution/webhook-http-client.ts` para política de rede e transporte.
**Testes:** os respectivos `.test.ts` e novo `webhook-http-client.test.ts`.

- [x] Reproduzir URL privada literal, DNS privado, IPv6, IPv4 mapeado, redirect para rede
  proibida, mudança de DNS entre validação e conexão, resposta infinita e ticks sobrepostos. (S.6)
- [x] Exigir HTTPS em operação normal; localhost somente no transporte de teste injetado.
  Bloquear endereços privados/reservados, fixar endereço validado na conexão preservando
  hostname/TLS e desabilitar redirects. Não usar apenas validação de string ou DNS inicial. (S.6)
- [x] Remover corpo remoto do histórico; manter status e diagnóstico sem conteúdo.
  Cancelar corpo sem bufferizar quando ele não for necessário. (S.6)
- [x] Serializar ticks e limitar entregas globais/por tenant. Usar lease/admissão persistente
  para limites entre réplicas, com expiração e retomada após crash; limite local não basta. (S.6)
- [ ] Propor limites iniciais de quatro entregas globais e uma por tenant; testar exatamente
  os limites, justiça entre tenants, retries, liberação e expiração. Definir teto da fila
  a partir da capacidade medida antes de habilitar o worker alterado.
  **Aberta em 19/11/2026 (S.6):** os limites de entrega foram propostos e testados, mas o teto da fila (1.000 global e 250 por tenant) é candidato para homologação, não medição de capacidade; o worker alterado não deve ser habilitado antes disso.
- [x] Testar endpoints já cadastrados contra a nova política; os inválidos ficam suspensos,
  com diagnóstico acessível, sem tentativa automática na rede proibida. (S.6)

**Aceite:** nenhum destino proibido recebe conexão e nenhum corpo remoto é devolvido;
concorrência limitada inclusive entre réplicas. **Reversão:** desligar o worker, preservando
fila e diagnóstico; não restaurar transporte sem política.

### S5 — Ingestão limitada antes da expansão

**Achado:** `acf_206b8eb76e35eeae207a2ba031ed2c7b`.
**Arquivos:** `packages/persistence/src/repositories/matter-repository.ts`,
`apps/api/src/app.ts`, contratos de ingestão em `packages/domain/src`.
Criar `packages/persistence/src/repositories/matter-ingestion-limits.test.ts`.

- [ ] Medir fixtures legítimas já existentes e reproduzir texto com muitas linhas curtas
  dentro do limite de bytes; medir contagem sem inserir carga patológica no banco.
  **Aberta em 19/11/2026 (S.6):** o registro não traz a medição das fixtures; o teto está testado (limite exato, limite + 1, 5.000 linhas curtas), mas a medição pedida não consta.
- [x] Propor teto inicial de 1 MiB UTF-8 e 5.000 âncoras por documento; confirmar compatibilidade
  das fixtures antes de adotar. Validar contagem incremental antes de arrays e escrita. (S.6)
- [x] Rejeitar excesso com código estável e resposta de cliente apropriada, sem documento
  parcial. Não rejeitar texto jurídico legítimo apenas por ter linhas curtas. (S.6)
- [x] Limitar lote SQL e resposta; adaptar consumidores/paginação se o contrato atual
  exige todas as âncoras. Preservar offsets, Unicode, CRLF e hashes. (S.6)
- [x] Testar limite exato, limite + 1, bytes multibyte, vazio e falha durante inserção. (S.6)

**Aceite:** custo limitado por bytes e âncoras; rejeição sem escrita parcial.
**Reversão:** manter limite de segurança; corrigir compatibilidade sem ingestão ilimitada.

### S6 — Streams SSE com admissão e limpeza

**Achado:** `acf_ed603822150a91cef56374b3f49f8faf`.
**Arquivos/testes:** `apps/api/src/agentic-workspace/execution-routes.ts` e `.test.ts`,
`apps/api/src/auth/fastify-auth.ts`; componente de admissão persistente caso não exista.

- [x] Reproduzir conexões duplicadas com relógio controlado e contar consultas reais. (S.6)
- [x] Propor limites iniciais: duas conexões por usuário/execução, cinco por usuário,
  vinte por tenant e cem por processo. Para limites de usuário/tenant entre réplicas,
  usar leases persistentes; contador apenas em memória protege somente o processo. (S.6)
- [x] Compartilhar polling para execução/tenant dentro do processo, preservando autenticação
  e revogação por assinante. Nunca compartilhar contexto de autorização entre tenants. (S.6)
- [x] Testar rejeição ao exceder limites e liberação em close, erro, revogação, execução
  terminal e crash/expiração de lease. Retomar eventos sem perda pelo cursor existente. (S.6)

**Aceite:** conexão adicional não multiplica polling local da mesma execução, limites
respeitados e revogação preservada. **Reversão:** restringir admissão; não retirar limites.

### S7 — Segredos fora de argv

**Achado:** `acf_a9e464c2b88577a8d980a8ffe2baef98`.
**Arquivos:** `scripts/phase8/export-global-stj.mjs` e `.test.ts`,
`ops/gcp/phase8/02-provision-gate-a.sh`, `ops/gcp/phase8/README.md`.

- [ ] Usar senhas sintéticas nos testes e demonstrar sua presença no argv atual, sem
  imprimir nem ler credenciais reais.
  **Aberta em 19/11/2026 (S.6):** os testes usam credenciais sintéticas, mas não há registro da demonstração da senha no argv antes da correção.
- [x] Remover senha das URLs de `pg_dump`/`pg_restore`; usar `PGPASSFILE` temporário em
  diretório privado, permissão restrita e escape correto de dois-pontos e barra invertida. (S.6)
- [x] Garantir limpeza em sucesso, erro e interrupção; redigir logs e mensagens de erro.
  Testar permissões nos sistemas operacionais efetivamente suportados. (S.6)
- [x] Desabilitar provisionador histórico com orientação ao substituto seguro ou migrar
  sua chamada para mecanismo sem senha em argv; preservar comandos de consulta seguros. (S.6)

**Aceite:** nenhum argumento ou erro contém senha; arquivos temporários não ficam legíveis
por terceiros. **Reversão:** suspender script, sem voltar à URL com senha.

### S8 — Verificação integrada e entrega para decisão de Boni

- [ ] Executar testes focados por etapa e `pnpm test`, `pnpm lint`, `pnpm typecheck`,
  `pnpm format:check`; registrar falhas preexistentes nominalmente, sem formatar o
  repositório inteiro por conveniência. Executar `git diff --check`.
- [ ] Executar E2E fase 7 e jornadas MCP/autorização relevantes; repetir concorrência,
  leases e migrações em PostgreSQL isolado. Memória não substitui esses testes.
- [ ] Para cada PR, apresentar problema, mudança, testes, compatibilidade, riscos
  residuais e reversão; conferir head atual e CI antes de recomendar integração.
- [ ] Entregar painel com os 11 IDs e estados: código corrigido, validado, integrado,
  publicado e reavaliado. Atualizar Daybreak somente com autorização e evidência.
- [ ] Preparar proposta de homologação/publicação em etapa separada, incluindo backup,
  migrações, configuração e sinais de parada. Não publicar por causa do aceite local.

**Critérios transversais de revisão:** falha entre efeito remoto/local (S2/S3), revogação
entre autorização/uso (S1/S6), DNS/redirect após validação (S4), execução em várias réplicas
(S4/S6), bytes multibyte e cardinalidade no limite (S5/S7). Todos têm testes nas etapas.
Não desligar controles de segurança por flag para preservar comportamento vulnerável.

**Ponto de acompanhamento por Boni:** ao fim de cada etapa, mostrar em linguagem simples
qual risco foi reduzido, o que foi testado, o que falta e se algo mudou para clientes.
Nenhuma aprovação de terceiro é exigida. Commit, push, integração, migração e publicação
continuam sujeitos ao escopo de autorização que Boni conceder.


### S.2 — Resultado local para acompanhamento — 14/11/2026

As implementações S1–S7 estão em branches locais por subsistema. O conjunto foi montado
para teste em `review/daybreak-security`, sem merge de PR. Verificação conjunta: 2.256 testes
aprovados/27 pulados; PostgreSQL dedicado 20 + um teste financeiro combinado; fase 7 com
PostgreSQL aprovada; build, lint, typecheck e formatação de código aprovados. A formatação
global permanece com 393 avisos legados. Detalhes, decisões, commits e riscos residuais estão
na [Frente S do registro vigente](architecture/2026-11-10-mesa-guiada-execucao.md#frente-s--execução-daybreak--14112026-americafortaleza).

Nenhuma correção foi publicada, nenhum achado foi fechado no Daybreak e não houve nova CI
remota. Antes de publicação: revisar as frentes, planejar/aprovar migrações e homologação,
validar capacidade operacional, recuperação financeira e controles de infraestrutura.


### S.3 — Autorização e envio remoto — 14/11/2026

Boni autorizou expressamente “commit, push e deploy” após o aceite local. Essa decisão
amplia a autorização anterior para publicação, mantendo backup, migrations e verificações
do runbook como pré-condições técnicas. Não autoriza compras/reembolsos reais nem o
encerramento de achados no Daybreak.

As frentes foram enviadas separadamente: pagamentos/reembolsos no PR #153 (atualizado e
retirado de rascunho); autorização #154; webhooks #155; ingestão #156; streams #157;
scripts #158. As seis CIs remotas iniciaram. O conector criou commits com as mesmas
árvores de conteúdo, pois o token do Git/gh local é inválido; os SHAs remotos diferem
dos commits locais. Nenhum force-push foi usado.

Deploy ainda não executado: o ambiente não dispõe de gcloud nem de credenciais Google
Cloud. Sem esse acesso não é possível comprovar backup, executar as migrations
`billing-ledger-0011-refund-recovery`, `persistence-0042` e `persistence-0043`, preparar
revisões sem tráfego e promover o digest pelo procedimento oficial. Não houve mudança
em produção. Acompanhar CI e resolver falhas antes de integração.


### S.4 — Integração em `main` — 15/11/2026

Todos os PRs da frente foram integrados: #153 (pagamentos e reembolsos), #154 (autorização),
#155 (webhooks), #156 (ingestão), #157 (SSE), #158 (segredos fora de argv) e os de
acompanhamento da revisão #159, #160, #161, #162, #164 e #165. O #152 (proveniência da tag
de deploy) entrou em 14/11. O #163 (memo de pesquisa por apps OAuth, só dentro do MCP) também
está em `main`, mas não pertence à Frente S. `main` está em `bbda500`.

Continua valendo o S.3: nada foi publicado, as migrations `persistence-0042`, `persistence-0043`
e `billing-ledger-0011-refund-recovery` não foram aplicadas e o deploy exige acesso Google
Cloud autenticado. A CI pós-merge de `bbda500` não foi conferida neste registro. S8 (verificação
integrada e decisão de Boni) segue aberta até a publicação.

### S.5 — Publicação e correção do registro — 16/11/2026

O S.4 acima, que diz “nada foi publicado”, descreve o estado de 15/11 e ficou superado. Em 16/11/2026 (UTC) Boni publicou
o Daybreak: backup sob demanda, migrations `persistence-0042`, `persistence-0043` e `billing-ledger-0011-refund-recovery`
(journal 54 → 57, sem dado afetado), `af13b1c` e depois `6fe4f75` com 100% do tráfego. Evidência e horários em
[PENDENCIAS.md](../PENDENCIAS.md) e em `docs/operations/daybreak/2026-11-16-execucao-migrations-e-publicacao.md`.

As caixas `[ ]` de S0 a S7 acima não foram marcadas quando o trabalho foi feito e **não** são evidência de pendência nem de
conclusão: cada uma precisa ser conferida contra o registro da Frente S antes de ser marcada. S8 (verificação integrada e
decisão de Boni) segue aberta; compras e reembolsos reais e o encerramento dos achados no Daybreak continuam fora da autorização.

### S.6 — Conferência das caixas de S0 a S7 — 19/11/2026

As caixas de S0 a S7 não foram marcadas quando o trabalho foi feito (ver S.5). Esta conferência casou cada uma com o
[registro da Frente S](architecture/2026-11-10-mesa-guiada-execucao.md#frente-s--execução-daybreak--14112026-americafortaleza)
e, nos pontos ambíguos, com o código e os testes de `main` (`6bd76e1` em diante): teste de tag divergente em
`deploy-from-main.tests.ps1`, suspensão de endpoint com `WEBHOOK_URL_BLOCKED`, `matter-ingestion-limits.test.ts`,
repositório de leases de SSE com teste em PostgreSQL, `PGPASSFILE` e o provisionador desabilitado, e os testes do provedor
Mercado Pago com variantes de moeda. **Resultado: 38 marcadas e 5 abertas (43 caixas)**, cada aberta com o motivo na própria caixa.

**Limites desta conferência.** Foi leitura de registros e amostragem de código e testes; não reexecutei as suítes da Frente S.
Marcar uma caixa diz que há evidência registrada do passo, não que o conjunto esteja correto em produção. Duas caixas
(S1 e S3, “ler o fix salvo”) não podem ser cumpridas como escritas: o getter do fix foi negado, e a correção partiu do
código. As outras três são medições ou demonstrações que o registro não traz (teto da fila de webhooks, fixtures de
ingestão e senha no argv antes da correção). S8 (decisão de Boni) segue aberta, assim como compras e reembolsos reais e o
encerramento dos achados no Daybreak, que continuam fora da autorização.
