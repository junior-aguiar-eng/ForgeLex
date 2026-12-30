# Operação da execução comercial

## Autorização e estado

Boni aprovou a base comercial de 30/10/2026 e depois determinou: “Conclua essas três pendências, valide tudo e integre à main. Com os checks aprovados e o fluxo completo funcionando, publique e ative a execução comercial.” Essa autorização substitui a restrição anterior de não ativar a oferta; não reabre o piloto histórico nem seus fundos.

Implementação integrada à `main`. Em 01/11/2026 a produção foi inspecionada e a API já tinha `FORGELEX_AGENTIC_WORKSPACE_ENABLED=true` e `FORGELEX_COMMERCIAL_EXECUTION_ENABLED=true`, interface agêntica no build, `OPENAI_API_KEY` no Secret Manager e a instância sempre ativa descrita abaixo, desde a revisão `commercial-7abf606` (30/10). A autorização de ativação consta acima; **o recibo próprio de publicação e ativação continua sem registro no repositório** (backup, flags, migrations, segredo, instância e ensaio sintético com teto comercial). A publicação de 02/11 (`025f6dd`) preservou essa configuração sem alterá-la: [recibo](2026-11-02-publication.md). A governança mantém Boni como único avaliador e aprovador humano.

## Publicação e ativação do editor comercial em 05 e 06/11/2026

Em 05/11, a publicação da revisão `a5d9762` na API e no serviço de encerramento
preservou `FORGELEX_EDITORIAL_COMMERCIAL_ENABLED=false` nos dois serviços após
o backup e a aplicação das migrations 0037/0038. [Recibo de 05/11](2026-11-05-publication.md).

Em 06/11, com autorização de Boni, a flag passou a `true` nos dois serviços
por alteração de configuração. A mudança está no [recibo de ativação de 06/11](2026-11-06-editorial-activation.md).
Consulte o [estado publicado](../../../PENDENCIAS.md) para a configuração registrada mais recente.

A implementação editorial usa a política abaixo, com comando, reserva e recibo
independentes. Boni decidiu cobrar a revisão concluída, validada e persistida
mesmo quando não houver sugestões; falha sem proposta utilizável não gera
cobrança. Leitura do histórico não inicia outro comando. Publicar o código
não autoriza ativação editorial nem um novo ensaio pago.

## Fluxo e preço

A versão comercial faz parte da autorização de cada execução. A [última publicação documentada](../../../PENDENCIAS.md#estado-publicado-atual)
antecede a mudança da #238. Conferir a revisão em tráfego antes de aplicar os limites a um incidente.

| Política | Tempo por chamada | Saída do redator | Demais papéis | Provedor / observação |
| --- | --- | --- | --- | --- |
| `commercial-brl-2026-11-10-v2` | 30 s | 2.048 tokens | 2.048 tokens | OpenAI `gpt-6.1-sol` |
| `commercial-brl-2026-12-05-v3` | 90 s | 4.096 tokens | 2.048 tokens | OpenAI `gpt-6.1-sol` |
| `commercial-brl-2026-12-29-v4` | 90 s | 4.096 tokens | 2.048 tokens | Anthropic `claude-sonnet-5-6` (Messages API direta; escrita de cache 5 min a 1,25×) |

Nas duas versões, a reserva é de R$ 11,50 e o mínimo com entrega utilizável é R$ 0,50. O teto de inferência por
trabalho é US$ 0,60. Valem até 24 chamadas, 128.000 bytes por requisição e cinco minutos desde a primeira
autorização. A v1 histórica reservava R$ 5,00, com teto de US$ 0,25 e requisição de até 64.000 bytes.

O preço aparece antes de cada trabalho, resposta, correção ou continuação paga. Navegar, ler, editar e exportar
não autorizam envio. Uma repetição conserva a chave. O recibo distingue reserva, cobrança, liberação e crédito
promocional expirado. Não há pesquisa paga adicional, ferramentas hospedadas, provedor alternativo ou repetição
automática pelo SDK.

Uma execução ativa por conta. Os limites de R$ 20 por dia e R$ 100 por mês incluem reservas e seguem o fuso
`America/Fortaleza`. Trabalho encerrado sem cobrança, mas com consumo medido, conta nos limites pelo preço
que teria, entre o mínimo e a reserva. Trabalho sem consumo medido não conta.

A reserva BRL é descontada do saldo disponível sob o mesmo lock usado por consultas, créditos e reembolsos. A medição operacional é em micro-USD e não consome o ledger sintético do piloto. Tokens normalizados e tarifa persistida permitem comprovar o cálculo; custo externo desconhecido permanece desconhecido.

## Troca de política comercial e reversão

A correção da [etapa 17](../../architecture/2026-11-10-mesa-guiada-execucao.md#etapa-17) permite listar,
ocultar e restaurar conversas comerciais v2 e v3 do titular, com o provedor e modelo dessas versões.
Ela não migra recibos nem habilita execução, resposta, correção, continuação ou cancelamento por outra política.

Antes da troca, em qualquer direção, conferir a revisão de origem e a candidata. Suspender novas admissões
durante a conferência final. Verificar tanto trabalhos da Mesa como editoriais. Cruzar execuções e reservas
pelo identificador da execução e pela política gravada. Uma pergunta em espera pode já ter liberado a reserva.

- Concluir trabalhos em fila e em andamento com a revisão de origem. Aguardar liquidação e liberação das reservas.
  Se for o caso, usar o cancelamento autorizado na própria revisão e conferir o recibo.
- Resolver perguntas em espera na versão de origem ou cancelar com anuência do titular. Não responder nem repetir
  chamadas automaticamente. Conferir admissões em espera, chamadas autorizadas, consumo incerto e liberações pendentes.
- Repetir a consulta antes de mover o tráfego. Adiar a troca se houver trabalho incompatível, chamada incerta,
  reserva sem desfecho ou dúvida sobre o isolamento entre revisões. Registrar contagens e referências sanitizadas.
- Conferir Recentes, lixeira, detalhe, entrega e recibo na candidata com dados sintéticos. Restaurar admissões
  apenas após confirmar a revisão em tráfego. A leitura do histórico não exige nova reserva.

**Reversão.** A imagem antiga de 05/12 não contém o leitor compatível. Para voltar à política v2 após a criação
de histórico v3, validar um artefato v2 que inclua a correção e os contratos de fluxo e diário em uso. Repetir
a conferência acima. O ensaio local de compatibilidade não substitui o teste da imagem exata antes da publicação.

## Cancelamento e recuperação

### Pesquisa STJ incluída — implementação de 01/11, publicada em 05/11/2026

Boni decidiu nesta conversa incluir a pesquisa STJ no teto do trabalho, sem
cobrança separada. A implementação integrada pela PR #103 injeta o índice
jurisprudencial persistido existente no runtime comercial e permite somente
`research.search_case_law`, `research.get_authority` e `research.verify_authority`
além das ferramentas nativas já permitidas. A composição produtiva continua
restrita ao STJ e exige o data plane persistido; não consulta outro provedor
quando esse índice está indisponível. O piloto mantém sua allowlist anterior.

Essas leituras não passam pela cobrança avulsa de pesquisa. A reserva, a fórmula
de preço e os limites financeiros comerciais permanecem os mesmos; cada chamada
OpenAI continua medida. As ferramentas respeitam 12 chamadas por etapa e 48 por
trabalho, além do prazo do worker. Acesso, execução, cancelamento e reserva são
conferidos antes e depois de cada consulta. A seleção original é revalidada
separadamente das autoridades recuperadas antes de cada envio ao modelo.

Essa implementação integra a imagem publicada em 05/11. A publicação não
repetiu ensaio pago dessa pesquisa; a evidência abaixo é da validação local.
[Resultados e limites da validação](../../architecture/2026-11-01-forgelex-3-pending-local.md).

### Fechamento da reserva

O [grafo adaptativo local](../../architecture/2026-11-01-forgelex-3-adaptive-graph.md)
mantém a mesma reserva e as mesmas chamadas comerciais medidas. Um refinamento
gera nós novos no journal; não repete nós já confirmados nem chamadas incertas.
Há no máximo um ciclo de refinamento e dez execuções de papéis, incluindo o
planejamento, subordinados aos limites de ferramentas, inferência e duração.
Contratos v1 do incremento 1 retomam pelo caminho legado; novos trabalhos usam
v2. Antes de publicar ou voltar a uma imagem só v1, drenar/separar os trabalhos
v2. Esta implementação local não comprova ativação em produção.

Sem entrega utilizável: zero cobrança ao cliente. WAITING_USER fecha a reserva anterior sem cobrança quando não houver entrega; a resposta é um novo trabalho com autorização própria. Antes de consumir a pergunta, a resposta confere saldo, limites, execução ativa e conciliação pendente; se a nova reserva seria recusada, a pergunta permanece respondível. Uma entrega parcial utilizável pode ser cobrada pelo consumo comprovado dentro do teto.

**O que é entrega utilizável (decisão de Boni, M6).** O critério é positivo e estrutural: afirmação fundamentada em fonte da própria entrega, minuta com seções (`create_document`) ou matriz probatória com vínculo documental conferido (`analyze_evidence`). Apontamentos (`findings`) nunca tornam uma entrega cobrável sozinhos, qualquer que seja o código: o modelo os escreve livremente e, nas evidências gravadas, quase todos declaram limitações (por exemplo `DADOS_NAO_INFORMADOS`, `LIMITES_DO_CORPUS`), o que nenhuma lista de códigos classifica de forma estável. Consequência conhecida: uma revisão cujo único resultado seja um apontamento, sem afirmação fundamentada, não é cobrada. A revisão editorial tem critério próprio (resultado validado pelo contrato), em `editorial-commercial-runtime.ts`.

Uma chamada comprovadamente não enviada é VOID. Após dispatch sem usage válido, fica UNCERTAIN; não há repetição automática nem débito estimado ao usuário. Essa obrigação operacional bloqueia novos trabalhos da conta até conciliação com evidência, sem alterar a cobrança já finalizada. Os métodos internos de conciliação não possuem endpoint de autoaprovação ao cliente.

### Cancelamento cooperativo (decisão de Boni, 01/11/2026)

Cancelar durante uma chamada ao provedor **não a aborta**. O pedido é gravado no job (`cancelRequestedAt`); a chamada em voo termina e é liquidada, a chamada seguinte é recusada antes do envio (fica VOID) e, em seguida, o trabalho vira CANCELLED. Sem entrega utilizável, nada é cobrado e a reserva é liberada; a conta não fica incerta. Enquanto isso, a tela mostra "Cancelando assim que a etapa em andamento terminar…". O teto por chamada depende da política da execução (30 segundos na v2 e 90 na v3): se estourar, a chamada fica UNCERTAIN como antes. Se o worker morrer com o pedido gravado, a expiração do lease aplica o cancelamento. Sem chamada em voo, o cancelamento continua imediato.

### Conciliação de chamada incerta

**Antes de decidir**, confirmar ambiente, backup e chamada exata. Para o [incidente de 05/12](../../../PENDENCIAS.md#incidente-consumo),
listar primeiro em leitura e confrontar identificadores e horário com o consumo do redator no provedor.
Se já estiver resolvida, não repetir a operação. Sem prova suficiente, manter a pendência.

**Prévia corrigida na etapa 18.** Usar o script e o pacote compilado da mesma revisão. Sem `--apply`, a
simulação retorna `DRY_RUN`, o plano e `projectedCall`. O campo `actualMicroUsd` nessa projeção representa o
custo estimado do provedor segundo a política gravada, em milionésimos de dólar. A prévia não altera o recibo,
não libera a conta e não cobra o cliente. Uma operação concorrente pode invalidá-la antes da aplicação.

Informar contagens inteiras não negativas em base decimal para `usage`. O cache não pode superar a entrada.
A referência da evidência deve ter de 8 a 200 caracteres após remover espaços nas pontas. A validação confere o
formato da referência e os limites da chamada. A confirmação do conteúdo da prova cabe a Boni. Para
`not-dispatched`, omitir contagens. Se a aplicação indicar que a chamada já foi resolvida, consultar a lista
e o recibo antes de tomar outra decisão.

Quem decide e executa é Boni, com evidência externa do uso (registro do provedor). Timeout, queda de rede ou reinício no meio do envio, ou cancelamento que estoure o teto da chamada, deixam a chamada UNCERTAIN e bloqueiam novos trabalhos de todo o tenant. O comando abaixo lista (somente leitura) e, só com `--apply`, resolve uma chamada UNCERTAIN; nunca chama o provedor nem cobra o cliente, e recusa chamadas AUTHORIZED, que podem estar em voo.

```bash
node scripts/reconcile-commercial-call.mjs --tenant <tenant>
node scripts/reconcile-commercial-call.mjs --tenant <tenant> --user <usuario> --execution <id> --call <callId> \
  --evidence <referencia-da-prova> --resolve usage --input <n> --output <n> [--cached <n>] [--apply]
node scripts/reconcile-commercial-call.mjs --tenant <tenant> --user <usuario> --execution <id> --call <callId> \
  --evidence <referencia-da-prova> --resolve not-dispatched [--apply]
```

`usage` registra o consumo comprovado (custo operacional medido); `not-dispatched` só vale com prova de que nenhuma requisição chegou ao provedor. A referência da prova fica na chamada até o encerramento da conta. Rodar primeiro sem `--apply`, conferir o plano e usar o banco indicado em `DATABASE_URL` após backup e identificação do ambiente.

Depois de uma conciliação autorizada, consultar novamente as pendências e conferir o recibo, a liberação da
reserva e o estado do trabalho. Registrar o resultado sem conteúdo jurídico ou credenciais. Não reenviar
um pedido pago como verificação automática.

Na revisão da [etapa 19](../../architecture/2026-11-10-mesa-guiada-execucao.md#etapa-19), o trabalho pode
continuar em `RECONCILIATION` até a exclusão. A transação confere titularidade, término da execução e do
recibo, reserva integralmente contabilizada, ausência de trabalhador ativo e resolução de todas as chamadas.
Com retenção vigente ou pendência, preservar o conteúdo e investigar o motivo. Não alterar o estado do
trabalho manualmente. Na restauração, resolver o bloqueio antes de reabrir o serviço.

Admissões têm prazo persistente de 120 segundos. Somente a varredura periódica, com rechecagem transacional do estado/prazo, expira admissão WAITING abandonada; READY/RUNNING e admissões recentes são preservados. Falhas/retries concorrentes não são donos do comando idempotente e não podem cancelá-lo por leitura antiga. Uma falha nessa janela pode manter a reserva por até 120 segundos, sem envio ou cobrança.

Terminal financeiro usa job budgetReleasePending durável; a interface atualiza o recibo até finalizar e oferece consulta manual após falhas repetidas. Reiniciar não autoriza repetir dispatch incerto.

## Retenção

A migration billing-ledger-0010-commercial-inference cria commercial_executions e commercial_calls. Não contêm textos jurídicos ou chaves do provider. Encerramento bloqueia operações ACTIVE/AUTHORIZED e só minimiza depois de a reserva estar distribuída entre cobrança, liberação e promoção expirada. Incerteza operacional terminal pode ser conservada pseudonimizada, sem fabricar custo efetivo. Preservar valores, tarifa e usage numéricos; remover hashes de entrada, chaves e associações pessoais diretas. O expurgo de casos continua removendo conteúdo privado, sem apagar prova financeira necessária.

## Configuração e publicação

- FORGELEX_AGENTIC_WORKSPACE_ENABLED=true e FORGELEX_COMMERCIAL_EXECUTION_ENABLED=true habilitam a composição comercial no servidor; FORGELEX_CLOSED_PILOT_ENABLED=false.
- VITE_FORGELEX_AGENTIC_WORKSPACE_ENABLED=true habilita a entrada web no build. Para documentos/minutas no editor, VITE_FORGELEX_CASE_WORKSPACE_ENABLED=true.
- OPENAI_API_KEY deve vir do Secret Manager, com acesso somente da identidade da API. Boni autorizou reutilizar a chave existente e esse destino. Nunca embutir chave no build, frontend, logs, Git ou comando público.
- Banco durável e migrations verificadas no startup; modo comercial nunca aplica migrations implicitamente. FORGELEX_AUTO_MIGRATE=false. Aplicar somente migration pendente explicitamente, após backup e identificação de banco/journal.
- O serviço privado de encerramento permanece sem execução comercial, sem chave OpenAI e com suas configurações operacionais preservadas.

A API publicada foi inspecionada com 1 vCPU, 512 MiB, cobrança por requisição, mínimo zero e timeout de 60 s. Essa configuração não garante trabalho em segundo plano quando a aba/stream fecha. Antes de ativar o worker comercial, configurar CPU durante toda a vida da instância, mínimo de uma instância e timeout compatível, ou arquitetura equivalente validada. Boni autorizou expressamente “Autorizar uma instância sempre ativa”, após conhecer a referência de cerca de US$ 50/mês, antes de franquias e descontos e sujeita à região e à fatura. A configuração aprovada mantém 1 vCPU e 512 MiB, mínimo de uma instância no serviço, CPU sempre disponível e timeout de 360 s, preservando limites máximos, IAM e rede. Essa decisão está aprovada. Em 01/11/2026 a API de produção foi observada com 1 vCPU, 512 MiB, mínimo de uma instância, CPU sempre alocada (sem throttling), máximo de duas instâncias e timeout de 360 s, o que corresponde ao aprovado; o recibo da aplicação continua sem registro. [Cobrança do Cloud Run](https://docs.cloud.google.com/run/docs/configuring/billing-settings), [preços](https://cloud.google.com/run/pricing).

## Verificações reproduzíveis

- Testes de serviço financeiro, runtime/provider, UI e retenção no Vitest, sem chave real.
- node scripts/smoke-commercial-inference-postgres.mjs, com FORGELEX_ACCOUNT_CLOSURE_TEST_ADMIN_URL apontando exclusivamente a PostgreSQL local descartável. Prova disputa de recarga/débito/reembolso com escrow em duas conexões, admissão única e liquidação idempotente.
- pnpm exec playwright test --config playwright.agentic-workspace.config.ts: mantém piloto e trabalho anterior e cobre consentimento/comprovante comercial.
- pnpm exec playwright test --config playwright.agentic-commercial-flow.config.ts: navegador, API, SDK/transporte sintético, reserva/cobrança/liberação persistentes e reload sem nova cobrança. Não faz HTTP à OpenAI.

A última prova real de publicação deverá vincular commit, digest, revisões, flags, migration, backup, autenticação, uma execução sintética de Boni com teto comercial, recibo e monitoramento. Exemplos sintéticos e CI não comprovam qualidade jurídica geral; revisão humana permanece obrigatória.

## Registros operacionais

Falhas antes silenciosas agora geram JSON estruturado no stdout: `agentic.worker_tick.failed` e `agentic.admission_sweep.failed` (repetições do mesmo código, no máximo uma por minuto), `agentic.budget_release.failed` (liquidação financeira pendente, repetida a cada 30 s até concluir), `agentic.execution.failed`, `agentic.request.failed` e `agentic.stream.failed`. Só códigos estáveis são gravados (`errorCode`); mensagens livres viram `UNEXPECTED_ERROR`. Um alerta em `agentic.budget_release.failed` identifica reserva retida sem depender de reclamação do cliente.
## Análise probatória local — incremento de 01/11/2026

A ação `analyze_evidence` usa estado v3 e entrega matriz/cronologia candidatas,
sem adotar fatos no caso. Só é utilizável para cobrança quando contém uma
afirmação vinculada a trecho documental conferido; matriz só com relatos libera
a reserva. Preço, teto e pesquisa incluída seguem a política existente.
Ver [implementação e validação](../../architecture/2026-11-01-forgelex-3-evidence.md).
Não implica habilitação em produção. Checkpoints v3 exigem imagem compatível;
as tarefas anteriores continuam usando os contratos v1/v2.

## Tamanho do texto (v2, 10/11/2026)

- Texto de entrada: até 100.000 caracteres (e 112.000 bytes em UTF-8) por fonte e como contexto escrito, cerca de 30 páginas. A conferência ocorre na entrada, antes de qualquer reserva: acima disso a API responde `COMMERCIAL_INPUT_TOO_LARGE`, a tela pede um trecho menor e nada é cobrado.
- Pedido ao provedor: até 128.000 bytes, que inclui o texto, as instruções, as ferramentas e os resultados das rodadas anteriores. Acima disso a chamada é recusada antes de reservar, com `COMMERCIAL_REQUEST_TOO_LARGE` (distinto de `COMMERCIAL_REQUEST_INVALID`, que é pedido malformado). O log `commercial_request_too_large` traz só `executionId`, `bytes` e `limitBytes`, nunca o conteúdo.
- Estimativa da reserva por chamada: `(bytes + 8.192) * 2 + 2.048 * 10` micro-USD; desde a v3 (05/12/2026), só o redator reserva 4.096 tokens de saída em vez de 2.048. Um token ocupa ao menos um byte, então os bytes serializados limitam os tokens de entrada; 8.192 cobre o enquadramento do provedor. Na v1 era `bytes * 2` em vez de `bytes`. A cobrança continua sendo o uso medido; a estimativa só reserva risco.
- O teto de US$ 0,60 vale para o trabalho inteiro (soma das chamadas, usando o custo medido das já liquidadas e a estimativa da nova). A reserva de R$ 11,50 cobre US$ 0,60 a R$ 18,00 por dólar mais a parcela fixa de R$ 0,25 (R$ 11,05). Limite diário (R$ 20) e mensal (R$ 100) não mudaram; como a reserva cresceu, o diário admite cerca de dois trabalhos grandes por dia.
- O piloto fechado (`real-provider.ts`) não mudou e continua com 64.000 bytes por pedido.
