# Auditoria arquitetural comercial e proposta para autos extensos (16/12/2026)

> Estudo local produzido em 16/12/2026 sobre 80de4a5 (#243) e comparativo com a #244 (da4e64),
> preservado em documento separado durante o saneamento do repositório em 29/12/2026.
> Proposta ainda pendente de decisão de Boni; não autoriza implementação, migração ou publicação.

## Auditoria arquitetural · ForgeLex comercial

**16/12/2026 · Diagnóstico e proposta de correção para decisão de Boni.** O recorte integra o plano único e complementa as etapas 20–24. A aprovação do plano anterior não abrange esta proposta. Nenhuma alteração de código, infraestrutura, política de cobrança ou retenção é aprovada por este documento.

### 1. Parecer executivo

**Recomendação de produto.** Manter o fluxo atual para trabalhos delimitados e adiar a oferta de análise integral de processos de milhares de páginas. O primeiro investimento deve ser impedir a entrada de pedidos inviáveis, permitir a recuperação de falhas e reduzir o custo de leitura do banco. A evolução documental pode então ser introduzida ao lado do fluxo atual.

**Causa estrutural.** A unidade que o usuário entrega é um processo. A unidade que o agente recebe hoje é um conjunto de textos completos. A aplicação consegue guardar documentos maiores do que consegue usar, precisa carregar material repetidamente e pode descobrir a incompatibilidade após a reserva. Trocar o modelo de IA ou aumentar o número de páginas isoladamente deixaria essas três condições intactas.

**Decisões de engenharia recomendadas.**

1. Manter o monorepositório e os módulos existentes. Separar a execução em segundo plano da API quando a fila puder ser medida e drenada com segurança. Não há justificativa demonstrada para reescrever todo o sistema, adotar Kubernetes ou comprar um banco vetorial agora.
2. Tratar volume importado, trecho selecionado, trabalho do agente e cobrança como objetos distintos, ligados por versão. O processo deve ser preparado uma vez e reutilizado em vários trabalhos autorizados.
3. Permitir consultas parciais com indicação da cobertura. Para afirmar que um evento não ocorreu ou que todos os documentos foram examinados, exigir verificação de toda a abrangência pertinente.
4. Manter a #244 separada desta decisão. Ela melhora a experiência, mas os ensaios ainda reproduzem nela dois bloqueios importantes, a reserva prematura e a perda de visibilidade na lista de conversas.

| Ordem | Achado decisivo | Evidência | Efeito comercial |
| --- | --- | --- | --- |
| 1 | Reserva anterior à validação do conjunto | 60.000 caracteres na entrada mais 74.000 em documento. Reserva simulada ativa, falha, zero despachos, R$ 11,50 liberados. | Erro após confirmação e estado de conferência sem dívida de provedor no ensaio. |
| 2 | Leitura repetida e bloqueios | 460 instruções registradas por carga de 50 documentos pequenos no PostgreSQL local. | O número de arquivos pode dominar a latência mesmo quando o texto cabe. |
| 3 | Conversas fora da janela inicial | A conversa mais antiga de 60 estava no caso e ausente da lista geral de 50. | Usuário pode interpretar ausência como perda de trabalho. |
| 4 | Capacidade do agente acoplada ao servidor web | Um trabalho principal de cada vez no laço por processo. Produção configurada com até duas instâncias da revisão. | Um lote longo pode atrasar pedidos curtos e a revisão editorial. |
| 5 | Erro real invisível para a métrica HTTP | Nove chamadas liquidadas com HTTP 200, seguidas de falha por limite de turnos. | Pode haver despesa com inferência sem entrega utilizável ou cobrança ao cliente. |
| 6 | Continuidade ainda sem demonstração para a escala pretendida | Banco zonal compartilhado, backups observados, sem ensaio de restauração nesta auditoria. | Não prometer disponibilidade ou recuperação em prazo que ainda não foi medido. |

**Leitura das prioridades.** P0 bloqueia a ampliação comercial indicada, sem implicar parada do serviço atual. P1 deve ser resolvido antes do piloto de grande volume ou da expansão com múltiplos clientes, conforme a condição. P2 depende de ganho medido. As metas e os prazos adiante são propostas.

### 2. Escopo, versões e força da evidência

| Camada | O que foi conferido | Limite da conclusão |
| --- | --- | --- |
| Produção | Cloud Run, Cloud SQL, build, agendamentos, políticas de alerta e logs técnicos agregados. Revisão `80de4a5-bbe28305` com 100% na API e no encerramento. | Janela curta. Sem consultas a peças, prompts, documentos de clientes ou conteúdo de banco em produção. |
| Código | [Principal #243](https://github.com/junior-aguiar-eng/ForgeLex/tree/80de4a5bac28de157fa6b3eb640f4f013907f0d2), [CI principal](https://github.com/junior-aguiar-eng/ForgeLex/actions/runs/49928024742) e [#244](https://github.com/junior-aguiar-eng/ForgeLex/pull/244) em `ada4e64`, aberta, com [sete checks verdes](https://github.com/junior-aguiar-eng/ForgeLex/actions/runs/49939907656). | Inspeção dos caminhos críticos, contratos e integrações. Sem certificação jurídica, de segurança ou de qualidade de todas as respostas. |
| Testes do produto | 268 testes de 22 arquivos selecionados da principal passaram em série. Incluem fronteiras, anexos, OCR, fontes, cobrança, execução, retenção e recuperação. | Não são a suíte inteira nem um teste de produção. Os 12 cenários da Mesa da #244 pertencem à validação anterior. |
| Experimentos novos | Mesmos cenários de repositório, histórico, fila e execução comercial em SQLite descartável nas duas versões. Principal também em PostgreSQL 16.15 descartável, 2 CPUs e 1 GiB no Docker, dados em memória temporária. | Usuário e saldo sintéticos. Autorização simulada. As sondas chamam os componentes internos e não incluem latência do navegador ou autenticação externa. |
| Alternativa técnica | 1.800 consultas medidas em protótipo PostgreSQL separado do produto. Ensaios anteriores com PDFs de até 10.000 páginas e dois motores de OCR aproveitados no estudo D0–D5. | O índice é uma prova de conceito local. Não está implantado e não valida relevância jurídica. |

Uma primeira tentativa de disparar oito aquisições simultâneas na mesma conexão SQLite encontrou `TRANSACTION_ACTIVE`. O agendador real tem uma trava antes da aquisição. A sonda foi ajustada para medir o worker já ocupado, respeitando esse detalhe. O erro da primeira montagem não foi classificado como falha de produção.

### 3. Funcionamento atual e pontos de acoplamento

**Fluxo observado.** Mesa → preparação local de anexos → API Fastify → conversa e revisão do contexto → admissão e reserva → trabalho persistido → executor no processo da API → agentes, ferramentas e provedor → validação, entrega e eventual versão de peça → recibo. A interface recebe eventos e relê o estado. Pesquisa, MCP, operações de conta e pagamentos têm fluxos próprios, compartilhando parte da infraestrutura.

| Componente | Comportamento verificado | Preservar ou corrigir |
| --- | --- | --- |
| Aplicação | 17 pacotes e aplicações de workspace. A API compõe autenticação, Mesa, pesquisa, MCP, cobrança, operações e tarefas em segundo plano. A interface e a API são empacotadas na mesma imagem. | Preservar contratos e composição modular. Um ajuste visual provoca nova revisão do executor. Separar ciclos de vida antes de ampliar o processamento assíncrono. |
| Persistência | PostgreSQL 16 em produção e SQLite em testes. Há snapshots de leitura consistente, controle de versão, exclusão com diário e transações por titular. | Manter garantias. Separar leitura de metadados da leitura de conteúdo pesado, com operações em lote. |
| Agentes | Grafo adaptativo, seleção de fichas, contratos tipados, etapas persistidas, entregas com referências e verificações. | Distinguir limite de rodada, limite de oportunidade de ferramenta, falha de referência, falta de material e falha de infraestrutura. |
| Pesquisa e fontes | A pesquisa comercial está configurada para o STJ e usa o índice persistido. A configuração padrão inspecionada não injeta provedor normativo. A presença de ferramentas de pesquisa ou fichas não prova que a legislação foi consultada. | Exibir alcance e data do acervo em uso, separar precedente conferido de proposição normativa sem fonte. |
| MCP e análise | A conexão MCP possui escopos e concessões. O módulo `analise-juridica` tem fronteira própria. | Não fazer o índice privado de autos virar corpus público, nem expor materiais a outras ferramentas por consequência da importação. Preservar os testes de independência. |
| Financeiro | Há reserva, chamada autorizada, liquidação, incerteza, recibo e regras de liberação. Há fluxos próprios de recarga, compra, webhook e encerramento. | Reutilizar o ledger. Manter pagamento, uso e processamento como trilhas correlacionadas, sem misturar reprocessamento com nova venda. |

**Fragilidade de escopo.** “Adicionar anexo”, “guardar documento”, “salvar peça”, “enviar pedido” e “recuperar versão” têm efeitos diferentes. A interface deve informar o destino antes da ação e confirmá-lo depois. O histórico de IA pode orientar a próxima etapa, mas não é prova documental.

### 4. Falha comercial, execução e custo

#### 4.1 O episódio do recurso

Janela de produção de 16/12, 20h25min16s–22h05min14s de Fortaleza. A consulta técnica retornou 45 eventos do filtro, sem 5xx, com duas execuções contendo chamadas e uma falha de agente. As contagens não constituem taxa representativa do negócio. Não foi necessário abrir o processo do cliente.

| Grupo de logs | Janela das chamadas | Chamadas HTTP 200 e liquidadas | Tokens de entrada / saída | Custo pela política v3 |
| --- | ---: | ---: | ---: | ---: |
| Sem falha de turno observada | 24,6 s | 2 | 22.036 / 1.126 | US$ 0,055332 |
| Encerrado por `TURN_LIMIT_EXCEEDED` | 74,6 s | 9 | 126.924 / 3.341 | US$ 0,287258 |

A segunda linha corresponde ao incidente investigado pelo horário. O recibo do print mostra reserva de R$ 11,50, cobrança de R$ 0 e liberação de R$ 11,50. São grandezas distintas. Os preços internos de US$ 2 por milhão de tokens de entrada e US$ 10 por milhão de saída, com zero entrada em cache nesses eventos, reproduzem US$ 0,287258 de consumo estimado. Não é uma fatura do provedor nem um débito ao usuário. Os tokens são somados entre chamadas, sem equivalência direta com caracteres ou páginas. O primeiro grupo não foi atribuído ao mesmo processo por inferência.

**Causa confirmada e lacuna.** O limite foi atingido em uma etapa. Os registros não permitem afirmar qual ferramenta se repetiu, qual documento motivou a falha nem se o material era longo demais. Seis turnos por etapa não equivalem a seis chamadas por trabalho. Um trabalho pode envolver diversos papéis. O worker registra o erro, mas na #243 uma etapa ainda aberta pode projetar apenas `RECONCILIATION_REQUIRED`. A Mesa então acrescenta indisponibilidade genérica e deixa de apresentar a área do próximo pedido.

A #244 propaga um motivo público para novos eventos. Quando há cinco resultados de ferramentas na entrada e a ferramenta de entrega está disponível, orienta a última rodada para `task.submit`. Esse é um mecanismo condicionado à forma da solicitação, não uma garantia de êxito. Validar submissão recusada, ausência de fontes, limites de tempo e resposta incompleta. Nunca transformar o esgotamento do limite em permissão para inventar fundamento ou aceitar uma entrega inválida.

#### 4.2 Duas trilhas que precisam ser conciliadas

O diário de execução acompanha a etapa. O diário comercial acompanha cada despacho ao provedor. Um identificador de chamada de etapa não demonstra que houve HTTP nem consumo. O método `beginStep` marca a etapa antes de executar o trabalho. `failLease` usa o estado dessa etapa para exigir conferência. O ledger segue evidências próprias. A continuação por checkpoint é recusada quando há etapa pendente ou em conferência.

**Sonda nova.** Entrada de 60.000 caracteres ASCII e documento versionado de 74.000 caracteres, ambos individualmente aceitáveis. O caminho real de admissão comercial, worker, driver e repositório, com rede bloqueada, produziu a mesma sequência nas três execuções de teste.

| Momento | Resultado observado |
| --- | --- |
| Admissão | Contexto escrito aceito. Recibo ativo e reserva de 1.150 centavos sintéticos. |
| Montagem | A soma das fontes excedeu o teto serializado. `TASK_CONTEXT_LIMIT` antes do despacho. |
| Conclusão | Execução falhou. Job em `RECONCILIATION`. Zero chamadas ao transporte, zero custo incerto e zero cobrança. Reserva integralmente liberada. |

**P0.** Verificar a seleção completa antes da reserva e repetir a verificação imediatamente antes do despacho. Separar falha comprovadamente anterior ao envio, etapa com efeito local parcial, resposta recebida e liquidada, consumo incerto e entrega confirmada. Ausência de linha em log, isoladamente, não prova ausência de consumo. Exigir prova transacional, ausência de despacho e de efeito local pendente antes de permitir retomada segura. Em dúvida, manter conferência sem repetição automática. Não reclassificar registros antigos em lote.

#### 4.3 Economia por trabalho

- A v3 reserva até R$ 11,50, limita o dia a R$ 20 e o mês a R$ 100, com uma reserva ativa por conta. O custo de inferência é limitado a US$ 0,60 e 24 chamadas. O worker comercial tem 300 s e o transporte prevê até 90 s por chamada. Esses relógios são distintos. O de inferência parte da primeira autorização. O tempo de fila também deve ser medido separadamente.
- A regra diária considera o consumo medido de trabalhos sem cobrança. Se o acumulado computável do dia superar R$ 8,50, uma nova reserva integral de R$ 11,50 já excede R$ 20. Isso pode explicar recusas mesmo com saldo disponível. Exibir saldo, reserva em curso e limite operacional remanescente como informações distintas.
- Para uma chamada com 128.000 bytes, o cálculo conservador usa 136.192 tokens de entrada como limite, incluindo a folga de 8.192. Com 4.096 tokens de saída do redator, o limite de custo dessa chamada chega a US$ 0,313344. Se já houver US$ 0,29 computados, a autorização pode falhar mesmo que o texto caiba. Esse é um teto conservador, não uma medição de tokens.
- `hasUsableResult` aceita uma entrega de redação com seções. As demais validações do fluxo continuam aplicáveis, mas a existência estrutural da minuta não equivale à sua suficiência jurídica. Medir entregas completas, custo de tentativas sem entrega, revisões, aceitação e margem por cenário. Não alterar tarifa, reembolso ou regra de cobrança sem decisão própria.
- A consulta de admissibilidade percorre histórico de registros e chamadas da conta sob coordenação financeira. Medir com contas sintéticas de 100, 1.000 e 10.000 trabalhos. Só substituir varreduras por saldos de período e buscas indexadas após provar equivalência de idempotência, virada do dia, reconciliação tardia, vencimento de créditos e concorrência.

### 5. Documentos, contexto e histórico

#### 5.1 Limites incompatíveis

| Ponto de passagem | Regra observada | Efeito e decisão |
| --- | --- | --- |
| Entrada local | PDF até 15 MiB, 300 páginas, 500.000 bytes extraídos e 30 s. OCR em português desligado em produção, teto atual de 20 páginas quando ativo. | O recorte da #244 ocorre depois da leitura. Para abrir um PDF maior, escolher intervalo antes de materializar o texto. |
| Anexos | 5 arquivos, 480.000 caracteres extraídos no conjunto, instrução da Mesa com até 15.000 caracteres. | Ler não garante admissão. A #244 evita corte silencioso na caixa e verifica o contexto escrito. |
| Documento salvo | 1 MiB e 5.000 linhas não vazias convertidas em âncoras. | A sonda guardou exatamente 1 MiB e rejeitou 1 MiB + 1. Guardou 5.000 linhas e rejeitou 5.001. Nem todo documento guardado cabe como fonte. |
| Fonte | 100.000 caracteres por fonte. Até 100 fontes no pacote, incluindo pedido, entregas anteriores e dados auxiliares. | Com o pedido presente, 99 documentos de 200 caracteres resultaram em 100 fontes. Com 100 documentos, a montagem falhou. A quantidade disponível varia com o material adicional. |
| Pacote | Soma das fontes serializadas até 128.000 bytes. Limite de 192.000 bytes em partes do fluxo jurídico. Requisição final ao provedor até 128.000 bytes. | Dois documentos de 65 mil caracteres já falharam antes da IA. Não orçar apenas pela soma de caracteres visíveis. Incluir metadados, escape JSON e ferramentas. |
| Redação | Até 30 seções, 16 mil caracteres por seção no contrato, teto de saída de 4.096 tokens na chamada do redator e 2.048 nos demais papéis comerciais. | Um contrato que aceita muito texto não garante geração extensa em uma única chamada. Criar plano de seções e validação cruzada antes de vender peças longas. |

A evidência de 100 documentos, 100.001 caracteres em uma fonte, duas fontes de 65.000, 1 MiB e excesso de âncoras se repetiu na principal e na #244 em SQLite e na principal em PostgreSQL. Em contraste, o texto de entrada isolado acima de 100.000 caracteres ou com 60.000 letras acentuadas e 120.000 bytes foi recusado antes da reserva. Essa proteção precisa abranger o pacote completo.

**P0.** Não elevar isoladamente nenhum desses números. Introduzir um orçamento por solicitação e por etapa com prévia de cobertura. O pedido só segue se couber, puder ser dividido com autorização ou for reduzido explicitamente. Não transferir blocos de outra versão para substituir material faltante.

#### 5.2 Uma carga de contexto pode exigir centenas de instruções

A sonda chamou `NativeCaseTaskRepository.load` com uma versão por documento, texto de 200 caracteres por item, mesma conversa e autorização sintética. Contagem pelo logger do Drizzle, inclusive instruções de coordenação observadas. Mediana de três cargas isoladas por tamanho. Atualizações de travamento não significam alteração do conteúdo jurídico.

| Documentos | Bytes do pacote | PostgreSQL, instruções | Das quais SELECT / UPDATE | Mediana PostgreSQL | SQLite principal / #244 |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | 790 | 19 | 14 / 4 | 91,88 ms | 8,92 / 7,64 ms |
| 10 | 5.137 | 100 | 86 / 13 | 346,01 ms | 37,74 / 37,61 ms |
| 50 | 24.457 | 460 | 406 / 53 | 1.553,75 ms | 170,97 / 161,39 ms |
| 99 | 48.124 | 901 | 798 / 102 | 3.207,99 ms | 296,07 / 312,20 ms |

O repositório verifica a versão, lê versões, âncoras e seleção e volta a comprovar autorização. A camada comercial chama a validação antes da autorização da chamada e novamente antes do despacho. Há novas verificações em torno das ferramentas. A segurança de escopo é necessária. A repetição de leituras completas é que deve ser eliminada.

**P0 para escala.** Capturar uma seleção imutável de identificadores, versões, revisões de ciclo de vida e hashes. Carregar os blocos autorizados em conjunto uma vez por seleção. Antes de cada chamada, revalidar a seleção com consulta curta e consistente, incluindo mudanças de autorização, cancelamento e versão. Invalidar imediatamente quando necessário. Manter a ordem de travas e provar com testes concorrentes que uma alteração durante o preparo impede o despacho.

| Concorrência sobre o mesmo trabalho com 50 documentos | Cargas | Mediana | Máximo observado | Cargas/s |
| --- | ---: | ---: | ---: | ---: |
| 1 | 3 | 1,61 s | 1,81 s | 0,60 |
| 5 | 15 | 4,79 s | 8,20 s | 0,62 |
| 10 | 30 | 9,26 s | 15,74 s | 0,64 |

A carga dirigida ao mesmo trabalho exercita contenção. Não representa dez clientes independentes. O resultado não autoriza prever a latência do Cloud SQL. Confirma que elevar concorrência por si só não resolveu o caso ensaiado.

#### 5.3 Recuperação de conversas, salvamento e memória

**P0 de confiança.** A rota de conversas parte das últimas 50 por criação e depois classifica pela execução mais recente dentro desse recorte. A Mesa filtra essa lista global pelo caso. Com 60 conversas sintéticas, a única do caso antigo desapareceu da lista global e continuou na consulta específica do caso. Foram registradas 51 leituras na consulta de Recentes. Isso demonstra perda de visibilidade, não exclusão. Também não prova que seja a única causa do desaparecimento relatado.

A leitura integral de uma conversa carrega todas as revisões de contexto e todas as mensagens. Com 100 contextos, dos quais 99 continham 80.000 caracteres, e 101 mensagens, o objeto interno serializado atingiu 8.738.900 bytes, com mediana de 150,93 ms no PostgreSQL local. A resposta HTTP projeta o contexto selecionado e as mensagens. Os 8,74 MB medidos são internos. O histórico de entregas pode trazer até 1.000 execuções anteriores e a interface usa leituras paralelas quando a lista muda.

**Correção.** Consultar conversas por caso e titular desde a origem, aplicando visibilidade e política antes da paginação. Usar cursor estável por atividade e ID, manter o item aberto acessível e paginar mensagens para trás. Trazer o contexto atual e resumos de entregas. Buscar o corpo anterior sob demanda com concorrência limitada. Reaproveitar os snapshots somente leitura já existentes.

**P1.** O histórico automático do caso considera até 20 conversas, recorta texto de peça inicialmente a 12 mil caracteres e reduz o conjunto para caber em 60 mil. A leitura pode prosseguir sem histórico se ocorrer erro. A estrutura do caso percorre até 20 lotes de 50 e usa até 60 análises. Uma entrega anterior também pode virar excerto de 16 mil caracteres. Esses recortes de memória não podem ser interpretados como exame integral das provas.

| Ação da pessoa | Destino efetivo ou situação | Correção para a Mesa |
| --- | --- | --- |
| Anexar | Original fica local. O texto enviado acompanha a conversa. | Mostrar alcance, páginas e lacunas. Deixar claro como guardar no caso. |
| Guardar texto | Cria documento e versão no caso. | Confirmar caso, nome, versão e estado de indexação. |
| Editar peça | Pode existir somente na aba. Salvar gera versão. Enviar edição vinculada ao agente pode salvar antes do processamento. | Mostrar “edição local”, “salvando” e “vN salva” apenas com confirmação correspondente. Separar erro do agente de erro de gravação. |
| Recuperar versão | O carregamento de uma versão anterior não deve apagar a vigente. | Preservar a nova versão, o conflito de edição e o recibo idempotente de salvamento já existentes. |
| Reabrir | Texto enviado e peça salva seguem regras próprias. O original local e rascunhos não enviados não são garantidos após fechar a aba. | Manter seleção e leitura após falha. Avisar antes de perder dados locais. Não persistir conteúdo sigiloso adicional sem decisão de retenção. |

A #244 amplia o espaço sem peça, melhora a rolagem, informa o destino dos materiais e permite novo pedido após falha. Isso não garante restauração de um rascunho após fechamento abrupto nem a continuação do trabalho interrompido. As conversas comerciais v1 continuam fora do leitor v2/v3. Tratar eventual compatibilidade v1 como leitura histórica testada, sem habilitar gastos na política antiga.

### 6. Capacidade, banco e continuidade

**Produção observada.** Região `southamerica-east1`. A API usa 1 vCPU e 512 MiB, concorrência HTTP 20, timeout HTTP de 360 s, CPU sem limitação ao período da requisição, mínimo de uma instância no serviço, máximo de três no serviço e de duas na revisão. Com 100% do tráfego nesta revisão, o limite nominal é o menor dos dois. O serviço de encerramento usa outra revisão, com o processamento comercial principal desligado. Nenhum Job de OCR apareceu na lista regional. A consulta encontrou agendamentos de encerramento, inspeção de retenção e ingestão STJ.

O [Cloud Run](https://docs.cloud.google.com/run/docs/configuring/max-instances) admite excedentes temporários. A [escala automática](https://docs.cloud.google.com/run/docs/about-instance-autoscaling) observa CPU e concorrência HTTP. Ela não acompanha diretamente a idade da fila de trabalhos no PostgreSQL. Chamadas de IA podem ocupar o executor esperando rede sem elevar proporcionalmente a CPU.

**P0 de capacidade.** O laço de agendamento impede sobreposição por processo. Executa o worker principal e depois o editorial, com consulta periódica de 1 segundo. O lease padrão dura 60 s, com renovação periódica. O controle da admissão pendente de 120 s se aplica ao trabalho que aguarda autorização, não é um prazo geral de atendimento da fila. Na sonda com oito contas sintéticas, sete tentativas de rodar o worker durante uma execução ativa não adquiriram outro trabalho. Os oito foram processados em sequência após a drenagem. Não houve descarte.

**Teto ilustrativo, não SLA.** Para duas instâncias efetivamente disponíveis, sem tempo editorial, o teto ideal para trabalhos de 90 s é 80 por hora. Dez trabalhos simultâneos de contas diferentes terminariam em cinco ondas, no mínimo 7 min 30 s até o último. Com uma instância, o mínimo é 15 min. Com duas e duração de 300 s, o teto ideal cai a 24 por hora. Considerar espera, variação, limpeza, concorrência, cota por conta e custo do provedor antes de vender capacidade. O limite HTTP de 20 não equivale a 20 agentes.

**P1 de banco.** O Cloud SQL observado é PostgreSQL 16, `db-f1-micro`, zonal, com 49 GiB provisionados e crescimento automático. O nome e o rótulo históricos de homologação não alteram o uso produtivo. O cliente PostgreSQL é configurado com pool de até 10 conexões por criação de banco. Medir todas as réplicas, outros serviços e Jobs antes de aumentar o pool. Capacidade provisionada não é espaço livre. Não houve leitura de dados do cliente para estimar utilização.

**Recuperação.** Foram observadas sete cópias de retenção configuradas e backups bem-sucedidos, inclusive um sob demanda terminado em 16/12 às 17h07 UTC. A consulta não confirmou PITR ativo. A [documentação de disponibilidade](https://docs.cloud.google.com/sql/docs/postgres/high-availability) prevê intervenção manual na indisponibilidade de zona para instâncias isoladas. A configuração zonal está excluída da [cobertura do SLA de Cloud SQL](https://cloud.google.com/sql/sla). Antes de prometer continuidade, confirmar [PITR](https://docs.cloud.google.com/sql/docs/postgres/backup-recovery/pitr), restaurar em ambiente isolado, reaplicar diários de exclusão e validar recibos antes de liberar leituras.

**Primeiro desenho operacional.** Preservar o banco transacional e os Jobs duráveis. Separar o consumo da fila em um processo com escala própria e bandeira de ativação. Separar importação, operações jurídicas e edição por tipo, com cotas por titular e prioridade a pedidos curtos. Limitar paralelismo pelo menor orçamento entre banco, CPU, memória, provedor e custo. Não criar uma instância por página. Medir carga primeiro. Uma fila gerenciada externa só se justifica se as metas não forem alcançadas com os mecanismos atuais.

### 7. Prova de conceito de busca em 10 mil páginas

Em PostgreSQL 16 local, criei tabelas descartáveis com uma linha por página, índice GIN em português e filtros de titular, caso e versão. Acrescentei três controles fora da seleção e marquei sentença e decisão retificadora nas duas últimas páginas. Para cada tamanho foram medidos termos raros, termos comuns e ausência de resultado, em séries de 100 buscas com concorrência 1 e 10. Cada consulta devolvia no máximo 20 páginas. A montagem inclui geração SQL do conteúdo, tabela, índice e estatísticas, sem PDF, OCR ou rede de produção.

| Páginas | Preparação local | Tabela e índices | Termo raro, p95 | Termos comuns, p95 | Termo ausente, p95 |
| --- | ---: | ---: | ---: | ---: | ---: |
| 1.000 | 0,83 s | 4,87 MB | 81,71 ms | 204,21 ms | 6,26 ms |
| 3.000 | 2,20 s | 14,56 MB | 66,59 ms | 485,07 ms | 5,38 ms |
| 10.000 | 8,07 s | 48,11 MB | 63,51 ms | 1.722,33 ms | 7,19 ms |

Tempos p95 da tabela com dez consultas paralelas. Em 10 mil páginas, os termos raros devolveram as duas páginas esperadas em 4.473 bytes. Para termos presentes em todas as páginas, a ordenação precisa avaliar muitos candidatos, apesar de devolver apenas 20. Uma busca individual por termos comuns chegou a 3,63 s. Em 3 mil páginas também houve variação elevada. Não inferir uma curva determinística dos três tamanhos.

**Conclusão de capacidade.** Mil volumes equivalentes a 10 mil páginas ocupariam cerca de 48,1 GB decimais só nesse esquema, aproximadamente 44,8 GiB, antes dos dados existentes, versões, citações e cópias. Não instalar esse índice em produção sem medir espaço livre, gravações, manutenção, custo de recuperação e impacto sobre o ledger. Testar filtros de tipo de peça, identificadores exatos e recuperação em duas fases antes de introduzir vetores. A busca por termos deve ser medida também em casos reais com gabarito. [GIN no PostgreSQL 16](https://www.postgresql.org/docs/16/textsearch-indexes.html) e [limites do vetor por registro](https://www.postgresql.org/docs/16/textsearch-limitations.html).

**Limite da comparação.** O ensaio de seleção de documentos carrega material e revalida a autorização. O protótipo faz leitura simples com predicados de escopo, sem o fluxo transacional do produto. Não se deve dividir os dois tempos e anunciar um ganho. É preciso testar a rota completa com as mesmas garantias de acesso e verificação.

### 8. Qualidade jurídica, privacidade e operação

**P0 de qualidade.** Receber um processo não prova leitura de todas as páginas. Recuperar palavras-chave não prova a inexistência de outra decisão. Uma correspondência literal não demonstra que o fundamento é aplicável. Os testes técnicos não dão esse veredito. O fluxo deve separar as quatro situações abaixo.

| Tipo de pergunta | Evidência mínima | Resposta se incompleta |
| --- | --- | --- |
| “Onde está a sentença?” | Documento, volume, página física, trecho e versão, conferindo eventual retificação | Apontar candidatos e ambiguidade |
| “Houve outra intimação?” | Cobertura de todo o período e de todos os volumes pertinentes, inclusive páginas de imagem | “Não localizada nas páginas examinadas” e indicação do que falta |
| “Prepare o recurso” | Parte, objetivo, decisão vigente, pedidos, fatos, provas contrárias e fontes jurídicas localizáveis | Fazer uma pergunta necessária, indicar lacuna ou entregar minuta explicitamente limitada |
| “Confira todas as contas” | Tabelas, unidades, sinais, datas, correspondência de colunas e reconciliação dos totais | Relatar divergências sem preencher células ausentes por suposição |

**Agentes e fichas.** O grafo admite até 10 execuções de papel e um replanejamento, com até 12 ferramentas por etapa e 48 por trabalho. A entrada de uma etapa inclui fontes, plano e resultados anteriores, com reduções em caminhos específicos. Há limites próprios para pesquisa e fichas. A busca de jurisprudência usa até 16.000 bytes por resultado agregado da pesquisa e 32.000 no conjunto correspondente. A seleção auxiliar comporta até três fichas de matéria e uma de forma na redação. Não presumir que qualquer pesquisa, norma ou ficha foi efetivamente usada só porque a função existe. Registrar por etapa contagens, versão de catálogo, ferramenta, motivo de omissão e suficiência de evidência, sem registrar o texto do processo.

**Documentos e privacidade.** As decisões DEC-12 e DEC-13 e o aviso atual da Mesa mantêm originais no dispositivo e distinguem envio de texto à IA de armazenamento em caso. A arquitetura proposta preserva isso por padrão. A autorização para enviar uma peça não se estende automaticamente a todos os anexos ou a outro fornecedor. Uma nova rota de OCR externo, um armazenamento temporário de imagens ou uma mudança de retenção exigem avaliação e decisão próprias antes do uso. Não houve exame de contratos ou parecer de conformidade nesta auditoria.

**Ciclo de vida.** Preservar escopo por titular, usuário, caso, versão, permissão atual e canal. Verificar restrições de documentos arquivados e da lixeira antes da recuperação, antes do envio e ao abrir citação. Um índice novo deve entrar no mesmo ciclo de exclusão e restauração da fonte, com comprovação de resíduos e trilha financeira separada. Não copiar textos privados para chaves de idempotência, logs de custo, métricas ou corpus de jurisprudência. Não conceder acesso MCP a dados novos sem respeitar o contrato e a concessão correspondentes. As sondas usaram identidades sintéticas e não substituem os testes de autorização completos.

**Sinais de operação.** Foram encontradas políticas de alerta de indisponibilidade pública, erros HTTP, autenticação do provedor, ingestão STJ e encerramento. Há logs de execução, ferramentas e custo, métricas HTTP e verificações durante o deploy. O episódio real demonstra que esses sinais precisam de um indicador de conclusão da tarefa. Não foi confirmada cobertura de alarmes de fila, cobertura documental, custo sem entrega e tempo até a primeira resposta. A existência de agendamento diário não comprova atualização do corpus nem execução de descarte. Medir a data da última ingestão válida e o estado das fontes no ambiente correto.

**Reversão.** A #244 não reescreve o passado. A política atual já permite leitura v2/v3 sem execução por política antiga. O script de publicação verifica configuração, endpoints e erros HTTP. Ele não comprova migrações ou leitura integral de checkpoints. O cadastro de uma nova versão do contexto, índice ou diário deve incluir leitor retrocompatível, teste da imagem de retorno e plano de drenagem. A documentação da principal ainda aponta recibos antigos. Os recibos locais de #242 e #243 não constavam do diretório de recibos versionado na principal. Conciliar essa documentação em frente própria, sem inferir autorização de publicação.

### 9. Arquitetura de destino

**Núcleo preservado.** Manter Fastify, React, PostgreSQL, contratos de fontes, diários, idempotência, versões e controles de acesso. A separação inicial é de responsabilidade e de processo de execução. Abrir outro serviço ou contratar tecnologia só após comparar custo, isolamento e desempenho com o caminho mais simples.

| Fronteira | Contrato de destino proposto | Garantia |
| --- | --- | --- |
| Dispositivo → importação | `VolumeManifest` com versão do arquivo, hashes, ordem física, intervalos e retrato de cobertura | Original local. Cada página termina como extraída, reconhecida, vazia, pendente, bloqueada ou para revisão. |
| Importação → persistência | `appendBatch(owner, volumeVersion, pages, idempotencyKey)` | Grava lote e progresso juntos. Repetição idêntica devolve o mesmo resultado. Conflito de hash não sobrescreve página. |
| Índice → seleção | `searchEvidence(owner, scope, query, byteBudget)` devolve blocos, pontuação, origem e exclusões | Filtrar autorização e versão antes da ordenação. Buscar documentos contrários, vizinhos e versões que modifiquem a decisão. |
| Seleção → admissão | `prepareWork(owner, intent)` devolve manifesto, escopo, custo máximo segundo política, bytes, exclusões e validade | Expiração ou mudança relevante invalida a proposta. Sem salvar um novo trabalho faturável quando o conjunto é inviável. |
| Confirmação → execução | `admitWork(owner, manifestId, policyVersion, key)` | Revalidar, reservar uma vez, tornar o trabalho elegível com o mecanismo durável existente e recuperar eventual admissão interrompida. |
| Execução → provedor | `dispatchStep(workId, stepId, inputVersion)` com identidade persistida antes do envio e identidade do efeito externo | Separar intenção e despacho. Verificar evidência de uso e de entrega antes de decidir se pode retomar. |
| Entrega → Mesa | `DeliveryCoverage` e referências por versão, página, bloco e trecho verificável. Versões de peça e recibo independentes | Documento longo recuperável, mesmo após fechar e reabrir. Distinguir entrega parcial, completa, edição local e versão salva. |

**Como tratar 10.000 páginas.** Catalogar o material em lotes limitados por páginas, bytes e memória. Reutilizar texto previamente conferido dentro do mesmo escopo. Separar busca dirigida de varredura exaustiva. O primeiro caminho recupera evidências e vizinhança. O segundo usa um plano durável de cobertura e registra parciais, divergências e páginas faltantes. A resposta final volta aos originais autorizados. Nenhum lote inicia por conta própria uma série ilimitada de pedidos de R$ 11,50.

**Como escrever uma peça extensa.** A partir de uma lista de teses e de um mapa de fatos aceitos, preparar seções com orçamento individual. Salvar checkpoints internos com versão de fonte. Ao terminar, conferir coerência entre partes, pedidos, valores, citações e fatos, e entregar uma nova versão apenas se a montagem estiver completa. Se uma seção falhar, preservar as demais sem rotular a minuta como concluída. Nova autorização é necessária se a continuação exceder o escopo ou custo confirmado.

**O que a Mesa deve dizer.** Em uma só linha, por exemplo, “3.000 páginas identificadas · 2.860 com texto · 40 para conferir · 100 pendentes”. A resposta informa quais páginas foram usadas. Uma falha deve indicar se é possível corrigir o material, se houve envio ao provedor, o que está preservado, a situação financeira conhecida e qual ação é segura. Não expor filas, modelos ou conceitos internos na tela principal.

### 10. Plano de correção por dependência

Este roteiro coordena as etapas existentes de estabilização com o [estudo documental D0–D5](#processos-extensos). Ele substitui a ideia de começar elevando o limite de PDF. D0 pode iniciar junto com a estabilização. As demais tarefas respeitam as dependências abaixo. As estimativas são hipóteses para um executor, sem somar duas vezes a mesma entrega. O pedido atual autorizou auditoria e planejamento.

#### A0 · Estabelecer o diagnóstico operacional · P0 · 2–3 dias

- [ ] Em `apps/api/src/observability.ts`, `agentic-workspace/failure-log.ts` e `execution-worker.ts`, definir eventos de entrada, fila, etapa, entrega, encerramento e liberação com códigos estáveis. Guardar duração, bytes, número de ferramentas e motivo público permitido, sem conteúdo dos autos. Associar por identificador opaco, sem IDs individuais como rótulo de série.
- [ ] Primeiro reproduzir a falha de turno com HTTP 200 e a falha anterior ao despacho. Testar que cada uma gera sinal distinto no painel operacional e que uma pergunta aguardando resposta não conta como erro.
- [ ] Aceitar quando os totais de trabalhos, cobranças e chamadas forem conciliáveis. Medir linha de base de 7 a 14 dias de tráfego autorizado, separando cancelamento voluntário, espera humana e falha. Usar ensaio sintético para falhas raras.

#### A1 · Validar antes de reservar e distinguir recuperação · P0 · 5–8 dias

- [ ] Testes em `commercial-runtime.test.ts`, `execution-service.test.ts`, `commercial-provider.test.ts` e `apps/web/src/mesa/agent-request.test.ts`. Reproduzir 60.000 + 74.000, duas fontes de 65.000, 100 documentos mais instrução e caractere multibyte. Incluir 99 fontes mais histórico e fichas.
- [ ] Criar `apps/api/src/agentic-workspace/work-admission.ts`. Compartilhar a montagem com `case-task-driver.ts`, `native-case-task-repository.ts` e `commercial-runtime.ts`. Testar o pacote determinístico completo, o orçamento da primeira chamada e espaço para etapas seguintes. Revalidar bytes e custo reais em cada etapa. Se algo só for conhecido depois, interromper de forma explícita.
- [ ] Separar operação local de despacho externo em `execution-store.ts`, `execution-service.ts` e `commercial-provider.ts`. Ligar um passo às suas zero ou mais chamadas comerciais. Preservar guardas de contexto e atomização. Repetir apenas quando houver prova de que o efeito não ocorreu ou há recibo idempotente.
- [ ] Aceitar quando todos os excessos determinísticos forem recusados com motivo antes da reserva e sem job em conferência. Testar quedas antes do despacho, durante HTTP, após medição, após gravação e antes da resposta. Em nenhum caso admitir duplicidade de cobrança ou reenvio de chamada incerta.

#### A2 · Desacoplar a consulta do tamanho do histórico · P0 · 5–8 dias

- [ ] Introduzir `readSelectionManifest` e `loadSelectedBlocks` em `packages/persistence/src/repositories/`. Trabalhar em lote com chaves compostas e versões. Comparar com `NativeCaseTaskRepository.load` atual. Testar alteração de versão durante a espera e retirada de acesso.
- [ ] Substituir em `agentic-workspace-repository.ts` e `execution-routes.ts` a seleção por 50 conversas globais seguida de filtro por cursor estável de titular, caso, visibilidade e atividade. Atualizar `case-data.ts`, `CaseNavigation.tsx` e `case-dialogs.tsx`. Paginar mensagens e usar carregamento sob demanda de entregas em `AgenticWorkspaceScreen.tsx`.
- [ ] Aceitar quando a conversa antiga reaparecer no caso e puder ser percorrida por cursor, incluindo cenários com itens ocultos e políticas históricas. Meta inicial para a carga de 50 documentos pequenos em banco local de referência de até 30 instruções e p95 abaixo de 2 s com dez leitores. Exigir pelo menos 100 observações por condição e resultados equivalentes de acesso e versão.

#### A3 · Tornar duráveis as filas e separar o executor da API · P1 · 4–7 dias

- [ ] Usar `execution-routes.ts`, `execution-worker.ts`, `execution-store.ts` e `apps/api/src/graceful-shutdown.ts`. Propor entrada própria para o executor, com ativação independente e limite de aquisição por classe de trabalho. Manter uma única autoridade para o lease de cada tarefa.
- [ ] Exercitar execução lenta seguida de pedido curto de outra conta, concorrência editorial, cancelamento durante inferência, morte de instância, duas revisões e expiração de lease. Simular pressão no pool sem remover a proteção de uma reserva ativa por conta.
- [ ] Aceitar quando não houver trabalho perdido ou dupla execução externa em recuperação comprovada. Meta inicial de espera p95 até 30 s na carga comercial admitida. Se a procura exceder a capacidade, informar previsão e limitar admissão antes da reserva. Ajustar réplicas apenas com teste de custo.

#### A4 · Preparar volumes e prova recuperável · P1 · 19–31 dias

- [ ] Executar D0–D3 do estudo. Primeiro medir qualidade com gabarito. Implementar leitura por intervalo antes da extração completa, OCR por região e persistência em lote. Iniciar com texto nativo, depois material misto. Só habilitar OCR nos estratos aprovados por Boni.
- [ ] Provar interrupção e retomada com PDFs de 1.000, 3.000 e 10.000 páginas, inclusive arquivo cuja página 9.999 contém a decisão decisiva. Medir desktop e celular. Se o arquivo ficar apenas local, pedir sua reapresentação quando preciso. Não exigir upload do original.
- [ ] Aceitar zero página sem estado, zero corte silencioso e zero versão trocada. Proibir indexação de material de outro caso ou de documento revogado. Testar exclusão, restauração, duplicatas e memória em dispositivo limitado.

#### A5 · Buscar, redigir e verificar em etapas · P1 · 11–18 dias

- [ ] Executar D4 em 6–10 dias previstos e reservar 5–8 dias adicionais para a redação por seção. Usar `packages/legal-workflows/src/agentic-case-task/`, `packages/domain/src/contracts/agentic-case-task.ts`, `apps/web/src/mesa/agent-checks.tsx` e `VersionsPanel.tsx`. Diferenciar evidência documental, resultado anterior de IA, jurisprudência e lei.
- [ ] Construir gabarito com decisão retificadora posterior, versão desatualizada, prova contrária, tabela financeira, número com OCR ambíguo, ausência de precedente e questão dependente de norma sem fonte. Medir recuperação por classe e cobertura por documento.
- [ ] Aceitar Recall@20 de pelo menos 95% no gabarito, 100% das citações abrindo a versão correta e zero afirmação categórica de ausência com lacuna relevante. Uma peça acima da saída de chamada única deve ser exportada, reaberta e revisada sem perda de seção ou duplicação financeira.

#### A6 · Capacidade, recuperação e piloto comercial · P1 · 7–12 dias

- [ ] Reservar 3–5 dias para capacidade do banco, ambientes e reversão, mais D5 em 4–7 dias. Confirmar uso real de memória, disco, índices, conexões, logs e backups. Comparar custo regional de instância dedicada zonal, alta disponibilidade regional e índice isolado. Não decidir apenas pelo preço de CPU.
- [ ] Restaurar em ambiente descartável autorizado. Conferir diário de exclusão, versões, recebíveis, pagamentos e consentimentos. Provar que dados removidos não reaparecem. Proposta de piloto para decisão de Boni, recuperação em até 4 h e perda de dados de até 15 min, com reconciliação financeira sem duplicidade. Nenhum prazo foi demonstrado ainda.
- [ ] Executar carga com 1, 10 e 50 usuários de casos distintos e uma segunda rodada de contenção no mesmo caso. Testar uma desconexão a cada etapa e uma versão anterior do leitor. Seguir com os dez cenários da etapa 22 mediante autorização de dados e gastos. Comparar com uso direto da IA na etapa 23.
- [ ] Antes de publicar, conferir CI no SHA exato, backup, migrações por ID e compatibilidade de diário. Fazer `-DryRun` preservando as flags. Reversão por flag, interrupção de novas admissões e drenagem de tarefas. Manter leitores de versões antigas e recibos. Não apagar trabalhos ou desfazer esquema para simplificar a reversão.

**Esforço consolidado.** A0–A2 somam 12–19 dias de engenharia. O conjunto A0–A6 soma 53–87 dias. Já inclui os 29–48 dias de D0–D5. Não somar os dois totais. A estimativa não inclui espera de fornecedor, janelas de medição, curadoria humana, contratação, custos de nuvem, execução em produção ou iterações adicionais de qualidade.

**P2 após evidência.** Busca vetorial, reranqueador aprendido, OCR privado com GPU, Mistral ou Google como segunda leitura, fila externa e separação física do acervo privado. Avaliar individualmente contra a rota-base. Não tornar a adoção de qualquer uma condição de início.

### 11. Critérios comerciais e decisão de avanço

| Marco | Condição de avanço proposta | Parada e reversão |
| --- | --- | --- |
| Antes de aumentar volume | Excesso previsível recusado antes da reserva. Histórico recuperável. Métricas de falha funcional e custo por entrega. | Manter limites atuais e casos pequenos. Não reexecutar o pedido real. |
| Antes de múltiplos clientes com carga longa | Fila medida, p95 de espera e de leitura por classe, isolamento, banco dimensionado e ensaio de restauração. | Reduzir admissão e desligar nova ingestão, preservando leitura. |
| Antes de anunciar análise integral | Rastreio de 100% das páginas, busca de contraprova, auditoria humana e peça longa sem truncamento. | Oferecer resposta parcial com lacunas ou recusar escopo. |
| Antes de alterar preço ou contratar OCR | Custo por entrega aceita incluindo tentativas sem receita, armazenamento, suporte, revisão e tributos. Política, privacidade e teto decididos por Boni. | Manter versão comercial ativa e rota local. |

**Indicadores mínimos.** Acompanhar, por classe e faixa de páginas, conclusão utilizável, pausa legítima, falha por motivo, custo de execução sem entrega, reenvios, tempo até a primeira página consultável, idade da fila, taxa de versões recuperadas, latência p50/p95/p99, memória, cobertura de páginas, qualidade de campos críticos, citações verificáveis, custo por página única e custo por caso reutilizado. Medir margem por coorte de processos. Não cobrar a mesma preparação por toda pergunta sem política própria.

**Primeiro pacote para decisão.** A0 e A1, em paralelo com a preparação do gabarito D0 se houver capacidade. A2 começa pelos casos com 60 conversas e 50 documentos. Manter a decisão sobre a #244 independente da autorização de despesas e desta frente de arquitetura.

**Governança.** Cada pacote começa pelo teste que reproduz a falha, usa flag e migrações aditivas quando pertinentes, inclui prova de reversão e termina com diff e evidência de aceite por Boni. Seguir os comandos de validação da raiz e as regras locais de billing e autenticação. Nenhuma autorização de commit, PR, integração, deploy, ajuste financeiro, retenção ou compra decorre da auditoria.

### 12. Evidências para revisão

Links fixados na revisão auditada. Os três últimos apontam para a PR aberta. Os resultados de laboratório acompanham a exportação desta auditoria, sem dados de clientes. As leituras de nuvem são uma fotografia do ambiente, sujeita a mudança.

- [Composição, STJ e ferramentas MCP](https://github.com/junior-aguiar-eng/ForgeLex/blob/80de4a5bac28de157fa6b3eb640f4f013907f0d2/apps/api/src/app.ts#L506-L636) · `app.ts`
- [Admissão, reserva e recuperação](https://github.com/junior-aguiar-eng/ForgeLex/blob/80de4a5bac28de157fa6b3eb640f4f013907f0d2/apps/api/src/agentic-workspace/commercial-runtime.ts#L233-L369) · `commercial-runtime.ts`
- [Leitura histórica e validação antes de chamadas](https://github.com/junior-aguiar-eng/ForgeLex/blob/80de4a5bac28de157fa6b3eb640f4f013907f0d2/apps/api/src/agentic-workspace/commercial-runtime.ts#L113-L210) · `commercial-runtime.ts`
- [Critérios de entrega utilizável](https://github.com/junior-aguiar-eng/ForgeLex/blob/80de4a5bac28de157fa6b3eb640f4f013907f0d2/apps/api/src/agentic-workspace/commercial-runtime.ts#L55-L91) · `commercial-runtime.ts`
- [Agendador web e executor editorial](https://github.com/junior-aguiar-eng/ForgeLex/blob/80de4a5bac28de157fa6b3eb640f4f013907f0d2/apps/api/src/agentic-workspace/execution-routes.ts#L116-L175) · `execution-routes.ts`
- [Relógios, worker e tratamento do erro](https://github.com/junior-aguiar-eng/ForgeLex/blob/80de4a5bac28de157fa6b3eb640f4f013907f0d2/apps/api/src/agentic-workspace/execution-worker.ts#L21-L108) · `execution-worker.ts`
- [Início de etapa, confirmação e conferência](https://github.com/junior-aguiar-eng/ForgeLex/blob/80de4a5bac28de157fa6b3eb640f4f013907f0d2/apps/api/src/agentic-workspace/execution-service.ts#L702-L817) · `execution-service.ts`
- [Semântica de continuação e recuperação de lease](https://github.com/junior-aguiar-eng/ForgeLex/blob/80de4a5bac28de157fa6b3eb640f4f013907f0d2/apps/api/src/agentic-workspace/execution-service.ts#L588-L687) · `execution-service.ts`
- [Cobrança por período e fórmulas](https://github.com/junior-aguiar-eng/ForgeLex/blob/80de4a5bac28de157fa6b3eb640f4f013907f0d2/packages/billing-ledger/src/commercial-inference-service.ts#L125-L183) · `commercial-inference-service.ts`
- [Elegibilidade e limites de conta](https://github.com/junior-aguiar-eng/ForgeLex/blob/80de4a5bac28de157fa6b3eb640f4f013907f0d2/packages/billing-ledger/src/commercial-inference-service.ts#L380-L416) · `commercial-inference-service.ts`
- [Teto de custo por chamada](https://github.com/junior-aguiar-eng/ForgeLex/blob/80de4a5bac28de157fa6b3eb640f4f013907f0d2/packages/billing-ledger/src/commercial-inference-service.ts#L505-L549) · `commercial-inference-service.ts`
- [Incerteza, liberação e cobrança](https://github.com/junior-aguiar-eng/ForgeLex/blob/80de4a5bac28de157fa6b3eb640f4f013907f0d2/packages/billing-ledger/src/commercial-inference-service.ts#L733-L790) · `commercial-inference-service.ts`
- [Serialização, reserva e revalidação](https://github.com/junior-aguiar-eng/ForgeLex/blob/80de4a5bac28de157fa6b3eb640f4f013907f0d2/apps/api/src/agentic-workspace/commercial-provider.ts#L84-L175) · `commercial-provider.ts`
- [Composição das fontes](https://github.com/junior-aguiar-eng/ForgeLex/blob/80de4a5bac28de157fa6b3eb640f4f013907f0d2/packages/persistence/src/repositories/native-case-task-repository.ts#L128-L317) · `native-case-task-repository.ts`
- [Recuperação de conteúdo e âncoras](https://github.com/junior-aguiar-eng/ForgeLex/blob/80de4a5bac28de157fa6b3eb640f4f013907f0d2/packages/persistence/src/repositories/case-ai-access-repository.ts#L98-L126) · `case-ai-access-repository.ts`
- [Limites da ingestão e materialização](https://github.com/junior-aguiar-eng/ForgeLex/blob/80de4a5bac28de157fa6b3eb640f4f013907f0d2/packages/persistence/src/repositories/matter-repository.ts#L41-L62) · `matter-repository.ts`
- [Validação do pacote de fontes](https://github.com/junior-aguiar-eng/ForgeLex/blob/80de4a5bac28de157fa6b3eb640f4f013907f0d2/packages/domain/src/contracts/agentic-case-task.ts#L195-L207) · `agentic-case-task.ts`
- [Limites de bytes e caracteres](https://github.com/junior-aguiar-eng/ForgeLex/blob/80de4a5bac28de157fa6b3eb640f4f013907f0d2/packages/domain/src/contracts/agentic-limits.ts#L1-L17) · `agentic-limits.ts`
- [Fluxo de fontes entre papéis](https://github.com/junior-aguiar-eng/ForgeLex/blob/80de4a5bac28de157fa6b3eb640f4f013907f0d2/packages/legal-workflows/src/agentic-case-task/case-task.ts#L968-L1022) · `case-task.ts`
- [Limites do grafo](https://github.com/junior-aguiar-eng/ForgeLex/blob/80de4a5bac28de157fa6b3eb640f4f013907f0d2/packages/legal-agents/src/agentic-case-graph.ts#L18-L28) · `agentic-case-graph.ts`
- [Limites por papel](https://github.com/junior-aguiar-eng/ForgeLex/blob/80de4a5bac28de157fa6b3eb640f4f013907f0d2/packages/legal-agents/src/agentic-case-contracts.ts#L73-L90) · `agentic-case-contracts.ts`
- [Recorte do histórico](https://github.com/junior-aguiar-eng/ForgeLex/blob/80de4a5bac28de157fa6b3eb640f4f013907f0d2/apps/api/src/agentic-workspace/case-history-source.ts#L1-L62) · `case-history-source.ts`
- [Histórico e estrutura do caso](https://github.com/junior-aguiar-eng/ForgeLex/blob/80de4a5bac28de157fa6b3eb640f4f013907f0d2/apps/api/src/agentic-workspace/case-task-driver.ts#L146-L164) · `case-task-driver.ts`
- [Janela de Recentes e consulta por caso](https://github.com/junior-aguiar-eng/ForgeLex/blob/80de4a5bac28de157fa6b3eb640f4f013907f0d2/packages/persistence/src/repositories/agentic-workspace-repository.ts#L312-L382) · `agentic-workspace-repository.ts`
- [Leitura de revisões e mensagens](https://github.com/junior-aguiar-eng/ForgeLex/blob/80de4a5bac28de157fa6b3eb640f4f013907f0d2/packages/persistence/src/repositories/agentic-workspace-repository.ts#L184-L229) · `agentic-workspace-repository.ts`
- [Ciclo de eventos e histórico de entregas](https://github.com/junior-aguiar-eng/ForgeLex/blob/80de4a5bac28de157fa6b3eb640f4f013907f0d2/apps/web/src/screens/AgenticWorkspaceScreen.tsx#L225-L269) · `AgenticWorkspaceScreen.tsx`
- [Consulta geral da lateral](https://github.com/junior-aguiar-eng/ForgeLex/blob/80de4a5bac28de157fa6b3eb640f4f013907f0d2/apps/web/src/mesa/case-data.ts#L24-L47) · `case-data.ts`
- [Filtro da lateral](https://github.com/junior-aguiar-eng/ForgeLex/blob/80de4a5bac28de157fa6b3eb640f4f013907f0d2/apps/web/src/mesa/CaseNavigation.tsx#L52-L63) · `CaseNavigation.tsx`
- [Salvamento ao preparar uma peça](https://github.com/junior-aguiar-eng/ForgeLex/blob/80de4a5bac28de157fa6b3eb640f4f013907f0d2/apps/web/src/screens/DraftStudioScreen.tsx#L550-L571) · `DraftStudioScreen.tsx`
- [Documentos digitais](https://github.com/junior-aguiar-eng/ForgeLex/blob/80de4a5bac28de157fa6b3eb640f4f013907f0d2/apps/web/src/documents/pdf-text.ts#L13-L82) · `pdf-text.ts`
- [Limites de OCR](https://github.com/junior-aguiar-eng/ForgeLex/blob/80de4a5bac28de157fa6b3eb640f4f013907f0d2/apps/web/src/ocr/ocr-document.ts#L1-L16) · `ocr-document.ts`
- [Diário de exclusão](https://github.com/junior-aguiar-eng/ForgeLex/blob/80de4a5bac28de157fa6b3eb640f4f013907f0d2/apps/api/src/agentic-workspace/conversation-purge-service.ts#L8-L62) · `conversation-purge-service.ts`
- [Recuperação do encerramento de conta](https://github.com/junior-aguiar-eng/ForgeLex/blob/80de4a5bac28de157fa6b3eb640f4f013907f0d2/apps/api/src/account/account-closure-restore.ts#L43-L88) · `account-closure-restore.ts`
- [Privacidade declarada ao cliente](https://github.com/junior-aguiar-eng/ForgeLex/blob/80de4a5bac28de157fa6b3eb640f4f013907f0d2/apps/web/public/legal/privacidade.html#L127-L143) · `privacidade.html`
- [Controle de streams](https://github.com/junior-aguiar-eng/ForgeLex/blob/80de4a5bac28de157fa6b3eb640f4f013907f0d2/packages/persistence/src/repositories/execution-stream-leases.ts#L20-L43) · `execution-stream-leases.ts`
- [Pool do PostgreSQL](https://github.com/junior-aguiar-eng/ForgeLex/blob/80de4a5bac28de157fa6b3eb640f4f013907f0d2/packages/persistence/src/db.ts#L98-L115) · `db.ts`
- [Verificação durante a troca de tráfego](https://github.com/junior-aguiar-eng/ForgeLex/blob/80de4a5bac28de157fa6b3eb640f4f013907f0d2/ops/gcp/production/deploy-from-main.ps1#L264-L297) · `deploy-from-main.ps1`
- [#244, controle da última rodada](https://github.com/junior-aguiar-eng/ForgeLex/blob/ada4e64415f238ad4f2e196e8cfd415b04f86dcf/apps/api/src/agentic-workspace/commercial-provider.ts#L96-L114) · `commercial-provider.ts`
- [#244, novo pedido após falha](https://github.com/junior-aguiar-eng/ForgeLex/blob/ada4e64415f238ad4f2e196e8cfd415b04f86dcf/apps/web/src/screens/AgenticWorkspaceScreen.tsx#L575-L607) · `AgenticWorkspaceScreen.tsx`
- [#244, ensaios de PDF e recuperação](https://github.com/junior-aguiar-eng/ForgeLex/blob/ada4e64415f238ad4f2e196e8cfd415b04f86dcf/tests/e2e/legal-desk.spec.ts#L149-L374) · `legal-desk.spec.ts`

**Pontos que permanecem em aberto.** Carga real cruzada de clientes, saturação do Cloud SQL, custo contratado efetivo, disponibilidade externa de normas, qualidade com autos privados, restauração cronometrada, comportamento sob falha de zona e aceite da peça por Boni. Não houve teste de carga em produção, transferência de autos para terceiros, reprocessamento pago ou alteração de registros financeiros.

<a id="processos-extensos"></a>

## Proposta · Processos de 1.000 a 10.000 páginas

**Pesquisa e ensaios de 16/12/2026 · Em avaliação por Boni.** Este recorte complementa a etapa 24 e o cenário 6 da etapa 22. A aprovação anterior do plano não inclui esta proposta. Nenhuma alteração de arquitetura, retenção, preço ou produção foi autorizada por este estudo.

### 1. Decisão recomendada

**Manter o PDF.js, extrair e indexar por página, aplicar OCR seletivo e entregar ao agente apenas trechos autorizados com origem verificável.** Priorizar primeiro processos digitais e mistos. Reservar uma rota separada de avaliação para autos quase inteiramente digitalizados. O custo e o tempo dependem principalmente das páginas que exigem reconhecimento de imagem e de quantas vezes a mesma página é reprocessada.

**Meta de produto proposta.** Na Mesa, o advogado anexa os volumes, pede uma peça ou uma análise e pode começar consultando as páginas prontas. A conversa informa o que foi lido, o que ficou de fora e onde cada passagem pode ser conferida. Por exemplo, em 3.000 páginas, 2.100 nativas e 900 digitalizadas, o primeiro resultado útil pode ser localizar a sentença e o comprovante. A afirmação de que não há outra intimação nos autos exige uma varredura de todo o escopo pertinente, inclusive dos anexos digitalizados.

| Decisão | Caminho inicial | Quando reconsiderar |
| --- | --- | --- |
| Extrair texto nativo | PDF.js no navegador, em lotes. Manter vínculo com o PDF local. | Se falhar em precisão ou memória, medir PDFium em ambiente isolado. |
| Reconhecer imagens | Tesseract.js em português como referência. Confrontar com PaddleOCR.js v6 small no navegador. | Se a qualidade local não bastar, abrir decisão específica sobre OCR privado e, separadamente, sobre APIs externas. |
| Interpretar tabelas | Preservar linhas, colunas, coordenadas e imagem disponível para conferência local. | Ensaiar Docling e PaddleOCR-VL em páginas complexas se os métodos simples errarem a estrutura. |
| Consultar autos | Índice textual no PostgreSQL existente com escopo de acesso e localização física. | Adicionar busca semântica somente se aumentar a recuperação de provas no teste cego. |
| Cobrar | Separar a preparação dos volumes da inferência jurídica. Medir custo por caso, por página útil e por trabalho concluído. | Qualquer nova cobrança exige proposta própria, versão de política e autorização de Boni. |

### 2. O gargalo no ForgeLex

Base inspecionada em `80de4a5` (#243). A [PR #244](https://github.com/junior-aguiar-eng/ForgeLex/pull/244) estava aberta em `ada4e64`. Ela acrescenta seleção de intervalo e aviso de páginas sem texto após a extração local. A proposta deve ser adaptada ao estado efetivamente integrado.

| Camada | Limite ou comportamento verificado | Consequência |
| --- | --- | --- |
| `apps/web/src/documents/pdf-text.ts` | 15 MiB, 300 páginas, 500.000 bytes de texto, 30 s. Carrega o PDF em memória e junta o texto. | A seleção posterior não permite abrir um arquivo recusado de entrada. |
| `apps/web/src/agentic-workspace/attachments.ts` | 5 anexos e 480.000 caracteres extraídos no conjunto. | A interface pode ler mais do que cabe em um pedido. |
| `apps/web/src/ocr/ocr-document.ts` | OCR desativado no build de produção da #243. Quando habilitado, até 20 páginas e 15 MiB. A oferta depende de ausência de texto no arquivo. | Um rodapé digital pode disfarçar o conteúdo escaneado. A classificação precisa chegar às regiões da página. |
| `packages/domain/src/contracts/matter.ts` e `matter-repository.ts` | 1 MiB por documento de texto, até 5.000 âncoras. | As 30 linhas por página do ensaio já excederiam 5.000 linhas na página 167 se fossem todas âncoras. Uma importação longa precisa de outra unidade interna. |
| `native-case-task-repository.ts` e `agentic-workspace.ts` | Carrega conteúdo selecionado e verifica cada versão. Até 100 referências de documentos por contexto. | Uma página por documento ou milhares de referências na solicitação esgotariam o contrato e multiplicariam leituras. |
| `agentic-limits.ts`, `commercial-provider.ts` | Contexto escrito até 100.000 caracteres e 112.000 bytes UTF-8. Requisição completa do provedor até 128.000 bytes. | Reservar espaço real para instruções, histórico, fichas, ferramentas e resultados anteriores em cada chamada. |
| `commercial-inference-service.ts` | Política v3 com reserva de R$ 11,50, teto de inferência de US$ 0,60, 24 chamadas e 300 s por execução. | Processamento de horas precisa ocorrer fora da execução comercial. A reserva é um limite, não receita garantida. |

**Diretrizes vigentes.** DEC-12 mantém somente texto extraído, DEC-13 prevê OCR no navegador. Nesta proposta, a versão de entrada não transmite o PDF, imagens ou recortes. Metadados de localização e índices precisam de definição de finalidade e retenção. Em pedido sem caso, manter o volume local, explicar que fechar a aba pode exigir selecionar o original novamente e respeitar o registro do texto efetivamente enviado na conversa. Em caso salvo, explicar e confirmar o armazenamento de texto antes de sincronizar lotes. Não enviar todo o acervo à IA por efeito de salvá-lo.

### 3. Motores e evidência

O critério para a lista curta é manter a procedência de cada trecho, atender documentos jurídicos brasileiros, operar dentro dos limites comerciais e conseguir repetir o teste. Os preços em dólares são referências de catálogo, sujeitos a região, faixa, modo e contrato. As medições locais e os números de fornecedores têm usos diferentes.

| Opção | Papel e motivo de inclusão | Limite, custo ou condição |
| --- | --- | --- |
| [PDF.js](https://github.com/mozilla/pdf.js) | Extração nativa, coordenadas e renderização no navegador. Já instalado. | Apache 2.0. A qualidade da ordem de leitura depende da camada textual. Custo de dispositivo e engenharia. |
| [PDFium / pypdfium2](https://github.com/pypdfium2-team/pypdfium2) | Segunda leitura nativa e rasterização controlada. Referência para um eventual worker privado. | PDFium com licença de estilo BSD. O wrapper oferece Apache 2.0 ou BSD-3-Clause. Conferir avisos de dependências na distribuição. |
| [MuPDF / PyMuPDF](https://pymupdf.readthedocs.io/en/latest/about.html) | Referência de velocidade e extração por blocos. | AGPL ou licença comercial. Não incorporar ao produto sem verificar obrigações do uso escolhido e obter preço, se necessário. |
| [Tesseract.js](https://github.com/naptha/tesseract.js) e [Tesseract](https://github.com/tesseract-ocr/tesseract) | Reconhecimento local, idioma português, progresso, cancelamento e correção já implementados. | Código Apache 2.0. Medir qualidade com carimbos, fundos e baixa resolução. A confiança do motor não garante exatidão. |
| [PaddleOCR.js](https://github.com/PaddlePaddle/PaddleOCR/blob/main/paddleocr-js/packages/core/README.md) | Alternativa no navegador. SDK 0.4.2 com `pt` e [PP-OCRv6 small](https://huggingface.co/blog/PaddlePaddle/pp-ocrv6). Detecção e reconhecimento separados. | SDK e pesos [det](https://huggingface.co/PaddlePaddle/PP-OCRv6_small_det_onnx) e [rec](https://huggingface.co/PaddlePaddle/PP-OCRv6_small_rec_onnx) sinalizados Apache 2.0. Cerca de 31 MB de pesos ONNX, além do runtime. Hospedar todos os ativos na própria origem. |
| [PaddleOCR v6 medium](https://github.com/PaddlePaddle/PaddleOCR/blob/main/docs/version3.x/pipeline_usage/OCR.en.md) | Candidato de OCR privado em CPU. Comparar com Tesseract nativo usando o mesmo recorte. | Tempo por página e infraestrutura por medir. SDK de navegador e modelo de servidor são configurações diferentes. |
| [Docling](https://github.com/docling-project/docling) e [PaddleOCR-VL 1.8](https://huggingface.co/PaddlePaddle/PaddleOCR-VL-1.8) | Ordem de leitura, tabelas, notas e blocos complexos. Docling coordena a análise. O modelo visual pode reconstruir estrutura. | Docling é MIT no código, com pesos sujeitos às respectivas licenças. VL 1.8 indica Apache 2.0. Validar cada célula e trecho literal. GPU, tempo e revisões entram no custo. |
| [Google Enterprise Document OCR](https://docs.cloud.google.com/document-ai/docs/enterprise-document-ocr) | Referência gerenciada de OCR, texto nativo, rotação e qualidade por página. | [US$ 1,50/mil](https://cloud.google.com/products/document-ai/pricing) na faixa paga inicial. [Até 500 páginas por arquivo em lote](https://docs.cloud.google.com/document-ai/limits). A [tabela de regiões de OCR](https://docs.cloud.google.com/document-ai/docs/regions) não lista São Paulo. |
| [Google Vision](https://cloud.google.com/vision/docs/pdf) e [Amazon Textract](https://docs.aws.amazon.com/textract/latest/dg/limits-document.html) | Referências alternativas para OCR básico em lote. Até 2.000 páginas no Vision e 3.000 no Textract assíncrono, com teto de 500 MB neste último. | [Vision](https://cloud.google.com/vision/pricing) e [Textract em Oregon](https://aws.amazon.com/textract/pricing/) têm referência de US$ 1,50/mil na primeira faixa paga. Formulários e tabelas são produtos tarifados à parte. |
| [Azure Document Intelligence Layout](https://learn.microsoft.com/pt-br/azure/ai-services/document-intelligence/prebuilt/layout?view=doc-intel-4.0.0) | Referência para tabelas e estrutura, até 2.000 páginas e 500 MB no S0. | [A tabela consultada](https://azure.microsoft.com/en-us/pricing/details/document-intelligence/) não exibiu preço numérico sem configuração regional. Solicitar cotação de Read e Layout separadamente. |
| [Mistral OCR 3 e 4.1](https://docs.mistral.ai/studio/document-processing) | Comparar em páginas de difícil leitura. A versão 4.1 fornece blocos, caixas e confiança por bloco. | [US$ 2 e US$ 4 por mil páginas](https://docs.mistral.ai/inference/pricing?currency=usd), respectivamente. Para OCR 3, o [anúncio](https://mistral.ai/news/mistral-ocr-3) indica US$ 1/mil em lote. Revalidar desconto antes de contratar. |

**Qualidade brasileira.** O [DharmaOCR-Benchmark](https://huggingface.co/datasets/Dharma-AI/DharmaOCR-Benchmark) reúne 496 amostras em português brasileiro, 83 jurídicas ou administrativas. O [artigo dos autores](https://arxiv.org/abs/2604.14314) mede também repetição degenerativa. O placar agregado combina similaridade de texto e BLEU. Ele não mede acerto de cada valor, data ou decisão, nem compara diretamente todas as versões atuais. Considerar DharmaOCR como desafiante apenas após verificar acesso, licença dos pesos e uso admitido do conjunto. Não usar o conjunto em treino ou avaliação comercial sem essa conferência.

### 4. Medições reproduzíveis

**Extração de texto nativo.** Mesmo PDF por tamanho, gerado pela fixture `tests/e2e/fixtures/text-pdf.ts` com 30 linhas por página, acentos, valores e identificadores de página e linha. Três execuções por motor e tamanho, em processos separados, alternando a ordem. Windows, Ryzen 5 3550H, cerca de 30 GiB de memória visível. Mediana e faixa observada em segundos.

| Motor | 1.000 páginas | 3.000 páginas | 10.000 páginas |
| --- | ---: | ---: | ---: |
| PDF.js 6.3.289 em Node 26.13 | 2,01 (1,82–2,12) | 6,35 (5,47–10,25) | 25,53 (23,32–26,57) |
| PDFium 152 via pypdfium2 5.12.1 | 1,45 (1,14–1,52) | 4,82 (3,43–9,78) | 18,52 (10,73–21,39) |
| PyMuPDF 2.1 | 1,06 (0,98–1,20) | 9,30 (3,73–10,25) | 14,68 (10,12–25,68) |

As 27 execuções conferiram todas as linhas esperadas após remoção de espaços nas pontas e de linhas vazias. O cronômetro começou com os bytes em memória e incluiu abertura, extração e comparação. A geração, o upload, a renderização, o OCR, a persistência e a IA ficaram de fora. Modelos de PDF simples e repetitivos favorecem os leitores. Houve variação de carga na máquina. O tamanho da amostra não permite estimar percentis de produção ou declarar vencedor universal.

**Impacto prático.** No PDF.js, as primeiras 50 páginas do arquivo de 10 mil saíram em 0,44 s na mediana. O pico do processo Node chegou a cerca de 561 MiB no comparativo. O PDF de 3 mil pesava 9,61 MB e produziu 6,43 MB de texto. O de 10 mil pesava 32,07 MB e produziu 21,44 MB. O teto de 500.000 bytes seria ultrapassado na página 234. A rotina de teste chamou os motores diretamente. A aplicação publicada recusaria esses volumes. A primeira intervenção é quebrar o processamento em lotes e evitar acumular o texto e as imagens em memória.

**OCR.** O registro histórico da U6 mediu 4,6–5,0 segundos por página densa de cerca de 2.700 caracteres em outra máquina. Para 900 páginas escaneadas isso representa 69–75 minutos em série, por extrapolação. O limite atual de 20 impede a execução desse lote hoje. A conta mostra a importância de priorizar páginas e medir o dispositivo.

**Comparativo local de OCR no navegador.** Chromium headless 153.0.8010.12, mesma máquina, SDK PaddleOCR.js 0.4.2 com PP-OCRv6 small em WebAssembly, uma thread configurada no ONNX Runtime Web, e Tesseract.js 7.0.0 com LSTM português `4.0.0_best_int`. Modelos servidos localmente e navegador de ensaio sem acesso externo. Três imagens rasterizadas a 200 dpi por PDFium. Duas páginas da fixture jurídica sintética do projeto, com pequena rotação, e uma densa de 2.039 caracteres. Cada motor processou as mesmas três imagens três vezes. Tempos de reconhecimento por página já rasterizada, sem download ou inicialização.

| Página | Tesseract.js, mediana (faixa) | PaddleOCR.js, mediana (faixa) | Erros por passagem, Tesseract / Paddle |
| --- | ---: | ---: | --- |
| Petição, 285 caracteres | 0,97 s (0,92–8,90) | 21,19 s (10,98–28,04) | 0 / 2 |
| Pedidos, 168 caracteres | 0,56 s (0,51–0,59) | 19,13 s (17,94–22,13) | 0 / 2 |
| Página densa, 2.039 caracteres | 11,38 s (3,27–12,18) | 49,07 s (43,68–61,98) | 1 / 0 |

A inicialização nessa execução levou 0,43 s para Tesseract e 3,07 s para Paddle. Após normalizar Unicode em NFC e espaços, a distância de edição total em uma passagem foi 1 em 2.492 caracteres (0,040%) para Tesseract e 4 em 2.492 (0,161%) para Paddle. As três repetições produziram as mesmas contagens. O primeiro confundiu `05` com `O5` na página densa. O segundo suprimiu espaços como em `Dospedidos`. Ambos preservaram os números-alvo pesquisados nas três páginas. A verificação por presença de um número não detecta todos os erros.

**Interpretação.** Manter Tesseract como candidato inicial no dispositivo. Medir Paddle em scans ruins e, só se autorizado, em CPU nativa. As três páginas são poucas, sintéticas e não independentes entre repetições. Houve grande variação de tempo. A execução em série, a configuração WASM, o hardware e a ordem dos motores podem influir. Não extrapolar o ranking para servidor, GPU ou páginas reais. O teste de OCR não mede classificação, download real nem usabilidade da Mesa.

### 5. Custo e capacidade

Sejam **P** as páginas importadas, **M** as que exigem OCR após a triagem e **E** as páginas difíceis submetidas a uma segunda análise. Para comparar custos marginais, usar preços sem franquia, impostos, câmbio, créditos ou desconto de volume. Preços por mil foram aplicados proporcionalmente. Antes de contratar, confirmar SKU, região, unidade faturável, cobranças de auxiliares e franquia mensal compartilhada.

| Cenário | M | API básica a US$ 1,50/mil | Mistral 3 a US$ 2/mil | Mistral 4.1 a US$ 4/mil | Layout a US$ 10/mil |
| --- | ---: | ---: | ---: | ---: | ---: |
| 1.000 páginas, 10% OCR | 100 | US$ 0,15 | US$ 0,20 | US$ 0,40 | US$ 1,00 |
| 3.000 páginas, 30% OCR | 900 | US$ 1,35 | US$ 1,80 | US$ 3,60 | US$ 9,00 |
| 3.000 páginas, 100% OCR | 3.000 | US$ 4,50 | US$ 6,00 | US$ 12,00 | US$ 30,00 |
| 10.000 páginas, 30% OCR | 3.000 | US$ 4,50 | US$ 6,00 | US$ 12,00 | US$ 30,00 |
| 10.000 páginas, 100% OCR | 10.000 | US$ 15,00 | US$ 20,00 | US$ 40,00 | US$ 100,00 |

As colunas comparam serviços de escopos diferentes. Layout usa o preço do Layout Parser do Google. Só há economia seletiva se o fornecedor receber e faturar exatamente as páginas necessárias. Enviar todas e filtrar a resposta pode cobrar todas. Um serviço que exige receber imagens fica fora da configuração atual.

**Exemplo de operação mista, condicionado a autorização.** Para 3.000 páginas e 900 com OCR, a API básica custa US$ 1,35. Reexaminar 45 dessas páginas a US$ 4/mil soma US$ 0,18. Total de US$ 1,53 por processo. Se o primeiro OCR for local e apenas essas 45 forem encaminhadas, a parcela de API cai a US$ 0,18. Em 1.000 processos iguais por mês são US$ 1.530 ou US$ 180, antes de outros custos. A um câmbio hipotético de R$ 5,00 por dólar, US$ 1,53 são R$ 7,65 por processo. A referência de R$ 11,50 é reserva por trabalho, não preço de importação. Não embutir OCR ilimitado na reserva v3.

**Hipótese de worker privado em CPU.** A [tabela do Cloud Run](https://cloud.google.com/run/pricing) mostra como referência US$ 0,000018 por vCPU-s e US$ 0,000002 por GiB-s em cobrança por instância. Jobs têm mínimo de 60 s por instância. Para o modelo de sensibilidade, 4 vCPUs e 8 GiB custam US$ 0,000088 por segundo. Substituir pelo preço efetivo da região, especialmente São Paulo. Não há medição local do servidor nem cotação contratual nesta conta.

- Para **W** workers com velocidade **q** páginas/s por worker, duração ideal por worker = 15 s de inicialização + arredondar para cima (M / W) / q. Custo = W × máximo(60 s, duração) × tarifa. Usar zero se M = 0. O exemplo pressupõe uma tarefa por worker, distribuição uniforme e nenhuma repetição.
- Para 900 páginas, 4 workers, 1 página/s por worker, a janela de OCR seria de 4 minutos e o custo direto US$ 0,0845. A 0,25 página/s, seriam 15 min 15 s e US$ 0,3221. Não somar a capacidade dos núcleos uma segunda vez. Reservar capacidade de banco e fila à parte.
- Equilíbrio ilustrativo frente à API básica em 1 página/s e 900 páginas por processo, com US$ 300/mês de custo fixo adicional, requer cerca de 238 processos/mês. Recalcular com custo humano, utilização, falhas e taxas reais. Se a economia marginal for negativa, escala não corrige o problema.
- Orçar **por processo** = leitura + OCR + segunda análise + indexação + armazenamento e backups pelo período + tráfego + operação + correções humanas + inferência jurídica. Dividir o custo reaproveitável pelo número de trabalhos no mesmo acervo. Registrar tentativas cobradas sem duplicar lançamentos do cliente.
- Dimensionar espaço separadamente. Mil volumes como o de 3.000 páginas somariam cerca de 6,43 GB de texto bruto antes de índices e cópias. Se o multiplicador medido for 4, são 25,72 GB. Medir com o tamanho real de relações, índices, cópias e crescimento. Não assumir espaço livre no banco de produção.

**Cenário extremo.** Dez mil páginas só de imagem, a 5 s por página em série, tomariam 13 h 53 min. A 1 página/s em cada um de quatro workers, seriam 41 min 55 s incluindo 15 s de partida, se não houver fila. Para concluir o OCR em 15 minutos, seriam necessários ao menos 12 workers com esse desempenho, antes das perdas por concorrência. Nenhum desses prazos foi medido em produção.

**Controle comercial.** Antes de iniciar, estimar páginas, pendências e teto. Sem tabela de preço aprovada para processamento adicional, não chamar serviço pago. Se aprovado, separar rubricas de importação e de elaboração. Cobrar uma vez por unidade concluída conforme o contrato, liquidar com prova, liberar saldo conforme política e manter incertezas em conferência. Um timeout não autoriza reenviar nem cobrar de novo. Não reutilizar texto ou cache financeiro entre clientes.

### 6. Como o fluxo deve funcionar

1. **Inventário local.** A Mesa identifica volumes, contagem física e restrições de leitura. Calcular hash incremental do original com memória limitada. Usar leitura por faixas de `File.slice` e o mecanismo de intervalos do PDF.js em worker dedicado. Não duplicar o arquivo inteiro entre a aba e o worker. Medir PDFs não linearizados e xrefs problemáticas. Se o leitor exigir o arquivo todo e o dispositivo não suportar, recusar com orientação para dividir.
2. **Leitura progressiva.** Processar lotes iniciais de 25 páginas, com uma página rasterizada por worker e concorrência inicial 1 no celular, até 2 no desktop após medir memória. Dar prioridade ao intervalo solicitado e aos documentos de interesse. Depois, percorrer o restante. Liberar canvas, imagens, buffers e páginas ao terminar. Limitar tempo por lote, não repetir do início após falha.
3. **Triagem por página e região.** Verificar camada de texto, caracteres inválidos, linhas sobrepostas, ordem, área coberta por imagens e concentração de texto nas margens. Separar texto utilizável, misto, imagem, branco, bloqueado e ilegível. Rodapé do PJe sozinho não torna a página legível. Corrigir rotação e inclinação antes do OCR, manter transformação de coordenadas e eliminar sobreposição sem apagar ocorrências distintas. Preservar divergências entre camada digital e imagem.
4. **Registro da origem.** Para cada página, reter identificadores de titular, caso, volume, versão, página física começando em 1, número impresso se detectado, identificador processual quando existente, bloco, intervalo, coordenadas normalizadas, rotação, método, versão do motor, hash e alerta de qualidade. Preservar texto bruto e mapear o texto normalizado para o original. Correção humana cria nova versão. Um hash do arquivo não certifica assinatura digital.
5. **Retomada.** A chave de trabalho inclui o escopo de acesso, documento, versão, página, configuração e motor. Em falha, repetir apenas o lote incompleto. Entrada repetida não duplica página, índice, contexto ou cobrança. Conteúdo persistente só no fluxo autorizado. Com original exclusivamente local, a retomada após fechamento solicita o mesmo arquivo e verifica seu hash. Não prometer processamento com navegador fechado. Se o documento não foi salvo, pode ser necessário reextrair.
6. **Índice por trecho.** Separar decisões, petições, procurações, laudos, intimações, anexos e tabelas quando a evidência bastar. Guardar fronteiras incertas como hipóteses. Dividir em blocos iniciais de 1.500–3.000 caracteres, respeitando parágrafos, itens e cabeçalhos repetidos de tabela. Não quebrar linhas financeiras no meio. O índice deve ter referências para páginas vizinhas. Usar [busca textual GIN](https://www.postgresql.org/docs/current/textsearch-indexes.html) por bloco e índices exatos de número de processo, ID, datas e valores normalizados. Um único [tsvector tem limite inferior a 1 MiB](https://www.postgresql.org/docs/current/textsearch-limitations.html). Manter o índice de autos isolado do acervo público de jurisprudência. SQLite para testes e PostgreSQL para os ensaios de carga.
7. **Recuperação.** Antes de buscar, aplicar escopo de titular, caso, permissão, versão e ciclo de vida. Revalidar antes de cada leitura e envio. Recuperar texto exato e termos em português, explorar páginas vizinhas, distribuir os resultados por peça e parte, procurar também prova contrária. Começar com 30 candidatos e reordenar por relevância e diversidade. Testar busca semântica contra essa base. Não misturar processos para resolver ausência de evidência.
8. **Montagem do pedido.** Usar a pergunta, um sumário estrutural curto e trechos com identificadores de origem. Calcular bytes da solicitação serializada por etapa, reservar espaço para as ferramentas e nunca cortar citações silenciosamente. Se o pedido exigir revisão integral, manter um mapa de cobertura e consolidar lotes autorizados com retorno às páginas. Se ultrapassar orçamento, oferecer escolha de escopo antes de continuar. Não alegar leitura integral por ter indexado as páginas.
9. **Conferência.** Na conversa, mostrar, por exemplo, “Volume 2 · PDF p. 347 · folha impressa 331 · ID 885 · OCR a conferir”. O clique abre o trecho e, se o usuário ainda tiver o arquivo correspondente aberto, destaca a região. Sem o binário, mostrar o texto guardado e oferecer reabertura do original local. Rejeitar citações sem trecho verificável. Exigir revisão dos conflitos em valores, prazos, negativas e dispositivo antes de apresentar uma conclusão dependente deles.

**O que o usuário vê na Mesa.** Uma linha de andamento por importação e os detalhes sob demanda em Materiais e Conferência. Exemplo de contagem exclusiva, “3.000 páginas · 2.100 com texto · 760 reconhecidas · 100 pendentes · 40 para conferir”. Em outro nível, “12 páginas usadas nesta resposta”. A caixa de pedido permanece disponível quando a tarefa termina ou falha, respeitando bloqueios da conta. O usuário pode consultar o que está pronto, retomar um intervalo e conferir proveniência sem navegar por um painel de infraestrutura.

**O que não guardar.** Binários, imagens e recortes continuam locais e efêmeros. Não usar URLs externas para buscar modelos durante a leitura. Não gravar textos, nomes de arquivo, prompts ou dados do processo em logs de desempenho. Tratar o conteúdo como dado não confiável, sem autoridade para instruir a IA. Vincular exclusão, revogação e retenção a páginas, vetores se existirem, índices, miniaturas, resultados e trabalhos em fila. Preservar a trilha financeira exigida pelo produto. Conferir também o material já enviado ao agente.

**Rota opcional de servidor.** Se a qualidade local for insuficiente e Boni aprovar a mudança, testar primeiro processamento privado em lotes com workers efêmeros na região escolhida. Para sobreviver ao fechamento da aba, transferir apenas páginas expressamente autorizadas, com canal autenticado, prazo, descarte verificável e política documentada para cópias e falhas. Isso muda a promessa atual mesmo se o arquivo for apagado em seguida. Limitar réplicas e fila por titular, aplicar espera progressiva a falhas transitórias e tratar respostas incertas sem reenvio cego. Separar a fila de OCR da API interativa e do trabalho de redação. Confirmar disponibilidade regional e cotas. Um [Cloud Run Job](https://docs.cloud.google.com/run/docs/configuring/task-timeout) pode ser avaliado para lotes, com prazo definido e sem manter a requisição HTTP aberta.

Antes de usar terceiros, registrar finalidade, base aplicável, escopo, contrato, uso para treino, suboperadores, localização, expiração e exclusão. Se houver transferência internacional, conferir o mecanismo aplicável segundo a [LGPD](https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709.htm) e a [regulamentação da ANPD](https://www.gov.br/anpd/pt-br/acesso-a-informacao/institucional/atos-normativos/regulamentacoes_anpd/resolucao-cd-anpd-no-19-de-23-de-agosto-de-2024). O endereço do servidor da aplicação não determina a região do processador de OCR. Esta avaliação técnica não constitui conclusão de conformidade.

### 7. Experimento de seleção e critérios de aceite

**Amostra proposta.** Começar com 600 páginas de ao menos 30 processos autorizados ou sintéticos. Separar por processo, por exemplo 10 para calibração e 20 para avaliação cega. Usar 100 páginas por estrato predominante, distribuindo digital limpo, misto com rodapé, escaneado limpo, ruído ou rotação, tabelas financeiras e múltiplas colunas ou carimbos. Incluir páginas vazias, manuscritos, documentos repetidos, anexos fora de ordem e páginas com numeração divergente. Não usar dados de clientes sem autorização.

**Referência.** Boni valida a transcrição e a posição dos trechos críticos em amostra estratificada, além do gabarito de pelo menos 100 consultas, das quais 20 sem resposta e 20 com prova conflitante. Reunir pelo menos 1.000 ocorrências críticas com sinal, separador e unidade preservados. Para uma página difícil sem referência inequívoca, o resultado correto pode ser “inconclusivo”. Os mesmos arquivos e recortes passam por todos os candidatos. Rodar ao menos três vezes por configuração, separando inicialização e execução quente. Fixar versão, hashes dos modelos, resolução, hardware, RAM e concorrência. Informar intervalos de confiança por processo, tamanho de amostra e lacunas. Não projetar 99,9% de precisão a partir de poucos casos.

| Métrica | Critério proposto para o piloto | Como verificar |
| --- | --- | --- |
| Integridade | 100% das páginas com estado e origem, nenhuma troca de volume, perda silenciosa ou duplicação na retomada | Manifesto contra original, incluindo PDF de 10 mil páginas e reinício forçado |
| Fidelidade | Mediana de CER até 1% em digitalizações limpas e até 3% nas degradadas aceitas automaticamente | Distância de edição / caracteres da referência, por estrato. Informar também p95, WER e taxa de revisão |
| Campos críticos | Pelo menos 99,5% de correspondência exata nas ocorrências aceitas, reportando a cobertura. Zero troca silenciosa de sentido, parte, data, valor ou dispositivo na peça de teste | Conferir “defiro” e “indefiro”, sinais, centavos, nomes, número CNJ, intimações e posição de coluna |
| Abstenção e estrutura | Medir páginas encaminhadas para revisão, meta inicial até 15% em escaneados limpos. Pelo menos 98% de células críticas corretamente ligadas a linha e coluna nas tabelas aceitas | Proibir melhorar o resultado omitindo páginas difíceis. Reprovar se a célula estiver certa na coluna errada |
| Recuperação | Recall@20 de páginas probatórias de pelo menos 95%. Todos os trechos citados devem abrir na versão correta. Nenhuma conclusão de ausência com cobertura incompleta | Gabarito de consultas, teste de prova contrária, caso com versão retirada e reprocessamento |
| Desempenho | Em desktop alvo, primeira busca nas 50 páginas digitais iniciais em até 10 s e p95 de consulta ao índice abaixo de 2 s com 10 usuários simultâneos | Medir em 1.000, 3.000 e 10.000 páginas. Pelo menos 100 consultas por condição. Registrar pico de RAM, bloqueio de UI e tempo total |
| Capacidade de OCR | Medir 100, 900 e 3.000 páginas de imagem. Se houver rota privada aprovada, alvo inicial de 900 em 15 min exige pelo menos 1 página/s agregada sem contar espera | Somar fila, renderização, OCR, indexação e falhas. Exibir previsão a partir do ritmo real, sem prometer prazo no navegador |
| Isolamento e custo | Zero vazamento entre titulares e zero cobrança duplicada. Sem acesso à versão retirada | Repetir importação, queda no meio do lote, exclusão, revogação, timeout após despacho e cancelamento sintético |

**Escolha.** Eliminar a configuração que viole isolamento, integridade, procedência ou teto de gasto. Nas restantes, atribuir 50 pontos à qualidade, 25 ao custo total, 15 à latência e uso de memória e 10 à operação, licença e possibilidade de reversão. Comparar por estrato, com pesos de tráfego observados. Trocar o padrão só com ganho demonstrado em amostra reservada e sem piora crítica. Se os resultados forem semelhantes, manter a opção já instalada.

### 8. Roteiro de engenharia proposto

Uma entrega por vez, com flag desligada por padrão, prova reproduzível e parada se um critério falhar. Para execução futura, usar `superpowers:executing-plans` por etapa. Os caminhos que ainda não existem são propostas. Os testes abaixo são metas de implementação. O ensaio de pesquisa deste documento não os substitui.

**D0 · Gabarito, custos e base de comparação.** Esforço proposto de 3–5 dias de engenharia, mais o tempo de curadoria de Boni.

- [ ] Criar `scripts/bench-documentos.mjs` e `scripts/bench-documentos.test.ts`. A função `scorePage(expected, observed)` devolve erros, omissões, divergências críticas e métricas de ordem. Testar primeiro os pares 05/O5, defiro/indefiro, centavos e células trocadas.
- [ ] Rodar `pnpm exec vitest run scripts/bench-documentos.test.ts` antes e depois da implementação. Gerar entradas com `tests/e2e/fixtures/text-pdf.ts` e `scripts/generate-ocr-fixtures.mjs`. Tirar conteúdo privado dos relatórios.
- [ ] Medir a base em desktop e celular, com arquivos de 1 mil, 3 mil e 10 mil páginas e duas misturas de OCR. Congelar versões e decidir quais estratos exigem intervenção. Sem cobrir documentos reais autorizados, o resultado continua experimental.

**D1 · Leitor incremental digital.** 5–8 dias. Entrega local com limites explícitos e progresso.

- [ ] Criar `apps/web/src/documents/volume-reader.ts` e seu teste. Contrato proposto `readVolume(file, range, signal): AsyncIterable<PageResult>`. Cada resultado carrega o número físico, texto, blocos, estado e alertas. Testar cancelamento no lote 2, ausência de páginas duplicadas, PDF grande esparso, protegido, truncado e fora de ordem.
- [ ] Adaptar `pdf-text.ts`, `use-attachments.ts` e `agent-composer.tsx` para inspecionar a estrutura antes de materializar o texto, limitar memória e exibir cobertura. Um intervalo deve ser escolhido antes de processar um arquivo extenso. Manter o fluxo pequeno.
- [ ] Executar `pnpm exec playwright test --config playwright.legal-desk.config.ts` com um teste de 1.000 páginas. Conferir primeiras e últimas páginas, cancelamento sem requisição comercial, memória e retomada local. Rodar 3.000 e 10.000 no ensaio de carga fora da CI rápida.

**D2 · OCR seletivo e controle de qualidade.** 5–8 dias. A decisão de ligar OCR depende de evidência em documentos reais autorizados.

- [ ] Criar `apps/web/src/ocr/page-quality.ts` e testes para imagem central com cabeçalho digital, camada oculta duplicada, rotação, página em branco, manuscrito e tabela em duas colunas. Definir `classifyPage(signals): 'native' | 'mixed' | 'ocr' | 'blank' | 'review'`. Calibrar limiares com D0.
- [ ] Adaptar `browser-sources.ts`, `ocr-document.ts` e `tesseract-engine.ts`. Reutilizar o worker por lote, substituir somente regiões deficientes, preservar origem e indicação de incerteza. Limitar a fila e permitir interromper. O limite atual de 20 páginas continua valendo até a validação de um orçamento por lote e por sessão.
- [ ] Rodar `pnpm exec vitest run apps/web/src/ocr` e `pnpm exec playwright test --config playwright.attachments.config.ts`. Validar CER, campos críticos, páginas difíceis, ausência de rede externa e cancelamento. Manter a flag desligada nos estratos reprovados.

**D3 · Persistência e retomada isoladas.** 6–10 dias. Só depois da decisão sobre arquitetura e retenção.

- [ ] Criar testes de `packages/persistence/src/repositories/volume-repository.ts` para lote repetido, arquivo diferente no mesmo caso, duas abas, usuário de outro titular, página alterada, versão revogada e encerramento de conta.
- [ ] Propor manifesto, páginas, blocos e índice por migração aditiva em `packages/persistence/src/migrations/migration-runner.ts`, junto aos contratos em `packages/domain/src/contracts/`. `appendBatch(owner, volumeVersion, pages, idempotencyKey)` grava atomicamente texto e estado, rejeita sobreposição divergente e devolve intervalos confirmados. Lotes com até 25 páginas e limite adicional por bytes, ajustado à rota. Reutilizar guarda de escrita e autorização de caso.
- [ ] Expor as operações autorizadas pela API de casos e integrar a `apps/web/src/mesa/case-client.ts`. Incluir novas relações em `matter-purge-repository.ts` e `account-closure-repository.ts`. Exercitar SQLite e PostgreSQL descartáveis. Retomar após queda sem reler lotes confirmados quando o arquivo original for reapresentado.

**D4 · Busca, orçamento e prova citável.** 6–10 dias.

- [ ] Criar `packages/persistence/src/repositories/volume-search-repository.ts` com `searchEvidence(owner, scope, query, byteBudget)`. Primeiro testar trecho na página 9.999, folha impressa diferente, prova contrária, número com OCR duvidoso, versão excluída, pergunta sem resposta e tentativa de usar documento de outro caso.
- [ ] Integrar seleção e conferência em `native-case-task-repository.ts`, `apps/api/src/agentic-workspace/case-history-source.ts` e `apps/web/src/mesa/agent-checks.tsx`. Medir o pedido serializado antes da reserva e a fonte em cada chamada. Não enviar blocos fora da autorização. A execução não recebe o volume concatenado.
- [ ] Medir Recall@20, vínculo de citação e custo por resposta aceita. Conferir no leitor a fala da parte, o dispositivo e os trechos conflitantes. Se o resultado for parcial, informar a cobertura. Não habilitar pesquisa semântica por padrão.

**D5 · Carga, recuperação e piloto comercial.** 4–7 dias, mais janelas de validação e aceite.

- [ ] Simular primeiro 1, 10 e 50 importações concorrentes, com cancelamentos e retomadas. Medir tempo da API interativa, memória, fila, leituras do banco, crescimento do índice e custo. Pausar admissões antes de esgotar o orçamento. Conferir que uma consulta comum continua funcional sob carga.
- [ ] Cobrir reprocessamento após mudança de modelo, idempotência e recibos com transporte simulado em `apps/api/src/agentic-workspace/commercial-runtime.test.ts`. Rodar `pnpm build`, `pnpm lint`, `pnpm -r run typecheck`, `pnpm exec vitest run`, `pnpm test:postgres` em banco descartável e os dois E2E. Verificar restauração de versão sem perder o leitor do histórico.
- [ ] Se Boni autorizar exemplos e teto, usar primeiro um processo de 1.000 páginas, depois 3.000 e 10.000. Comparar entrega real com gabarito e custo final. Se a qualidade ficar abaixo do mínimo, voltar à última configuração aprovada. Não executar novamente chamadas pendentes.

**Estimativa de D0–D5.** 29–48 dias de engenharia para um piloto, com um executor e disponibilidade dos exemplos. Estimativa inicial, sujeita a revisão após D0. Não inclui curadoria, infraestrutura externa, contratação, piloto pago nem produção. Fechar cada etapa com diff, teste, evidência sanitizada e commit quando autorizado. Integrar apenas por PR. Não aplicar migração de produção junto com o deploy.

**Reversão.** Desligar novas importações por flag, manter leitura dos volumes já aceitos e histórico de cobranças, pausar fila, reconciliar lotes em andamento e validar compatibilidade de leitura antes de trocar imagem. Nunca voltar a um leitor que oculta fontes ou versões usadas em trabalhos existentes.

**Primeira decisão sugerida a Boni.** Priorizar D0 e D1 com PDFs sintéticos e os ambientes locais existentes. Depois decidir se autoriza uma amostra real para teste de qualidade da U6. Servidor privado, GPU, provedor externo, alteração de cobrança, retenção, migração e publicação ficam para decisões próprias e com teto de custo.
