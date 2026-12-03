import Fastify from 'fastify';
import { randomUUID } from 'node:crypto';
import { afterEach, describe, expect, it } from 'vitest';
import { FakeAgentProvider } from '@forgelex/agent-core';
import {
  createDatabase,
  runPersistenceMigrations,
  MatterRepository,
  AgenticWorkspaceRepository,
} from '@forgelex/persistence';
import { InferenceBudgetService, LedgerService } from '@forgelex/billing-ledger';
import { createFixtureResearchService } from '@forgelex/legal-tools';
import { createSkillCatalog } from '@forgelex/legal-agents';
import { createHash } from 'node:crypto';
import { AuthAdapter } from '../auth/fastify-auth.js';
import { registerAgenticWorkspace } from './execution-routes.js';

const owner = { tenantId: 'native-task', userId: 'author' },
  headers = { authorization: 'Bearer owner', 'idempotency-key': 'start' };
const cleanup: (() => Promise<void>)[] = [];
afterEach(async () => {
  for (const run of cleanup.splice(0)) await run();
});
const skillText = 'Ficha interna sintética.';
const backgroundOptions = (flag: boolean) => ({
  environment: { FORGELEX_DESK_BACKGROUND_SKILLS_ENABLED: String(flag) },
  skills: {
    catalog: createSkillCatalog({
      version: 'bg-test',
      entries: [
        {
          id: 'materia-objetivo',
          version: 1,
          status: 'eligible',
          kind: 'MATTER',
          area: 'civel',
          topic: 'objetivo',
          roles: ['matter-analyst'],
          contentHash: createHash('sha256').update(skillText).digest('hex'),
          byteLength: Buffer.byteLength(skillText),
        },
      ],
    }),
    budget: { maxBytesPerRole: 1000, maxBytesTotal: 1000 },
    loadContent: async () => skillText,
  },
  guidance: { pieces: [], matters: [{ id: 'objetivo', label: 'Objetivo', area: 'civel' }] },
});
async function fixture(
  research = false,
  ask = false,
  guided = false,
  background?: ReturnType<typeof backgroundOptions>,
) {
  const researchService = createFixtureResearchService();
  const authority = research
    ? (await researchService.searchCaseLaw({ query: 'vazamento', court: 'STJ', limit: 1 })).items[0]
    : undefined;
  const c = await createDatabase({ url: 'file::memory:' });
  await runPersistenceMigrations(c.client);
  const ledger = new LedgerService(c.db, c.client);
  await ledger.provisionAccount(owner.tenantId, { paidBalanceCents: 100, promotionalBalanceCents: 0 });
  const auth = new AuthAdapter({
    verify: async (token) =>
      token === 'owner' || token === 'other' || token === 'research-only'
        ? {
            ...owner,
            userId: token === 'other' ? 'other' : owner.userId,
            authMethod: 'session',
            subjectId: token,
            roles: ['lawyer'],
            scopes: token === 'research-only' ? ['research:read'] : ['research:read', 'matter:read', 'matter:write'],
          }
        : null,
  });
  const roles: string[] = [],
    seenAnswers: any[] = [],
    packets: any[] = [];
  const app = Fastify();
  const runtime = registerAgenticWorkspace(app, {
    database: c.db,
    client: c.client,
    auth,
    environment: {
      FORGELEX_AGENTIC_WORKSPACE_ENABLED: 'true',
      FORGELEX_DESK_GUIDANCE_ENABLED: String(guided),
      ...background?.environment,
    },
    options: {
      scheduler: false,
      ...(background ? { guidance: background.guidance } : {}),
      caseTask: {
        ...(background ? { skills: background.skills } : {}),
        authorizeNative: async () => {},
        researchService,
        createProvider: ({ role, registry, packet }: any) => {
          roles.push(role);
          seenAnswers.push(packet.answers);
          packets.push(packet);
          const sourceId = packet.sources[0]?.id;
          const plan = {
            action: research ? 'research_question' : ask ? 'create_document' : 'analyze_documents',
            requiresCaseLaw: research,
            requiresNorms: false,
            requiresProcedure: ask,
            issues: [{ id: 'goal', statement: 'Objetivo', sourceIds: sourceId ? [sourceId] : [] }],
            // Só há o que indicar quando o planejador recebe a lista de fichas.
            ...(registry.list().some((tool: any) => tool.name === 'task.list_references')
              ? { referenceIds: ['materia-objetivo'] }
              : {}),
            gaps:
              ask && !packet.answers.length
                ? [
                    {
                      key: 'purpose',
                      kind: 'MISSING',
                      material: true,
                      prompt: 'Qual finalidade você procura?',
                      reason: 'Delimitar a necessidade',
                      sourceIds: [],
                      options: [{ id: 'investigate', label: 'Investigar a medida adequada' }],
                    },
                  ]
                : [],
          };
          const result = {
            coveredIssueIds: ['goal'],
            claims:
              role === 'legal-researcher' && authority
                ? [
                    {
                      id: 'claim',
                      classification: 'INFERENCE',
                      statement: 'Proposição sintética para conferência.',
                      sourceIds: [authority.id],
                    },
                  ]
                : [],
            requirements: [],
            findings: [],
            supportChecks:
              role === 'authority-verifier' && authority
                ? [
                    {
                      claimId: packet.priorResults['legal-researcher'].claims[0].id,
                      sourceId: authority.id,
                      quote: authority.syllabus.slice(0, 100),
                      assessment: 'SUPPORTED',
                    },
                  ]
                : [],
            ...(role === 'legal-drafter'
              ? {
                  document: {
                    title: 'Proposta preliminar',
                    documentType: 'Medida a investigar',
                    sections: [{ title: 'Contexto', content: 'Alegação fornecida.', sourceIds: [sourceId] }],
                  },
                }
              : {}),
          };
          return new FakeAgentProvider(registry, undefined, [
            ...(role === 'legal-researcher'
              ? [
                  {
                    thought: 'private',
                    toolCall: {
                      name: 'research.search_case_law',
                      input: { query: 'vazamento', court: 'STJ', limit: 1 },
                    },
                  },
                ]
              : []),
            {
              thought: 'private',
              toolCall: { name: 'task.submit', input: role === 'legal-orchestrator' ? plan : result },
            },
          ]);
        },
      },
    } as any,
  })!;
  await app.ready();
  cleanup.push(async () => {
    await runtime.worker?.stop();
    await app.close();
    c.client.close();
  });
  return { ...c, app, ...runtime, ledger, roles, seenAnswers, packets };
}
describe('driver jurídico integrado ao serviço durável', () => {
  for (const flag of [true, false])
    it(`fichas nos bastidores com a flag ${flag ? 'ligada' : 'desligada'} (etapa 15)`, async () => {
      const f = await fixture(false, false, true, backgroundOptions(flag));
      const response = await f.app.inject({
        method: 'POST',
        url: '/api/agentic/executions',
        headers,
        payload: {
          objective: 'Entender o material',
          actionId: 'analyze_documents',
          context: { text: 'Objetivo do cliente.', origin: 'USER', documents: [] },
        },
      });
      expect(response.statusCode).toBe(202);
      await f.worker!.runOnce();
      expect((await f.service!.getExecution(owner, response.json().id)).status).toBe('COMPLETED');
      const analyst = f.packets[f.roles.indexOf('matter-analyst')];
      expect(analyst).toBeDefined();
      if (flag) expect(analyst.skillReferences).toEqual([{ id: 'materia-objetivo', version: 1, content: skillText }]);
      else expect(analyst).not.toHaveProperty('skillReferences');
      const execution = JSON.stringify(await f.service!.getExecution(owner, response.json().id));
      expect(execution).not.toMatch(/materia-objetivo|skillSnapshot|Ficha interna/);
    });

  it('retoma o trabalho guiado com as respostas em texto e esclarecimentos já registrados', async () => {
    const f = await fixture(false, true, true);
    const post = async (url: string, payload: unknown, status: number) => {
      const response = await f.app.inject({
        method: 'POST',
        url,
        headers: { ...headers, 'idempotency-key': randomUUID() },
        payload,
      });
      expect(response.statusCode).toBe(status);
      return response.json();
    };
    const guidance = await post('/api/agentic/guidance', { objective: 'Preciso entender qual medida cabe.' }, 201);
    const path = `/api/agentic/guidance/${guidance.conversationId}`;
    const answer = (question: any, value: Record<string, unknown>) => ({
      questionId: question.id,
      questionVersion: question.version,
      contextRevision: question.contextRevision,
      selectedOptionIds: [],
      ...value,
    });
    const area = await post(`${path}/answer`, answer(guidance.question, { unknown: true }), 200);
    const task = await post(
      `${path}/answer`,
      answer(area.question, { freeText: 'Recebi citação e preciso responder.' }),
      200,
    );
    const run = await post(
      '/api/agentic/executions',
      {
        objective: task.objective,
        conversationId: task.conversationId,
        contextRevision: task.contextRevision,
      },
      202,
    );
    await f.worker!.runOnce();
    const waiting = await f.service!.getExecution(owner, run.id);
    expect(waiting.status).toBe('WAITING_USER');
    expect(f.packets[0].guidance.area.status).toBe('unknown');
    expect(f.packets[0].guidanceAnswers.map(({ answer }: any) => [answer.unknown, answer.freeText])).toEqual([
      [true, undefined],
      [undefined, 'Recebi citação e preciso responder.'],
    ]);
    expect(JSON.stringify(waiting)).not.toMatch(/guidanceHash|skillSnapshot|guidanceProposals/);
    const next = await post(
      `/api/agentic/executions/${run.id}/answers`,
      answer(waiting.question, { unknown: true }),
      202,
    );
    await f.worker!.runOnce();
    expect((await f.service!.getExecution(owner, next.id)).status).toBe('COMPLETED');
    expect(f.packets[1].answers).toContainEqual(expect.objectContaining({ unknown: true }));
    expect(f.packets[1].guidanceAnswers).toEqual(f.packets[0].guidanceAnswers);
  });
  it('sem reserva não realiza pesquisa paga nem altera saldo', async () => {
    const f = await fixture(true);
    const run = (
      await f.app.inject({
        method: 'POST',
        url: '/api/agentic/executions',
        headers,
        payload: {
          objective: 'Pesquisar',
          actionId: 'research_question',
          context: { text: 'Questão', origin: 'USER', documents: [] },
        },
      })
    ).json();
    await f.worker!.runOnce();
    expect((await f.service!.getExecution(owner, run.id)).status).toBe('FAILED');
    expect((await f.service!.listClientEvents(owner, run.id, 0)).events).toContainEqual(
      expect.objectContaining({
        type: 'ERROR',
        payload: { code: 'RECONCILIATION_REQUIRED', reason: 'BUDGET_EXHAUSTED' },
      }),
    );
    expect(await f.ledger.getAvailableBalanceCents(owner.tenantId)).toBe(100);
    expect((await f.client.execute('SELECT id FROM billing_operations')).rows).toHaveLength(0);
  });
  it('executa especialistas, persiste entrega e retorna somente projeção pública ao proprietário', async () => {
    const f = await fixture();
    const run = (
      await f.app.inject({
        method: 'POST',
        url: '/api/agentic/executions',
        headers,
        payload: {
          objective: 'Analisar',
          actionId: 'analyze_documents',
          context: { text: 'Informação fornecida', origin: 'USER', documents: [] },
        },
      })
    ).json();
    await f.worker!.runOnce();
    const status = (await f.app.inject({ method: 'GET', url: `/api/agentic/executions/${run.id}`, headers })).json();
    expect(status.status).toBe('COMPLETED');
    expect(status.deliveryIds).toHaveLength(1);
    expect(f.roles).toEqual(['legal-orchestrator', 'matter-analyst']);
    const response = await f.app.inject({
      method: 'GET',
      url: `/api/agentic/deliveries/${encodeURIComponent(status.deliveryIds[0])}`,
      headers,
    });
    expect(response.statusCode).toBe(200);
    expect(response.json().delivery.humanReviewRequired).toBe(true);
    expect(response.json().delivery.supportAudit).toEqual([]);
    expect(response.body).not.toMatch(/private|instructions|allowedTools|bindingHash|profiles/);
    expect(
      (
        await f.app.inject({
          method: 'GET',
          url: `/api/agentic/deliveries/${encodeURIComponent(status.deliveryIds[0])}`,
          headers: { authorization: 'Bearer other' },
        })
      ).statusCode,
    ).toBe(404);
  });
  it('resposta desconhecida cria sucessora e entrega limitada sem presumir cabimento', async () => {
    const f = await fixture(false, true);
    const matter = await new MatterRepository(f.db).createMatter({ ...owner, title: 'Caso', createdBy: owner.userId });
    const run = (
      await f.app.inject({
        method: 'POST',
        url: '/api/agentic/executions',
        headers,
        payload: {
          objective: 'Preciso de um texto',
          actionId: 'create_document',
          matterId: matter.id,
          context: { text: 'Contexto escrito', origin: 'USER', documents: [] },
        },
      })
    ).json();
    await f.worker!.runOnce();
    const waiting = await f.service!.getExecution(owner, run.id);
    expect(waiting.status).toBe('WAITING_USER');
    const next = (
      await f.app.inject({
        method: 'POST',
        url: `/api/agentic/executions/${run.id}/answers`,
        headers: { ...headers, 'idempotency-key': 'answer' },
        payload: {
          questionId: waiting.question!.id,
          questionVersion: 1,
          contextRevision: 1,
          selectedOptionIds: [],
          unknown: true,
        },
      })
    ).json();
    await f.worker!.runOnce();
    const done = await f.service!.getExecution(owner, next.id);
    expect(done.status).toBe('COMPLETED');
    expect(f.seenAnswers.some((a) => a[0]?.unknown)).toBe(true);
    const url = `/api/agentic/deliveries/${encodeURIComponent(done.deliveryIds[0])}`;
    const delivery = (await f.app.inject({ method: 'GET', url, headers })).json();
    expect(delivery.delivery.status).toBe('LIMITED');
    expect(delivery.draftId).toBeTruthy();
    expect(
      (await f.app.inject({ method: 'GET', url, headers: { authorization: 'Bearer research-only' } })).statusCode,
    ).toBe(403);
  });
  it('pesquisa reutiliza reserva da Tarefa2 e cobra uma vez, sem reexecutar ao reler', async () => {
    const f = await fixture(true);
    const run = (
      await f.app.inject({
        method: 'POST',
        url: '/api/agentic/executions',
        headers,
        payload: {
          objective: 'Pesquisar vazamento',
          actionId: 'research_question',
          context: { text: 'Questão sintética', origin: 'USER', documents: [] },
        },
      })
    ).json();
    const budget = new InferenceBudgetService(f.db, f.client);
    const reservation = {
      ...owner,
      executionId: run.id,
      maxCostCents: 60,
      idempotencyKey: 'synthetic-budget',
      policy: {
        id: 'fixture',
        version: '1',
        approvalReference: 'synthetic-only',
        provider: 'fake',
        model: 'fake',
        maxCalls: 10,
        maxInputTokens: 1000,
        maxOutputTokens: 1000,
        inputCentsPerMillion: 1,
        outputCentsPerMillion: 1,
      },
    };
    await expect(budget.reserveExecutionBudget(reservation)).rejects.toThrow('EXECUTION_NOT_AUTHORIZED');
    // Explicit fixture consent, never an authorization supplied by the native endpoint/model.
    const persisted = await new AgenticWorkspaceRepository(f.db).getExecution(owner, run.id);
    await f.client.execute({
      sql: 'UPDATE agentic_executions SET payload_json=? WHERE id=?',
      args: [JSON.stringify({ ...persisted, authorizationId: 'synthetic-consent' }), run.id],
    });
    await budget.reserveExecutionBudget(reservation);
    await f.worker!.runOnce();
    const done = await f.service!.getExecution(owner, run.id);
    expect(done.status).toBe('COMPLETED');
    expect(await f.ledger.getAvailableBalanceCents(owner.tenantId)).toBe(80);
    const record = (
      await f.app.inject({
        method: 'GET',
        url: `/api/agentic/deliveries/${encodeURIComponent(done.deliveryIds[0])}`,
        headers,
      })
    ).json();
    expect(record.delivery.sources.some((s: any) => s.kind === 'AUTHORITY')).toBe(true);
    expect(record.delivery.supportAudit).toEqual([
      expect.objectContaining({
        claimId: record.delivery.claims[0].id,
        quoteStatus: 'MATCHED',
        modelAssessment: 'SUPPORTED',
        sourceContentHash: expect.stringMatching(/^[a-f0-9]{64}$/),
      }),
    ]);
    expect(record.delivery.findings.map((f: any) => f.code)).not.toContain('SOURCE_UNAVAILABLE');
    const before = f.roles.length;
    await f.service!.listClientEvents(owner, run.id, 0);
    await f.service!.getExecution(owner, run.id);
    expect(f.roles).toHaveLength(before);
    expect((await f.client.execute("SELECT id FROM billing_operations WHERE status='COMPLETED'")).rows).toHaveLength(1);
  });
});
