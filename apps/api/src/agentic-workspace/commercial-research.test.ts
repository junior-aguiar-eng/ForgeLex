import { createHash, randomUUID } from 'node:crypto';
import Fastify from 'fastify';
import { afterEach, expect, it, vi } from 'vitest';
import {
  createDatabase,
  runPersistenceMigrations,
  MatterRepository,
  LegislationRepository,
} from '@forgelex/persistence';
import { LegislationCatalog } from '@forgelex/source-catalog';
import { IndexedLegislationProvider } from '@forgelex/source-providers';
import { LegislationService } from '@forgelex/legal-data';
import { LedgerService, COMMERCIAL_POLICY_VERSION } from '@forgelex/billing-ledger';
import { createFixtureResearchService, NativeCaseContextService } from '@forgelex/legal-tools';
import { AuthAdapter } from '../auth/fastify-auth.js';
import { createCommercialRuntime } from './commercial-runtime.js';
import { registerAgenticWorkspace } from './execution-routes.js';

const owner = { tenantId: 'included-research', userId: 'boni' };
const cleanup: (() => Promise<void>)[] = [];
afterEach(async () => {
  for (const close of cleanup.splice(0)) await close();
});

async function fixture(
  beforeTool?: (name: string, f: any) => Promise<void>,
  refine = false,
  probatory?: 'document' | 'user',
  normative?: 'absent' | 'available',
) {
  const c = await createDatabase({ url: 'file::memory:' });
  await runPersistenceMigrations(c.client);
  const ledger = new LedgerService(c.db, c.client);
  await ledger.runMigrations();
  await ledger.provisionAccount(owner.tenantId, { paidBalanceCents: 2000, promotionalBalanceCents: 0 });
  const researchService = createFixtureResearchService();
  const authority = (await researchService.searchCaseLaw({ query: 'vazamento', court: 'STJ', limit: 1 })).items[0]!;
  const search = vi.spyOn(researchService, 'searchCaseLaw');
  const verify = vi.spyOn(researchService, 'verifyAuthority');
  const authorizeOwner = vi.fn(async () => {});
  const packets: any[] = [];
  const provision = { normId: 'fixture-law', provisionId: 'art-1', selector: { kind: 'CURRENT' as const } };
  const normText = 'Texto normativo sintético. '.repeat(640).trim();
  let legislationProvider: IndexedLegislationProvider | undefined;
  if (normative === 'available') {
    const repository = new LegislationRepository(c.db);
    const officialUrl = 'https://www.planalto.gov.br/fixture-not-a-real-law.htm';
    const catalog = new LegislationCatalog([
      {
        sourceId: 'synthetic',
        normId: provision.normId,
        provisionIds: [provision.provisionId],
        officialUrl,
        currentVersionId: 'v1',
      },
    ]);
    const contentHash = createHash('sha256').update(normText).digest('hex');
    await new LegislationService(repository, (n, p) => catalog.find(n, p)).ingest({
      document: {
        sourceId: 'synthetic',
        normId: provision.normId,
        provisionId: provision.provisionId,
        versionId: 'v1',
        text: normText,
        officialUrl,
        capturedAt: '2026-10-26T00:00:00Z',
        effectiveFrom: '2000-01-01',
        effectiveTo: null,
        contentHash,
        snapshotHash: contentHash,
        start: 0,
        end: normText.length,
        curationEvidence: 'synthetic-curation-only',
      },
      snapshotText: normText,
    });
    legislationProvider = new IndexedLegislationProvider(repository, catalog);
  }
  const transport = vi.fn(async (_url: unknown, init?: RequestInit) => {
    const body = JSON.parse(String(init?.body));
    const systemText = Array.isArray(body.system)
      ? body.system.map((p: any) => p.text ?? '').join('\n\n')
      : String(body.system ?? '');
    const policy = JSON.parse(systemText.split('\n\n')[0]);
    const role = policy.profile.role;
    const messages = body.messages;
    const user = messages.find((item: any) => item.role === 'user' && typeof item.content === 'string');
    const packet = JSON.parse(user.content).untrustedContext;
    packets.push({
      role,
      packet,
      tools: body.tools.map((tool: { name: string }) => tool.name),
      researchCapabilities: policy.researchCapabilities,
    });
    const calls = messages
      .flatMap((item: any) => (Array.isArray(item.content) ? item.content : []))
      .filter((block: any) => block.type === 'tool_use')
      .map((block: any) => block.name);
    const researchName = normative
      ? role === 'legal-researcher' &&
        body.tools.some((tool: { name: string }) => tool.name === 'forgelex_research_get_legislation')
        ? 'forgelex_research_get_legislation'
        : undefined
      : role === 'legal-researcher'
        ? 'forgelex_research_search_case_law'
        : role === 'authority-verifier'
          ? 'forgelex_research_verify_authority'
          : undefined;
    const name =
      researchName && !calls.includes(researchName)
        ? researchName
        : !normative && role === 'legal-researcher' && !calls.includes('forgelex_research_get_authority')
          ? 'forgelex_research_get_authority'
          : 'forgelex_task_submit';
    if (beforeTool) await beforeTool(name, f);
    const result: any =
      role === 'legal-orchestrator'
        ? {
            action: probatory ? 'analyze_evidence' : refine ? 'review_text' : 'research_question',
            requiresCaseLaw: !normative && !refine && !probatory,
            requiresNorms: Boolean(normative),
            requiresProcedure: false,
            issues: [{ id: 'issue', statement: 'Questão sintética', sourceIds: [packet.sources[0].id] }],
            gaps: [],
          }
        : {
            coveredIssueIds: ['issue'],
            requirements: [],
            findings: [],
            ...(refine && role === 'adversarial-reviewer' && packet.routing.nodeId.endsWith(':0')
              ? {
                  capabilityRequests: [
                    {
                      capability: 'CASE_LAW_RESEARCH',
                      reason: 'MISSING_LEGAL_BASIS',
                      issueIds: ['issue'],
                      sourceIds: [packet.sources[0].id],
                    },
                  ],
                }
              : {}),
            claims:
              !normative && role === 'legal-researcher'
                ? [
                    {
                      id: 'claim',
                      classification: 'INFERENCE',
                      statement: 'Proposição sintética.',
                      sourceIds: [authority.id],
                    },
                  ]
                : [],
            supportChecks:
              !normative && role === 'authority-verifier'
                ? [
                    {
                      claimId: packet.priorResults['legal-researcher'].claims[0].id,
                      sourceId: authority.id,
                      quote: authority.syllabus.slice(0, 100),
                      assessment: 'SUPPORTED',
                    },
                  ]
                : [],
          };
    if (probatory && role === 'matter-analyst') {
      const source = packet.sources.find((s: any) => s.kind === 'DOCUMENT') ?? packet.sources[0];
      result.claims = [
        {
          id: 'claim',
          classification: 'ALLEGATION',
          statement: 'O material relata pagamento.',
          sourceIds: [source.id],
        },
      ];
      result.evidenceAnalysis = {
        rows: [
          {
            id: 'row',
            claimId: 'claim',
            issueIds: ['issue'],
            references: [{ sourceId: source.id, quote: source.text, start: 0, relation: 'SUPPORTS' }],
            gaps: [],
          },
        ],
        chronology: [],
        contradictions: [],
      };
    }
    const args = name.endsWith('search_case_law')
      ? { query: 'vazamento', court: 'STJ', limit: 1 }
      : name.endsWith('verify_authority') || name.endsWith('get_authority')
        ? { court: 'STJ', processNumber: authority.processNumber }
        : name.endsWith('get_legislation')
          ? provision
          : result;
    const id = randomUUID().replaceAll('-', '');
    const done = calls.includes('forgelex_task_submit');
    const frames = [
      {
        event: 'message_start',
        data: {
          type: 'message_start',
          message: {
            id: 'msg_' + id,
            model: 'claude-sonnet-5-6',
            usage: { input_tokens: 100, cache_creation_input_tokens: 0, cache_read_input_tokens: 0, output_tokens: 1 },
          },
        },
      },
      ...(done
        ? [
            {
              event: 'content_block_start',
              data: { type: 'content_block_start', index: 0, content_block: { type: 'text', text: 'Concluído.' } },
            },
            { event: 'content_block_stop', data: { type: 'content_block_stop', index: 0 } },
          ]
        : [
            {
              event: 'content_block_start',
              data: {
                type: 'content_block_start',
                index: 0,
                content_block: { type: 'tool_use', id: 'toolu_' + id, name, input: {} },
              },
            },
            {
              event: 'content_block_delta',
              data: {
                type: 'content_block_delta',
                index: 0,
                delta: { type: 'input_json_delta', partial_json: JSON.stringify(args) },
              },
            },
            { event: 'content_block_stop', data: { type: 'content_block_stop', index: 0 } },
          ]),
      {
        event: 'message_delta',
        data: {
          type: 'message_delta',
          delta: { stop_reason: done ? 'end_turn' : 'tool_use' },
          usage: { output_tokens: 20 },
        },
      },
      { event: 'message_stop', data: { type: 'message_stop' } },
    ];
    return new Response(
      frames.map((frame) => `event: ${frame.event}\ndata: ${JSON.stringify(frame.data)}\n\n`).join(''),
      { headers: { 'content-type': 'text/event-stream' } },
    );
  });
  const environment = {
    FORGELEX_AGENTIC_WORKSPACE_ENABLED: 'true',
    FORGELEX_COMMERCIAL_EXECUTION_ENABLED: 'true',
    FORGELEX_DATABASE_URL: 'file:synthetic.sqlite',
    ...(normative ? { FORGELEX_DESK_GUIDANCE_ENABLED: 'true' } : {}),
  };
  const dependencies = {
    apiKey: 'synthetic',
    transport,
    authorizeOwner,
    researchService,
    legislationProvider,
  };
  const commercial = await createCommercialRuntime(c.db, c.client, environment, dependencies);
  const auth = new AuthAdapter({
    verify: async () => ({
      ...owner,
      subjectId: 'boni',
      roles: ['lawyer'],
      scopes: ['research:read', 'matter:read'],
      authMethod: 'session',
    }),
  });
  const app = Fastify();
  const runtime = registerAgenticWorkspace(app, {
    database: c.db,
    client: c.client,
    auth,
    environment,
    researchService,
    options: { commercial, scheduler: false },
  })!;
  await app.ready();
  const headers = { authorization: 'Bearer owner', 'idempotency-key': randomUUID() };
  cleanup.push(async () => {
    await runtime.worker!.stop();
    await app.close();
    c.client.close();
  });
  let selection: { matterId?: string; documents: { documentId: string; versionId: string }[] } = { documents: [] };
  if (probatory === 'document') {
    const repo = new MatterRepository(c.db);
    const matter = await repo.createMatter({ ...owner, title: 'Prova sintética', createdBy: owner.userId });
    const doc = await repo.ingestTextDocument({
      tenantId: owner.tenantId,
      matterId: matter.id,
      title: 'Recibo',
      content: 'Pagamento relatado no recibo sintético.',
      mimeType: 'text/plain',
      originalFilename: 'recibo.txt',
      createdBy: owner.userId,
    });
    selection = { matterId: matter.id, documents: [{ documentId: doc.document.id, versionId: doc.version.id }] };
  }
  const guided = normative
    ? (
        await app.inject({
          method: 'POST',
          url: '/api/agentic/guidance',
          headers,
          payload: { objective: 'Conferir dispositivo sintético' },
        })
      ).json()
    : undefined;
  const run = await commercial.start(owner, 'research', {
    objective: 'Pesquisar questão sintética',
    actionId: probatory ? 'analyze_evidence' : refine ? 'review_text' : 'research_question',
    ...(selection.matterId ? { matterId: selection.matterId } : {}),
    confirmed: true,
    policyVersion: COMMERCIAL_POLICY_VERSION,
    ...(guided ? { conversationId: guided.conversationId, contextRevision: guided.contextRevision } : {}),
    context: {
      text: 'Questão sintética fornecida.',
      origin: selection.documents.length ? 'MIXED' : 'USER',
      documents: selection.documents,
    },
  });
  const f = {
    ...c,
    ledger,
    commercial,
    run,
    worker: runtime.worker!,
    transport,
    search,
    verify,
    authorizeOwner,
    packets,
    authority,
    app,
    headers,
    normText,
  };
  return f;
}

it.each(['absent', 'available'] as const)(
  'anuncia e usa somente a capacidade normativa instalada (%s)',
  async (mode) => {
    const f = await fixture(undefined, false, undefined, mode);
    const advertised = (await f.app.inject({ method: 'GET', url: '/api/agentic/actions', headers: f.headers })).json();
    expect(advertised.researchCapabilities).toEqual({ caseLaw: true, legislation: mode === 'available' });
    await f.worker.runOnce();
    const run = await f.commercial.service.getExecution(owner, f.run.id);
    expect(run.status).toBe('COMPLETED');
    expect(f.packets[0].researchCapabilities).toEqual(advertised.researchCapabilities);
    expect(f.search).not.toHaveBeenCalled();
    const researcher = f.packets.find((entry) => entry.role === 'legal-researcher');
    const native = new NativeCaseContextService(f.db, async () => {});
    const { delivery } = await native.getDelivery(owner, run.deliveryIds[0]);
    if (mode === 'absent') {
      expect(researcher).toBeUndefined();
      expect(delivery.findings).toContainEqual(expect.objectContaining({ code: 'NORMATIVE_CAPABILITY_UNAVAILABLE' }));
    } else {
      expect(researcher?.tools).toContain('forgelex_research_get_legislation');
      expect(researcher?.tools).not.toContain('forgelex_research_search_case_law');
      const verifier = f.packets.find((entry) => entry.role === 'authority-verifier');
      expect(verifier.packet.sources).toContainEqual(
        expect.objectContaining({ kind: 'NORM', text: f.normText, extent: 'PROVISION' }),
      );
    }
  },
);

it.each(['document', 'user'] as const)(
  'probatory SDK flow persists matrix, charges only documentary work and never adopts facts: %s',
  async (mode) => {
    const f = await fixture(undefined, false, mode);
    await f.worker.runOnce();
    const run = await f.commercial.service.getExecution(owner, f.run.id);
    expect(run.status).toBe('COMPLETED');
    const native = new NativeCaseContextService(f.db, async () => {});
    const record = await native.getDelivery(owner, run.deliveryIds[0]);
    expect(record.delivery.evidenceMatrix?.rows[0].coverage).toBe(
      mode === 'document' ? 'DOCUMENT_LINKED' : 'CONTEXT_ONLY',
    );
    expect(record.delivery.humanReviewRequired).toBe(true);
    expect(record.delivery.legalAssessment).toBe('NOT_EVALUATED');
    expect(await f.commercial.finance.getReceipt(owner, run.id)).toMatchObject({
      chargedCents: mode === 'document' ? 50 : 0,
      releasedCents: mode === 'document' ? 1100 : 1150,
      uncertainMicroUsd: 0,
    });
    expect(f.search).not.toHaveBeenCalled();
    expect((await f.client.execute('SELECT id FROM facts')).rows).toHaveLength(0);
    expect((await f.client.execute('SELECT id FROM evidence_items')).rows).toHaveLength(0);
    await expect(native.getDelivery({ ...owner, userId: 'other' }, run.deliveryIds[0])).rejects.toThrow();
    const calls = f.transport.mock.calls.length;
    await f.worker.runOnce();
    expect(f.transport).toHaveBeenCalledTimes(calls);
  },
);

it('research and verification run through the commercial SDK, persist provenance and incur only one commercial charge', async () => {
  const f = await fixture();
  await f.worker.runOnce();
  const execution = await f.commercial.service.getExecution(owner, f.run.id);
  expect(execution.status).toBe('COMPLETED');
  expect(f.search).toHaveBeenCalledOnce();
  expect(f.verify).toHaveBeenCalledTimes(2);
  expect(
    f.packets.some(
      ({ role, packet }: any) =>
        role === 'authority-verifier' && packet.sources.some((s: any) => s.id === f.authority.id),
    ),
  ).toBe(true);
  expect(await f.commercial.finance.getReceipt(owner, f.run.id)).toMatchObject({
    status: 'COMPLETED',
    chargedCents: 50,
    releasedCents: 1100,
    uncertainMicroUsd: 0,
  });
  expect(await f.ledger.getAvailableBalanceCents(owner.tenantId)).toBe(1950);
  expect(
    (await f.client.execute("SELECT id FROM usage_events WHERE tool_name='research.search_case_law'")).rows,
  ).toHaveLength(0);
  expect(execution.deliveryIds).toHaveLength(1);
  const native = new NativeCaseContextService(f.db, async () => {});
  const delivery = await native.getCommittedExecutionDelivery(owner, f.run.id, execution.deliveryIds[0]);
  expect(delivery?.sources).toContainEqual(
    expect.objectContaining({
      id: f.authority.id,
      kind: 'AUTHORITY',
      contentHash: expect.stringMatching(/^[a-f0-9]{64}$/),
    }),
  );
  expect(delivery?.supportAudit).toContainEqual(
    expect.objectContaining({ sourceId: f.authority.id, quoteStatus: 'MATCHED' }),
  );
});

it.each(['revoke', 'cancel'] as const)(
  'refuses included research when authorization changes before dispatch: %s',
  async (mode) => {
    let changed = false;
    const f = await fixture(async (name, current) => {
      if (changed || !name.endsWith('search_case_law')) return;
      changed = true;
      if (mode === 'revoke') current.authorizeOwner.mockRejectedValue(new Error('ACCESS_REVOKED'));
      else await current.commercial.service.cancelExecution(owner, current.run.id, 'cancel-research');
    });
    await f.worker.runOnce();
    expect(changed).toBe(true);
    expect(f.search).not.toHaveBeenCalled();
    expect(f.verify).not.toHaveBeenCalled();
    expect((await f.commercial.service.getExecution(owner, f.run.id)).status).not.toBe('COMPLETED');
    expect(await f.commercial.finance.getReceipt(owner, f.run.id)).toMatchObject({
      chargedCents: 0,
      releasedCents: 1150,
    });
  },
);

it('adaptive refinement preserves one reservation, terminal verification and a single committed delivery', async () => {
  const f = await fixture(undefined, true);
  await f.worker.runOnce();
  const execution = await f.commercial.service.getExecution(owner, f.run.id);
  expect(execution.status).toBe('COMPLETED');
  const internal = await f.commercial.service.store.workspace.getExecution(owner, f.run.id);
  const state = internal!.checkpoint!.caseTask as any;
  expect(state.graph.revision).toBe(1);
  expect(state.profiles.map((p: any) => p.role)).toEqual([
    'legal-orchestrator',
    'matter-analyst',
    'adversarial-reviewer',
    'legal-researcher',
    'adversarial-reviewer',
    'authority-verifier',
  ]);
  expect(state.graph.archivedOutputs['adversarial-reviewer:0']).toBeDefined();
  expect(f.search).toHaveBeenCalledOnce();
  expect(f.transport.mock.calls.length).toBeLessThanOrEqual(24);
  expect(execution.deliveryIds).toHaveLength(1);
  expect(await f.commercial.finance.getReceipt(owner, f.run.id)).toMatchObject({
    chargedCents: 50,
    releasedCents: 1100,
    status: 'COMPLETED',
    uncertainMicroUsd: 0,
  });
  expect(await f.ledger.getAvailableBalanceCents(owner.tenantId)).toBe(1950);
  const calls = f.transport.mock.calls.length;
  await f.worker.runOnce();
  expect(f.transport.mock.calls.length).toBe(calls);
});

it('cooperative cancellation during adaptive refinement prevents research and releases the reservation', async () => {
  let cancelled = false;
  const f = await fixture(async (name, current) => {
    if (!cancelled && name.endsWith('search_case_law')) {
      cancelled = true;
      await current.commercial.service.cancelExecution(owner, current.run.id, 'cancel-refinement');
    }
  }, true);
  await f.worker.runOnce();
  expect(cancelled).toBe(true);
  expect(f.search).not.toHaveBeenCalled();
  expect((await f.commercial.service.getExecution(owner, f.run.id)).status).toBe('CANCELLED');
  expect(await f.commercial.finance.getReceipt(owner, f.run.id)).toMatchObject({
    chargedCents: 0,
    releasedCents: 1150,
    uncertainMicroUsd: 0,
  });
});

it('rejects a changed selected snapshot before provider HTTP even with research enabled', async () => {
  const f = await fixture();
  const lease = (await f.commercial.service.claimNext('snapshot-worker'))!;
  await f.commercial.service.beginStep(lease, 'snapshot');
  const binding = {
    ...owner,
    executionId: f.run.id,
    conversationId: f.run.conversationId,
    contextRevision: f.run.contextRevision,
    objective: 'Pesquisar',
  };
  const native = new NativeCaseContextService(f.db, async () => {});
  const packet = await native.load(binding);
  packet.sources[0].text = 'Alteração não autorizada';
  await expect(
    f.commercial.providerRuntime.fetchFor(f.run.id, packet)('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      body: JSON.stringify({
        model: 'claude-sonnet-5-6',
        max_tokens: 2048,
        stream: true,
        messages: [{ role: 'user', content: 'synthetic' }],
        tools: [],
      }),
    }),
  ).rejects.toThrow('CONTEXT_CONFLICT');
  expect(f.transport).not.toHaveBeenCalled();
  expect((await f.client.execute('SELECT id FROM commercial_calls')).rows).toHaveLength(0);
});

it('included research requires its owner and an active commercial reservation', async () => {
  const f = await fixture();
  const lease = (await f.commercial.service.claimNext('gate-worker'))!;
  await f.commercial.service.beginStep(lease, 'gate');
  const binding = {
    ...owner,
    executionId: f.run.id,
    conversationId: f.run.conversationId,
    contextRevision: f.run.contextRevision,
    objective: 'Pesquisar',
  };
  const operation = vi.fn(async () => 'indexed');
  await expect(
    f.commercial.caseTask.executeIncludedResearch({ ...binding, userId: 'other' }, operation),
  ).rejects.toThrow('ACCESS_REVOKED');
  await f.commercial.finance.finalize(owner, f.run.id, { usableDelivery: false, outcome: 'CANCELLED' });
  await expect(f.commercial.caseTask.executeIncludedResearch(binding, operation)).rejects.toThrow(
    'EXECUTION_NOT_AUTHORIZED',
  );
  expect(operation).not.toHaveBeenCalled();
});
