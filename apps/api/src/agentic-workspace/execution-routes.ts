import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { z } from 'zod';
import {
  ExecutionStreamLeases,
  EXECUTION_STREAM_LEASE_MS,
  NativeEvidenceReviewRepository,
  EvidenceReapprovalRepository,
  AgenticWorkspaceRepository,
  type ForgeLexDatabase,
  type Client,
} from '@forgelex/persistence';
import {
  EvidenceReviewCommandSchema,
  EvidenceReapprovalCommandSchema,
  LegalAnswerSchema,
  type AuthenticatedPrincipal,
} from '@forgelex/domain';
import { AuthAdapter } from '../auth/fastify-auth.js';
import { ExecutionService, StartExecutionSchema } from './execution-service.js';
import { ExecutionWorker, type ExecutionDriver } from './execution-worker.js';
import { encodeExecutionEvent, type ClientExecutionEvent } from './event-stream.js';
import { SharedExecutionStreams, executionStreamKey, reserveProcessStream } from './shared-execution-streams.js';
import { createCaseTaskDriver, type NativeCaseTaskOptions } from './case-task-driver.js';
import type { ResearchService } from '@forgelex/legal-tools';
import {
  LEGAL_ACTION_CATALOG,
  EVIDENCE_TASK_ACTION,
  FinalEditorService,
  FinalEditorGenerator,
  EditorialReviewService,
  EditorialApplicationService,
  type FinalEditorGenerationOptions,
} from '@forgelex/legal-workflows';
import type { ClosedPilot } from './closed-pilot.js';
import type { CommercialRuntime } from './commercial-runtime.js';
import { EditorialCommercialCommand } from './editorial-commercial-runtime.js';
import { findCurrentStructure } from './current-structure.js';
import { findCaseStructure } from './case-structure.js';
import { reportAgenticFailure, throttledReporter } from './failure-log.js';
import { GuidanceService, type GuidanceServiceOptions } from './guidance-service.js';
import { registerGuidanceRoutes } from './guidance-routes.js';

export interface AgenticWorkspaceRuntimeOptions {
  /** Trusted opt-in. Real generation requires a separately provisioned financial command. */
  editorialGeneration?: FinalEditorGenerationOptions;
  closedPilot?: ClosedPilot;
  commercial?: CommercialRuntime;
  /** Peças internas do catálogo para a orientação da Mesa (U3); não vão ao navegador. */
  guidance?: Pick<GuidanceServiceOptions, 'pieces' | 'matters'>;
  driver?: ExecutionDriver;
  caseTask?: NativeCaseTaskOptions;
  scheduler?: boolean;
  pollMs?: number;
  /** Longest a single poll step (auth recheck, change check, read) may take before its stream is failed. */
  streamCallTimeoutMs?: number;
  /** How often an open event stream re-verifies the session; the stream itself polls at `pollMs`. */
  authRecheckMs?: number;
  leaseMs?: number;
  /** Admission cleanup cadence; defaults to 5 s, or to every tick when `pollMs` is tuned (tests). */
  sweepMs?: number;
}
const STREAM_AUTH_FAILURE_LIMIT = 3;
export function registerAgenticWorkspace(
  app: FastifyInstance,
  deps: {
    database?: ForgeLexDatabase;
    client?: Client;
    auth: AuthAdapter;
    environment: Record<string, string | undefined>;
    options?: AgenticWorkspaceRuntimeOptions;
    researchService?: ResearchService;
    /** Registro de auditoria das ações do cliente que escondem ou restauram conteúdo (U4). Opcional e sem efeito se faltar. */
    audit?: (event: {
      sessionId: string;
      tenantId: string;
      userId: string;
      toolName: string;
      durationMs: number;
      status: 'SUCCESS';
      payload: Record<string, unknown>;
    }) => Promise<void>;
  },
) {
  if (deps.environment.FORGELEX_AGENTIC_WORKSPACE_ENABLED !== 'true') return;
  const pilot = deps.options?.closedPilot;
  const commercial = deps.options?.commercial;
  if (commercial && (pilot || deps.options?.driver || deps.options?.caseTask))
    throw new Error('CASE_TASK_CONFIGURATION_CONFLICT');
  if (pilot && (deps.options?.driver || deps.options?.caseTask)) throw new Error('CASE_TASK_CONFIGURATION_CONFLICT');
  if (deps.options?.driver && deps.options.caseTask) throw new Error('CASE_TASK_CONFIGURATION_CONFLICT');
  const caseTask =
    deps.database && deps.client && (pilot?.caseTask || commercial?.caseTask || deps.options?.caseTask)
      ? createCaseTaskDriver(
          deps.database,
          deps.client,
          {
            ...(pilot?.caseTask ?? commercial?.caseTask ?? deps.options!.caseTask)!,
            guidedWorkflow: !pilot && deps.environment.FORGELEX_DESK_GUIDANCE_ENABLED === 'true',
            // Etapa 15: fichas do catálogo escolhidas nos bastidores, sem orientação nem pergunta ao usuário.
            ...(!pilot &&
            deps.environment.FORGELEX_DESK_BACKGROUND_SKILLS_ENABLED === 'true' &&
            deps.options?.guidance?.pieces &&
            deps.options.guidance.matters
              ? { backgroundSkills: { pieces: deps.options.guidance.pieces, matters: deps.options.guidance.matters } }
              : {}),
            manages: commercial?.canManageExecution ?? pilot?.canManageExecution,
          },
          pilot || commercial ? undefined : deps.researchService,
        )
      : undefined;
  const driver = deps.options?.driver ?? caseTask?.driver;
  const service =
    pilot?.service ??
    commercial?.service ??
    (deps.database && deps.client
      ? new ExecutionService(deps.database, deps.client, { executorAvailable: Boolean(driver) })
      : undefined);
  const worker = service
    ? new ExecutionWorker(service, driver, {
        leaseMs: deps.options?.leaseMs,
        ...(commercial ? { maxDurationMs: 300000 } : {}),
      })
    : undefined;
  const report = throttledReporter();
  let running = false;
  let sweeping = false,
    lastSweepAt = 0;
  const sweepMs = deps.options?.sweepMs ?? (deps.options?.pollMs === undefined ? 5000 : 0);
  const sweep = async () => {
    if (!commercial || sweeping || Date.now() - lastSweepAt < sweepMs) return;
    sweeping = true;
    lastSweepAt = Date.now();
    try {
      await commercial.sweepAdmissions();
      await commercial.editorial?.sweepAdmissions();
    } catch (error) {
      // Durable admission cleanup is retried on the next poll; a persistent failure must still be visible.
      report('agentic.admission_sweep.failed', error);
    } finally {
      sweeping = false;
    }
  };
  const tick = async () => {
    if (!worker || running) return;
    running = true;
    try {
      await worker.runOnce();
      await commercial?.editorial?.worker.runOnce();
    } catch (error) {
      // The persistent lease permits safe recovery on the next tick; a persistent failure must still be visible.
      report('agentic.worker_tick.failed', error);
    } finally {
      running = false;
    }
  };
  if (worker && deps.options?.scheduler !== false) {
    const timer = setInterval(() => {
      void sweep();
      void tick();
    }, deps.options?.pollMs ?? 1000);
    timer.unref();
    app.addHook('onReady', async () => {
      await sweep();
      void tick();
    });
    app.addHook('onClose', async () => {
      clearInterval(timer);
      await worker.stop();
      await commercial?.editorial?.worker.stop();
    });
  }
  const streamLeases = deps.client ? new ExecutionStreamLeases(deps.client) : undefined;
  const streams = new SharedExecutionStreams<ClientExecutionEvent>(deps.options?.pollMs ?? 1000, {
    callTimeoutMs: deps.options?.streamCallTimeoutMs,
  });
  const activeStreams = new Set<() => void>();
  const streamReleases = new Set<Promise<void>>();
  app.addHook('preClose', async () => {
    for (const finish of [...activeStreams]) finish();
    await Promise.all([...streamReleases]);
  });
  const owner = (req: FastifyRequest) => ({ tenantId: req.principal.tenantId, userId: req.principal.userId });
  const session = async (req: FastifyRequest, reply: FastifyReply) => {
    if (pilot) {
      try {
        pilot.assertOwner(owner(req));
      } catch {
        return reply
          .code(403)
          .send({ error: 'CLOSED_PILOT_FORBIDDEN', message: 'Este piloto é restrito ao responsável autorizado.' });
      }
    }
    if (req.principal.authMethod !== 'session')
      return reply
        .code(403)
        .send({ error: 'SESSION_REQUIRED', message: 'Entre na sua conta para acessar este trabalho.' });
  };
  const closedCommands = async (req: FastifyRequest, reply: FastifyReply) => {
    if (commercial && req.method === 'POST') {
      const id = (req.params as { id?: string }).id;
      // Hiding or restoring a conversation changes its visibility only.
      const accepts =
        req.routeOptions.url === '/api/agentic/executions/:id/history'
          ? commercial.canReadHistory
          : commercial.canManageExecution;
      if (id && !accepts(await commercial.service.store.workspace.getExecution(owner(req), id)))
        return reply.code(404).send({ error: 'EXECUTION_NOT_FOUND' });
    }
    if (!pilot) return;
    const routeId = (req.params as { id?: string }).id;
    if (routeId) {
      const id = req.url.startsWith('/api/agentic/deliveries/') ? routeId.replace(/^delivery:/, '') : routeId;
      const execution = await pilot.service.store.workspace.getExecution(owner(req), id);
      if (!pilot.canManageExecution(execution)) return reply.code(404).send({ error: 'EXECUTION_NOT_FOUND' });
    }
    if (req.method !== 'POST' || req.url.startsWith('/api/agentic/pilot/')) return;
    if (req.url.endsWith('/cancel')) {
      const id = (req.params as { id?: string }).id;
      const execution = id ? await pilot.service.store.workspace.getExecution(owner(req), id) : undefined;
      if (pilot.canManageExecution(execution)) return;
    }
    return reply.code(403).send({
      error: 'CLOSED_PILOT_SYNTHETIC_ONLY',
      message: 'Use somente os exemplos sintéticos aprovados no painel do piloto.',
    });
  };
  const caseScope = async (req: FastifyRequest, reply: FastifyReply) => {
    if (req.principal.scopes.includes('matter:read') || !service) return;
    try {
      const body = req.body as
        { matterId?: unknown; conversationId?: unknown; context?: { documents?: unknown } } | undefined;
      const ids = {
        executionId: (req.params as { id?: string })?.id,
        conversationId: typeof body?.conversationId === 'string' ? body.conversationId : undefined,
      };
      if (
        body?.matterId ||
        (Array.isArray(body?.context?.documents) && body.context.documents.length) ||
        (await service.hasCaseContext(owner(req), ids))
      )
        return reply
          .code(403)
          .send({ error: 'ACCESS_REVOKED', message: 'Seu acesso atual não permite ler o contexto deste caso.' });
    } catch {
      return reply
        .code(503)
        .send({ error: 'EXECUTION_UNAVAILABLE', message: 'Não foi possível verificar o acesso ao trabalho.' });
    }
  };
  const options = { preHandler: [deps.auth.createPreHandler(['research:read']), session, caseScope, closedCommands] };
  const key = (req: FastifyRequest) => z.string().trim().min(1).max(200).parse(req.headers['idempotency-key']);
  const executionId = (req: FastifyRequest) => z.object({ id: z.string().guid() }).parse(req.params).id;
  const required = () => {
    if (!service) throw new Error('PERSISTENCE_UNAVAILABLE');
    return service;
  };
  const handle =
    (operation: (req: FastifyRequest, reply: FastifyReply) => Promise<unknown>) =>
    async (req: FastifyRequest, reply: FastifyReply) => {
      reply.header('Cache-Control', 'no-store');
      try {
        return await operation(req, reply);
      } catch (error) {
        const original = error instanceof Error ? error.message : '';
        const message = original === 'AGENTIC_TENANT_CLOSED' ? 'ACCESS_REVOKED' : original;
        const code =
          error instanceof z.ZodError
            ? 'INVALID_INPUT'
            : [
                  'STREAM_LIMIT_EXCEEDED',
                  'EVIDENCE_REVIEW_CONFLICT',
                  'EDITORIAL_VERSION_CONFLICT',
                  'EDITORIAL_GENERATION_DISABLED',
                  'EDITORIAL_AUTHORIZATION_REQUIRED',
                  'EDITORIAL_PROVIDER_NOT_ALLOWED',
                  'EDITORIAL_GENERATION_CANCELLED',
                  'EDITORIAL_GENERATION_TIMEOUT',
                  'EDITORIAL_GENERATION_FAILED',
                  'EDITORIAL_CONTEXT_CHANGED',
                  'EDITORIAL_CONTEXT_LIMIT',
                  'EDITORIAL_REVIEW_CONFLICT',
                  'EDITORIAL_REVIEW_LIMIT',
                  'EDITORIAL_REVIEW_INTEGRITY',
                  'EDITORIAL_SOURCE_UNAVAILABLE',
                  'EDITORIAL_AUDIT_UNAVAILABLE',
                  'SOURCE_VERSION_CONFLICT',
                  'DESK_EDIT_ANCHOR_INVALID',
                  'DESK_EDIT_TARGET_INVALID',
                  'EVIDENCE_COMMAND_CONFLICT',
                  'EVIDENCE_ALREADY_DECIDED',
                  'EVIDENCE_ITEM_INVALID',
                  'EVIDENCE_SOURCE_UNAVAILABLE',
                  'EVIDENCE_DATE_REQUIRED',
                  'EVIDENCE_DATE_INVALID',
                  'EVIDENCE_REVIEW_LIMIT',
                  'EVIDENCE_REVIEW_NOT_AVAILABLE',
                  'ANALYSIS_FACT_REQUIRED',
                  'MATTER_NOT_ACTIVE',
                  'LIFECYCLE_CONFLICT',
                  'IDEMPOTENCY_CONFLICT',
                  'CONTEXT_CONFLICT',
                  'MATTER_REQUIRED',
                  'ALREADY_ANALYZED',
                  'APPROVED_CONTEXT_CHANGED',
                  'APPROVED_FACT_REQUIRED',
                  'TASK_CONTEXT_LIMIT',
                  'EXECUTION_CONFLICT',
                  'QUESTION_EXPIRED',
                  'RECONCILIATION_REQUIRED',
                  'EXECUTOR_UNAVAILABLE',
                  'ACCESS_REVOKED',
                  'COMMERCIAL_EXECUTION_ACTIVE',
                  'COMMERCIAL_RECONCILIATION_REQUIRED',
                  'COMMERCIAL_DAILY_LIMIT',
                  'COMMERCIAL_MONTHLY_LIMIT',
                  'BILLING_INSUFFICIENT_BALANCE',
                  'COMMERCIAL_POLICY_MISMATCH',
                  'COMMERCIAL_INPUT_TOO_LARGE',
                ].includes(message)
              ? message
              : /NOT_FOUND$/.test(message)
                ? 'EXECUTION_NOT_FOUND'
                : 'EXECUTION_UNAVAILABLE';
        if (code === 'EXECUTION_UNAVAILABLE' && !(error instanceof z.ZodError))
          reportAgenticFailure('agentic.request.failed', error, { method: req.method, route: req.routeOptions.url });
        const status =
          code === 'STREAM_LIMIT_EXCEEDED'
            ? 429
            : code === 'INVALID_INPUT' || code === 'MATTER_REQUIRED'
              ? 400
              : code === 'EXECUTION_NOT_FOUND'
                ? 404
                : code === 'ACCESS_REVOKED'
                  ? 403
                  : code === 'EXECUTION_UNAVAILABLE' || code === 'EXECUTOR_UNAVAILABLE'
                    ? 503
                    : 409;
        return reply.code(status).send({
          error: code,
          message:
            code === 'INVALID_INPUT'
              ? 'Confira os dados da solicitação.'
              : code === 'COMMERCIAL_INPUT_TOO_LARGE'
                ? 'O texto passa de 100.000 caracteres, cerca de 30 páginas. Envie um trecho menor. Nada foi cobrado.'
                : code === 'MATTER_REQUIRED'
                  ? 'Escolha o caso cuja estrutura será ajustada.'
                  : code === 'ALREADY_ANALYZED'
                    ? 'Este texto já foi analisado neste caso. Nada foi cobrado.'
                    : 'Não foi possível concluir esta operação. Consulte o estado do trabalho.',
        });
      }
    };
  const guidance = !pilot && deps.database && deps.environment.FORGELEX_DESK_GUIDANCE_ENABLED === 'true';
  if (guidance && deps.database) {
    registerGuidanceRoutes(
      app,
      new GuidanceService(deps.database, {
        // Regras mesa-v3 (25 áreas, tribunal, peça proposta): desligadas por padrão e só para conversas novas.
        ...(deps.environment.FORGELEX_DESK_GUIDANCE_V3_ENABLED === 'true' ? { rulesVersion: 'mesa-v3' as const } : {}),
        ...(deps.options?.guidance?.pieces ? { pieces: deps.options.guidance.pieces } : {}),
        ...(deps.options?.guidance?.matters ? { matters: deps.options.guidance.matters } : {}),
      }),
      { preHandler: [deps.auth.createPreHandler(['research:read']), session] },
      handle,
    );
  }
  app.post(
    '/api/agentic/executions',
    options,
    handle(async (req, reply) =>
      reply
        .code(202)
        .send(
          commercial
            ? await commercial.start(owner(req), key(req), req.body)
            : await required().startExecution(owner(req), key(req), StartExecutionSchema.parse(req.body)),
        ),
    ),
  );
  app.get(
    '/api/agentic/actions',
    options,
    handle(async () => ({
      available: Boolean(driver),
      ...(pilot ? { closedPilot: true } : {}),
      ...(commercial ? { commercial: true } : {}),
      ...(commercial?.editorial ? { deskEditorial: true } : {}),
      ...(guidance ? { guidance: true } : {}),
      ...(caseTask ? { researchCapabilities: caseTask.researchCapabilities } : {}),
      actions: [...LEGAL_ACTION_CATALOG, EVIDENCE_TASK_ACTION].map((a) => ({
        id: a.id,
        label: a.label,
        dialogue: a.dialogue.map((q) => ({ prompt: q.prompt, options: [...q.options] })),
      })),
    })),
  );
  if (commercial) {
    app.get(
      '/api/agentic/commercial/quote',
      options,
      handle(async (req) => commercial.finance.quote(owner(req))),
    );
    app.post(
      '/api/agentic/commercial/executions',
      options,
      handle(async (req, reply) => reply.code(202).send(await commercial.start(owner(req), key(req), req.body))),
    );
    app.get(
      '/api/agentic/commercial/executions/:id/receipt',
      options,
      handle(async (req) => {
        const receipt = await commercial.finance.getReceipt(owner(req), executionId(req));
        if (!receipt) throw new Error('EXECUTION_NOT_FOUND');
        return {
          executionId: receipt.executionId,
          reservedCents: receipt.reservedCents,
          chargedCents: receipt.chargedCents,
          releasedCents: receipt.releasedCents,
          expiredPromoCents: receipt.expiredPromoCents,
          status: receipt.status,
          currency: receipt.currency,
          policyVersion: receipt.policyVersion,
        };
      }),
    );
  }
  if (pilot) {
    const pilotError = (reply: FastifyReply, error: unknown) => {
      const original = error instanceof Error ? error.message : '';
      const message = original === 'AGENTIC_TENANT_CLOSED' ? 'ACCESS_REVOKED' : original;
      const code =
        error instanceof z.ZodError
          ? 'INVALID_INPUT'
          : /^(ACCESS_REVOKED|CLOSED_PILOT_[A-Z_]+|BILLING_INSUFFICIENT_BALANCE|BUDGET_EXCEEDED|IDEMPOTENCY_CONFLICT|EXECUTION_CONFLICT|EXECUTION_NOT_FOUND)$/.test(
                message,
              )
            ? message
            : 'CLOSED_PILOT_UNAVAILABLE';
      return reply
        .code(
          code === 'INVALID_INPUT'
            ? 400
            : code === 'EXECUTION_NOT_FOUND'
              ? 404
              : code === 'CLOSED_PILOT_FORBIDDEN' || code === 'ACCESS_REVOKED'
                ? 403
                : code === 'CLOSED_PILOT_UNAVAILABLE'
                  ? 503
                  : 409,
        )
        .send({
          error: code,
          message: 'Não foi possível autorizar o piloto. Confira o escopo e o orçamento; o teto não foi reposto.',
        });
    };
    app.get('/api/agentic/pilot/budget', options, async (req, reply) => {
      try {
        const query = z.strictObject({ executionId: z.string().guid().optional() }).parse(req.query);
        return await pilot.summary(owner(req), query.executionId);
      } catch (error) {
        return pilotError(reply, error);
      }
    });
    app.post('/api/agentic/pilot/executions', options, async (req, reply) => {
      try {
        return reply.code(202).send(await pilot.start(owner(req), key(req), req.body));
      } catch (error) {
        return pilotError(reply, error);
      }
    });
  }
  app.post(
    '/api/agentic/executions/:id/corrections',
    options,
    handle(async (req, reply) =>
      reply
        .code(202)
        .send(
          commercial
            ? await commercial.successor(owner(req), executionId(req), key(req), 'correct', req.body)
            : await required().correctAnswer(owner(req), executionId(req), key(req), LegalAnswerSchema.parse(req.body)),
        ),
    ),
  );
  app.get(
    '/api/agentic/conversations',
    options,
    handle(async (req) => {
      const query = z
        .object({ view: z.enum(['recent', 'trash']).optional() })
        .strict()
        .parse(req.query);
      const s = required(),
        canCase = req.principal.scopes.includes('matter:read');
      const visible = commercial?.canReadHistory ?? pilot?.canManageExecution;
      const items = (await s.store.workspace.listRecentConversations(owner(req), 50, query.view === 'trash'))
        .filter((c) => (canCase || !c.matterId) && (!visible || visible(c.execution)))
        .map((c) => ({
          executionId: c.execution.id,
          title: c.objective.length > 90 ? `${c.objective.slice(0, 87)}…` : c.objective,
          status: c.execution.status,
          updatedAt: c.execution.updatedAt,
          // A Pasta da Mesa separa as conversas de cada caso das "Recentes" (regra do mínimo, 26/11/2026).
          matterId: c.matterId ?? null,
        }));
      return { items };
    }),
  );
  app.get(
    '/api/agentic/executions/:id',
    options,
    handle(async (req) => ({
      ...(await required().getExecution(owner(req), executionId(req))),
      permissions: {
        editDraft: req.principal.scopes.includes('draft:write'),
        reviewEvidence: req.principal.scopes.includes('matter:write') && req.principal.scopes.includes('matter:read'),
      },
    })),
  );
  app.post(
    '/api/agentic/executions/:id/history',
    options,
    handle(async (req) => {
      const { hidden } = z.object({ hidden: z.boolean() }).strict().parse(req.body);
      await required().store.workspace.setConversationHidden(owner(req), executionId(req), hidden);
      // Excluir e restaurar do histórico deixam trilha: quem, o quê e quando. O conteúdo da conversa não entra no registro.
      await deps.audit?.({
        sessionId: `conversation_${executionId(req)}`,
        tenantId: req.principal.tenantId,
        userId: req.principal.userId,
        toolName: hidden ? 'workspace.hide_conversation' : 'workspace.restore_conversation',
        durationMs: 0,
        status: 'SUCCESS',
        payload: { executionId: executionId(req), hidden },
      });
      return { hidden };
    }),
  );
  app.post(
    '/api/agentic/executions/:id/answers',
    options,
    handle(async (req, reply) =>
      reply
        .code(202)
        .send(
          commercial
            ? await commercial.successor(owner(req), executionId(req), key(req), 'answer', req.body)
            : await required().answerExecution(
                owner(req),
                executionId(req),
                key(req),
                LegalAnswerSchema.parse(req.body),
              ),
        ),
    ),
  );
  app.post(
    '/api/agentic/executions/:id/cancel',
    options,
    handle(async (req) => {
      z.object({})
        .strict()
        .parse(req.body ?? {});
      const id = executionId(req);
      const result = await required().cancelExecution(owner(req), id, key(req));
      // A deferred (cooperative) cancel must not abort the call in flight; the worker finishes it first.
      if (result.status === 'CANCELLED') worker?.cancel(id);
      return result;
    }),
  );
  app.post(
    '/api/agentic/executions/:id/continue',
    options,
    handle(async (req, reply) => {
      if (commercial)
        return reply
          .code(202)
          .send(await commercial.successor(owner(req), executionId(req), key(req), 'continue', req.body));
      z.object({})
        .strict()
        .parse(req.body ?? {});
      return reply.code(202).send(await required().continueFromCheckpoint(owner(req), executionId(req), key(req)));
    }),
  );
  app.get(
    '/api/agentic/executions/:id/events',
    options,
    handle(async (req, reply) => {
      const query = z
        .object({ after: z.coerce.number().int().nonnegative().default(0) })
        .strict()
        .parse(req.query);
      const id = executionId(req),
        s = required(),
        identity = owner(req);
      if (!streamLeases) throw new Error('PERSISTENCE_UNAVAILABLE');
      const releaseProcess = reserveProcessStream();
      let closed = false,
        leaseId: string | undefined,
        unsubscribe: (() => void) | undefined;
      const cleanup = () => {
        if (closed) return;
        closed = true;
        unsubscribe?.();
        releaseProcess();
        activeStreams.delete(finish);
        req.raw.removeListener('aborted', finish);
        reply.raw.removeListener('close', cleanup);
        reply.raw.removeListener('error', finish);
        if (leaseId) {
          const release = streamLeases
            .release(leaseId)
            .catch((error) => reportAgenticFailure('agentic.stream.release.failed', error));
          streamReleases.add(release);
          void release.finally(() => streamReleases.delete(release));
        }
      };
      const finish = () => {
        cleanup();
        reply.raw.end();
      };
      activeStreams.add(finish);
      req.raw.once('aborted', finish);
      reply.raw.once('close', cleanup);
      reply.raw.once('error', finish);
      try {
        // Ownership and access come first: an unknown id must not take a lease or the global admission lock.
        await s.eventsChanged(identity, id, query.after);
        if (closed) return reply;
        leaseId = await streamLeases.acquire(identity, id);
        if (closed) {
          await streamLeases.release(leaseId);
          return reply;
        }
        let lastRenewAt = performance.now();
        const requiresCaseScope = await s.hasCaseContext(identity, { executionId: id });
        const batch = await s.listClientEvents(identity, id, query.after);
        if (closed) return reply;
        if (!(await streamLeases.renew(leaseId))) throw new Error('EXECUTION_UNAVAILABLE');
        lastRenewAt = performance.now();
        reply.hijack();
        for (const [name, value] of Object.entries(reply.getHeaders()))
          if (value !== undefined) reply.raw.setHeader(name, value);
        reply.raw.writeHead(200, {
          'Content-Type': 'text/event-stream; charset=utf-8',
          'Cache-Control': 'no-store',
          'X-Accel-Buffering': 'no',
        });
        reply.raw.write(': connected\n\n');
        const sameIdentity = (p: AuthenticatedPrincipal) =>
          p.authMethod === 'session' &&
          p.tenantId === identity.tenantId &&
          p.userId === identity.userId &&
          p.scopes.includes('research:read') &&
          (!requiresCaseScope || p.scopes.includes('matter:read'));
        let authFailures = 0,
          lastAuthAt = Date.now();
        const recheckMs = deps.options?.authRecheckMs ?? 3000;
        const fail = (error: unknown) => {
          if (closed) return;
          const code =
            error instanceof Error && ['ACCESS_REVOKED', 'AGENTIC_TENANT_CLOSED'].includes(error.message)
              ? 'ACCESS_REVOKED'
              : 'EXECUTION_UNAVAILABLE';
          if (code === 'EXECUTION_UNAVAILABLE')
            reportAgenticFailure('agentic.stream.failed', error, { executionId: id });
          try {
            reply.raw.write(`event: error\ndata: ${JSON.stringify({ code })}\n\n`);
          } finally {
            finish();
          }
        };
        const subscriber = {
          cursor: query.after,
          prepare: async () => {
            if (closed) return false;
            if (Date.now() - lastAuthAt >= recheckMs) {
              const current = await deps.auth.authenticate(req.headers.authorization).catch(() => null);
              lastAuthAt = Date.now();
              if (closed) return false;
              if (current && !sameIdentity(current)) throw new Error('ACCESS_REVOKED');
              if (!current) {
                if (++authFailures >= STREAM_AUTH_FAILURE_LIMIT) throw new Error('ACCESS_REVOKED');
                reply.raw.write(': keepalive\n\n');
                return false;
              }
              authFailures = 0;
            }
            if (performance.now() - lastRenewAt >= 10_000) {
              if (!(await streamLeases.renew(leaseId!))) throw new Error('EXECUTION_UNAVAILABLE');
              lastRenewAt = performance.now();
            }
            return !closed;
          },
          send: (next: typeof batch) => {
            if (closed) return;
            if (performance.now() - lastRenewAt >= EXECUTION_STREAM_LEASE_MS) throw new Error('EXECUTION_UNAVAILABLE');
            for (const event of next.events) {
              if (closed) return;
              // Bound slow consumers rather than buffering an unbounded stream in Node.
              if (!reply.raw.write(encodeExecutionEvent(event))) {
                finish();
                return;
              }
            }
            subscriber.cursor = next.cursor;
            if (next.terminal) finish();
          },
          keepalive: () => {
            if (!closed && !reply.raw.write(': keepalive\n\n')) finish();
          },
          fail,
        };
        subscriber.send(batch);
        if (!closed)
          unsubscribe = streams.subscribe(
            executionStreamKey(identity, id),
            {
              changed: (after) => s.eventsChanged(identity, id, after),
              read: (after) => s.listClientEvents(identity, id, after),
            },
            subscriber,
          );
        return reply;
      } catch (error) {
        cleanup();
        throw error;
      }
    }),
  );
  if (caseTask)
    // Estrutura do caso: qual é a análise de fatos e provas concluída mais recente deste caso. Só indica o caminho; o conteúdo
    // vem da rota de entregas abaixo, com as mesmas permissões. Vale o trabalho do próprio usuário, no mesmo recorte das conversas.
    app.get(
      '/api/agentic/matters/:matterId/structure',
      { preHandler: [deps.auth.createPreHandler(['research:read', 'matter:read']), session] },
      handle(async (req, reply) => {
        reply.header('Cache-Control', 'no-store');
        const { matterId } = z.object({ matterId: z.string().uuid() }).parse(req.params);
        const manages = commercial?.canManageExecution ?? pilot?.canManageExecution;
        const structure = await findCurrentStructure(
          { store: required().store, native: caseTask.native, manages },
          owner(req),
          matterId,
        );
        // E4: a estrutura é a soma das análises vivas do caso; `structure` segue sendo a mais recente.
        const structures = await findCaseStructure(
          { store: required().store, native: caseTask.native, manages },
          owner(req),
          matterId,
        );
        return { structure, structures };
      }),
    );
  if (caseTask)
    app.get(
      '/api/agentic/deliveries/:id',
      { preHandler: [deps.auth.createPreHandler(['research:read']), session] },
      handle(async (req, reply) => {
        const id = z.object({ id: z.string().min(1).max(200) }).parse(req.params).id;
        const scope = await caseTask.native.getDeliveryContext(owner(req), id);
        if (scope.matterId && !req.principal.scopes.includes('matter:read'))
          return reply
            .code(403)
            .send({ error: 'ACCESS_REVOKED', message: 'Seu acesso atual não permite ler este caso.' });
        return caseTask.native.getDelivery(owner(req), id);
      }),
    );
  if (caseTask && deps.database) {
    const nativeOptions = (pilot?.caseTask ?? commercial?.caseTask ?? deps.options!.caseTask)!;
    const reviews = new NativeEvidenceReviewRepository(deps.database, nativeOptions.authorizeNative);
    const changes = new EvidenceReapprovalRepository(
      deps.database,
      nativeOptions.authorizeNative,
      async (owner, id, db) => {
        const execution = await new AgenticWorkspaceRepository(db).getExecution(owner, id);
        if (
          !execution ||
          (pilot && !pilot.canManageExecution(execution)) ||
          (commercial && !commercial.canManageExecution(execution))
        )
          throw new Error('DELIVERY_NOT_FOUND');
      },
    );
    const reviewMatter = (req: FastifyRequest) => z.object({ matterId: z.string().uuid() }).parse(req.params).matterId;
    app.get(
      '/api/agentic/matters/:matterId/evidence-changes',
      {
        preHandler: [deps.auth.createPreHandler(['research:read', 'matter:read']), session],
      },
      handle(async (req) => changes.preview(owner(req), reviewMatter(req))),
    );
    app.post(
      '/api/agentic/matters/:matterId/evidence-changes/decisions',
      {
        preHandler: [deps.auth.createPreHandler(['research:read', 'matter:read', 'matter:write']), session],
      },
      handle(async (req) =>
        changes.approve(owner(req), reviewMatter(req), EvidenceReapprovalCommandSchema.parse(req.body)),
      ),
    );
    const reviewId = async (req: FastifyRequest) => {
      const id = z.object({ id: z.string().min(1).max(200) }).parse(req.params).id;
      // Preserve the execution boundary of each runtime, including human review commands.
      await caseTask.native.getDeliveryContext(owner(req), id);
      if (id.startsWith('desk:')) {
        if (!commercial?.editorial) throw new Error('EDITORIAL_GENERATION_DISABLED');
        return id;
      }
      const execution = await required().store.workspace.getExecution(owner(req), id.replace(/^delivery:/, ''));
      if (
        !execution ||
        (pilot && !pilot.canManageExecution(execution)) ||
        (commercial && !commercial.canManageExecution(execution))
      )
        throw new Error('DELIVERY_NOT_FOUND');
      return id;
    };
    const editor = new FinalEditorService(caseTask.native);
    const generator = new FinalEditorGenerator(editor, deps.options?.editorialGeneration);
    const editorialReview = new EditorialReviewService(caseTask.native);
    const editorialApplication = new EditorialApplicationService(caseTask.native);
    const editorialTarget = z.strictObject({
      draftId: z.string().min(1).max(200),
      versionId: z.string().min(1).max(200),
    });
    const editorialOptions = { preHandler: [deps.auth.createPreHandler(['research:read', 'matter:read']), session] };
    app.get(
      '/api/agentic/deliveries/:id/editorial-context',
      editorialOptions,
      handle(async (req) => editor.load(owner(req), await reviewId(req), editorialTarget.parse(req.query))),
    );
    app.post(
      '/api/agentic/deliveries/:id/editorial-proposals/validate',
      editorialOptions,
      handle(async (req) => {
        const id = await reviewId(req);
        const body = editorialTarget.extend({ proposal: z.unknown() }).parse(req.body);
        return editor.validate(owner(req), id, body, body.proposal);
      }),
    );
    app.get(
      '/api/agentic/deliveries/:id/editorial-proposals/generation',
      editorialOptions,
      handle(async (req) => {
        const id = await reviewId(req);
        const target = editorialTarget.parse(req.query);
        if (commercial?.editorial) return commercial.editorial.quote(owner(req), { deliveryId: id, ...target });
        await editor.load(owner(req), id, target);
        const configured = deps.options?.editorialGeneration;
        return {
          enabled: !!configured,
          mode: configured?.authorizeRealProvider ? 'REAL' : 'SIMULATED',
          maxCostUsd: configured?.authorizeRealProvider ? 0.25 : 0,
        };
      }),
    );
    app.get(
      '/api/agentic/deliveries/:id/editorial-review',
      editorialOptions,
      handle(async (req) => editorialReview.history(owner(req), await reviewId(req), req.query)),
    );
    app.post(
      '/api/agentic/deliveries/:id/editorial-review/preview',
      editorialOptions,
      handle(async (req) => editorialReview.review(owner(req), await reviewId(req), req.body, 'preview')),
    );
    app.post(
      '/api/agentic/deliveries/:id/editorial-review/decisions',
      {
        preHandler: [deps.auth.createPreHandler(['research:read', 'matter:read', 'matter:write']), session],
      },
      handle(async (req) => editorialReview.review(owner(req), await reviewId(req), req.body, 'decide')),
    );
    app.post(
      '/api/agentic/deliveries/:id/editorial-review/applications',
      { preHandler: [deps.auth.createPreHandler(['research:read', 'matter:read', 'matter:write']), session] },
      handle(async (req) => editorialApplication.apply(owner(req), await reviewId(req), req.body)),
    );
    app.post(
      '/api/agentic/deliveries/:id/editorial-proposals/commands',
      { preHandler: [deps.auth.createPreHandler(['research:read', 'matter:read', 'matter:write']), session] },
      handle(async (req) => {
        if (!commercial?.editorial) throw new Error('EDITORIAL_GENERATION_DISABLED');
        const id = await reviewId(req);
        const input = EditorialCommercialCommand.omit({ deliveryId: true }).parse(req.body);
        return commercial.editorial.start(owner(req), key(req), { ...input, deliveryId: id });
      }),
    );
    app.get(
      '/api/agentic/deliveries/:id/editorial-proposals/commands',
      editorialOptions,
      handle(async (req) => {
        if (!commercial?.editorial) throw new Error('EDITORIAL_GENERATION_DISABLED');
        const id = await reviewId(req);
        const { requestId, ...target } = editorialTarget
          .extend({ requestId: z.string().min(1).max(200).optional() })
          .parse(req.query);
        return {
          command: requestId
            ? await commercial.editorial.recover(owner(req), requestId, { deliveryId: id, ...target })
            : await commercial.editorial.latest(owner(req), { deliveryId: id, ...target }),
        };
      }),
    );
    app.get(
      '/api/agentic/deliveries/:id/editorial-proposals/commands/:commandId',
      editorialOptions,
      handle(async (req) => {
        if (!commercial?.editorial) throw new Error('EDITORIAL_GENERATION_DISABLED');
        const id = await reviewId(req);
        const { commandId } = z.object({ commandId: z.string().guid() }).parse(req.params);
        return commercial.editorial.read(owner(req), commandId, {
          deliveryId: id,
          ...editorialTarget.parse(req.query),
        });
      }),
    );
    app.post(
      '/api/agentic/deliveries/:id/editorial-proposals/commands/:commandId/cancel',
      { preHandler: [deps.auth.createPreHandler(['research:read', 'matter:read', 'matter:write']), session] },
      handle(async (req) => {
        if (!commercial?.editorial) throw new Error('EDITORIAL_GENERATION_DISABLED');
        const id = await reviewId(req);
        const { commandId } = z.object({ commandId: z.string().guid() }).parse(req.params);
        return commercial.editorial.cancel(
          owner(req),
          commandId,
          { deliveryId: id, ...editorialTarget.parse(req.body) },
          key(req),
        );
      }),
    );
    app.post(
      '/api/agentic/deliveries/:id/editorial-proposals/generate',
      { preHandler: [deps.auth.createPreHandler(['research:read', 'matter:read', 'matter:write']), session] },
      handle(async (req, reply) => {
        if (commercial?.editorial) throw new Error('EDITORIAL_AUTHORIZATION_REQUIRED');
        const controller = new AbortController();
        const abort = () => controller.abort();
        req.raw.once('aborted', abort);
        reply.raw.once('close', abort);
        try {
          if (req.raw.aborted || reply.raw.destroyed) abort();
          if (controller.signal.aborted) throw new Error('EDITORIAL_GENERATION_CANCELLED');
          const id = await reviewId(req),
            command = editorialTarget.extend({ confirmed: z.literal(true).optional() }).parse(req.body);
          if (deps.options?.editorialGeneration?.authorizeRealProvider && command.confirmed !== true)
            throw new Error('EDITORIAL_AUTHORIZATION_REQUIRED');
          const target = { draftId: command.draftId, versionId: command.versionId };
          if (req.raw.aborted || reply.raw.destroyed) abort();
          return await generator.generate(owner(req), id, target, controller.signal);
        } finally {
          req.raw.removeListener('aborted', abort);
          reply.raw.removeListener('close', abort);
        }
      }),
    );
    app.get(
      '/api/agentic/deliveries/:id/evidence-review',
      {
        preHandler: [deps.auth.createPreHandler(['research:read', 'matter:read']), session],
      },
      handle(async (req) => reviews.preview(owner(req), await reviewId(req))),
    );
    app.post(
      '/api/agentic/deliveries/:id/evidence-review/decisions',
      {
        preHandler: [deps.auth.createPreHandler(['research:read', 'matter:read', 'matter:write']), session],
      },
      handle(async (req) =>
        reviews.decide(owner(req), await reviewId(req), EvidenceReviewCommandSchema.parse(req.body)),
      ),
    );
  }
  return { service, worker };
}
