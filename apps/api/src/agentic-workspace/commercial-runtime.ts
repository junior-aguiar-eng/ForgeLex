import { z } from 'zod';
import { and, asc, eq, isNotNull, lte } from 'drizzle-orm';
import {
  AccountRepository,
  AgenticWorkspaceRepository,
  agenticExecutionJobs,
  type ForgeLexDatabase,
  type Client,
} from '@forgelex/persistence';
import { CommercialInferenceService, COMMERCIAL_POLICY, COMMERCIAL_POLICY_VERSION } from '@forgelex/billing-ledger';
import { NativeCaseContextService, type AuthorizeNativeTask, type ResearchService } from '@forgelex/legal-tools';
import { FinalEditorService } from '@forgelex/legal-workflows';
import { createEditorialCommercialRuntime } from './editorial-commercial-runtime.js';
import {
  LegalAnswerSchema,
  exceedsSourceTextLimit,
  type AgenticOwner,
  type AgenticExecution,
  type TaskBinding,
  type AgenticTaskDelivery,
  type NativeTaskPacket,
} from '@forgelex/domain';
import { ExecutionService, StartExecutionSchema } from './execution-service.js';
import { digest } from './execution-store.js';
import { createCommercialAnthropicRuntime, COMMERCIAL_MODEL } from './commercial-provider.js';
import {
  createAnthropicAuthProvider,
  resolveAnthropicWifConfig,
  type AnthropicAuthHeaderProvider,
} from './anthropic-auth.js';
import type { NativeCaseTaskOptions } from './case-task-driver.js';
import { CASE_HISTORY_SOURCE_PREFIX } from './case-history-source.js';
import { STRUCTURE_CONTEXT_SOURCE_PREFIX, type TaskSource } from '@forgelex/domain';

const SERVER_ASSEMBLED_PREFIXES = [STRUCTURE_CONTEXT_SOURCE_PREFIX, CASE_HISTORY_SOURCE_PREFIX];
/** Fonte que o servidor monta e entrega à execução, fora do contexto gravado pelo usuário. */
export const isServerAssembledSource = (source: Pick<TaskSource, 'kind' | 'id'>) =>
  source.kind === 'PREVIOUS_DELIVERY' && SERVER_ASSEMBLED_PREFIXES.some((prefix) => source.id.startsWith(prefix));

export const CommercialConfirmationSchema = z.object({
  confirmed: z.literal(true),
  policyVersion: z.literal(COMMERCIAL_POLICY_VERSION),
});
export function commercialConfirmedInput(raw: unknown) {
  const { confirmed, policyVersion, ...input } = z
    .object({ confirmed: z.literal(true), policyVersion: z.literal(COMMERCIAL_POLICY_VERSION) })
    .passthrough()
    .parse(raw);
  return { confirmed, policyVersion, input };
}
export interface CommercialRuntimeDependencies {
  apiKey?: string;
  getAuthHeaders?: AnthropicAuthHeaderProvider;
  transport?: typeof globalThis.fetch;
  /** Trusted test/host authorization boundary; production checks the live account below. */
  authorizeOwner?: AuthorizeNativeTask;
  /** Production injects the existing persisted STJ index, with no provider fallback. */
  researchService?: ResearchService;
  /** Trusted host injection only. The standard bootstrap supplies no normative provider. */
  legislationProvider?: NativeCaseTaskOptions['legislationProvider'];
  skills?: NativeCaseTaskOptions['skills'];
}
export type CommercialRuntime = Awaited<ReturnType<typeof createCommercialRuntime>>;

export function hasUsableResult(delivery: AgenticTaskDelivery, actionId?: string) {
  if (actionId && delivery.action !== actionId) return false;
  if (delivery.action === 'create_document') return Boolean(delivery.document?.sections.length);
  if (delivery.action === 'analyze_evidence')
    return Boolean(
      delivery.evidenceMatrix?.rows.some((row) =>
        delivery.claims.some(
          (claim) =>
            claim.id === row.claimId &&
            row.references.some(
              (ref) =>
                claim.sourceIds.includes(ref.sourceId) &&
                ref.quoteStatus === 'MATCHED' &&
                delivery.sources.some(
                  (source) =>
                    source.id === ref.sourceId &&
                    source.kind === 'DOCUMENT' &&
                    source.contentHash === ref.sourceContentHash,
                ),
            ),
        ),
      ),
    );
  const grounded = (item: { sourceIds: string[] }) =>
    item.sourceIds.length > 0 && item.sourceIds.every((id) => delivery.sources.some((source) => source.id === id));
  // Issues are the plan's questions, not proof that the requested examination occurred.
  // Structural deliverability never changes NOT_EVALUATED or humanReviewRequired.
  // Findings never make a delivery billable on their own: the model writes their codes freely and they are
  // overwhelmingly limitations (e.g. DADOS_NAO_INFORMADOS, LIMITES_DO_CORPUS), so no code list can classify them.
  // Billable value is positive and structural: a grounded claim (above), a document, or a verified evidence matrix.
  return delivery.claims.some(grounded);
}

const finished = ['COMPLETED', 'FAILED', 'CANCELLED', 'WAITING_USER'];
export async function createCommercialRuntime(
  db: ForgeLexDatabase,
  client: Client,
  environment: Record<string, string | undefined>,
  dependencies: CommercialRuntimeDependencies = {},
) {
  const databaseUrl = environment.FORGELEX_DATABASE_URL ?? environment.DATABASE_URL;
  if (
    environment.FORGELEX_AGENTIC_WORKSPACE_ENABLED !== 'true' ||
    environment.FORGELEX_COMMERCIAL_EXECUTION_ENABLED !== 'true' ||
    environment.FORGELEX_CLOSED_PILOT_ENABLED === 'true' ||
    !databaseUrl ||
    databaseUrl.includes(':memory:')
  )
    throw new Error('COMMERCIAL_CONFIGURATION_REQUIRED');
  const wif = dependencies.apiKey || dependencies.getAuthHeaders ? undefined : resolveAnthropicWifConfig(environment);
  const apiKey = dependencies.apiKey ?? environment.ANTHROPIC_API_KEY;
  const getAuthHeaders = dependencies.getAuthHeaders ?? (wif ? createAnthropicAuthProvider({ wif }) : undefined);
  if (!getAuthHeaders && !apiKey?.trim()) throw new Error('COMMERCIAL_KEY_REQUIRED');
  const finance = new CommercialInferenceService(db, client);
  await finance.verifyReady(); // Startup never implicitly migrates a commercial ledger.
  const repo = new AgenticWorkspaceRepository(db);
  const authorizationId = `commercial:${COMMERCIAL_POLICY_VERSION}`;
  const approval = { authorizationId, provider: COMMERCIAL_POLICY.provider, model: COMMERCIAL_MODEL };
  // Only the current policy may admit, dispatch or settle work. Older conversations
  // remain visible to their owner without changing the authorization stored on them.
  const canManageExecution = (execution: AgenticExecution | undefined) =>
    execution?.authorizationId === authorizationId &&
    execution.provider === approval.provider &&
    execution.model === approval.model;
  const canReadHistory = (execution: AgenticExecution | undefined) =>
    canManageExecution(execution) ||
    // The same reader must also work in a rollback build running the v2 policy.
    ((execution?.authorizationId === 'commercial:commercial-brl-2026-11-10-v2' ||
      execution?.authorizationId === 'commercial:commercial-brl-2026-12-05-v3') &&
      execution.provider === 'openai' &&
      execution.model === 'gpt-6.1-sol');
  const authorizeOwner: AuthorizeNativeTask =
    dependencies.authorizeOwner ??
    (async (owner, _matterId, database) => {
      const account = await new AccountRepository(database).findByUserAndTenant(owner.userId, owner.tenantId);
      if (
        !account ||
        account.user.status !== 'ACTIVE' ||
        account.tenant.status !== 'ACTIVE' ||
        account.membership.status !== 'ACTIVE'
      )
        throw new Error('ACCESS_REVOKED');
    });
  const native = new NativeCaseContextService(db, authorizeOwner);
  const service = new ExecutionService(db, client, {
    executorAvailable: true,
    requireInferenceAuthorization: true,
    admissionTimeoutMs: 120000,
    inferenceApproval: approval,
    canManageExecution,
    cooperativeCancel: true,
    finalizeExecution: async (owner, executionId) => {
      const execution = await repo.getExecution(owner, executionId);
      if (!canManageExecution(execution)) throw new Error('EXECUTION_NOT_FOUND');
      if (!['COMPLETED', 'FAILED', 'CANCELLED', 'WAITING_USER'].includes(execution!.status))
        throw new Error('EXECUTION_CONFLICT');
      const existing = await finance.getReceipt(owner, executionId);
      if (!existing) return; // No reservation was made; nothing can be charged/released.
      const job = await service.store.getJob(owner, executionId);
      let usableDelivery = false;
      for (const id of execution!.deliveryIds) {
        const delivery = await native.getCommittedExecutionDelivery(owner, executionId, id);
        if (delivery && hasUsableResult(delivery, job.actionId)) usableDelivery = true;
      }
      await finance.finalize(owner, executionId, {
        usableDelivery,
        outcome:
          execution!.status === 'WAITING_USER'
            ? 'CANCELLED'
            : (execution!.status as 'COMPLETED' | 'FAILED' | 'CANCELLED'),
      });
    },
  });
  const assertContext = async (executionId: string, packet?: NativeTaskPacket) => {
    // Owner is recovered from the server's job, never from model/client fields.
    const [row] = await db.select().from(agenticExecutionJobs).where(eq(agenticExecutionJobs.executionId, executionId));
    if (!row) throw new Error('EXECUTION_NOT_FOUND');
    const owner = { tenantId: row.tenantId, userId: row.userId };
    const execution = await repo.getExecution(owner, executionId);
    if (!canManageExecution(execution) || execution!.status !== 'RUNNING' || execution!.requiresReevaluation)
      throw new Error('ACCESS_REVOKED');
    const receipt = await finance.getReceipt(owner, executionId);
    if (!receipt || receipt.status !== 'ACTIVE' || receipt.policyVersion !== COMMERCIAL_POLICY_VERSION)
      throw new Error('EXECUTION_NOT_AUTHORIZED');
    const job = await service.store.getJob(owner, executionId);
    // Cooperative cancel: refuse before dispatch, so the call is voided (never uncertain) and nothing new is billed.
    if (job.cancelRequestedAt) throw new Error('EXECUTION_CANCEL_REQUESTED');
    // Fontes montadas pelo próprio servidor para esta execução (estrutura do caso, histórico do caso) não existem na
    // recarga do contexto do usuário: ficam fora da comparação e da lista de entregas anteriores. Sem isso, toda
    // execução comercial com uma delas falhava com CONTEXT_CONFLICT (E3/E4 e o histórico da Pasta).
    const userSources = packet?.sources.filter((s) => !isServerAssembledSource(s));
    const binding: TaskBinding = {
      ...owner,
      executionId,
      conversationId: execution!.conversationId,
      contextRevision: execution!.contextRevision,
      matterId: execution!.matterId ?? undefined,
      objective: job.objective,
      previousDeliveryIds: userSources?.filter((s) => s.kind === 'PREVIOUS_DELIVERY').map((s) => s.id),
    };
    const live = await native.load(binding);
    if (
      packet &&
      (live.contextId !== packet.contextId ||
        live.contextRevision !== packet.contextRevision ||
        JSON.stringify(live.sources) !== JSON.stringify(userSources) ||
        JSON.stringify(live.answers) !== JSON.stringify(packet.answers) ||
        JSON.stringify(live.deskEdit) !== JSON.stringify(packet.deskEdit) ||
        JSON.stringify(live.guidance) !== JSON.stringify(packet.guidance) ||
        JSON.stringify(live.guidanceAnswers) !== JSON.stringify(packet.guidanceAnswers))
    )
      throw new Error('CONTEXT_CONFLICT');
    return owner;
  };
  const providerRuntime = createCommercialAnthropicRuntime({
    ...(getAuthHeaders ? { getAuthHeaders } : { apiKey }),
    finance,
    transport: dependencies.transport,
    assertContext,
  });
  const caseTask: NativeCaseTaskOptions = {
    authorizeNative: authorizeOwner,
    createProvider: providerRuntime.createProvider,
    authorizeRealProvider: providerRuntime.authorizeRealProvider,
    researchService: dependencies.researchService,
    legislationProvider: dependencies.legislationProvider,
    skills: dependencies.skills,
    executeIncludedResearch: async (binding, operation) => {
      const owner = await assertContext(binding.executionId);
      if (owner.tenantId !== binding.tenantId || owner.userId !== binding.userId) throw new Error('ACCESS_REVOKED');
      // This is a local index read, not another metered provider request. The workflow
      // enforces its 12/step and 48/task tool limits; inference keeps the commercial cap.
      const result = await operation();
      await assertContext(binding.executionId);
      return result;
    },
  };
  const activate = async (
    owner: AgenticOwner,
    key: string,
    canonicalInput: unknown,
    execution: Awaited<ReturnType<ExecutionService['getExecution']>>,
  ) => {
    if (execution.status !== 'QUEUED') return execution;
    try {
      await finance.reserve(owner, {
        executionId: execution.id,
        idempotencyKey: key,
        requestFingerprint: digest(canonicalInput),
        policyVersion: COMMERCIAL_POLICY_VERSION,
      });
      await service.activateInference(owner, execution.id, authorizationId);
      return await service.getExecution(owner, execution.id);
    } catch (error) {
      // Shared-key retries do not own an admission lease independently. A failed retry
      // must not cancel a parallel successful retry; only atomic lease expiry may clean up.
      await service.expireAdmission(owner, execution.id).catch(() => undefined);
      const current = await repo.getExecution(owner, execution.id);
      if (
        current &&
        current.status !== 'QUEUED' &&
        !(error instanceof Error && error.message === 'IDEMPOTENCY_CONFLICT')
      )
        return service.getExecution(owner, execution.id);
      throw error;
    }
  };
  const sweepAdmissions = async () => {
    // Only jobs whose admission deadline has passed are fetched: the column is null once admitted and for jobs
    // waiting on a person. expireAdmission rechecks every field atomically before cancelling anything.
    for (let page = 0; page < 20; page++) {
      const due = await db
        .select()
        .from(agenticExecutionJobs)
        .where(
          and(
            eq(agenticExecutionJobs.state, 'WAITING'),
            isNotNull(agenticExecutionJobs.admissionExpiresAt),
            lte(agenticExecutionJobs.admissionExpiresAt, new Date().toISOString()),
          ),
        )
        .orderBy(asc(agenticExecutionJobs.admissionExpiresAt))
        .limit(100)
        .offset(page * 100);
      for (const row of due) {
        const owner = { tenantId: row.tenantId, userId: row.userId };
        const execution = await repo.getExecution(owner, row.executionId);
        if (!canManageExecution(execution) || execution!.status !== 'QUEUED') continue;
        await service.expireAdmission(owner, row.executionId);
      }
      if (due.length < 100) return;
    }
  };
  const editorial =
    environment.FORGELEX_EDITORIAL_COMMERCIAL_ENABLED === 'true'
      ? await createEditorialCommercialRuntime(db, client, {
          ...(getAuthHeaders ? { getAuthHeaders } : { apiKey }),
          editor: new FinalEditorService(native),
          resolveMatter: async (owner, deliveryId) => (await native.getDeliveryContext(owner, deliveryId)).matterId,
          authorizeHistory: async (owner, target) => {
            await native.readEditorialHistory(owner, target.deliveryId, target);
          },
          authorizeOwner: (owner) => authorizeOwner(owner, undefined, db),
          transport: dependencies.transport,
        })
      : undefined;
  return {
    editorial,
    service,
    finance,
    caseTask,
    providerRuntime,
    canManageExecution,
    canReadHistory,
    sweepAdmissions,
    async start(owner: AgenticOwner, key: string, raw: unknown) {
      const { input } = commercialConfirmedInput(raw);
      await authorizeOwner(owner, typeof input.matterId === 'string' ? input.matterId : undefined, db);
      const parsed = StartExecutionSchema.parse(input);
      // Measured before any reservation: an oversized text costs nothing and is refused with its limit.
      if (parsed.context && exceedsSourceTextLimit(parsed.context.text)) throw new Error('COMMERCIAL_INPUT_TOO_LARGE');
      return activate(
        owner,
        key,
        { kind: 'start', input: parsed, policyVersion: COMMERCIAL_POLICY_VERSION },
        await service.startExecution(owner, key, parsed, approval),
      );
    },
    async successor(
      owner: AgenticOwner,
      id: string,
      key: string,
      kind: 'answer' | 'correct' | 'continue',
      raw: unknown,
    ) {
      const { input } = commercialConfirmedInput(raw);
      const execution = await repo.getExecution(owner, id);
      if (!canManageExecution(execution)) throw new Error('EXECUTION_NOT_FOUND');
      await authorizeOwner(owner, execution!.matterId ?? undefined, db);
      // Answering cancels the waiting execution and consumes its question. Refuse up front what the
      // reservation would refuse afterwards (balance, limits, reconciliation) so the question survives.
      if (kind === 'answer') await finance.assertCanAdmit(owner, id);
      let next;
      let parsed: unknown;
      if (kind === 'continue') {
        parsed = z.strictObject({}).parse(input);
        next = await service.continueFromCheckpoint(owner, id, key);
      } else {
        const answer = LegalAnswerSchema.parse(input);
        parsed = answer;
        next =
          kind === 'answer'
            ? await service.answerExecution(owner, id, key, answer)
            : await service.correctAnswer(owner, id, key, answer);
      }
      return activate(owner, key, { kind, input: parsed, policyVersion: COMMERCIAL_POLICY_VERSION }, next);
    },
    /** Startup recovery respects healthy admission leases; recurring sweeps handle later crashes. */
    async recover() {
      await sweepAdmissions();
      // Only a still-open reservation can need a release, so recovery starts from those, not from every job.
      for (const receipt of await finance.listAllActive()) {
        const owner = { tenantId: receipt.tenantId, userId: receipt.userId },
          execution = await repo.getExecution(owner, receipt.executionId);
        if (!canManageExecution(execution) || !finished.includes(execution!.status)) continue;
        await service.store.atomic(owner, async (store) => {
          const current = await store.getJob(owner, receipt.executionId);
          const live = await store.workspace.getExecution(owner, receipt.executionId);
          if (live && finished.includes(live.status) && !current.budgetReleasePending)
            await store.saveJob({ ...current, budgetReleasePending: true, budgetReleaseNextAt: null });
        });
      }
    },
  };
}
