import { createHash } from 'node:crypto';
import { expect, it, vi } from 'vitest';
import { FinalEditorGenerator } from '@forgelex/legal-workflows';
import { FinalEditorialContextSchema } from '../../../../packages/legal-agents/src/index.js';
import { createFinalEditorAnthropicRuntime } from './final-editor-provider.js';

const hash = (value: unknown) => createHash('sha256').update(JSON.stringify(value)).digest('hex');
function fixture(duplicate = false) {
  const owner = { tenantId: 'editorial', userId: 'boni' };
  const target = { draftId: 'draft', versionId: 'version' };
  const document = {
    title: 'Minuta',
    documentType: 'Manifestação',
    sections: [{ title: 'Pedido', content: 'Pedido condicionado.', sourceIds: ['s'] }],
  };
  const identity = {
    contractVersion: '1.0.0',
    contextId: 'context',
    contextRevision: 1,
    deliveryId: 'delivery',
    ...target,
    documentHash: hash(document),
  };
  const context = FinalEditorialContextSchema.parse({
    ...identity,
    document,
    sources: [
      {
        id: 's',
        kind: 'NORM',
        text: 'Norma sintética.',
        contentHash: createHash('sha256').update('Norma sintética.').digest('hex'),
      },
    ],
    claims: [],
    supportAudit: [],
    requirements: [],
    findings: [],
  });
  const proposal = {
    ...identity,
    status: 'LIMITED',
    humanReviewRequired: true,
    legalAssessment: 'NOT_EVALUATED',
    changes: [],
    substantiveSuggestions: [],
    limitations: ['Conferir suporte.'],
  };
  const load = vi.fn(async () => structuredClone(context));
  let dispatched = false;
  const finance = {
    authorizeCall: vi.fn(async () => {
      const shouldExecute = !dispatched;
      dispatched = true;
      return { shouldExecute };
    }),
    settleCall: vi.fn(async () => ({ status: 'SETTLED' })),
    markUncertain: vi.fn(async () => ({})),
    markNotDispatched: vi.fn(async () => ({})),
  };
  const transport = vi.fn(async (_url: unknown, _init?: RequestInit) => {
    const blocks = duplicate
      ? [
          { id: 'toolu_editorial', name: 'forgelex_editorial_submit', input: proposal },
          { id: 'toolu_extra', name: 'forgelex_editorial_submit', input: { ...proposal, humanReviewRequired: false } },
        ]
      : [{ id: 'toolu_editorial', name: 'forgelex_editorial_submit', input: proposal }];
    const frames = [
      {
        event: 'message_start',
        data: {
          type: 'message_start',
          message: {
            id: 'msg_editorial',
            model: 'claude-sonnet-5-6',
            usage: { input_tokens: 100, cache_creation_input_tokens: 0, cache_read_input_tokens: 0, output_tokens: 1 },
          },
        },
      },
      ...blocks.flatMap((b, index) => [
        {
          event: 'content_block_start',
          data: {
            type: 'content_block_start',
            index,
            content_block: { type: 'tool_use', id: b.id, name: b.name, input: {} },
          },
        },
        {
          event: 'content_block_delta',
          data: {
            type: 'content_block_delta',
            index,
            delta: { type: 'input_json_delta', partial_json: JSON.stringify(b.input) },
          },
        },
        { event: 'content_block_stop', data: { type: 'content_block_stop', index } },
      ]),
      {
        event: 'message_delta',
        data: { type: 'message_delta', delta: { stop_reason: 'tool_use' }, usage: { output_tokens: 20 } },
      },
      { event: 'message_stop', data: { type: 'message_stop' } },
    ];
    return new Response(
      frames.map((frame) => `event: ${frame.event}\ndata: ${JSON.stringify(frame.data)}\n\n`).join(''),
      { headers: { 'content-type': 'text/event-stream' } },
    );
  });
  const createRuntime = () =>
    createFinalEditorAnthropicRuntime({
      apiKey: 'synthetic-no-network',
      executionId: 'editorial-authorized-command',
      owner,
      context,
      editor: { load },
      finance: finance as any,
      transport,
    });
  const runtime = createRuntime();
  const generator = new FinalEditorGenerator({ load }, runtime);
  const generate = () => generator.generate(owner, 'delivery', target);
  return { owner, target, context, proposal, load, finance, transport, runtime, createRuntime, generate };
}

it('conecta SDK real com transporte simulado, reserva antes de enviar e entrega uma proposta', async () => {
  const f = fixture();
  const result = await f.generate();
  expect(result.mode).toBe('REAL');
  expect(result.proposal).toEqual(f.proposal);
  expect(f.transport).toHaveBeenCalledOnce();
  expect(f.finance.authorizeCall.mock.invocationCallOrder[0]).toBeLessThan(f.transport.mock.invocationCallOrder[0]);
  expect(f.finance.settleCall).toHaveBeenCalledOnce();
  const sent = JSON.parse(String(f.transport.mock.calls[0][1]?.body));
  expect(sent).toMatchObject({
    model: 'claude-sonnet-5-6',
    max_tokens: 2048,
    stream: true,
    tool_choice: { type: 'auto', disable_parallel_tool_use: true },
  });
  expect(sent.tools.map((tool: any) => tool.name)).toEqual(['forgelex_editorial_submit']);
  expect(f.load.mock.calls.length).toBeGreaterThanOrEqual(4);
});

it('recriar runtime não repete chamada reservada no mesmo comando financeiro', async () => {
  const f = fixture();
  await f.generate();
  const restarted = new FinalEditorGenerator({ load: f.load }, f.createRuntime());
  await expect(restarted.generate(f.owner, 'delivery', f.target)).rejects.toThrow();
  expect(f.transport).toHaveBeenCalledOnce();
  const calls = f.finance.authorizeCall.mock.calls as any[];
  expect(calls[0][2].callId).toBe(calls[1][2].callId);
});

it('não envia depois de revogação, mudança de contexto ou reserva recusada', async () => {
  for (const kind of ['access', 'context', 'budget']) {
    const f = fixture();
    if (kind === 'access') f.load.mockRejectedValue(new Error('ACCESS_REVOKED'));
    if (kind === 'context') f.context.document.sections[0].content = 'Outro texto.';
    if (kind === 'budget') f.finance.authorizeCall.mockRejectedValue(new Error('BUDGET_EXCEEDED'));
    await expect(f.generate()).rejects.toThrow();
    expect(f.transport).not.toHaveBeenCalled();
  }
});

it('marca custo incerto sem repetição quando o transporte perde a resposta', async () => {
  const f = fixture();
  f.transport.mockRejectedValue(new Error('lost response'));
  await expect(f.generate()).rejects.toThrow();
  expect(f.transport).toHaveBeenCalledOnce();
  expect(f.finance.markUncertain).toHaveBeenCalledOnce();
  expect(f.finance.settleCall).not.toHaveBeenCalled();
});

it('recusa segunda submissão inválida sem descartar o custo medido', async () => {
  const f = fixture(true);
  await expect(f.generate()).rejects.toThrow();
  expect(f.finance.settleCall).toHaveBeenCalledOnce();
  expect(f.finance.markUncertain).not.toHaveBeenCalled();
});
