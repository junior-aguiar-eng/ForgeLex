import Fastify from 'fastify';
import { randomUUID } from 'node:crypto';
import { afterEach, expect, it, vi } from 'vitest';
import {
  createDatabase,
  runPersistenceMigrations,
  AgenticWorkspaceRepository,
  ConversationPurgeRepository,
  MatterRepository,
} from '@forgelex/persistence';
import { LedgerService, COMMERCIAL_POLICY_VERSION } from '@forgelex/billing-ledger';
import { AuthAdapter } from '../auth/fastify-auth.js';
import { registerAgenticWorkspace } from './execution-routes.js';
import { createCommercialRuntime } from './commercial-runtime.js';
import { ExecutionWorker } from './execution-worker.js';
import { ExecutionService } from './execution-service.js';
import { ExecutionStore } from './execution-store.js';
import { NativeCaseContextService } from '@forgelex/legal-tools';
import { AgenticTaskDeliverySchema } from '@forgelex/domain';
import { AccountClosurePurgeService } from '../account/account-closure-purge-service.js';
import { AccountClosureBillingRetention } from '../account/account-closure-billing-retention.js';

// Integration cases include fresh database migrations and complete route/ledger flows.
// Full-suite contention exceeded the 5s default; keep a bounded 15s budget here only.
// Unit-test defaults, production deadlines and retry policy remain unchanged.
vi.setConfig({ testTimeout: 15_000 });

const owner = { tenantId: 'commercial', userId: 'boni' };
const env = {
  FORGELEX_COMMERCIAL_EXECUTION_ENABLED: 'true',
  FORGELEX_AGENTIC_WORKSPACE_ENABLED: 'true',
  FORGELEX_DATABASE_URL: 'file:synthetic-commercial-test.sqlite',
};
const headers = { authorization: 'Bearer owner', 'idempotency-key': 'commercial-start' };
const input = { objective: 'Analisar texto sintético', confirmed: true, policyVersion: COMMERCIAL_POLICY_VERSION };
const cleanup: (() => Promise<void>)[] = [];
afterEach(async () => {
  for (const close of cleanup.splice(0)) await close();
});
async function fixture(guided = false) {
  const c = await createDatabase({ url: 'file::memory:' });
  cleanup.push(async () => c.client.close());
  await runPersistenceMigrations(c.client);
  const ledger = new LedgerService(c.db, c.client);
  await ledger.runMigrations();
  await ledger.provisionAccount(owner.tenantId, { paidBalanceCents: 2000, promotionalBalanceCents: 0 });
  const transport = vi.fn(async () => {
    throw new Error('must not send');
  });
  const authorizeOwner = vi.fn(async () => {});
  const commercial = await createCommercialRuntime(c.db, c.client, env, {
    apiKey: 'synthetic-key',
    authorizeOwner,
    transport,
  });
  const auth = new AuthAdapter({
    verify: async (token) =>
      ['owner', 'colleague', 'other-tenant'].includes(token)
        ? {
            ...owner,
            ...(token === 'colleague' ? { userId: 'colleague' } : {}),
            ...(token === 'other-tenant' ? { tenantId: 'other' } : {}),
            subjectId: token === 'colleague' ? 'colleague' : 'boni',
            roles: ['lawyer'],
            scopes: ['research:read', 'matter:read'],
            authMethod: 'session',
          }
        : null,
  });
  const app = Fastify();
  const runtime = registerAgenticWorkspace(app, {
    database: c.db,
    client: c.client,
    auth,
    environment: { ...env, ...(guided ? { FORGELEX_DESK_GUIDANCE_ENABLED: 'true' } : {}) },
    options: { commercial, scheduler: false },
  })!;
  cleanup.unshift(async () => {
    await runtime.worker?.stop();
    await app.close();
  });
  await app.ready();
  return { ...c, app, commercial, transport, authorizeOwner, worker: runtime.worker! };
}
it('preserva o Não sei sem reserva e exige confirmação antes de admitir a interpretação', async () => {
  const f = await fixture(true);
  const reserve = vi.spyOn(f.commercial.finance, 'reserve');
  const post = (url: string, payload: Record<string, unknown>) =>
    f.app.inject({
      method: 'POST',
      url,
      headers: { ...headers, 'idempotency-key': randomUUID() },
      payload,
    });
  const base = '/api/agentic/guidance';
  const created = await post(base, { objective: 'Preciso entender o material.' });
  expect(created.statusCode).toBe(201);
  let guidance = created.json();
  for (const option of [undefined, 'analyze_documents']) {
    const result = await post(`${base}/${guidance.conversationId}/answer`, {
      questionId: guidance.question.id,
      questionVersion: guidance.question.version,
      contextRevision: guidance.contextRevision,
      selectedOptionIds: option ? [option] : [],
      ...(option ? {} : { unknown: true }),
    });
    expect(result.statusCode).toBe(200);
    guidance = result.json();
  }
  const target = {
    objective: 'Preciso entender o material.',
    conversationId: guidance.conversationId,
    contextRevision: guidance.contextRevision,
  };
  expect((await post('/api/agentic/executions', target)).statusCode).toBe(400);
  expect(reserve).not.toHaveBeenCalled();
  expect(f.transport).not.toHaveBeenCalled();
  expect((await f.client.execute('SELECT id FROM agentic_executions')).rows).toHaveLength(0);
  expect(await f.commercial.finance.listActive(owner)).toEqual([]);
  expect(
    (
      await post('/api/agentic/commercial/executions', {
        ...target,
        confirmed: true,
        policyVersion: COMMERCIAL_POLICY_VERSION,
      })
    ).statusCode,
  ).toBe(202);
  expect(reserve).toHaveBeenCalledTimes(1);
  expect(f.transport).not.toHaveBeenCalled();
});

it('recusa as fontes completas acima do limite, informa o motivo e libera a reserva', async () => {
  const f = await fixture();
  const matters = new MatterRepository(f.db);
  const matter = await matters.createMatter({
    ...owner,
    title: 'Caso sintético com contexto excedente',
    createdBy: owner.userId,
  });
  const doc = await matters.ingestTextDocument({
    tenantId: owner.tenantId,
    matterId: matter.id,
    title: 'Documento extenso',
    content: 'Trecho sintético do documento. '.repeat(1500),
    mimeType: 'text/plain',
    originalFilename: 'contexto.txt',
    createdBy: owner.userId,
  });
  const run = await f.commercial.start(owner, 'oversized-context', {
    ...input,
    matterId: matter.id,
    context: {
      text: 'a'.repeat(100000),
      origin: 'MIXED',
      documents: [{ documentId: doc.document.id, versionId: doc.version.id }],
    },
  });
  await f.worker.runOnce();
  expect(f.transport).not.toHaveBeenCalled();
  const events = await f.commercial.service.listClientEvents(owner, run.id, 0);
  expect(events.events).toContainEqual(
    expect.objectContaining({
      type: 'ERROR',
      payload: expect.objectContaining({ reason: 'TASK_CONTEXT_LIMIT' }),
    }),
  );
  expect(await f.commercial.finance.getReceipt(owner, run.id)).toMatchObject({
    chargedCents: 0,
    releasedCents: 1150,
    uncertainMicroUsd: 0,
  });
});
it.each([
  ['create_document', false, false, 0],
  ['create_document', true, false, 50],
  ['analyze_documents', false, true, 50],
  ['review_text', false, false, 0],
  // Decisão de cobrança (M6): apontamento nunca cobra sozinho, nem fundamentado e com código de resultado. O valor
  // cobrável é afirmação fundamentada, minuta ou matriz probatória verificada; sem isso, a execução não cobra.
  ['review_text', false, 'finding', 0],
  ['review_text', false, 'refusal', 0],
  ['analyze_documents', false, 'gap', 0],
  ['analyze_documents', false, 'issues', 0],
] as const)(
  'charges only concrete persisted %s results (document=%s, claims=%s)',
  async (actionId, document, claims, charge) => {
    const f = await fixture();
    const run = await f.commercial.start(owner, 'delivery', {
      ...input,
      actionId,
      context: { text: 'O instrumento prevê duas datas de pagamento incompatíveis.', origin: 'USER', documents: [] },
    });
    const lease = (await f.commercial.service.claimNext('delivery-worker'))!;
    await f.commercial.service.beginStep(lease, 'delivery-step');
    await f.commercial.finance.authorizeCall(owner, run.id, {
      callId: 'http',
      inputTokens: 1000,
      maxOutputTokens: 1000,
      upperBoundMicroUsd: 12500,
    });
    await f.commercial.finance.settleCall(owner, run.id, 'http', { inputTokens: 1000, outputTokens: 1000 });
    const native = new NativeCaseContextService(f.db, async () => {});
    const binding = {
      ...owner,
      executionId: run.id,
      conversationId: run.conversationId,
      contextRevision: run.contextRevision,
      objective: input.objective,
      actionId,
    };
    const packet = await native.load(binding);
    const sourceIds = packet.sources.map((s) => s.id);
    const delivery = AgenticTaskDeliverySchema.parse({
      action: actionId,
      contextId: run.conversationId,
      contextRevision: run.contextRevision,
      status: 'LIMITED',
      humanReviewRequired: true,
      issues: claims === 'issues' ? [{ id: 'planned', statement: 'Qual a data de pagamento?', sourceIds }] : [],
      requirements: [],
      sources: packet.sources.map(({ text: _text, ...s }) => s),
      claims:
        claims === true
          ? [
              {
                id: 'claim',
                classification: 'INFERENCE',
                statement: 'O texto contém obrigações contraditórias.',
                sourceIds,
              },
            ]
          : [],
      findings: [
        {
          id: 'gap',
          code:
            claims === 'finding'
              ? 'CONTRADICTORY_DATES'
              : claims === 'refusal'
                ? 'TASK_REFUSED'
                : 'DOCUMENT_NOT_PRODUCED',
          severity: 'BLOCKING',
          statement:
            claims === 'finding'
              ? 'O instrumento apresenta duas datas incompatíveis para a mesma obrigação.'
              : 'Faltam elementos para concluir.',
          sourceIds: typeof claims === 'string' ? sourceIds : [],
        },
      ],
      ...(document
        ? {
            document: {
              title: 'Minuta parcial',
              documentType: 'Parecer',
              sections: [{ title: 'Objeto', content: 'Exame preliminar da obrigação descrita.', sourceIds: [] }],
            },
          }
        : {}),
    });
    const saved = await native.save(binding, delivery);
    await f.commercial.service.finishStep(lease, 'delivery-step', {
      kind: 'completed',
      checkpoint: {},
      deliveryIds: [saved.id],
    });
    expect(await f.commercial.finance.getReceipt(owner, run.id)).toMatchObject({
      status: 'COMPLETED',
      measuredMicroUsd: 12000,
      chargedCents: charge,
      releasedCents: 1150 - charge,
    });
    expect((await native.getDelivery(owner, saved.id)).delivery.humanReviewRequired).toBe(true);
    await new ConversationPurgeRepository(f.client).assertPurgeable({
      tenantId: owner.tenantId,
      conversationId: run.conversationId,
    });
    if (document) {
      await usePriorPolicy(f, run.id);
      const before = await f.commercial.finance.getReceipt(owner, run.id);
      expect(await history(f)).toMatchObject([{ executionId: run.id, status: 'COMPLETED' }]);
      const url = '/api/agentic/deliveries/' + encodeURIComponent(saved.id);
      const result = await f.app.inject({ method: 'GET', url, headers });
      expect(result.json().delivery.document).toEqual(delivery.document);
      const denied = await f.app.inject({ method: 'GET', url, headers: { authorization: 'Bearer colleague' } });
      expect(denied.statusCode).toBe(404);
      expect(await f.commercial.finance.getReceipt(owner, run.id)).toEqual(before);
      expect(f.transport).not.toHaveBeenCalled();
    }
  },
);

it.each(['question', 'reconciliation', 'held-question'] as const)(
  'closed commercial %s can drain and purge without identity interaction',
  async (kind) => {
    const f = await fixture();
    const run = await f.commercial.start(owner, 'closure', input);
    const lease = (await f.commercial.service.claimNext('closure-worker'))!;
    await f.commercial.service.beginStep(lease, 'step');
    if (kind !== 'reconciliation') {
      await f.commercial.service.finishStep(lease, 'step', {
        kind: 'question',
        checkpoint: {},
        question: {
          id: 'purpose',
          version: 1,
          contextRevision: 1,
          prompt: 'Finalidade?',
          selection: 'free_text',
          options: [],
          allowFreeText: true,
          allowUnknown: true,
          reason: 'Delimitar',
        },
      });
    } else {
      await f.commercial.finance.authorizeCall(owner, run.id, {
        callId: 'http',
        inputTokens: 1000,
        maxOutputTokens: 1000,
        upperBoundMicroUsd: 12500,
      });
      await f.commercial.service.failLease(lease);
    }
    const before = await f.commercial.finance.getReceipt(owner, run.id);
    expect(before).toMatchObject({ chargedCents: 0, releasedCents: 1150 });
    if (kind === 'held-question') {
      const now = new Date().toISOString();
      await f.client.execute({
        sql: 'INSERT INTO account_closures(id,subject_hash,user_hash,tenant_hash,status_token_hash,idempotency_key_hash,request_fingerprint,policy_version,status,requested_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?)',
        args: ['closure', 'subject', 'user', 'tenant', 'token', 'key', 'fingerprint', 'policy', 'PURGING', now, now],
      });
      await f.client.execute({
        sql: "INSERT INTO retention_exceptions(id,closure_id,category,legal_basis_reference,authority_reference,responsible,starts_at,review_at,status) VALUES('hold','closure','SESSIONS','LEGAL_HOLD','case','Boni',?,?,'ACTIVE')",
        args: [now, now],
      });
    }
    f.authorizeOwner.mockRejectedValue(new Error('ACCESS_REVOKED'));
    const purge = new AccountClosurePurgeService(f.client);
    await expect(purge.purgePrivateContent({ tenantId: owner.tenantId, closureId: 'closure' })).resolves.toMatchObject({
      remainingPrivateRows: 0,
    });
    if (kind === 'held-question') {
      expect((await new AgenticWorkspaceRepository(f.db).getExecution(owner, run.id))?.status).toBe('CANCELLED');
      expect((await f.commercial.service.store.getJob(owner, run.id)).state).toBe('CANCELLED');
      expect((await f.client.execute('SELECT id FROM agentic_conversations')).rows).toHaveLength(1);
      await f.client.execute("UPDATE retention_exceptions SET status='RELEASED' WHERE id='hold'");
      await purge.purgePrivateContent({ tenantId: owner.tenantId, closureId: 'closure' });
      expect((await f.client.execute('SELECT id FROM agentic_conversations')).rows).toHaveLength(0);
    }
    await new AccountClosureBillingRetention(f.client).minimize({
      ...owner,
      tenantPseudonym: 'closed-tenant',
      userPseudonym: 'closed-user',
    });
    const retained = JSON.parse(
      String((await f.client.execute('SELECT payload_json FROM commercial_executions')).rows[0].payload_json),
    );
    expect(retained).toMatchObject({
      chargedCents: before!.chargedCents,
      releasedCents: before!.releasedCents,
      uncertainMicroUsd: before!.uncertainMicroUsd,
    });
    expect(f.transport).not.toHaveBeenCalled();
  },
);

it('closure leaves a leased commercial job with terminal finance untouched until the worker stops', async () => {
  const f = await fixture();
  const run = await f.commercial.start(owner, 'in-flight-closure', input);
  const lease = (await f.commercial.service.claimNext('active-worker'))!;
  await f.commercial.service.beginStep(lease, 'http-step');
  await f.commercial.finance.authorizeCall(owner, run.id, {
    callId: 'http',
    inputTokens: 1000,
    maxOutputTokens: 1000,
    upperBoundMicroUsd: 12500,
  });
  await f.commercial.finance.finalize(owner, run.id, { usableDelivery: false, outcome: 'CANCELLED' });
  await expect(
    new AccountClosurePurgeService(f.client).purgePrivateContent({ tenantId: owner.tenantId, closureId: 'closure' }),
  ).rejects.toThrow('ACCOUNT_CLOSURE_AGENTIC_PENDING');
  expect((await f.commercial.service.store.getJob(owner, run.id)).state).toBe('LEASED');
  expect((await new AgenticWorkspaceRepository(f.db).getExecution(owner, run.id))?.status).toBe('RUNNING');
});
it('factory is closed without both flags, durable storage and key', async () => {
  const f = await fixture();
  for (const environment of [
    { ...env, FORGELEX_COMMERCIAL_EXECUTION_ENABLED: 'false' },
    { ...env, FORGELEX_AGENTIC_WORKSPACE_ENABLED: 'false' },
    { ...env, FORGELEX_DATABASE_URL: 'file::memory:' },
  ])
    await expect(createCommercialRuntime(f.db, f.client, environment, { apiKey: 'synthetic' })).rejects.toThrow(
      'COMMERCIAL_CONFIGURATION_REQUIRED',
    );
  await expect(createCommercialRuntime(f.db, f.client, env, { apiKey: '' })).rejects.toThrow('COMMERCIAL_KEY_REQUIRED');
});
it('requires a session and exact price confirmation before any reservation', async () => {
  const f = await fixture();
  expect((await f.app.inject({ method: 'GET', url: '/api/agentic/commercial/quote' })).statusCode).toBe(401);
  expect((await f.app.inject({ method: 'GET', url: '/api/agentic/actions', headers })).json()).toMatchObject({
    commercial: true,
  });
  expect((await f.app.inject({ method: 'GET', url: '/api/agentic/commercial/quote', headers })).json()).toMatchObject({
    currency: 'BRL',
    maxCostCents: 1150,
    availableCents: 2000,
  });
  for (const body of [{ objective: 'texto' }, { ...input, policyVersion: 'old' }])
    expect(
      (await f.app.inject({ method: 'POST', url: '/api/agentic/commercial/executions', headers, payload: body }))
        .statusCode,
    ).toBe(400);
  expect(await f.commercial.finance.listActive(owner)).toEqual([]);
  expect(f.transport).not.toHaveBeenCalled();
});
it('persists reservation before enabling work; cancellation releases without HTTP and receipt is owner-bound', async () => {
  const f = await fixture();
  const response = await f.app.inject({
    method: 'POST',
    url: '/api/agentic/commercial/executions',
    headers,
    payload: input,
  });
  expect(response.statusCode).toBe(202);
  const run = response.json();
  expect(await f.commercial.finance.getReceipt(owner, run.id)).toMatchObject({ reservedCents: 1150, status: 'ACTIVE' });
  expect((await f.commercial.service.store.getJob(owner, run.id)).state).toBe('READY');
  const replay = await f.app.inject({
    method: 'POST',
    url: '/api/agentic/commercial/executions',
    headers,
    payload: input,
  });
  expect(replay.json().id).toBe(run.id);
  expect(
    (
      await f.app.inject({
        method: 'POST',
        url: `/api/agentic/executions/${run.id}/cancel`,
        headers: { ...headers, 'idempotency-key': 'cancel' },
        payload: {},
      })
    ).statusCode,
  ).toBe(200);
  const receipt = await f.app.inject({
    method: 'GET',
    url: `/api/agentic/commercial/executions/${run.id}/receipt`,
    headers,
  });
  expect(receipt.json()).toMatchObject({ chargedCents: 0, releasedCents: 1150, status: 'CANCELLED', currency: 'BRL' });
  expect(await f.commercial.finance.getReceipt({ ...owner, userId: 'other' }, run.id)).toBeUndefined();
  expect(f.transport).not.toHaveBeenCalled();
});
it('continuation requires fresh consent, ID and reservation before worker dispatch', async () => {
  const f = await fixture();
  const first = await f.commercial.start(owner, 'first', input);
  await f.commercial.service.cancelExecution(owner, first.id, 'cancel');
  const url = `/api/agentic/executions/${first.id}/continue`;
  expect((await f.app.inject({ method: 'POST', url, headers, payload: {} })).statusCode).toBe(400);
  const next = await f.app.inject({
    method: 'POST',
    url,
    headers: { ...headers, 'idempotency-key': 'continue' },
    payload: { confirmed: true, policyVersion: COMMERCIAL_POLICY_VERSION },
  });
  expect(next.statusCode).toBe(202);
  expect(next.json().id).not.toBe(first.id);
  expect(await f.commercial.finance.getReceipt(owner, next.json().id)).toMatchObject({
    status: 'ACTIVE',
    reservedCents: 1150,
  });
  expect((await f.commercial.service.store.getJob(owner, next.json().id)).state).toBe('READY');
});
it('a human question releases no-delivery funds and its answer reserves a fresh authorized ID', async () => {
  const f = await fixture();
  const run = await f.commercial.start(owner, 'ask', input);
  const lease = (await f.commercial.service.claimNext('question-worker'))!;
  await f.commercial.service.beginStep(lease, 'question');
  await f.commercial.service.finishStep(lease, 'question', {
    kind: 'question',
    checkpoint: {},
    question: {
      id: 'purpose',
      version: 1,
      contextRevision: 1,
      prompt: 'Qual finalidade?',
      selection: 'single',
      options: [{ id: 'review', label: 'Revisar' }],
      allowFreeText: true,
      allowUnknown: true,
      reason: 'Delimitar',
    },
  });
  expect(await f.commercial.finance.getReceipt(owner, run.id)).toMatchObject({
    chargedCents: 0,
    releasedCents: 1150,
    status: 'CANCELLED',
  });
  const answer = {
    questionId: 'purpose',
    questionVersion: 1,
    contextRevision: 1,
    selectedOptionIds: ['review'],
    unknown: false,
  };
  const next = await f.commercial.successor(owner, run.id, 'answer', 'answer', {
    ...answer,
    confirmed: true,
    policyVersion: COMMERCIAL_POLICY_VERSION,
  });
  expect(next.id).not.toBe(run.id);
  expect(await f.commercial.finance.getReceipt(owner, next.id)).toMatchObject({
    reservedCents: 1150,
    status: 'ACTIVE',
  });
  expect((await new AgenticWorkspaceRepository(f.db).getExecution(owner, next.id))?.authorizationId).toMatch(
    /^commercial:/,
  );
});
it('an answer refused for balance keeps the question so it can be answered after funding', async () => {
  const f = await fixture();
  const run = await f.commercial.start(owner, 'ask-funds', input);
  const lease = (await f.commercial.service.claimNext('question-funds-worker'))!;
  await f.commercial.service.beginStep(lease, 'question');
  await f.commercial.service.finishStep(lease, 'question', {
    kind: 'question',
    checkpoint: {},
    question: {
      id: 'purpose',
      version: 1,
      contextRevision: 1,
      prompt: 'Qual finalidade?',
      selection: 'single',
      options: [{ id: 'review', label: 'Revisar' }],
      allowFreeText: true,
      allowUnknown: true,
      reason: 'Delimitar',
    },
  });
  const answer = {
    questionId: 'purpose',
    questionVersion: 1,
    contextRevision: 1,
    selectedOptionIds: ['review'],
    unknown: false,
    confirmed: true,
    policyVersion: COMMERCIAL_POLICY_VERSION,
  };
  const setBalance = (cents: number) =>
    f.client.execute({
      sql: 'UPDATE ledger_accounts SET paid_balance_cents=? WHERE tenant_id=?',
      args: [cents, owner.tenantId],
    });
  await setBalance(100);
  await expect(f.commercial.successor(owner, run.id, 'answer-broke', 'answer', answer)).rejects.toThrow(
    'BILLING_INSUFFICIENT_BALANCE',
  );
  const repo = new AgenticWorkspaceRepository(f.db);
  expect(await repo.getExecution(owner, run.id)).toMatchObject({ status: 'WAITING_USER' });
  expect((await f.commercial.service.store.getJob(owner, run.id)).successorId).toBeUndefined();
  await setBalance(2000);
  const next = await f.commercial.successor(owner, run.id, 'answer-funded', 'answer', answer);
  expect(await f.commercial.finance.getReceipt(owner, next.id)).toMatchObject({
    reservedCents: 1150,
    status: 'ACTIVE',
  });
});
it('the admission deadline column follows the job: set while admitting, null once admitted or waiting for a person', async () => {
  const f = await fixture();
  const deadline = async (id: string) =>
    (
      await f.client.execute({
        sql: 'SELECT admission_expires_at AS d FROM agentic_execution_jobs WHERE execution_id=?',
        args: [id],
      })
    ).rows[0].d;
  const approval = {
    authorizationId: `commercial:${COMMERCIAL_POLICY_VERSION}`,
    provider: 'anthropic',
    model: 'claude-sonnet-5-6',
  };
  const pending = await f.commercial.service.startExecution(owner, 'deadline', { objective: 'x' }, approval);
  expect(await deadline(pending.id)).toEqual(expect.any(String));
  const run = await f.commercial.start(owner, 'deadline-activated', input);
  expect(await deadline(run.id)).toBeNull();
});
it('sweep ignores jobs that are admitted or waiting for a person and still expires an overdue admission', async () => {
  const f = await fixture();
  const approval = {
    authorizationId: `commercial:${COMMERCIAL_POLICY_VERSION}`,
    provider: 'anthropic',
    model: 'claude-sonnet-5-6',
  };
  const overdue = await f.commercial.service.startExecution(owner, 'overdue', { objective: 'x' }, approval);
  await f.client.execute({
    sql: "UPDATE agentic_execution_jobs SET admission_expires_at='2020-01-01T00:00:00.000Z', payload_json=json_set(payload_json,'$.admissionExpiresAt','2020-01-01T00:00:00.000Z') WHERE execution_id=?",
    args: [overdue.id],
  });
  const active = await f.commercial.start(owner, 'still-active', input).catch(() => undefined);
  await f.commercial.sweepAdmissions();
  expect((await new AgenticWorkspaceRepository(f.db).getExecution(owner, overdue.id))?.status).toBe('CANCELLED');
  if (active)
    expect((await new AgenticWorkspaceRepository(f.db).getExecution(owner, active.id))?.status).not.toBe('CANCELLED');
});
it('restart cancels a reserved orphan that never reached activation and releases its funds', async () => {
  const f = await fixture();
  const run = await f.commercial.start(owner, 'orphan', input);
  await f.commercial.service.store.atomic(owner, async (store) => {
    const job = await store.getJob(owner, run.id);
    await store.saveJob({ ...job, state: 'WAITING', admissionExpiresAt: '2000-01-01T00:00:00.000Z' });
  });
  const recovered = await createCommercialRuntime(f.db, f.client, env, {
    apiKey: 'synthetic',
    authorizeOwner: async () => {},
  });
  await recovered.recover();
  expect(await recovered.finance.getReceipt(owner, run.id)).toMatchObject({
    releasedCents: 1150,
    chargedCents: 0,
    status: 'CANCELLED',
  });
  expect((await recovered.service.getExecution(owner, run.id)).status).toBe('CANCELLED');
});
it('a second instance preserves a healthy admission paused before reserve', async () => {
  const f = await fixture();
  let unblock!: () => void, reached!: () => void;
  const gate = new Promise<void>((resolve) => {
    unblock = resolve;
  });
  const started = new Promise<void>((resolve) => {
    reached = resolve;
  });
  const reserve = f.commercial.finance.reserve.bind(f.commercial.finance);
  vi.spyOn(f.commercial.finance, 'reserve').mockImplementationOnce(async (...args) => {
    reached();
    await gate;
    return reserve(...args);
  });
  const pending = f.commercial.start(owner, 'healthy-admission', input);
  await started;
  const second = await createCommercialRuntime(f.db, f.client, env, {
    apiKey: 'synthetic',
    authorizeOwner: async () => {},
  });
  await second.recover();
  unblock();
  const run = await pending;
  expect(run.status).toBe('QUEUED');
  expect(await second.finance.getReceipt(owner, run.id)).toMatchObject({ status: 'ACTIVE', releasedCents: 0 });
});
it('a failed admission replay cannot cancel another replay activated before cleanup commits', async () => {
  const f = await fixture();
  let admittedId: string | undefined;
  const atomic = f.commercial.service.store.atomic.bind(f.commercial.service.store);
  vi.spyOn(f.commercial.finance, 'reserve').mockImplementationOnce(async () => {
    vi.spyOn(f.commercial.service.store, 'atomic').mockImplementationOnce(async (identity, action) => {
      admittedId = (await f.commercial.start(owner, 'parallel-replay', input)).id;
      return atomic(identity, action);
    });
    throw new Error('TRANSIENT_RESERVATION_FAILURE');
  });
  await expect(f.commercial.start(owner, 'parallel-replay', input)).rejects.toThrow('TRANSIENT_RESERVATION_FAILURE');
  expect(admittedId).toBeDefined();
  expect((await f.commercial.service.getExecution(owner, admittedId!)).status).toBe('QUEUED');
  expect((await f.commercial.service.store.getJob(owner, admittedId!)).state).toBe('READY');
  expect(await f.commercial.finance.getReceipt(owner, admittedId!)).toMatchObject({
    status: 'ACTIVE',
    releasedCents: 0,
  });
});
it.each(['READY', 'LEASED'] as const)(
  'recovery atomically preserves admission activated after its stale %s snapshot',
  async (state) => {
    const f = await fixture();
    const run = await f.commercial.start(owner, 'activation-race', input);
    const other = new ExecutionStore(f.db);
    await other.atomic(owner, async (store) => {
      const job = await store.getJob(owner, run.id);
      await store.saveJob({ ...job, state: 'WAITING', admissionExpiresAt: '2000-01-01T00:00:00.000Z' });
    });
    const atomic = f.commercial.service.store.atomic.bind(f.commercial.service.store);
    vi.spyOn(f.commercial.service.store, 'atomic').mockImplementationOnce(async (identity, action) => {
      await other.atomic(owner, async (store) => {
        const job = await store.getJob(owner, run.id);
        await store.saveJob({ ...job, state });
        if (state === 'LEASED') await store.workspace.compareAndSetStatus(owner, run.id, 'QUEUED', 'RUNNING');
      });
      return atomic(identity, action);
    });
    await f.commercial.recover();
    expect((await f.commercial.service.getExecution(owner, run.id)).status).toBe(
      state === 'LEASED' ? 'RUNNING' : 'QUEUED',
    );
    expect(await f.commercial.finance.getReceipt(owner, run.id)).toMatchObject({ status: 'ACTIVE', releasedCents: 0 });
  },
);
it('an already-running scheduler releases an expired admission without a restart', async () => {
  const f = await fixture();
  const run = await f.commercial.start(owner, 'expired-admission', input);
  await f.commercial.service.store.atomic(owner, async (store) => {
    const job = await store.getJob(owner, run.id);
    await store.saveJob({ ...job, state: 'WAITING', admissionExpiresAt: '2000-01-01T00:00:00.000Z' });
  });
  const app = Fastify();
  const auth = new AuthAdapter({ verify: async () => null });
  const runtime = registerAgenticWorkspace(app, {
    database: f.db,
    client: f.client,
    auth,
    environment: env,
    options: { commercial: f.commercial, pollMs: 10 },
  })!;
  cleanup.unshift(async () => {
    await runtime.worker?.stop();
    await app.close();
  });
  await app.ready();
  await vi.waitFor(
    async () =>
      expect(await f.commercial.finance.getReceipt(owner, run.id)).toMatchObject({
        status: 'CANCELLED',
        chargedCents: 0,
        releasedCents: 1150,
      }),
    { timeout: 1000 },
  );
  expect(f.transport).not.toHaveBeenCalled();
});
it('restart never replays an uncertain dispatched step and releases a no-delivery reservation', async () => {
  const f = await fixture();
  const run = await f.commercial.start(owner, 'uncertain', input);
  const lease = (await f.commercial.service.claimNext('lost-worker'))!;
  await f.commercial.service.beginStep(lease, 'lost-step');
  await f.commercial.finance.authorizeCall(owner, run.id, {
    callId: 'lost-http',
    inputTokens: 1000,
    maxOutputTokens: 2048,
    upperBoundMicroUsd: 22980,
  });
  await f.commercial.service.store.atomic(owner, async (store) => {
    const job = await store.getJob(owner, run.id);
    await store.saveJob({ ...job, leaseExpiresAt: '2000-01-01T00:00:00.000Z' });
  });
  await f.worker.runOnce();
  expect(await f.commercial.finance.getReceipt(owner, run.id)).toMatchObject({
    status: 'FAILED',
    chargedCents: 0,
    releasedCents: 1150,
    uncertainMicroUsd: 22980,
  });
  const next = await f.app.inject({
    method: 'POST',
    url: '/api/agentic/commercial/executions',
    headers: { ...headers, 'idempotency-key': 'blocked-after-uncertainty' },
    payload: input,
  });
  expect(next.statusCode).toBe(409);
  expect(next.json()).toMatchObject({ error: 'COMMERCIAL_RECONCILIATION_REQUIRED' });
  expect((await f.commercial.start(owner, 'uncertain', input)).id).toBe(run.id);
  expect(await f.commercial.finance.getReceipt(owner, run.id)).toMatchObject({ chargedCents: 0, releasedCents: 1150 });
  expect(f.transport).not.toHaveBeenCalled();
});
it('current owner revocation blocks provider dispatch and closes zero-charge work', async () => {
  const f = await fixture();
  const run = await f.commercial.start(owner, 'revoke', input);
  f.authorizeOwner.mockRejectedValue(new Error('ACCESS_REVOKED'));
  await f.worker.runOnce();
  expect(await f.commercial.finance.getReceipt(owner, run.id)).toMatchObject({
    status: 'FAILED',
    chargedCents: 0,
    releasedCents: 1150,
  });
  expect(f.transport).not.toHaveBeenCalled();
});
it('commercial mode cannot cancel historical executions owned by the same user', async () => {
  const f = await fixture();
  const repo = new AgenticWorkspaceRepository(f.db);
  const legacy = await new ExecutionService(f.db, f.client, { executorAvailable: true }).startExecution(
    owner,
    'historical',
    { objective: 'Histórico' },
    { authorizationId: 'historical-pilot', provider: 'openai', model: 'gpt-6.1-sol' },
  );
  const response = await f.app.inject({
    method: 'POST',
    url: `/api/agentic/executions/${legacy.id}/cancel`,
    headers,
    payload: {},
  });
  expect(response.statusCode).toBe(404);
  expect((await repo.getExecution(owner, legacy.id))?.status).toBe('QUEUED');
});
it('reordered request keys replay the admitted execution; changed input cannot cancel it', async () => {
  const f = await fixture();
  const first = await f.app.inject({
    method: 'POST',
    url: '/api/agentic/commercial/executions',
    headers,
    payload: input,
  });
  const id = first.json().id;
  const reordered = { policyVersion: input.policyVersion, confirmed: true, objective: input.objective };
  const replay = await f.app.inject({
    method: 'POST',
    url: '/api/agentic/commercial/executions',
    headers,
    payload: reordered,
  });
  expect(replay.statusCode).toBe(202);
  expect(replay.json().id).toBe(id);
  const conflict = await f.app.inject({
    method: 'POST',
    url: '/api/agentic/commercial/executions',
    headers,
    payload: { ...input, objective: 'Outro pedido' },
  });
  expect(conflict.statusCode).toBe(409);
  expect((await f.commercial.service.getExecution(owner, id)).status).toBe('QUEUED');
  expect(await f.commercial.finance.getReceipt(owner, id)).toMatchObject({
    status: 'ACTIVE',
    chargedCents: 0,
    releasedCents: 0,
  });
});
it('explica o limite de turnos sem liberar nova tentativa da etapa pendente', async () => {
  const f = await fixture();
  const run = await f.commercial.start(owner, 'turn-limit', input);
  const worker = new ExecutionWorker(f.commercial.service, {
    next: () => ({
      callId: 'limited',
      run: async () => {
        throw new Error('TURN_LIMIT_EXCEEDED');
      },
    }),
  });
  await worker.runOnce();
  const { events } = await f.commercial.service.listClientEvents(owner, run.id, 0);
  expect(events.find((event) => event.type === 'ERROR')?.payload).toEqual({
    code: 'RECONCILIATION_REQUIRED',
    reason: 'TURN_LIMIT_EXCEEDED',
  });
  expect(await f.commercial.finance.getReceipt(owner, run.id)).toMatchObject({
    status: 'FAILED',
    chargedCents: 0,
    releasedCents: 1150,
  });
  expect(await worker.runOnce()).toBe(false);
});
it('active work deadline aborts an in-flight step and releases its no-delivery reservation', async () => {
  const f = await fixture();
  const run = await f.commercial.start(owner, 'timeout', input);
  let aborted = false;
  const worker = new ExecutionWorker(
    f.commercial.service,
    {
      next: () => ({
        callId: 'slow',
        run: async ({ signal }) => {
          await new Promise<void>((_resolve, reject) =>
            signal.addEventListener(
              'abort',
              () => {
                aborted = true;
                reject(new Error('DEADLINE_EXCEEDED'));
              },
              { once: true },
            ),
          );
          return { kind: 'completed', checkpoint: {} };
        },
      }),
    },
    { maxDurationMs: 10 },
  );
  await worker.runOnce();
  expect(aborted).toBe(true);
  expect(await f.commercial.finance.getReceipt(owner, run.id)).toMatchObject({
    status: 'FAILED',
    chargedCents: 0,
    releasedCents: 1150,
  });
});
function inFlightWorker(
  f: Awaited<ReturnType<typeof fixture>>,
  runId: string,
  whileInFlight: (settle: () => Promise<unknown>) => Promise<void>,
  thenThrow = false,
) {
  return new ExecutionWorker(f.commercial.service, {
    next: () => ({
      callId: 'step-1',
      run: async () => {
        await f.commercial.finance.authorizeCall(owner, runId, {
          callId: 'http-1',
          inputTokens: 1000,
          maxOutputTokens: 2048,
          upperBoundMicroUsd: 22980,
        });
        await whileInFlight(() =>
          f.commercial.finance.settleCall(owner, runId, 'http-1', {
            inputTokens: 900,
            outputTokens: 100,
            cachedInputTokens: 0,
          }),
        );
        if (thenThrow) throw new Error('EXECUTION_CANCEL_REQUESTED');
        return { kind: 'checkpoint', checkpoint: {} };
      },
    }),
  });
}
it('cancelling during a provider call lets the call settle, then cancels without leaving the account uncertain', async () => {
  const f = await fixture();
  const run = await f.commercial.start(owner, 'coop-cancel', input);
  let during: { status: string; cancelRequested: boolean } | undefined;
  const worker = inFlightWorker(f, run.id, async (settle) => {
    await f.commercial.service.cancelExecution(owner, run.id, 'cancel-in-flight');
    const view = await f.commercial.service.getExecution(owner, run.id);
    during = { status: view.status, cancelRequested: view.cancelRequested };
    await settle();
  });
  await worker.runOnce();
  // The request was recorded, not applied: the run stayed RUNNING while the call was in flight.
  expect(during).toEqual({ status: 'RUNNING', cancelRequested: true });
  const final = await f.commercial.service.getExecution(owner, run.id);
  expect(final).toMatchObject({ status: 'CANCELLED', cancelRequested: false });
  // The call settled (measured, not uncertain): no operator reconciliation, nothing charged without a delivery.
  expect(await f.commercial.finance.getReceipt(owner, run.id)).toMatchObject({
    status: 'CANCELLED',
    chargedCents: 0,
    releasedCents: 1150,
    uncertainMicroUsd: 0,
  });
  const next = await f.app.inject({
    method: 'POST',
    url: '/api/agentic/commercial/executions',
    headers: { ...headers, 'idempotency-key': 'after-coop-cancel' },
    payload: input,
  });
  expect(next.statusCode).not.toBe(409);
});
it('a refusal to start the next call after a cancel request ends as a cancellation, not a failure', async () => {
  const f = await fixture();
  const run = await f.commercial.start(owner, 'coop-refusal', input);
  const worker = inFlightWorker(
    f,
    run.id,
    async (settle) => {
      await f.commercial.service.cancelExecution(owner, run.id, 'cancel-then-refuse');
      await settle();
    },
    true,
  );
  await worker.runOnce();
  expect(await f.commercial.service.getExecution(owner, run.id)).toMatchObject({ status: 'CANCELLED' });
  expect(await f.commercial.finance.getReceipt(owner, run.id)).toMatchObject({
    status: 'CANCELLED',
    uncertainMicroUsd: 0,
  });
});
it('a cancel requested while the worker dies is applied as a cancellation when the lease expires', async () => {
  const f = await fixture();
  const run = await f.commercial.start(owner, 'coop-expiry', input);
  const lease = (await f.commercial.service.claimNext('dying-worker'))!;
  await f.commercial.service.beginStep(lease, 'step-x');
  await f.commercial.service.cancelExecution(owner, run.id, 'cancel-dying');
  expect(await f.commercial.service.getExecution(owner, run.id)).toMatchObject({
    status: 'RUNNING',
    cancelRequested: true,
  });
  await f.commercial.service.store.atomic(owner, async (store) => {
    const job = await store.getJob(owner, run.id);
    await store.saveJob({ ...job, leaseExpiresAt: '2000-01-01T00:00:00.000Z' });
  });
  await f.worker.runOnce();
  expect(await f.commercial.service.getExecution(owner, run.id)).toMatchObject({ status: 'CANCELLED' });
});
it('without a call in flight, cancel stays immediate', async () => {
  const f = await fixture();
  const run = await f.commercial.start(owner, 'coop-idle', input);
  const view = await f.commercial.service.cancelExecution(owner, run.id, 'cancel-idle');
  expect(view).toMatchObject({ status: 'CANCELLED', cancelRequested: false });
});
it('refuses an oversized written context before any reservation and says nothing was charged', async () => {
  const f = await fixture();
  const response = await f.app.inject({
    method: 'POST',
    url: '/api/agentic/commercial/executions',
    headers,
    payload: { ...input, context: { text: 'a'.repeat(100001), origin: 'USER', documents: [] } },
  });
  expect(response.statusCode).toBe(409);
  expect(response.json()).toMatchObject({
    error: 'COMMERCIAL_INPUT_TOO_LARGE',
    message: expect.stringContaining('100.000 caracteres'),
  });
  expect(await f.commercial.finance.listActive(owner)).toEqual([]);
  expect(f.transport).not.toHaveBeenCalled();
  const accepted = await f.app.inject({
    method: 'POST',
    url: '/api/agentic/commercial/executions',
    headers: { ...headers, 'idempotency-key': 'commercial-start-large' },
    payload: { ...input, context: { text: 'a'.repeat(100000), origin: 'USER', documents: [] } },
  });
  expect(accepted.statusCode).toBe(202);
});

const priorPolicy = 'commercial-brl-2026-11-10-v2';
type Fixture = Awaited<ReturnType<typeof fixture>>;

// Reproduce the persisted version and limits of an earlier reservation, never its authorization for new spending.
async function usePriorPolicy(f: Fixture, id: string, policy = priorPolicy) {
  await f.client.execute({
    sql: "UPDATE agentic_executions SET payload_json=json_set(payload_json, '$.authorizationId', ?, '$.provider', 'openai', '$.model', 'gpt-6.1-sol') WHERE id=?",
    args: ['commercial:' + policy, id],
  });
  await f.client.execute({
    sql: `UPDATE commercial_executions SET payload_json=json_set(payload_json,
      '$.policyVersion', ?, '$.policy.version', ?, '$.policy.provider', 'openai', '$.policy.model', 'gpt-6.1-sol', '$.policy.maxOutputTokens', 2048) WHERE execution_id=?`,
    args: [policy, policy, id],
  });
}

async function history(f: Fixture, trash = false, token = 'owner') {
  const result = await f.app.inject({
    method: 'GET',
    url: '/api/agentic/conversations' + (trash ? '?view=trash' : ''),
    headers: { authorization: 'Bearer ' + token },
  });
  expect(result.statusCode).toBe(200);
  return result.json().items;
}

it('preserva a visibilidade do histórico comercial v2 ao passar para v3 e permite ocultar e restaurar', async () => {
  const f = await fixture();
  const run = await f.commercial.start(owner, 'audit-version', input);
  await f.commercial.service.cancelExecution(owner, run.id, 'cancel-idle');
  const before = await history(f);
  expect(before).toMatchObject([{ executionId: run.id, status: 'CANCELLED' }]);
  await usePriorPolicy(f, run.id);
  const url = '/api/agentic/executions/' + run.id;
  const visibility = (hidden: boolean, token = 'owner') =>
    f.app.inject({
      method: 'POST',
      url: url + '/history',
      headers: { authorization: 'Bearer ' + token },
      payload: { hidden },
    });
  expect(await history(f)).toEqual(before);
  expect((await f.app.inject({ method: 'GET', url, headers })).json()).toMatchObject({ id: run.id });
  for (const token of ['colleague', 'other-tenant']) {
    expect(await history(f, false, token)).toEqual([]);
    const result = await f.app.inject({ method: 'GET', url, headers: { authorization: 'Bearer ' + token } });
    expect(result.statusCode).toBe(404);
    expect((await visibility(true, token)).statusCode).toBe(404);
  }
  expect((await visibility(true)).statusCode).toBe(200);
  expect(await history(f)).toEqual([]);
  expect(await history(f, true)).toEqual(before);
  expect(await history(f, true, 'colleague')).toEqual([]);
  expect((await visibility(false)).statusCode).toBe(200);
  expect(await history(f)).toEqual(before);
  expect(await history(f, true)).toEqual([]);
  expect(f.transport).not.toHaveBeenCalled();
});

it.each(['QUEUED', 'RUNNING', 'WAITING_USER'])(
  'histórico %s não transfere a autorização nem a reserva',
  async (status) => {
    const f = await fixture();
    const run = await f.commercial.start(owner, 'old-work', input);
    if (status !== 'QUEUED') {
      const lease = (await f.commercial.service.claimNext('old-worker'))!;
      if (status === 'WAITING_USER') {
        await f.commercial.service.beginStep(lease, 'ask');
        await f.commercial.service.finishStep(lease, 'ask', {
          kind: 'question',
          checkpoint: {},
          question: {
            id: 'purpose',
            version: 1,
            contextRevision: 1,
            prompt: 'Qual finalidade?',
            selection: 'single',
            options: [{ id: 'review', label: 'Revisar' }],
            allowFreeText: true,
            allowUnknown: true,
            reason: 'Delimitar',
          },
        });
      }
    }
    await usePriorPolicy(f, run.id);
    const snapshot = async () => (await f.client.execute('SELECT * FROM commercial_executions')).rows;
    const before = await snapshot();
    expect(await history(f)).toMatchObject([{ executionId: run.id, status }]);
    const receipt = await f.app.inject({
      method: 'GET',
      url: '/api/agentic/commercial/executions/' + run.id + '/receipt',
      headers,
    });
    expect(receipt.json()).toMatchObject({ executionId: run.id, policyVersion: priorPolicy, reservedCents: 1150 });
    for (const command of ['answers', 'continue', 'corrections', 'cancel']) {
      const result = await f.app.inject({
        method: 'POST',
        url: '/api/agentic/executions/' + run.id + '/' + command,
        headers,
        payload: input,
      });
      expect(result.statusCode).toBe(404);
    }
    await f.commercial.recover();
    expect(await f.commercial.service.claimNext('new-worker')).toBeUndefined();
    expect(await snapshot()).toEqual(before);
    expect(f.transport).not.toHaveBeenCalled();
  },
);

it('não inclui piloto, revisão editorial, política desconhecida ou outro modelo no histórico comercial', async () => {
  const f = await fixture();
  const run = await f.commercial.start(owner, 'history-boundary', input);
  const execution = (await f.commercial.service.store.workspace.getExecution(owner, run.id))!;
  const previous = {
    ...execution,
    authorizationId: 'commercial:' + priorPolicy,
    provider: 'openai',
    model: 'gpt-6.1-sol',
  };
  const previousV3 = {
    ...execution,
    authorizationId: 'commercial:commercial-brl-2026-12-05-v3',
    provider: 'openai',
    model: 'gpt-6.1-sol',
  };
  expect(f.commercial.canReadHistory(previous)).toBe(true);
  expect(f.commercial.canReadHistory(previousV3)).toBe(true);
  expect(f.commercial.canManageExecution(previous)).toBe(false);
  expect(f.commercial.canManageExecution(previousV3)).toBe(false);
  for (const authorizationId of ['pilot', 'editorial:' + priorPolicy, 'commercial:unknown']) {
    expect(f.commercial.canReadHistory({ ...execution, authorizationId })).toBe(false);
  }
  expect(f.commercial.canReadHistory({ ...previous, model: 'other' })).toBe(false);
  expect(f.commercial.canReadHistory({ ...previous, provider: 'other' })).toBe(false);
});

it('libera a exclusão da conversa após a conciliação da última chamada incerta', async () => {
  const f = await fixture();
  const run = await f.commercial.start(owner, 'uncertain', input);
  const lease = (await f.commercial.service.claimNext('lost-worker'))!;
  await f.commercial.service.beginStep(lease, 'lost-step');
  await f.commercial.finance.authorizeCall(owner, run.id, {
    callId: 'lost-http',
    inputTokens: 1000,
    maxOutputTokens: 2048,
    upperBoundMicroUsd: 22980,
  });
  await f.commercial.service.store.atomic(owner, async (store) => {
    const job = await store.getJob(owner, run.id);
    await store.saveJob({ ...job, leaseExpiresAt: '2000-01-01T00:00:00.000Z' });
  });
  await f.worker.runOnce();
  expect(await f.commercial.finance.getReceipt(owner, run.id)).toMatchObject({
    status: 'FAILED',
    chargedCents: 0,
    releasedCents: 1150,
    uncertainMicroUsd: 22980,
  });
  await f.commercial.finance.reconcileCall(owner, run.id, 'lost-http', {
    evidenceRef: 'synthetic-evidence',
    resolution: { kind: 'USAGE', usage: { inputTokens: 100, outputTokens: 200 } },
  });
  expect(await f.commercial.finance.listUnresolvedCalls(owner.tenantId)).toEqual([]);
  const repo = new ConversationPurgeRepository(f.client);
  const c = await repo.findByExecution(owner.tenantId, owner.userId, run.id);
  expect(c.matterId).toBeNull();
  const target = { tenantId: owner.tenantId, conversationId: c.conversationId };
  for (const [table, field, blocked, resolved] of [
    ['agentic_execution_jobs', 'lease_expires_at', '2099-01-01T00:00:00.000Z', null],
    ['agentic_execution_jobs', 'budget_release_pending', 1, 0],
    ['commercial_calls', 'status', 'AUTHORIZED', 'SETTLED'],
  ] as const) {
    const sql = `UPDATE ${table} SET ${field}=? WHERE execution_id=?`;
    await f.client.execute({ sql, args: [blocked, run.id] });
    await expect(repo.assertPurgeable(target)).rejects.toThrow('PURGE_AGENTIC_PENDING');
    await f.client.execute({ sql, args: [resolved, run.id] });
  }
  await repo.assertPurgeable(target);
});
