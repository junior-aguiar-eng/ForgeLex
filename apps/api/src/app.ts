import { mcpScopes } from './auth/mcp-scopes.js';
import { canSubscribeWebhook, isValidWebhookEventTypes, missingWebhookScopes } from './distribution/integration-authorization.js';
import { registerAgenticWorkspace, type AgenticWorkspaceRuntimeOptions } from './agentic-workspace/execution-routes.js';
import type { ClosedPilotDependencies } from './agentic-workspace/closed-pilot.js';
import type { CommercialRuntimeDependencies } from './agentic-workspace/commercial-runtime.js';
import { createAnthropicAuthProvider, resolveAnthropicWifConfig } from './agentic-workspace/anthropic-auth.js';
import { randomUUID, timingSafeEqual } from 'node:crypto';
import { z } from 'zod';
import Fastify, { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import cors from '@fastify/cors';
import { CourtCatalog } from '@forgelex/source-catalog';
import { SourceRouter, StjSconProvider } from '@forgelex/source-providers';
import { ToolRegistry } from '@forgelex/agent-core';
import {
  createLegalToolGateway,
  DraftReviewService,
  DraftingService,
  DraftCreateInputSchema,
  FactsEvidenceService,
  ResearchService,
  SearchCaseLawInputSchema,
  type SearchCaseLawOutput,
  type VerifyAuthorityOutput,
  StrategyService,
  createStrategyTools,
} from '@forgelex/legal-tools';
import {
  createDatabase,
  DraftRepository,
  DraftReviewRunRepository,
  FactsEvidenceRepository,
  ForgeLexDatabase,
  MatterRepository,
  MatterAuthorityRepository,
  LegalIssueRepository,
  ResearchMemoRepository,
  ResearchHistoryRepository,
  PersistentWorkflowCheckpointStore,
  LegalThesisRepository,
  ApiKeyRepository,
  JurisprudenceRepository,
  AccountRepository,
  AccountClosureRepository,
  assertMigrationsApplied,
  persistenceMigrations,
  runPersistenceMigrations,
} from '@forgelex/persistence';
import {
  BillingService,
  CREDIT_PACKAGES,
  getForgeLexBillingPolicy,
  JURISPRUDENCE_SEARCH_COST_CENTS,
  LedgerService,
  searchOperationFingerprint,
} from '@forgelex/billing-ledger';
import { AuditRecorder } from '@forgelex/audit';
import { EXTERNAL_MCP_TOOL_NAMES, McpHandler } from '@forgelex/mcp-server';
import { ModuloAnalise, criarBuscadorHttp } from '@forgelex/analise-juridica';
import { CaseLawSchema, TEXT_DOCUMENT_MAX_BYTES, type AuthenticatedPrincipal } from '@forgelex/domain';
import { JurisprudenceSearchService } from '@forgelex/legal-data';
import {
  AuthAdapter,
  createDefaultAuthAdapter,
  createSupabaseIdentityVerifier,
  extractBearerToken,
  resolveAllowedOrigins,
  SupabaseIdentityVerifier,
  readTokenClaims,
} from './auth/fastify-auth.js';
import { resolveMcpOAuthConfiguration } from './auth/mcp-oauth-config.js';
import { OAuthTokenVault } from './auth/oauth-token-vault.js';
import { registerOAuthGateway } from './auth/oauth-gateway.js';
import { ApiKeyService } from './auth/api-key-service.js';
import { buildOpenApiDocument } from './distribution/openapi.js';
import { createRequestAbortSignal } from './distribution/request-abort-signal.js';
import { classifyResearchError } from './distribution/research-error.js';
import { WEBHOOK_EVENT_TYPES, WEBHOOK_TEST_EVENT_TYPE } from './distribution/webhooks.js';
import { WebhookRepository } from '@forgelex/persistence';
import { WEBHOOK_MAX_TIMEOUT_MS, WebhookService } from './distribution/webhook-service.js';
import { registerLegacyHostRedirect } from './legacy-host-redirect.js';
import type { Client } from '@forgelex/persistence';
import { createLegalResearchMemoTool, LegalResearchMemoExecutionService, type DeskMatter, type DeskPiece } from '@forgelex/legal-workflows';
import { RequestMetrics, structuredLog } from './observability.js';
import { logMcpCall } from './mcp-call-log.js';
import { BillingOperationsService, mercadoPagoWebhookFailure, refundFailureStatus, type PaymentProvider } from './billing/billing-operations.js';
import { MercadoPagoPaymentProvider } from './billing/mercado-pago-payment-provider.js';
import { resolveDatabasePolicy } from './config/database-policy.js';
import { OperationalRetentionService, resolveRetentionPolicy } from './operations/retention-service.js';
import { ReviewQueueService } from './review/review-queue-service.js';
import { registerStaticWeb } from './static-web.js';
import { digestClosureValue } from './account/account-closure-crypto.js';
import { SupabaseAccountAdmin, type AccountIdentityAdmin } from './account/supabase-account-admin.js';
import {
  AccountClosureReconciler,
  createAccountClosureStepHandlers,
} from './account/account-closure-reconciler.js';
import { AccountClosurePurgeService } from './account/account-closure-purge-service.js';
import { AccountClosureBillingRetention } from './account/account-closure-billing-retention.js';
import { AccountClosureService } from './account/account-closure-service.js';
import { registerAccountClosureRoutes } from './account/account-closure-routes.js';
import { GcsAccountClosureJournal } from './account/account-closure-journal-gcs.js';
import type { AccountClosureJournal } from './account/account-closure-journal.js';
import { AccountClosureRestoreGate } from './account/account-closure-restore.js';
import { DataJudTjalClient } from './datajud/datajud-tjal-client.js';
import { registerDataJudRoutes } from './datajud/datajud-routes.js';
import {CaseAiAccessRepository, DraftAiReceiptRepository} from '@forgelex/persistence';
import {DraftAiService,createDraftAiTool,DRAFT_AI_ANNOTATIONS} from '@forgelex/legal-tools';
import {registerDraftAiRoutes} from './drafting/draft-ai-routes.js';
import {CaseAnalysisRepository} from '@forgelex/persistence';
import {createCaseAnalysisTool} from '@forgelex/legal-tools';
import {registerCaseAnalysisRoutes} from './case-context/case-analysis-routes.js';
import {SessionOAuthClientDirectory,type OAuthClientDirectory} from './case-context/oauth-client-directory.js';
import {registerCaseAiAccessRoutes} from './case-context/case-ai-access-routes.js';
import {CaseContextService,createCaseContextTools,isCaseContextTool} from '@forgelex/legal-tools';
import { registerMatterLifecycleRoutes, lifecycleViewQuery } from './matters/matter-lifecycle-routes.js';
import { createMatterLifecycleRuntime } from './matters/matter-lifecycle-runtime.js';
import { registerConversationPurgeRoute } from './agentic-workspace/conversation-purge-routes.js';
import type { MatterPurgeJournal } from './matters/matter-purge-journal.js';
import { SavedResearchRepository } from '@forgelex/persistence';
import { SavedResearchService } from '@forgelex/legal-tools';
import { registerSavedResearchRoutes } from './research/saved-research-routes.js';
import { createResearchPresentationTools, DecisionPresentationService, isResearchPresentationTool, researchPresentationMetadata, toCaseLaw } from '@forgelex/legal-tools';
import { readMcpReaderHtml } from './research/mcp-reader-resource.js';
import { createMcpRateLimiter, readMcpRateLimitPerMinute } from './mcp-rate-limit.js';
import { ProviderKeyMonitor } from './provider-key-monitor.js';

export interface BuildAppOptions {
  /** Verificação da chave do provedor comercial; por padrão criada quando o modo comercial está ligado. */
  providerKeyMonitor?: ProviderKeyMonitor;
  closedPilotDependencies?: ClosedPilotDependencies;
  commercialRuntimeDependencies?: CommercialRuntimeDependencies;
  agenticWorkspace?: AgenticWorkspaceRuntimeOptions;
  matterPurgeJournal?: MatterPurgeJournal;
  oauthClientDirectory?: OAuthClientDirectory;
  authAdapter?: AuthAdapter;
  ledgerService?: LedgerService;
  database?: ForgeLexDatabase;
  databaseClient?: Client;
  sourceRouter?: SourceRouter;
  auditRecorder?: AuditRecorder;
  supabaseIdentityVerifier?: SupabaseIdentityVerifier;
  environment?: Record<string, string | undefined>;
  billingOperationsService?: BillingOperationsService;
  paymentProvider?: PaymentProvider;
  mercadoPagoPaymentProvider?: MercadoPagoPaymentProvider;
  accountClosureRepository?: AccountClosureRepository;
  accountIdentityAdmin?: AccountIdentityAdmin;
  accountClosureReconciler?: AccountClosureReconciler;
  accountClosureJournal?: AccountClosureJournal;
  accountClosureRestoreGate?: AccountClosureRestoreGate;
}

export async function buildApp(options: BuildAppOptions = {}): Promise<FastifyInstance> {
  const app = Fastify({ logger: false });
  app.removeContentTypeParser('application/json');
  app.addContentTypeParser('application/json', { parseAs: 'string' }, (request, body, done) => {
    const rawBody = typeof body === 'string' ? body : body.toString('utf8');
    (request as typeof request & { rawBody?: string }).rawBody = rawBody;
    try { done(null, JSON.parse(rawBody)); } catch { done(new Error('INVALID_JSON')); }
  });
  const metrics = new RequestMetrics();
  const requestStartedAt = new WeakMap<object, number>();
  const requestTraceIds = new WeakMap<object, string>();
  app.addHook('onRequest', async (request, reply) => {
    const requestId = request.headers['x-request-id'] ?? request.id;
    const traceId = request.headers['x-trace-id'] ?? randomUUID();
    reply.header('x-request-id', Array.isArray(requestId) ? requestId[0] ?? request.id : requestId);
    reply.header('x-trace-id', Array.isArray(traceId) ? traceId[0] ?? randomUUID() : traceId);
    requestStartedAt.set(request.raw, Date.now());
    requestTraceIds.set(request.raw, Array.isArray(traceId) ? traceId[0] ?? '' : traceId);
  });
  app.addHook('onResponse', async (request, reply) => {
    const startedAt = requestStartedAt.get(request.raw) ?? Date.now();
    const latencyMs = Date.now() - startedAt;
    metrics.observe({ latencyMs, statusCode: reply.statusCode });
    if (reply.statusCode >= 400) {
      structuredLog('warn', 'http.request.completed', {
        requestId: request.id,
        traceId: requestTraceIds.get(request.raw),
        tenantId: request.principal?.tenantId,
        method: request.method,
        route: request.routeOptions.url,
        statusCode: reply.statusCode,
        latencyMs,
      });
    }
  });
  const environment = options.environment ?? process.env;
  registerLegacyHostRedirect(app, environment);
  registerDataJudRoutes(app, new DataJudTjalClient({ apiKey: environment.FORGELEX_DATAJUD_API_KEY }),
    environment.FORGELEX_DATAJUD_TRUSTED_LB_IPS?.split(',').map((ip) => ip.trim()));
  if (environment.NODE_ENV !== 'test' &&
    (environment.FORGELEX_ACCOUNT_CLOSURE_ENABLED === 'true' ||
      environment.FORGELEX_ACCOUNT_CLOSURE_SCHEDULER_ENABLED === 'true') &&
    environment.FORGELEX_ACCOUNT_CLOSURE_JOURNAL_REQUIRED !== 'true') {
    throw new Error('ACCOUNT_CLOSURE_JOURNAL_CONFIG_REQUIRED');
  }
  const mcpOAuth = resolveMcpOAuthConfiguration(environment);
  const mcpResourceUrl = mcpOAuth.resource;
  if (mcpOAuth.enabled) {
    if (!environment.FORGELEX_SUPABASE_URL || !environment.FORGELEX_SUPABASE_PUBLISHABLE_KEY || !environment.FORGELEX_SUPABASE_SECRET_KEY || !environment.FORGELEX_MCP_OAUTH_ENCRYPTION_KEY) throw new Error('MCP_OAUTH_GATEWAY_CONFIG_REQUIRED');
    registerOAuthGateway(app, {
      origin: new URL(mcpResourceUrl).origin, resource: mcpResourceUrl,
      supabaseUrl: environment.FORGELEX_SUPABASE_URL,
      publishableKey: environment.FORGELEX_SUPABASE_PUBLISHABLE_KEY,
      secretKey: environment.FORGELEX_SUPABASE_SECRET_KEY,
      vault: new OAuthTokenVault(environment.FORGELEX_MCP_OAUTH_ENCRYPTION_KEY, mcpResourceUrl),
    });
  }
  await app.register(cors, {
    origin: resolveAllowedOrigins(environment),
    allowedHeaders: ['Authorization', 'Content-Type', 'Idempotency-Key', 'X-Closure-Token'],
    exposedHeaders: [
      'X-Billable-Units',
      'X-Credit-Cost-Per-Unit',
      'X-Credits-Charged',
      'X-Remaining-Balance',
      'X-Idempotent-Replay',
      'X-ForgeLex-Billing-Mode',
    ],
  });

  // 1. Inicialização dos serviços fundamentais
  const hasInjectedPersistence = Boolean(options.database && options.databaseClient);
  const shouldOpenConnection = !hasInjectedPersistence
    && (!options.ledgerService || environment.NODE_ENV === 'production');
  const databasePolicy = shouldOpenConnection
    ? resolveDatabasePolicy({ ...environment, NODE_ENV: environment.NODE_ENV ?? process.env.NODE_ENV })
    : undefined;
  const connection = shouldOpenConnection
    ? await createDatabase({ url: databasePolicy?.url ?? 'file::memory:?cache=shared' })
    : undefined;
  const autoMigrate = environment.FORGELEX_COMMERCIAL_EXECUTION_ENABLED !== 'true'
    && (environment.NODE_ENV !== 'production' || environment.FORGELEX_AUTO_MIGRATE === 'true');
  if (connection) {
    if (autoMigrate) await runPersistenceMigrations(connection.client);
    else await assertMigrationsApplied(connection.client, persistenceMigrations);
    app.addHook('onClose', async () => connection.client.close());
  }

  const database = options.database ?? connection?.db;
  const databaseClient = options.databaseClient ?? connection?.client;
  const retentionPolicy = resolveRetentionPolicy(environment);
  const retentionService = databaseClient && retentionPolicy.enabled
    ? new OperationalRetentionService(databaseClient, retentionPolicy)
    : undefined;
  const retentionWorker = retentionService
    ? setInterval(() => void retentionService.purge().catch((error) => structuredLog('error', 'retention.worker.failed', {
      error: error instanceof Error ? error.message : String(error),
    })), 86_400_000)
    : undefined;
  if (retentionWorker) app.addHook('onClose', async () => clearInterval(retentionWorker));
  const configuredWebhookTimeoutMs = Number(environment.FORGELEX_WEBHOOK_TIMEOUT_MS);
  const webhookTimeoutMs = Number.isFinite(configuredWebhookTimeoutMs) && configuredWebhookTimeoutMs > 0
    ? configuredWebhookTimeoutMs
    : undefined;
  if (webhookTimeoutMs !== undefined && webhookTimeoutMs > WEBHOOK_MAX_TIMEOUT_MS) {
    structuredLog('warn', 'webhook.timeout.capped', { configuredMs: webhookTimeoutMs, appliedMs: WEBHOOK_MAX_TIMEOUT_MS });
  }
  const webhookService = databaseClient
    ? new WebhookService(new WebhookRepository(databaseClient), {
      masterKey: environment.FORGELEX_WEBHOOK_MASTER_KEY,
      timeoutMs: webhookTimeoutMs,
    })
    : undefined;
  const webhookWorker = webhookService && environment.FORGELEX_WEBHOOK_WORKER_ENABLED === 'true'
    ? setInterval(() => void webhookService.tick()
      .then((results) => results.forEach((result) => metrics.observeWebhookDelivery(result)))
      .catch((error) => structuredLog('error', 'webhook.worker.failed', {
        error: error instanceof Error ? error.message : String(error),
      })), 1_000)
    : undefined;
  if (webhookWorker) app.addHook('onClose', async () => clearInterval(webhookWorker));
  const apiKeyRepository = database ? new ApiKeyRepository(database) : undefined;
  const apiKeyService = apiKeyRepository ? new ApiKeyService(apiKeyRepository) : undefined;
  const accountRepository = database ? new AccountRepository(database) : undefined;
  const accountClosureRepository = options.accountClosureRepository
    ?? (databaseClient ? new AccountClosureRepository(databaseClient) : undefined);
  const accountClosureHashSecret = environment.FORGELEX_ACCOUNT_CLOSURE_SUBJECT_HASH_SECRET?.trim();
  const accountClosureBlocklist = accountClosureRepository
    ? {
        isBlocked: async (principal: AuthenticatedPrincipal) => accountClosureRepository.isBlocked({
          ...principal,
          ...(accountClosureHashSecret
            ? {
                subjectHash: digestClosureValue(accountClosureHashSecret, principal.subjectId),
                userHash: digestClosureValue(accountClosureHashSecret, principal.userId),
                tenantHash: digestClosureValue(accountClosureHashSecret, principal.tenantId),
              }
            : {}),
        }),
      }
    : undefined;
  const accountClosureEnabled = environment.FORGELEX_ACCOUNT_CLOSURE_ENABLED === 'true';
  const accountClosureWorkerEnabled = environment.FORGELEX_ACCOUNT_CLOSURE_WORKER_ENABLED === 'true';
  const accountClosureSchedulerEnabled = environment.FORGELEX_ACCOUNT_CLOSURE_SCHEDULER_ENABLED === 'true';
  const closureWorkerSetting = (name: string, fallback: number, maximum: number): number => {
    const raw = environment[name];
    if (raw === undefined || raw === '') return fallback;
    if (!/^\d+$/.test(raw)) throw new Error('ACCOUNT_CLOSURE_WORKER_CONFIG_INVALID');
    const value = Number(raw);
    if (!Number.isSafeInteger(value) || value < 1 || value > maximum) {
      throw new Error('ACCOUNT_CLOSURE_WORKER_CONFIG_INVALID');
    }
    return value;
  };
  const closureWorkerIntervalMs = accountClosureWorkerEnabled
    ? closureWorkerSetting('FORGELEX_ACCOUNT_CLOSURE_RECONCILER_INTERVAL_MS', 60_000, 86_400_000)
    : 60_000;
  const closureWorkerMaxAttempts = accountClosureWorkerEnabled
    ? closureWorkerSetting('FORGELEX_ACCOUNT_CLOSURE_MAX_ATTEMPTS', 12, 100)
    : 12;
  const accountIdentityAdmin = options.accountIdentityAdmin ?? (
    (accountClosureEnabled || accountClosureWorkerEnabled || accountClosureSchedulerEnabled)
      && environment.FORGELEX_SUPABASE_URL?.trim()
      && environment.FORGELEX_SUPABASE_SECRET_KEY?.trim()
      ? new SupabaseAccountAdmin({
          baseUrl: environment.FORGELEX_SUPABASE_URL,
          secretKey: environment.FORGELEX_SUPABASE_SECRET_KEY,
        })
      : undefined
  );
  const accountClosureReconciler = options.accountClosureReconciler ?? (
    accountClosureRepository && accountIdentityAdmin
      ? new AccountClosureReconciler({
          repository: accountClosureRepository,
          handlers: createAccountClosureStepHandlers({
            identityAdmin: accountIdentityAdmin,
            ...(databaseClient
              ? {
                  purgeService: new AccountClosurePurgeService(databaseClient),
                  billingRetention: new AccountClosureBillingRetention(databaseClient),
                }
              : {}),
          }),
          leaseOwner: `api_${process.pid}`,
          maxAttempts: closureWorkerMaxAttempts,
        })
      : undefined
  );
  if ((accountClosureWorkerEnabled || accountClosureSchedulerEnabled) && !accountClosureReconciler) {
    throw new Error('ACCOUNT_CLOSURE_WORKER_CONFIG_REQUIRED');
  }
  const supabaseIdentityVerifier = options.supabaseIdentityVerifier ?? createSupabaseIdentityVerifier(environment);
  const authAdapter = options.authAdapter ?? createDefaultAuthAdapter(
    environment,
    apiKeyRepository,
    accountRepository,
    accountClosureBlocklist,
  );
  const accountClosureStatusTokenSecret = environment.FORGELEX_ACCOUNT_CLOSURE_STATUS_TOKEN_SECRET?.trim();
  const closureJournalRequired = environment.FORGELEX_ACCOUNT_CLOSURE_JOURNAL_REQUIRED === 'true';
  let journalKeys: Record<string, Buffer> = {};
  let journalKeyVersion = '';
  let accountClosureJournal = options.accountClosureJournal;
  if (closureJournalRequired) {
    try {
      const raw = JSON.parse(environment.FORGELEX_ACCOUNT_CLOSURE_JOURNAL_ENCRYPTION_KEYS_JSON ?? '') as Record<string, string>;
      journalKeys = Object.fromEntries(Object.entries(raw).map(([version, value]) => [version, Buffer.from(value, 'base64')]));
      journalKeyVersion = environment.FORGELEX_ACCOUNT_CLOSURE_JOURNAL_ACTIVE_KEY_VERSION ?? '';
      const journalAnchorId = environment.FORGELEX_ACCOUNT_CLOSURE_JOURNAL_ANCHOR_ID;
      if (!journalKeyVersion || journalKeys[journalKeyVersion]?.length !== 32 ||
        Object.values(journalKeys).some((key) => key.length !== 32) ||
        !environment.FORGELEX_ACCOUNT_CLOSURE_JOURNAL_KEY_SECRET ||
        !journalAnchorId ||
        !accountClosureHashSecret || !accountClosureRepository || !databaseClient) {
        throw new Error('invalid config');
      }
      if (!accountClosureJournal) {
        const bucket = environment.FORGELEX_ACCOUNT_CLOSURE_JOURNAL_BUCKET;
        const macSecret = environment.FORGELEX_ACCOUNT_CLOSURE_JOURNAL_MAC_SECRET;
        if (!bucket || !macSecret) throw new Error('invalid config');
        accountClosureJournal = new GcsAccountClosureJournal(bucket, macSecret);
      }
    } catch {
      throw new Error('ACCOUNT_CLOSURE_JOURNAL_CONFIG_REQUIRED');
    }
  }
  const accountClosureRestoreGate = closureJournalRequired && accountClosureJournal && accountClosureRepository && accountClosureHashSecret && databaseClient
    ? options.accountClosureRestoreGate ?? new AccountClosureRestoreGate({
        journal: accountClosureJournal,
        repository: accountClosureRepository,
        residualVerifier: new AccountClosurePurgeService(databaseClient),
        reconciler: accountClosureReconciler,
        subjectHashSecret: accountClosureHashSecret,
        journalEncryptionKeys: journalKeys,
        journalAnchorId: environment.FORGELEX_ACCOUNT_CLOSURE_JOURNAL_ANCHOR_ID!,
      })
    : undefined;
  if (accountClosureRestoreGate) {
    await accountClosureRestoreGate.check();
    app.addHook('onRequest', async (request, reply) => {
      if ((request.url.startsWith('/api/') || request.url.startsWith('/mcp')) &&
        !accountClosureRestoreGate.isVerified()) {
        reply.status(503).send({ error: 'ACCOUNT_CLOSURE_RESTORE_BLOCKED', message: 'Serviço temporariamente indisponível.' });
      }
    });
  }
  const accountClosureService = accountClosureRepository && accountClosureStatusTokenSecret && accountClosureHashSecret
    ? new AccountClosureService(accountClosureRepository, {
        statusTokenSecret: accountClosureStatusTokenSecret,
        subjectHashSecret: accountClosureHashSecret,
        ...(closureJournalRequired && accountClosureJournal
          ? {
              journal: accountClosureJournal,
              journalKeySecret: environment.FORGELEX_ACCOUNT_CLOSURE_JOURNAL_KEY_SECRET,
              journalEncryptionKeys: journalKeys,
              journalEncryptionKeyVersion: journalKeyVersion,
            }
          : {}),
      })
    : undefined;
  registerAccountClosureRoutes(app, {
    enabled: accountClosureEnabled,
    authAdapter,
    identityVerifier: supabaseIdentityVerifier,
    service: accountClosureService,
    repository: accountClosureRepository,
    subjectHashSecret: accountClosureHashSecret,
  });
  if (accountClosureSchedulerEnabled && accountClosureReconciler) {
    // Register only on the IAM-protected private service. The public service keeps this flag off.
    app.post('/api/internal/account-closure/reconcile', async () => ({
      result: await accountClosureReconciler.runOne(),
    }));
  }
  let accountClosureWorkerRunning = false;
  const accountClosureWorker = accountClosureWorkerEnabled && accountClosureReconciler
    ? setInterval(() => {
        if (accountClosureWorkerRunning) return;
        accountClosureWorkerRunning = true;
        void accountClosureReconciler.runOne()
          .catch(() => structuredLog('error', 'account_closure.worker.failed', {
            errorCode: 'ACCOUNT_CLOSURE_WORKER_FAILED',
          }))
          .finally(() => { accountClosureWorkerRunning = false; });
      }, closureWorkerIntervalMs)
    : undefined;
  if (accountClosureWorker) app.addHook('onClose', async () => clearInterval(accountClosureWorker));
  const ledgerService = options.ledgerService ?? new LedgerService(connection!.db, connection!.client, {
    migrationMode: autoMigrate ? 'apply' : 'verify',
  });
  await ledgerService.runMigrations();
  const mercadoPagoPaymentProvider = options.mercadoPagoPaymentProvider ?? (
    environment.FORGELEX_BILLING_ENABLED === 'true'
      && environment.MERCADOPAGO_ACCESS_TOKEN
      && environment.MERCADOPAGO_WEBHOOK_SECRET
      && environment.MERCADOPAGO_NOTIFICATION_URL
      ? new MercadoPagoPaymentProvider({
        accessToken: environment.MERCADOPAGO_ACCESS_TOKEN,
        webhookSecret: environment.MERCADOPAGO_WEBHOOK_SECRET,
        notificationUrl: environment.MERCADOPAGO_NOTIFICATION_URL,
      })
      : undefined
  );
  const activePaymentProvider = options.paymentProvider ?? mercadoPagoPaymentProvider;
  const billingOperationsService = options.billingOperationsService ?? (
    database && databaseClient && activePaymentProvider
      ? new BillingOperationsService(database, databaseClient, new BillingService(database, databaseClient), activePaymentProvider, environment.FORGELEX_WEB_URL ?? environment.FORGELEX_PUBLIC_URL ?? 'http://localhost:3000')
      : undefined
  );
  const matterRepository = database ? new MatterRepository(database) : undefined;
  const matterLifecycle = createMatterLifecycleRuntime(databaseClient, environment, options.matterPurgeJournal);
  if (matterLifecycle) {
    await matterLifecycle.gate.check();
    app.addHook('onRequest', async (request, reply) => {
      if ((request.url.startsWith('/api/') || request.url.startsWith('/mcp')) && !matterLifecycle.gate.isVerified()) return reply.code(503).send({ error: 'MATTER_PURGE_RESTORE_BLOCKED', message: 'O serviço está verificando a disponibilidade dos dados.' });
    });
  }
  registerConversationPurgeRoute(app, authAdapter, matterLifecycle?.conversationService);
  if (database)
    registerMatterLifecycleRoutes(app, database, authAdapter, matterLifecycle?.service, (event) =>
      recordAudit({
        sessionId: `matter_${event.matterId}`,
        tenantId: event.tenantId,
        userId: event.userId,
        toolName: 'matter.renamed',
        durationMs: 0,
        status: 'SUCCESS',
        payload: { matterId: event.matterId, title: event.title },
      }),
    );
  const matterAuthorityRepository = database ? new MatterAuthorityRepository(database) : undefined;
  const legalIssueRepository = database ? new LegalIssueRepository(database) : undefined;
  const researchMemoRepository = database ? new ResearchMemoRepository(database) : undefined;
  const researchHistoryRepository = database ? new ResearchHistoryRepository(database) : undefined;
  const reviewQueueService = database ? new ReviewQueueService(database) : undefined;
  const legalThesisRepository = database ? new LegalThesisRepository(database) : undefined;
  const factsEvidenceService = database
    ? new FactsEvidenceService(new FactsEvidenceRepository(database))
    : undefined;
  const draftRepository = database ? new DraftRepository(database) : undefined;
  const draftReviewRuns = database ? new DraftReviewRunRepository(database) : undefined;
  const draftingService = draftRepository ? new DraftingService(draftRepository, draftReviewRuns) : undefined;
  const draftSaveRecovery = environment.FORGELEX_DRAFT_SAVE_COMMANDS_ENABLED === 'true';
  if (draftSaveRecovery) {
    if (!draftRepository) throw new Error('DRAFT_SAVE_COMMAND_STORAGE_REQUIRED');
    try { await draftRepository.assertSaveCommandStorage(); }
    catch (error) { throw new Error('DRAFT_SAVE_COMMAND_STORAGE_REQUIRED', { cause: error }); }
  }
  const draftSaveInput = DraftCreateInputSchema.extend({ commandId: z.uuid().optional() });
  const strategyService = legalThesisRepository && legalIssueRepository
    ? new StrategyService(legalThesisRepository, legalIssueRepository)
    : undefined;

  const courtCatalog = new CourtCatalog();
  const commercialEnabledCourts = ['STJ'] as const;
  const sourceRouter = options.sourceRouter ?? new SourceRouter();
  if (!options.sourceRouter) {
    sourceRouter.registerProvider(new StjSconProvider({
      baseUrl: environment.FORGELEX_STJ_SCON_BASE_URL,
    }));
  }
  sourceRouter.setEnabledCourts(commercialEnabledCourts);
  const jurisprudenceSearchService = database
    ? new JurisprudenceSearchService(new JurisprudenceRepository(database))
    : undefined;
  const researchService = new ResearchService(sourceRouter, jurisprudenceSearchService, {
    requirePersistentDataPlane: true,
  });
  let workspaceOptions = options.agenticWorkspace;
  if (environment.FORGELEX_COMMERCIAL_EXECUTION_ENABLED === 'true') {
    if (!database || !databaseClient || workspaceOptions?.driver || workspaceOptions?.caseTask || workspaceOptions?.closedPilot || workspaceOptions?.commercial)
      throw new Error('COMMERCIAL_CONFIGURATION_REQUIRED');
    const { createCommercialRuntime } = await import('./agentic-workspace/commercial-runtime.js');
    // Catálogo de habilidades incorporado (M3.1): só existe com FORGELEX_SKILL_CATALOG_DIR; sem ele nada é aplicado.
    const { skillCatalogFromEnvironment } = await import('./skills/file-skill-catalog.js');
    const skills: (NonNullable<typeof options.commercialRuntimeDependencies>['skills'] & { pieces?: readonly DeskPiece[]; matters?: readonly DeskMatter[] }) | undefined =
      options.commercialRuntimeDependencies?.skills ?? (await skillCatalogFromEnvironment(environment));
    const commercial = await createCommercialRuntime(database, databaseClient, environment, {
      ...options.commercialRuntimeDependencies,
      ...(skills ? { skills } : {}),
      researchService,
    });
    await commercial.recover();
    workspaceOptions = {
      ...workspaceOptions,
      commercial,
      ...(skills?.pieces ? { guidance: { pieces: skills.pieces, ...(skills.matters ? { matters: skills.matters } : {}) } } : {}),
    };
  }
  if (environment.FORGELEX_CLOSED_PILOT_ENABLED === 'true') {
    if (!database || !databaseClient || workspaceOptions?.driver || workspaceOptions?.caseTask || workspaceOptions?.closedPilot)
      throw new Error('CLOSED_PILOT_CONFIGURATION_REQUIRED');
    const { createClosedPilot } = await import('./agentic-workspace/closed-pilot.js');
    const closedPilot = await createClosedPilot(database, databaseClient, environment, options.closedPilotDependencies);
    workspaceOptions = { ...workspaceOptions, closedPilot };
    app.addHook('onClose', () => closedPilot.close());
  }
  registerAgenticWorkspace(app, { database, client: databaseClient, auth: authAdapter, environment, options: workspaceOptions, researchService, audit: (event) => recordAudit(event) });
  const savedResearchEnabled = environment.FORGELEX_SAVED_RESEARCH_ENABLED === 'true';
  const savedResearchService = databaseClient ? new SavedResearchService(new SavedResearchRepository(databaseClient), ledgerService) : undefined;
  const savedResearchDirectory = options.oauthClientDirectory ?? (environment.FORGELEX_SUPABASE_URL && environment.FORGELEX_SUPABASE_PUBLISHABLE_KEY ? new SessionOAuthClientDirectory(environment.FORGELEX_SUPABASE_URL, environment.FORGELEX_SUPABASE_PUBLISHABLE_KEY) : { list: async () => { throw new Error('OAUTH_DIRECTORY_UNAVAILABLE'); } });
  if (savedResearchEnabled && savedResearchService) registerSavedResearchRoutes(app, savedResearchService, authAdapter, savedResearchDirectory);
  const draftReviewService = database && draftRepository && draftReviewRuns && factsEvidenceService && matterAuthorityRepository && matterRepository
    ? new DraftReviewService({ drafts: draftRepository, runs: draftReviewRuns, facts: factsEvidenceService, authorities: matterAuthorityRepository, research: researchService, evidence: new FactsEvidenceRepository(database), matters: matterRepository, sourceMethod: 'PERSISTED_CORPUS' }) : undefined;
  const researchBillingProvider = database ? 'forgelex_index' : 'provider_stj_scon';
  const persistentResearchDataPlaneUnavailable = (reply: FastifyReply) => {
    reply.status(503);
    return {
      error: 'JURISPRUDENCE_DATA_PLANE_UNAVAILABLE',
      message: 'O índice jurisprudencial persistido não está disponível.',
    };
  };

  const toolRegistry = new ToolRegistry();
  createLegalToolGateway(researchService).registerInto(toolRegistry);
  type LegalGatewayToolName = 'research.search_case_law' | 'research.get_authority' | 'research.verify_authority';
  type LegalGatewayToolOutput<TName extends LegalGatewayToolName> = TName extends 'research.search_case_law'
    ? SearchCaseLawOutput
    : VerifyAuthorityOutput;
  const executeLegalGatewayTool = async <TName extends LegalGatewayToolName>(
    toolName: TName,
    input: Record<string, unknown>,
    context: { sessionId: string; tenantId: string; userId: string; abortSignal?: AbortSignal },
  ): Promise<{ data: LegalGatewayToolOutput<TName> }> => {
    const execution = await toolRegistry.executeTool(toolName, input, {
      ...context,
      abortSignal: context.abortSignal ?? new AbortController().signal,
    });
    return execution as { data: LegalGatewayToolOutput<TName> };
  };
  const legalResearchMemoExecutionService = database && matterRepository && legalIssueRepository && researchMemoRepository
    ? new LegalResearchMemoExecutionService({
        matterRepository,
        caseAiAccessRepository: new CaseAiAccessRepository(database),
        legalIssueRepository,
        researchMemoRepository,
        matterAuthorityRepository: matterAuthorityRepository!,
        checkpointStore: new PersistentWorkflowCheckpointStore(database),
        toolRegistry,
        onCheckpointWriteFailed: ({ executionId, tenantId, matterId, error }) => structuredLog('error', 'research_memo.failed_checkpoint_not_written', {
          executionId, tenantId, matterId,
          errorName: error instanceof Error ? error.name : typeof error,
          errorCode: error instanceof Error ? error.message.split(':')[0] : 'UNKNOWN',
        }),
      })
    : undefined;
  if (legalResearchMemoExecutionService) toolRegistry.register(createLegalResearchMemoTool(legalResearchMemoExecutionService));
  if (strategyService) {
    const strategyTools = createStrategyTools(strategyService);
    toolRegistry.register(strategyTools.identifyIssuesTool);
    toolRegistry.register(strategyTools.buildThesisMapTool);
    toolRegistry.register(strategyTools.createThesisTool);
  }

  const auditRecorder = options.auditRecorder ?? (connection ? new AuditRecorder(connection.db) : undefined);
  const caseAiAccess = database ? new CaseAiAccessRepository(database) : undefined;
  if(database){const analyses=new CaseAnalysisRepository(database);toolRegistry.register(createCaseAnalysisTool(analyses));registerCaseAnalysisRoutes(app,analyses,authAdapter,auditRecorder);}
  if(database){const receipts=new DraftAiReceiptRepository(database);toolRegistry.register(createDraftAiTool(new DraftAiService(receipts)));registerDraftAiRoutes(app,receipts,new DraftRepository(database),authAdapter,auditRecorder);}
  if(caseAiAccess) for(const tool of createCaseContextTools(new CaseContextService(caseAiAccess)))toolRegistry.register(tool);
  if(caseAiAccess) registerCaseAiAccessRoutes(app,caseAiAccess,authAdapter,options.oauthClientDirectory ?? (environment.FORGELEX_SUPABASE_URL && environment.FORGELEX_SUPABASE_PUBLISHABLE_KEY ? new SessionOAuthClientDirectory(environment.FORGELEX_SUPABASE_URL,environment.FORGELEX_SUPABASE_PUBLISHABLE_KEY) : {list:async()=>{throw new Error('OAUTH_DIRECTORY_UNAVAILABLE');}}),auditRecorder);
  const mcpReaderEnabled = environment.FORGELEX_MCP_DECISION_UI_ENABLED === 'true';
  const presentationTools = mcpReaderEnabled || savedResearchEnabled ? createResearchPresentationTools(new DecisionPresentationService(savedResearchService, async reference => {
    const document = database ? await new JurisprudenceRepository(database).getPublishedDecision(reference) : undefined;
    return document ? toCaseLaw(document) : undefined;
  }, savedResearchEnabled), savedResearchEnabled ? savedResearchService : undefined) : [];
  for (const tool of presentationTools) toolRegistry.register(tool);
  const analiseEnabled = environment.FORGELEX_ANALISE_ENABLED === 'true' && Boolean(databaseClient);
  const analiseBuscaEndpoint = environment.FORGELEX_ANALISE_BUSCA_ENDPOINT;
  const analiseModule = analiseEnabled
    ? await ModuloAnalise.criar({
        client: databaseClient!,
        ledger: ledgerService,
        registry: toolRegistry,
        migrationMode: autoMigrate ? 'apply' : 'verify',
        buscador: analiseBuscaEndpoint
          ? criarBuscadorHttp({ endpointBusca: analiseBuscaEndpoint, tokenBusca: environment.FORGELEX_ANALISE_BUSCA_TOKEN })
          : undefined,
      })
    : undefined;
  const mcpHandler = new McpHandler(toolRegistry, ledgerService, auditRecorder, {
    buildSha: environment.FORGELEX_SOURCE_SHA,
    exposedToolNames: [...EXTERNAL_MCP_TOOL_NAMES, ...presentationTools.map(tool => tool.name), ...(analiseModule ? ModuloAnalise.toolsExpostas : [])],
    ...(analiseModule ? { toolModules: [analiseModule] } : {}),
    ...(mcpReaderEnabled ? { decisionUi: { readHtml: () => readMcpReaderHtml(environment.FORGELEX_WEB_ROOT) } } : {}),
    beforeToolCall: async (toolName) => {
      if (!jurisprudenceSearchService && toolName.startsWith('research.') && !isResearchPresentationTool(toolName)) {
        throw Object.assign(
          new Error('O índice jurisprudencial persistido não está disponível.'),
          { code: 'JURISPRUDENCE_DATA_PLANE_UNAVAILABLE' },
        );
      }
    },
  });

  const setBillingHeaders = (reply: { header: (name: string, value: string | number) => unknown }, execution: {
    billingMode: 'METERED' | 'FREE';
    chargedCents: number;
    remainingBalanceCents: number;
    isReplay: boolean;
  }) => {
    reply.header('X-ForgeLex-Billing-Mode', execution.billingMode);
    if (execution.billingMode === 'METERED') {
      reply.header('X-Billable-Units', '1');
      reply.header('X-Credit-Cost-Per-Unit', (JURISPRUDENCE_SEARCH_COST_CENTS / 100).toFixed(2));
    }
    reply.header('X-Credits-Charged', execution.chargedCents / 100);
    reply.header('X-Remaining-Balance', (execution.remainingBalanceCents / 100).toFixed(2));
    reply.header('X-Idempotent-Replay', execution.isReplay ? 'true' : 'false');
  };

  const readIdempotencyKey = (headers: Record<string, string | string[] | undefined>): string | undefined => {
    const header = headers['idempotency-key'];
    const value = Array.isArray(header) ? header[0] : header;
    return value?.trim() || undefined;
  };

  const normalizeSearchCourt = (court?: string): string => {
    const normalized = court?.trim().toUpperCase();
    return !normalized || normalized === 'TODOS' ? 'STJ' : normalized;
  };

  const getSearchableCourt = (court?: string): string | undefined => {
    const normalized = normalizeSearchCourt(court);
    const capabilities = courtCatalog.getCapabilities({
      providers: sourceRouter.getProviders(),
      enabledCourts: commercialEnabledCourts,
    });
    return capabilities.some((item) => item.code === normalized && item.searchable) ? normalized : undefined;
  };

  const unsupportedCourtResponse = (reply: FastifyReply, court?: string) => {
    const normalized = normalizeSearchCourt(court);
    reply.status(422);
    return {
      error: 'UNSUPPORTED_COURT',
      message: `O tribunal '${normalized}' não está habilitado para pesquisa no ForgeLex.`,
    };
  };

  const missingIdempotencyResponse = (reply: FastifyReply) => {
    reply.status(400);
    return { error: 'IDEMPOTENCY_KEY_REQUIRED', message: 'A chave de idempotência é obrigatória.' };
  };

  const recordAudit = async (event: Parameters<AuditRecorder['recordEvent']>[0]): Promise<void> => {
    if (!auditRecorder) return;
    try {
      await auditRecorder.recordEvent(event);
    } catch (error) {
      app.log.warn({ error }, 'Falha ao registrar evento de auditoria');
    }
  };

  const accountResponse = (account: Awaited<ReturnType<AccountRepository['findByUserAndTenant']>>) => {
    if (!account) return undefined;
    return {
      user: {
        id: account.user.id,
        email: account.user.email,
        displayName: account.user.displayName,
        status: account.user.status,
        createdAt: account.user.createdAt,
      },
      workspace: {
        id: account.tenant.id,
        name: account.tenant.name,
        status: account.tenant.status,
        createdAt: account.tenant.createdAt,
      },
      membership: {
        role: account.membership.role,
        status: account.membership.status,
      },
    };
  };

  app.get('/api/v2/billing/account', { preHandler: authAdapter.createPreHandler(['billing:read']) }, async (request, reply) => {
    if (!billingOperationsService) {
      reply.status(503);
      return { error: 'BILLING_UNAVAILABLE', message: 'O billing ainda não está configurado.' };
    }
    const account = await billingOperationsService.getAccount(request.principal.tenantId);
    const billingAccount = await billingOperationsService.getBillingAccount(request.principal.tenantId);
    return {
      tenantId: request.principal.tenantId,
      currency: 'brl',
      balanceCents: account.paidBalanceCents + account.promotionalBalanceCents,
      paidBalanceCents: account.paidBalanceCents,
      promotionalBalanceCents: account.promotionalBalanceCents,
      searchCostCents: JURISPRUDENCE_SEARCH_COST_CENTS,
      packages: CREDIT_PACKAGES.map((item) => ({ ...item, label: `R$ ${(item.amountCents / 100).toFixed(2).replace('.', ',')}`, estimatedSearches: Math.floor(item.amountCents / JURISPRUDENCE_SEARCH_COST_CENTS) })),
      customAmount: { minCents: 2500, maxCents: 50000 },
      autoRecharge: {
        available: billingOperationsService.isAutoRechargeAvailable(),
        thresholdCents: billingAccount.autoRechargeThresholdCents,
        enabled: billingAccount.autoRechargeEnabled === 1,
        amountCents: billingAccount.lastRechargeAmountCents,
        paymentMethodId: billingAccount.defaultPaymentMethodId,
      },
    };
  });

  app.get('/api/v2/billing/transactions', { preHandler: authAdapter.createPreHandler(['billing:read']) }, async (request, reply) => {
    if (!billingOperationsService) { reply.status(503); return { error: 'BILLING_UNAVAILABLE', message: 'O billing ainda não está configurado.' }; }
    const query = request.query as { limit?: string; offset?: string };
    const limit = Math.min(Math.max(Number(query.limit ?? 50) || 50, 1), 100);
    const offset = Math.max(Number(query.offset ?? 0) || 0, 0);
    return billingOperationsService.listTransactions(request.principal.tenantId, limit, offset);
  });

  app.get('/api/v2/billing/invoices', { preHandler: authAdapter.createPreHandler(['billing:read']) }, async (_request, reply) => {
    if (!billingOperationsService) { reply.status(503); return { error: 'BILLING_UNAVAILABLE', message: 'O billing ainda não está configurado.' }; }
    return { invoices: await billingOperationsService.listInvoices(_request.principal.tenantId) };
  });

  app.get('/api/v2/billing/payment-methods', { preHandler: authAdapter.createPreHandler(['billing:read']) }, async (request, reply) => {
    if (!billingOperationsService) { reply.status(503); return { error: 'BILLING_UNAVAILABLE', message: 'O billing ainda não está configurado.' }; }
    return { paymentMethods: await billingOperationsService.listPaymentMethods(request.principal.tenantId) };
  });

  app.post('/api/v2/billing/payment-methods/setup', { preHandler: authAdapter.createPreHandler(['billing:write']) }, async (request, reply) => {
    if (!billingOperationsService) { reply.status(503); return { error: 'BILLING_UNAVAILABLE', message: 'O billing ainda não está configurado.' }; }
    const header = request.headers['idempotency-key'];
    const idempotencyKey = Array.isArray(header) ? header[0] : header;
    if (!idempotencyKey?.trim()) { reply.status(400); return { error: 'IDEMPOTENCY_KEY_REQUIRED', message: 'A chave de idempotência é obrigatória.' }; }
    try { return await billingOperationsService.setupPaymentMethod({ tenantId: request.principal.tenantId, idempotencyKey }); }
    catch (error) { reply.status(400); return { error: error instanceof Error ? error.message : 'PAYMENT_METHOD_SETUP_FAILED', message: 'Não foi possível preparar o cartão.' }; }
  });

  app.put('/api/v2/billing/auto-recharge', { preHandler: authAdapter.createPreHandler(['billing:write']) }, async (request, reply) => {
    if (!billingOperationsService) { reply.status(503); return { error: 'BILLING_UNAVAILABLE', message: 'O billing ainda não está configurado.' }; }
    const body = (request.body ?? {}) as { enabled?: unknown; amountCents?: unknown; paymentMethodId?: unknown };
    if (typeof body.enabled !== 'boolean') { reply.status(400); return { error: 'INVALID_REQUEST', message: 'enabled deve ser booleano.' }; }
    try {
      const account = await billingOperationsService.updateAutoRecharge({
        tenantId: request.principal.tenantId,
        enabled: body.enabled,
        amountCents: typeof body.amountCents === 'number' ? body.amountCents : undefined,
        paymentMethodId: typeof body.paymentMethodId === 'string' ? body.paymentMethodId : undefined,
      });
      return { thresholdCents: account.autoRechargeThresholdCents, enabled: account.autoRechargeEnabled === 1, amountCents: account.lastRechargeAmountCents, paymentMethodId: account.defaultPaymentMethodId };
    } catch (error) { reply.status(400); return { error: error instanceof Error ? error.message : 'AUTO_RECHARGE_FAILED', message: 'Não foi possível atualizar a recarga automática.' }; }
  });

  app.post('/api/v2/billing/refund-requests', { preHandler: authAdapter.createPreHandler(['billing:write']) }, async (request, reply) => {
    if (!billingOperationsService) { reply.status(503); return { error: 'BILLING_UNAVAILABLE', message: 'O billing ainda não está configurado.' }; }
    const body = (request.body ?? {}) as { purchaseId?: unknown; reason?: unknown };
    if (typeof body.purchaseId !== 'string' || !body.purchaseId.trim()) { reply.status(400); return { error: 'INVALID_REQUEST', message: 'purchaseId é obrigatório.' }; }
    try { reply.status(201); return await billingOperationsService.createRefundRequest({ tenantId: request.principal.tenantId, userId: request.principal.userId, purchaseId: body.purchaseId, reason: typeof body.reason === 'string' ? body.reason : undefined }); }
    catch (error) { reply.status(400); return { error: error instanceof Error ? error.message : 'REFUND_REQUEST_FAILED', message: 'Não foi possível criar a solicitação de reembolso.' }; }
  });

  app.get('/api/v2/admin/billing/refund-requests', { preHandler: authAdapter.createPreHandler(['billing:admin']) }, async (_request, reply) => {
    if (!billingOperationsService) { reply.status(503); return { error: 'BILLING_UNAVAILABLE', message: 'O billing ainda não está configurado.' }; }
    return { requests: await billingOperationsService.listRefundRequests() };
  });

  app.post('/api/v2/admin/billing/refund-requests/:requestId/review', { preHandler: authAdapter.createPreHandler(['billing:admin']) }, async (request, reply) => {
    if (!billingOperationsService) { reply.status(503); return { error: 'BILLING_UNAVAILABLE', message: 'O billing ainda não está configurado.' }; }
    const params = request.params as { requestId?: string };
    const body = (request.body ?? {}) as { decision?: unknown; approvedAmountCents?: unknown; reason?: unknown };
    if (!params.requestId || (body.decision !== 'APPROVED' && body.decision !== 'REJECTED')) { reply.status(400); return { error: 'INVALID_REQUEST', message: 'decision e requestId são obrigatórios.' }; }
    try {
      return await billingOperationsService.reviewRefundRequest({ requestId: params.requestId, reviewerId: request.principal.userId, decision: body.decision, approvedAmountCents: typeof body.approvedAmountCents === 'number' ? body.approvedAmountCents : undefined, reason: typeof body.reason === 'string' ? body.reason : undefined });
    } catch (error) { reply.status(refundFailureStatus(error)); return { error: error instanceof Error ? (error.message.split(':')[0] ?? 'REFUND_REVIEW_FAILED') : 'REFUND_REVIEW_FAILED', message: 'Não foi possível revisar o reembolso.' }; }
  });

  /** Explicit recovery of an approved refund whose provider outcome was unknown or whose local settlement failed. */
  app.post('/api/v2/admin/billing/refund-requests/:requestId/recover', { preHandler: authAdapter.createPreHandler(['billing:admin']) }, async (request, reply) => {
    if (!billingOperationsService) { reply.status(503); return { error: 'BILLING_UNAVAILABLE', message: 'O billing ainda não está configurado.' }; }
    const params = request.params as { requestId?: string };
    if (!params.requestId) { reply.status(400); return { error: 'INVALID_REQUEST', message: 'requestId é obrigatório.' }; }
    try {
      return await billingOperationsService.recoverRefundRequest(params.requestId);
    } catch (error) { reply.status(refundFailureStatus(error)); return { error: error instanceof Error ? (error.message.split(':')[0] ?? 'REFUND_RECOVERY_FAILED') : 'REFUND_RECOVERY_FAILED', message: 'Não foi possível concluir o reembolso.' }; }
  });

  app.post('/api/v2/billing/checkout', { preHandler: authAdapter.createPreHandler(['billing:write']) }, async (request, reply) => {
    if (!billingOperationsService) {
      reply.status(503);
      return { error: 'BILLING_UNAVAILABLE', message: 'O billing ainda não está configurado.' };
    }
    const idempotencyKeyHeader = request.headers['idempotency-key'];
    const idempotencyKey = Array.isArray(idempotencyKeyHeader) ? idempotencyKeyHeader[0] : idempotencyKeyHeader;
    if (!idempotencyKey?.trim()) {
      reply.status(400);
      return { error: 'IDEMPOTENCY_KEY_REQUIRED', message: 'A chave de idempotência é obrigatória.' };
    }
    const body = (request.body ?? {}) as { packageId?: unknown; amountCents?: unknown };
    try {
      const result = await billingOperationsService.createCheckout({
        tenantId: request.principal.tenantId,
        userId: request.principal.userId,
        packageId: typeof body.packageId === 'string' ? body.packageId : undefined,
        amountCents: typeof body.amountCents === 'number' ? body.amountCents : undefined,
        idempotencyKey,
      });
      reply.status(201);
      return result;
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      reply.status(message === 'IDEMPOTENCY_CONFLICT' ? 409 : message.startsWith('BILLING_') || message.startsWith('INVALID_') ? 400 : 503);
      return { error: message.split(':')[0] ?? 'BILLING_CHECKOUT_FAILED', message: 'Não foi possível criar o Checkout.' };
    }
  });

  app.get('/api/v2/billing/purchases/:purchaseId', { preHandler: authAdapter.createPreHandler(['billing:read']) }, async (request, reply) => {
    if (!billingOperationsService) {
      reply.status(503);
      return { error: 'BILLING_UNAVAILABLE', message: 'O billing ainda não está configurado.' };
    }
    const params = request.params as { purchaseId?: string };
    const purchase = params.purchaseId ? await billingOperationsService.getPurchase(params.purchaseId, request.principal.tenantId) : undefined;
    if (!purchase) {
      reply.status(404);
      return { error: 'BILLING_PURCHASE_NOT_FOUND', message: 'Compra não encontrada.' };
    }
    return purchase;
  });

  app.post('/api/v2/webhooks/mercadopago', async (request, reply) => {
    if (!billingOperationsService || !mercadoPagoPaymentProvider) {
      reply.status(503);
      return { error: 'BILLING_UNAVAILABLE', message: 'O webhook Mercado Pago ainda não está configurado.' };
    }
    const signature = request.headers['x-signature'];
    const requestId = request.headers['x-request-id'];
    const query = request.query as Record<string, unknown>;
    const dataId = typeof query['data.id'] === 'string' ? query['data.id'] : undefined;
    if (typeof signature !== 'string' || typeof requestId !== 'string' || !dataId) {
      reply.status(400);
      return { error: 'MERCADOPAGO_WEBHOOK_SIGNATURE_INVALID', message: 'Assinatura Mercado Pago ausente.' };
    }
    try {
      const payload = request.body && typeof request.body === 'object' ? request.body as Record<string, unknown> : {};
      await billingOperationsService.processMercadoPagoWebhook(mercadoPagoPaymentProvider, { payload, dataId, requestId, signature });
      return { received: true };
    } catch (error) {
      const failure = mercadoPagoWebhookFailure(error);
      reply.status(failure.status);
      if (failure.code === 'BILLING_WEBHOOK_RETRY_LATER') reply.header('Retry-After', '15');
      return { error: failure.code, message: 'Webhook Mercado Pago rejeitado.' };
    }
  });

  app.post('/api/v2/auth/bootstrap', async (request, reply) => {
    if (!accountRepository || !supabaseIdentityVerifier) {
      reply.status(503);
      return { error: 'AUTH_UNAVAILABLE', message: 'O acesso por conta ainda não está configurado.' };
    }

    let identity;
    try {
      const token = extractBearerToken(request.headers.authorization);
      if (readTokenClaims(token)?.client_id !== undefined) return reply.code(403).send({ error: 'SESSION_REQUIRED', message: 'Entre diretamente no ForgeLex para administrar a conta.' });
      identity = await supabaseIdentityVerifier.verify(token);
    } catch {
      reply.status(401);
      return { error: 'UNAUTHENTICATED', message: 'Não foi possível confirmar seu acesso.' };
    }

    if (!identity) {
      structuredLog('warn', 'account.bootstrap.rejected', { requestId: request.id, reason: 'invalid_session' });
      reply.status(401);
      return { error: 'UNAUTHENTICATED', message: 'Não foi possível confirmar seu acesso.' };
    }
    if (!identity.emailConfirmed) {
      structuredLog('warn', 'account.bootstrap.rejected', { requestId: request.id, reason: 'email_not_confirmed' });
      reply.status(403);
      return { error: 'EMAIL_NOT_CONFIRMED', message: 'Confirme seu e-mail para continuar.' };
    }

    if (accountClosureRepository && accountClosureHashSecret && await accountClosureRepository.findBySubjectHash(
      digestClosureValue(accountClosureHashSecret, identity.id),
    )) {
      reply.status(403);
      return { error: 'ACCOUNT_CLOSED', message: 'Esta conta foi encerrada e não pode ser reativada.' };
    }

    const body = (request.body ?? {}) as { displayName?: unknown };
    const displayName = typeof body.displayName === 'string'
      ? body.displayName.trim()
      : identity.displayName?.trim() ?? '';
    if (displayName.length < 2 || displayName.length > 120) {
      reply.status(400);
      return { error: 'INVALID_REQUEST', message: 'Informe seu nome para concluir o cadastro.' };
    }

    try {
      const account = await accountRepository.bootstrap({
        supabaseUserId: identity.id,
        email: identity.email,
        displayName,
      });
      if (account.user.status !== 'ACTIVE' || account.tenant.status !== 'ACTIVE' || account.membership.status !== 'ACTIVE') {
        await recordAudit({
          sessionId: `account_${account.user.id}`,
          tenantId: account.tenant.id,
          userId: account.user.id,
          toolName: 'account.bootstrap.rejected',
          durationMs: 0,
          status: 'FAILED',
          payload: { reason: 'account_disabled' },
        });
        reply.status(403);
        return { error: 'ACCOUNT_DISABLED', message: 'Sua conta não está disponível. Procure o responsável pelo acesso.' };
      }
      await ledgerService.provisionAccount(account.tenant.id);
      await recordAudit({
        sessionId: `account_${account.user.id}`,
        tenantId: account.tenant.id,
        userId: account.user.id,
        toolName: 'account.bootstrap',
        durationMs: 0,
        status: 'SUCCESS',
        payload: { authMethod: 'supabase_session' },
      });
      return accountResponse(account);
    } catch (error) {
      structuredLog('error', 'account.bootstrap.failed', {
        requestId: request.id,
        traceId: request.headers['x-trace-id'],
        error: error instanceof Error ? error.message : String(error),
      });
      reply.status(503);
      return { error: 'ACCOUNT_UNAVAILABLE', message: 'Não foi possível preparar seu espaço agora.' };
    }
  });

  app.get('/api/v2/auth/me', { preHandler: authAdapter.createPreHandler() }, async (request, reply) => {
    if (request.principal.authMethod !== 'session' || !accountRepository) {
      reply.status(403);
      return { error: 'SESSION_REQUIRED', message: 'Entre na sua conta para continuar.' };
    }
    const account = await accountRepository.findByUserAndTenant(request.principal.userId, request.principal.tenantId);
    if (!account) {
      reply.status(404);
      return { error: 'ACCOUNT_NOT_FOUND', message: 'Não foi possível localizar sua conta.' };
    }
    if (account.user.status !== 'ACTIVE' || account.tenant.status !== 'ACTIVE' || account.membership.status !== 'ACTIVE') {
      reply.status(403);
      return { error: 'ACCOUNT_DISABLED', message: 'Sua conta não está disponível. Procure o responsável pelo acesso.' };
    }
    return accountResponse(account);
  });

  const emitWebhook = async (input: {
    tenantId: string;
    type: Parameters<WebhookService['enqueue']>[0]['type'];
    payload: Record<string, unknown>;
  }): Promise<void> => {
    if (!webhookService) return;
    try {
      await webhookService.enqueue(input);
      metrics.observeWebhookQueued();
    } catch (error) {
      structuredLog('error', 'webhook.enqueue.failed', {
        tenantId: input.tenantId,
        eventType: input.type,
        error: error instanceof Error ? error.message : String(error),
      });
    }
  };

  const emitBillingWebhooks = async (input: {
    principal: AuthenticatedPrincipal;
    capability: string;
    provider: string;
    idempotencyKey: string;
    sessionId: string;
    execution: { chargedCents: number; remainingBalanceCents: number; isReplay: boolean };
  }): Promise<void> => {
    if (input.execution.isReplay) return;
    metrics.observeBilling();
    const payload = {
      capability: input.capability,
      provider: input.provider,
      idempotencyKey: input.idempotencyKey,
      sessionId: input.sessionId,
      units: 1,
      chargedCents: input.execution.chargedCents,
      remainingBalanceCents: input.execution.remainingBalanceCents,
    };
    await emitWebhook({ tenantId: input.principal.tenantId, type: 'billing.usage.recorded', payload });
    await emitWebhook({ tenantId: input.principal.tenantId, type: 'billing.debit.recorded', payload });
    if (billingOperationsService) {
      void billingOperationsService.startAutoRecharge(input.principal.tenantId).catch((error) => structuredLog('error', 'billing.auto_recharge.failed', {
        tenantId: input.principal.tenantId,
        error: error instanceof Error ? error.message : String(error),
      }));
    }
  };

  const runBillableSearchCaseLaw = async (input: {
    principal: AuthenticatedPrincipal;
    reply: FastifyReply;
    query: string;
    court?: string;
    judgmentYear?: number;
    limit: number;
    idempotencyKey: string;
    abortSignal?: AbortSignal;
  }) => {
    if (!jurisprudenceSearchService) {
      return persistentResearchDataPlaneUnavailable(input.reply);
    }
    const court = getSearchableCourt(input.court);
    if (!court) return unsupportedCourtResponse(input.reply, input.court);
    if (!input.idempotencyKey) return missingIdempotencyResponse(input.reply);

    const idempotencyKey = input.idempotencyKey;
    const sessionId = `${input.principal.authMethod === 'session' ? 'web' : 'rest'}_${idempotencyKey}`;
    const startedAt = Date.now();

    try {
      const execution = await ledgerService.executeOperation({
        tenantId: input.principal.tenantId,
        userId: input.principal.userId,
        idempotencyKey,
        billing: getForgeLexBillingPolicy('research.search_case_law'),
        requestFingerprint: searchOperationFingerprint({ userId: input.principal.userId, query: input.query, court, judgmentYear: input.judgmentYear, limit: input.limit }),
        usage: {
          capability: 'research.search_case_law',
          toolName: 'research.search_case_law',
          provider: researchBillingProvider,
          requestId: idempotencyKey,
          sessionId,
          userId: input.principal.userId,
        },
        operation: async () => (await executeLegalGatewayTool('research.search_case_law', {
          query: input.query, court, limit: input.limit, judgmentYear: input.judgmentYear,
        }, { sessionId, tenantId: input.principal.tenantId, userId: input.principal.userId, abortSignal: input.abortSignal })).data,
      });

      setBillingHeaders(input.reply, execution);

      if (!execution.isReplay) {
        await recordAudit({
          sessionId,
          tenantId: input.principal.tenantId,
          userId: input.principal.userId,
          toolName: 'research.search_case_law',
          durationMs: Date.now() - startedAt,
          status: 'SUCCESS',
          payload: { query: input.query, court, limit: input.limit, resultCount: execution.data.total },
        });
      }
      await emitBillingWebhooks({
        principal: input.principal,
        capability: 'research.search_case_law',
        provider: researchBillingProvider,
        idempotencyKey,
        sessionId,
        execution,
      });

      try {
        const historyChargeCents = execution.isReplay
          ? await ledgerService.getSettledChargeCents(input.principal.tenantId, idempotencyKey)
          : execution.chargedCents;
        await researchHistoryRepository?.record({
          tenantId: input.principal.tenantId,
          userId: input.principal.userId,
          operationId: idempotencyKey,
          query: input.query,
          court,
          judgmentYear: input.judgmentYear,
          resultCount: execution.data.total,
          billingMode: execution.billingMode,
          chargedCents: historyChargeCents,
        });
      } catch {
        structuredLog('warn', 'research.history.failed', { tenantId: input.principal.tenantId, requestId: idempotencyKey });
        return input.reply.status(503).send({
          error: 'SEARCH_HISTORY_UNAVAILABLE',
          message: 'A pesquisa foi concluída, mas o histórico não pôde ser atualizado. Tente novamente para recuperar a mesma operação sem outro desconto.',
        });
      }

      return {
        query: input.query,
        court: input.court,
        total: execution.data.total,
        results: execution.data.items,
        criteria: execution.data.criteria,
        ...(execution.data.ordering ? { ordering: execution.data.ordering } : {}),
        operationId: idempotencyKey,
      };
    } catch (error) {
      const details = error as { code?: unknown; details?: unknown; message?: unknown };
      const code = typeof details.code === 'string' ? details.code : '';
      const message = typeof details.message === 'string' ? details.message : 'Falha ao pesquisar jurisprudência.';
      await recordAudit({
        sessionId,
        tenantId: input.principal.tenantId,
        userId: input.principal.userId,
        toolName: 'research.search_case_law',
        durationMs: Date.now() - startedAt,
        status: 'FAILED',
        payload: { query: input.query, court, limit: input.limit, error: message },
      });
      const failure = classifyResearchError(error);
      structuredLog('warn', 'research.search.failed', { code, durationMs: Date.now() - startedAt, requestId: idempotencyKey });
      const { status, ...body } = failure;
      return input.reply.status(status).send(body);
    }
  };

  // 2. Healthcheck
  const healthResponse = () => ({
      status: 'ok',
      service: 'forgelex-api',
      version: '2.0.0',
      timestamp: new Date().toISOString(),
  });
  app.get('/healthz', async () => healthResponse());
  app.get('/health', async () => healthResponse());

  // A chave comercial inválida só gera log e alerta; nunca altera a prontidão (o site e o MCP funcionam sem ela).
  const commercialWif =
    environment.FORGELEX_COMMERCIAL_EXECUTION_ENABLED === 'true' ? resolveAnthropicWifConfig(environment) : undefined;
  const providerKeyMonitor =
    options.providerKeyMonitor ??
    (environment.FORGELEX_COMMERCIAL_EXECUTION_ENABLED === 'true' &&
    (commercialWif || environment.ANTHROPIC_API_KEY?.trim())
      ? new ProviderKeyMonitor(
          commercialWif
            ? { getAuthHeaders: createAnthropicAuthProvider({ wif: commercialWif }) }
            : { apiKey: environment.ANTHROPIC_API_KEY!.trim() },
        )
      : undefined);
  app.get('/readyz', async (_, reply) => {
    await providerKeyMonitor?.checkWithin(1000).catch(() => undefined);
    let persistenceReady = false;
    if (database && databaseClient) {
      try {
        await databaseClient.execute('SELECT 1');
        persistenceReady = true;
      } catch {
        persistenceReady = false;
      }
    }
    if (!persistenceReady) accountClosureRestoreGate?.invalidate();
    if (!persistenceReady) matterLifecycle?.gate.invalidate();
    const matterRestoreReady = matterLifecycle ? persistenceReady && (matterLifecycle.gate.isVerified() || await matterLifecycle.gate.check()) : true;
    const closureRestoreReady = accountClosureRestoreGate
      ? persistenceReady && (accountClosureRestoreGate.isVerified() || await accountClosureRestoreGate.check())
      : true;
    const checks = {
      persistence: persistenceReady,
      migrations: persistenceReady && Boolean(databaseClient),
      billing: persistenceReady && Boolean(ledgerService),
      source: persistenceReady && Boolean(jurisprudenceSearchService),
      auth: persistenceReady && Boolean(options.authAdapter || apiKeyRepository || supabaseIdentityVerifier),
      outbox: persistenceReady && Boolean(webhookService && environment.FORGELEX_WEBHOOK_MASTER_KEY),
      ...(accountClosureRestoreGate ? { accountClosureRestore: closureRestoreReady } : {}),
      ...(matterLifecycle ? { matterPurgeRestore: matterRestoreReady } : {}),
    };
    const ready = Object.values(checks).every(Boolean);
    if (!ready) {
      reply.status(503);
      return { status: 'not_ready', service: 'forgelex-api', checks };
    }
    return { status: 'ready', service: 'forgelex-api', checks };
  });

  const metricsPreHandler = async (request: { headers: Record<string, string | string[] | undefined> }, reply: FastifyReply) => {
    const suppliedHeader = request.headers.authorization;
    const supplied = Array.isArray(suppliedHeader) ? suppliedHeader[0] : suppliedHeader;
    const configured = environment.FORGELEX_METRICS_TOKEN;
    const expected = configured ? `Bearer ${configured}` : '';
    const valid = Boolean(supplied && expected && supplied.length === expected.length
      && timingSafeEqual(Buffer.from(supplied), Buffer.from(expected)));
    if (!valid) {
      reply.status(401).send({ error: 'UNAUTHORIZED', message: 'Credencial ausente ou inválida.' });
    }
  };
  app.get('/metrics', { preHandler: metricsPreHandler }, async () => ({ service: 'forgelex-api', metrics: metrics.read() }));
  app.get('/metrics/prometheus', { preHandler: metricsPreHandler }, async (_, reply) => {
    return reply.type('text/plain; version=0.0.4').send(metrics.toPrometheus());
  });

  const openApiDocument = buildOpenApiDocument(environment.FORGELEX_PUBLIC_API_URL ?? 'http://localhost:3001', { savedResearchEnabled: environment.FORGELEX_SAVED_RESEARCH_ENABLED === 'true', decisionUiEnabled: environment.FORGELEX_MCP_DECISION_UI_ENABLED === 'true' });
  app.get('/openapi.json', async () => openApiDocument);
  app.get('/api/v2/openapi.json', async () => openApiDocument);

  app.get('/api/v2/webhooks/events', async () => ({
    eventTypes: [...WEBHOOK_EVENT_TYPES],
    delivery: {
      signatureHeader: 'X-ForgeLex-Webhook-Signature',
      timestampHeader: 'X-ForgeLex-Webhook-Timestamp',
      signedPayload: '<unix_timestamp>.<raw_json_payload>',
      algorithm: 'HMAC-SHA256',
      toleranceSeconds: 300,
    },
    status: webhookService ? 'OUTBOX_PERSISTENCE_READY' : 'PERSISTENCE_UNAVAILABLE',
    transport: 'POSTGRES_OUTBOX_WORKER',
    message: webhookService
      ? 'Cadastro e persistência local estão disponíveis; a entrega exige worker e configuração operacional.'
      : 'Persistência de webhooks indisponível neste processo.',
  }));

  app.post('/api/v2/webhooks/endpoints', { preHandler: authAdapter.createPreHandler(['webhooks:write']) }, async (request, reply) => {
    const principal = request.principal;
    const body = (request.body ?? {}) as { url?: string; description?: string; secret?: string; eventTypes?: string[] };
    const requestedEvents: unknown = body.eventTypes ?? [...WEBHOOK_EVENT_TYPES];
    if (!isValidWebhookEventTypes(requestedEvents)) return reply.status(400).send({ error: 'WEBHOOK_EVENT_TYPE_INVALID' });
    const missingScopes = missingWebhookScopes(principal.scopes, requestedEvents);
    if (missingScopes.length > 0) return reply.status(403).send({ error: 'INSUFFICIENT_EVENT_SCOPE', missingScopes });
    if (!webhookService) return reply.status(503).send({ error: 'PERSISTENCE_UNAVAILABLE' });
    if (!body.url) return reply.status(400).send({ error: 'WEBHOOK_URL_REQUIRED' });
    try {
      const created = await webhookService.createEndpoint({ tenantId: principal.tenantId, url: body.url, description: body.description, secret: body.secret, eventTypes: body.eventTypes });
      const { secretCiphertext: _secretCiphertext, ...publicRecord } = created;
      return reply.status(201).send(publicRecord);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'WEBHOOK_ENDPOINT_INVALID';
      return reply.status(message === 'WEBHOOK_MASTER_KEY_NOT_CONFIGURED' ? 503 : 400).send({ error: message });
    }
  });

  app.get('/api/v2/webhooks/endpoints', { preHandler: authAdapter.createPreHandler(['webhooks:read']) }, async (request, reply) => {
    if (!webhookService) return reply.status(503).send({ error: 'PERSISTENCE_UNAVAILABLE' });
    const principal = request.principal;
    const endpoints = await webhookService.listEndpoints(principal.tenantId);
    return endpoints.filter((endpoint) => canSubscribeWebhook(principal.scopes, endpoint.eventTypes)).map(({ secretCiphertext: _secret, ...endpoint }) => endpoint);
  });

  app.delete('/api/v2/webhooks/endpoints/:endpointId', { preHandler: authAdapter.createPreHandler(['webhooks:write']) }, async (request, reply) => {
    if (!webhookService) return reply.status(503).send({ error: 'PERSISTENCE_UNAVAILABLE' });
    const principal = request.principal;
    const endpointId = (request.params as { endpointId: string }).endpointId;
    const endpoint = await webhookService.findEndpoint(principal.tenantId, endpointId);
    if (endpoint && !canSubscribeWebhook(principal.scopes, endpoint.eventTypes)) return reply.status(403).send({ error: 'INSUFFICIENT_EVENT_SCOPE' });
    return { revoked: await webhookService.revokeEndpoint(principal.tenantId, endpointId) };
  });

  app.post('/api/v2/webhooks/endpoints/:endpointId/test', { preHandler: authAdapter.createPreHandler(['webhooks:write']) }, async (request, reply) => {
    if (!webhookService) return reply.status(503).send({ error: 'PERSISTENCE_UNAVAILABLE' });
    const principal = request.principal;
    const endpointId = (request.params as { endpointId: string }).endpointId;
    const selected = await webhookService.findEndpoint(principal.tenantId, endpointId);
    if (selected && selected.status === 'ACTIVE' && !canSubscribeWebhook(principal.scopes, selected.eventTypes)) return reply.status(403).send({ error: 'INSUFFICIENT_EVENT_SCOPE' });
    if (!selected || selected.status !== 'ACTIVE') return reply.status(404).send({ error: 'WEBHOOK_ENDPOINT_NOT_FOUND' });
    try {
      const eventId = await webhookService.enqueue({ tenantId: principal.tenantId, endpointId, type: WEBHOOK_TEST_EVENT_TYPE, payload: { test: true, requestedBy: principal.userId } });
      return reply.status(202).send({ eventId, status: 'QUEUED' });
    } catch (error) {
      // The endpoint was retired between the check above and the enqueue: nothing was queued.
      if (error instanceof Error && error.message === 'WEBHOOK_ENDPOINT_NOT_ACTIVE') return reply.status(404).send({ error: 'WEBHOOK_ENDPOINT_NOT_FOUND' });
      throw error;
    }
  });

  // A suspended endpoint is held, not lost: reactivating it checks the address again and resumes its queued deliveries.
  app.post('/api/v2/webhooks/endpoints/:endpointId/reactivate', { preHandler: authAdapter.createPreHandler(['webhooks:write']) }, async (request, reply) => {
    if (!webhookService) return reply.status(503).send({ error: 'PERSISTENCE_UNAVAILABLE' });
    const principal = request.principal;
    const endpointId = (request.params as { endpointId: string }).endpointId;
    const endpoint = await webhookService.findEndpoint(principal.tenantId, endpointId);
    if (!endpoint) return reply.status(404).send({ error: 'WEBHOOK_ENDPOINT_NOT_FOUND' });
    if (!canSubscribeWebhook(principal.scopes, endpoint.eventTypes)) return reply.status(403).send({ error: 'INSUFFICIENT_EVENT_SCOPE' });
    try {
      const reactivated = await webhookService.reactivateEndpoint(principal.tenantId, endpointId);
      return reactivated ? { reactivated: true } : reply.status(409).send({ error: 'WEBHOOK_ENDPOINT_NOT_SUSPENDED' });
    } catch (error) {
      if (error instanceof Error && error.message === 'WEBHOOK_URL_BLOCKED') return reply.status(422).send({ error: 'WEBHOOK_URL_BLOCKED' });
      return reply.status(502).send({ error: 'WEBHOOK_DESTINATION_CHECK_FAILED' });
    }
  });

  app.get('/api/v2/webhooks/deliveries', { preHandler: authAdapter.createPreHandler(['webhooks:read']) }, async (request, reply) => {
    if (!webhookService) return reply.status(503).send({ error: 'PERSISTENCE_UNAVAILABLE' });
    const principal = request.principal;
    const endpointId = (request.query as { endpointId?: string }).endpointId;
    const permitted = (await webhookService.listEndpoints(principal.tenantId)).filter((item) => canSubscribeWebhook(principal.scopes, item.eventTypes)).map((item) => item.id);
    const wanted = endpointId === undefined ? permitted : permitted.filter((id) => id === endpointId);
    return webhookService.listDeliveries(principal.tenantId, wanted);
  });

  app.post('/api/v2/webhooks/deliveries/:deliveryId/retry', { preHandler: authAdapter.createPreHandler(['webhooks:write']) }, async (request, reply) => {
    if (!webhookService) return reply.status(503).send({ error: 'PERSISTENCE_UNAVAILABLE' });
    const principal = request.principal;
    const deliveryId = (request.params as { deliveryId: string }).deliveryId;
    const delivery = await webhookService.findDelivery(principal.tenantId, deliveryId);
    if (delivery) {
      const endpoint = await webhookService.findEndpoint(principal.tenantId, delivery.endpointId);
      if (!endpoint || !canSubscribeWebhook(principal.scopes, endpoint.eventTypes)) return reply.status(403).send({ error: 'INSUFFICIENT_EVENT_SCOPE' });
    }
    return { requeued: await webhookService.requeue(principal.tenantId, deliveryId) };
  });

  /** Credentials are administered only from an owner's own session: never by an API key, even one holding the scope. */
  const requireOwnerSession = async (request: FastifyRequest, reply: FastifyReply) => {
    if (request.principal.authMethod !== 'session' || !request.principal.roles.includes('owner')) {
      return reply.status(403).send({ error: 'CREDENTIAL_ADMIN_SESSION_REQUIRED' });
    }
  };

  app.get(
    '/api/v2/api-keys',
    { preHandler: authAdapter.createPreHandler(['credentials:read']) },
    async (req, reply) => {
      if (!apiKeyService) {
        reply.status(503);
        return { error: 'PERSISTENCE_UNAVAILABLE', message: 'Persistência de chaves de API não está disponível.' };
      }
      const items = await apiKeyService.list(req.principal.tenantId);
      return { items, total: items.length };
    },
  );

  app.post(
    '/api/v2/api-keys',
    { preHandler: [authAdapter.createPreHandler(['credentials:write']), requireOwnerSession] },
    async (req, reply) => {
      if (!apiKeyService) {
        reply.status(503);
        return { error: 'PERSISTENCE_UNAVAILABLE', message: 'Persistência de chaves de API não está disponível.' };
      }
      const body = (req.body ?? {}) as { name?: string; scopes?: unknown };
      if (!body.name?.trim()) {
        reply.status(400);
        return { error: 'INVALID_REQUEST', message: 'name é obrigatório para criar uma chave de API.' };
      }
      if (body.scopes !== undefined && (!Array.isArray(body.scopes) || !body.scopes.every((scope) => typeof scope === 'string'))) {
        reply.status(400);
        return { error: 'INVALID_REQUEST', message: 'scopes deve ser uma lista de textos.' };
      }
      const scopes = [...new Set((body.scopes as string[] | undefined) ?? ['mcp', 'research:read'])];
      const missingScopes = scopes.filter((scope) => !req.principal.scopes.includes(scope));
      if (missingScopes.length > 0) {
        reply.status(403);
        return { error: 'INSUFFICIENT_SCOPE', message: 'A nova chave não pode receber escopos além dos autorizados na credencial atual.', missingScopes };
      }

      const key = await apiKeyService.create({
        tenantId: req.principal.tenantId,
        subjectId: req.principal.subjectId,
        userId: req.principal.userId,
        name: body.name.trim(),
        roles: req.principal.roles,
        scopes,
      });
      await recordAudit({
        sessionId: `api_key_${key.id}`,
        tenantId: req.principal.tenantId,
        userId: req.principal.userId,
        toolName: 'api_key.created',
        durationMs: 0,
        status: 'SUCCESS',
        payload: { keyId: key.id, keyPrefix: key.keyPrefix, scopes: key.scopes },
      });
      reply.status(201);
      return {
        key,
        warning: 'O segredo token é exibido somente nesta resposta. Armazene-o com segurança; o ForgeLex persiste apenas o hash.',
      };
    },
  );

  app.delete(
    '/api/v2/api-keys/:keyId',
    { preHandler: [authAdapter.createPreHandler(['credentials:write']), requireOwnerSession] },
    async (req, reply) => {
      if (!apiKeyService) {
        reply.status(503);
        return { error: 'PERSISTENCE_UNAVAILABLE', message: 'Persistência de chaves de API não está disponível.' };
      }
      const { keyId } = req.params as { keyId: string };
      const revoked = await apiKeyService.revoke(req.principal.tenantId, keyId);
      if (!revoked) {
        reply.status(404);
        return { error: 'API_KEY_NOT_FOUND', message: 'Chave de API ativa não localizada para o tenant autenticado.' };
      }
      await recordAudit({
        sessionId: `api_key_${keyId}`,
        tenantId: req.principal.tenantId,
        userId: req.principal.userId,
        toolName: 'api_key.revoked',
        durationMs: 0,
        status: 'SUCCESS',
        payload: { keyId },
      });
      return { key: revoked };
    },
  );

  app.get(
    '/api/v2/mcp/connection-status',
    { preHandler: authAdapter.createPreHandler(['mcp']) },
    async (request) => {
      let serviceAvailable = Boolean(jurisprudenceSearchService && databaseClient);
      if (serviceAvailable) {
        try {
          await databaseClient!.execute('SELECT 1');
        } catch {
          serviceAvailable = false;
        }
      }
      let lastMcpUseAt: string | null = null;
      if (serviceAvailable) {
        const result = await databaseClient!.execute({
          sql: "SELECT MAX(created_at) AS last_use FROM audit_logs WHERE tenant_id = ? AND user_id = ? AND tool_name = 'mcp.connection.verified' AND status = 'SUCCESS'",
          args: [request.principal.tenantId, request.principal.userId],
        });
        const value = result.rows[0]?.last_use;
        if (typeof value === 'string') lastMcpUseAt = value;
      }
      return {
        serviceAvailable,
        mcpUrl: mcpResourceUrl,
        authenticatedCredential: true,
        scopes: request.principal.scopes,
        lastMcpUseAt,
        billableOperationExecuted: false,
      };
    },
  );

  // RFC 9728: anúncio somente de servidores efetivamente configurados.
  for (const path of ['/.well-known/oauth-protected-resource', '/.well-known/oauth-protected-resource/mcp']) app.get(path, async (_, reply) => {
    reply.header('Cache-Control', 'no-store');
    return {
      resource: mcpResourceUrl,
      authorization_servers: mcpOAuth.authorizationServers,
      scopes_supported: ['email', 'profile'],
      bearer_methods_supported: ['header'],
      resource_documentation: `${new URL(mcpResourceUrl).origin}/como-funciona`,
    };
  });

  app.addHook('onSend', async (request, reply, payload) => {
    if (request.routeOptions.url === '/mcp' && reply.statusCode === 401 && mcpOAuth.enabled) {
      reply.header('WWW-Authenticate', `Bearer resource_metadata="${mcpOAuth.metadataUrl}", scope="email profile"`);
    }
    return payload;
  });

  // 4. REST v2: Catálogo de Tribunais Habilitados
  app.get(
    '/api/v2/tribunals',
    { preHandler: authAdapter.createPreHandler(['research:read']) },
    async () => {
      const tribunals = courtCatalog.getCapabilities({
        providers: sourceRouter.getProviders(),
        enabledCourts: commercialEnabledCourts,
      });
      return {
        tribunals,
        total: tribunals.length,
      };
    }
  );

  app.get(
    '/api/v2/research/history',
    { preHandler: authAdapter.createPreHandler(['research:read']) },
    async (req, reply) => {
      if (!researchHistoryRepository) {
        reply.status(503);
        return { error: 'PERSISTENCE_UNAVAILABLE', message: 'Histórico de pesquisa indisponível.' };
      }
      const requestedLimit = Number((req.query as { limit?: string }).limit ?? 20);
      const limit = Number.isInteger(requestedLimit) ? requestedLimit : 20;
      const grouped = (req.query as { grouped?: string }).grouped === 'true';
      const items = await researchHistoryRepository[grouped ? 'listGrouped' : 'list'](req.principal.tenantId, req.principal.userId, limit);
      return { items, total: items.length };
    },
  );

  app.get(
    '/api/v2/review-queue',
    { preHandler: authAdapter.createPreHandler(['matter:read']) },
    async (req, reply) => {
      if (!reviewQueueService) {
        reply.status(503);
        return { error: 'PERSISTENCE_UNAVAILABLE', message: 'Fila de revisão indisponível.' };
      }
      const items = await reviewQueueService.list(req.principal.tenantId);
      return { items, total: items.length };
    },
  );

  app.get(
    '/api/v2/matters',
    { preHandler: authAdapter.createPreHandler(['matter:read']) },
    async (req, reply) => {
      if (!matterRepository) {
        reply.status(503);
        return { error: 'PERSISTENCE_UNAVAILABLE', message: 'Persistência de matters não está disponível.' };
      }
      const query = lifecycleViewQuery.safeParse(req.query);
      if (!query.success) return reply.code(400).send({ error: 'INVALID_REQUEST' });
      if (query.data.view !== 'active' && req.principal.authMethod !== 'session') return reply.code(403).send({ error: 'LIFECYCLE_FORBIDDEN' });
      reply.header('Cache-Control', 'no-store');
      const items = await matterRepository.listMatters(req.principal.tenantId, query.data.view);
      return { items, total: items.length };
    }
  );

  app.post(
    '/api/v2/matters',
    { preHandler: authAdapter.createPreHandler(['matter:write']) },
    async (req, reply) => {
      if (!matterRepository) {
        reply.status(503);
        return { error: 'PERSISTENCE_UNAVAILABLE', message: 'Persistência de matters não está disponível.' };
      }
      const body = (req.body ?? {}) as {
        title?: string;
        clientId?: string;
        description?: string;
        practiceArea?: string;
        jurisdiction?: string;
      };
      if (!body.title?.trim()) {
        reply.status(400);
        return { error: 'INVALID_REQUEST', message: 'title é obrigatório para criar um matter.' };
      }
      try {
        const matter = await matterRepository.createMatter({
          tenantId: req.principal.tenantId,
          createdBy: req.principal.userId,
          title: body.title,
          clientId: body.clientId,
          description: body.description,
          practiceArea: body.practiceArea,
          jurisdiction: body.jurisdiction,
        });
        await recordAudit({
          sessionId: `matter_${matter.id}`,
          tenantId: req.principal.tenantId,
          userId: req.principal.userId,
          toolName: 'matter.created',
          durationMs: 0,
          status: 'SUCCESS',
          payload: { matterId: matter.id, title: matter.title },
        });
        await emitWebhook({
          tenantId: req.principal.tenantId,
          type: 'matter.created',
          payload: { matterId: matter.id, title: matter.title, status: matter.status },
        });
        return matter;
      } catch (error) {
        reply.status(400);
        return {
          error: 'INVALID_REQUEST',
          message: error instanceof Error ? error.message : 'Dados do matter inválidos.',
        };
      }
    }
  );

  app.get(
    '/api/v2/matters/:matterId',
    { preHandler: authAdapter.createPreHandler(['matter:read']) },
    async (req, reply) => {
      if (!matterRepository) {
        reply.status(503);
        return { error: 'PERSISTENCE_UNAVAILABLE', message: 'Persistência de matters não está disponível.' };
      }
      const { matterId } = req.params as { matterId: string };
      const matter = await matterRepository.getMatter(req.principal.tenantId, matterId);
      if (!matter) {
        reply.status(404);
        return { error: 'MATTER_NOT_FOUND', message: 'Matter não localizado para o tenant autenticado.' };
      }
      const query = lifecycleViewQuery.safeParse(req.query);
      if (!query.success) return reply.code(400).send({ error: 'INVALID_REQUEST' });
      if (query.data.view !== 'active' && req.principal.authMethod !== 'session') return reply.code(403).send({ error: 'LIFECYCLE_FORBIDDEN' });
      const documents = await matterRepository.listDocuments(req.principal.tenantId, matterId, query.data.view);
      return { matter, documents };
    }
  );

  app.post(
    '/api/v2/matters/:matterId/documents',
    {
      // onRequest runs before the body is read. As a preHandler, authentication would only start after Fastify had already
      // buffered and parsed up to bodyLimit, so any anonymous caller could make the server do that work.
      onRequest: authAdapter.createPreHandler(['matter:write']),
      // JSON can escape one UTF-8 byte as six ASCII bytes; retain a bounded
      // envelope for metadata while enforcing decoded content limits below.
      bodyLimit: TEXT_DOCUMENT_MAX_BYTES * 6 + 65_536,
    },
    async (req, reply) => {
      if (!matterRepository) {
        reply.status(503);
        return { error: 'PERSISTENCE_UNAVAILABLE', message: 'Persistência de documentos não está disponível.' };
      }
      const { matterId } = req.params as { matterId: string };
      const body = (req.body ?? {}) as {
        title?: string;
        originalFilename?: string;
        mimeType?: string;
        content?: string;
      };
      if (!body.title?.trim() || !body.originalFilename?.trim() || !body.content?.trim()) {
        reply.status(400);
        return {
          error: 'INVALID_REQUEST',
          message: 'title, originalFilename e content são obrigatórios para ingerir o documento.',
        };
      }
      try {
        const ingested = await matterRepository.ingestTextDocument({
          tenantId: req.principal.tenantId,
          matterId,
          createdBy: req.principal.userId,
          title: body.title,
          originalFilename: body.originalFilename,
          mimeType: body.mimeType ?? 'text/plain',
          content: body.content,
        });
        await recordAudit({
          sessionId: `document_${ingested.document.id}`,
          tenantId: req.principal.tenantId,
          userId: req.principal.userId,
          toolName: 'document.ingested',
          durationMs: 0,
          status: 'SUCCESS',
          payload: {
            documentId: ingested.document.id,
            matterId,
            contentHash: ingested.document.contentHash,
            anchorCount: ingested.anchors.length,
          },
        });
        await emitWebhook({
          tenantId: req.principal.tenantId,
          type: 'document.ingested',
          payload: {
            documentId: ingested.document.id,
            matterId,
            contentHash: ingested.document.contentHash,
            anchorCount: ingested.anchors.length,
          },
        });
        return {
          document: ingested.document,
          version: {
            id: ingested.version.id,
            documentId: ingested.version.documentId,
            versionNumber: ingested.version.versionNumber,
            contentHash: ingested.version.contentHash,
            createdAt: ingested.version.createdAt,
          },
          anchors: ingested.anchors,
        };
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Não foi possível ingerir o documento.';
        const limitCode = ['DOCUMENT_TEXT_TOO_LARGE', 'DOCUMENT_ANCHOR_LIMIT_EXCEEDED']
          .find((code) => message.startsWith(`${code}:`));
        const fieldCode = message.startsWith('DOCUMENT_FIELD_TOO_LONG:') ? 'DOCUMENT_FIELD_TOO_LONG' : undefined;
        reply.status(limitCode ? 413 : message.startsWith('MATTER_NOT_FOUND') ? 404 : 400);
        return {
          error: limitCode ?? fieldCode ?? (message.startsWith('MATTER_NOT_FOUND') ? 'MATTER_NOT_FOUND' : 'INVALID_REQUEST'),
          message,
        };
      }
    }
  );

  app.get(
    '/api/v2/matters/:matterId/documents/:documentId',
    { preHandler: authAdapter.createPreHandler(['matter:read']) },
    async (req, reply) => {
      if (!matterRepository) {
        reply.status(503);
        return { error: 'PERSISTENCE_UNAVAILABLE', message: 'Persistência de documentos não está disponível.' };
      }
      const { matterId, documentId } = req.params as { matterId: string; documentId: string };
      const matter = await matterRepository.getMatter(req.principal.tenantId, matterId);
      const result = await matterRepository.getDocumentVersion(req.principal.tenantId, documentId, req.principal.authMethod === 'session' ? 'web_retained' : 'work');
      if (!matter || !result || result.document.matterId !== matterId) {
        reply.status(404);
        return { error: 'DOCUMENT_NOT_FOUND', message: 'Documento não localizado no matter do tenant autenticado.' };
      }
      return {
        document: result.document,
        version: {
          id: result.version.id,
          documentId: result.version.documentId,
          versionNumber: result.version.versionNumber,
          contentHash: result.version.contentHash,
          createdAt: result.version.createdAt,
        },
        anchors: result.anchors,
      };
    }
  );

  app.get('/api/v2/matters/:matterId/documents/:documentId/versions/:versionId', { preHandler: authAdapter.createPreHandler(['matter:read']) }, async (req, reply) => {
    reply.header('Cache-Control', 'no-store');
    const p = z.object({ matterId:z.string().guid(),documentId:z.string().guid(),versionId:z.string().guid() }).safeParse(req.params);
    if(!p.success)return reply.code(400).send({error:'INVALID_INPUT'});
    if(!matterRepository)return reply.code(503).send({error:'PERSISTENCE_UNAVAILABLE'});
    const result=await matterRepository.getSpecificDocumentVersion(req.principal.tenantId,p.data.matterId,p.data.documentId,p.data.versionId,req.principal.authMethod === 'session' ? 'web_retained' : 'work');
    if(!result)return reply.code(404).send({error:'DOCUMENT_NOT_FOUND',message:'A fonte não está disponível neste caso.'});
    return result;
  });

  app.get(
    '/api/v2/matters/:matterId/issues',
    { preHandler: authAdapter.createPreHandler(['matter:read']) },
    async (req, reply) => {
      if (!matterRepository || !legalIssueRepository) {
        reply.status(503);
        return { error: 'PERSISTENCE_UNAVAILABLE', message: 'Persistência de questões jurídicas não está disponível.' };
      }
      const { matterId } = req.params as { matterId: string };
      if (!(await matterRepository.getMatter(req.principal.tenantId, matterId))) {
        reply.status(404);
        return { error: 'MATTER_NOT_FOUND', message: 'Matter não localizado para o tenant autenticado.' };
      }
      const items = await legalIssueRepository.listIssues(req.principal.tenantId, matterId);
      return { items, total: items.length };
    },
  );

  app.post(
    '/api/v2/matters/:matterId/issues',
    { preHandler: authAdapter.createPreHandler(['matter:write']) },
    async (req, reply) => {
      if (!matterRepository || !legalIssueRepository) {
        reply.status(503);
        return { error: 'PERSISTENCE_UNAVAILABLE', message: 'Persistência de questões jurídicas não está disponível.' };
      }
      const { matterId } = req.params as { matterId: string };
      const body = (req.body ?? {}) as { statement?: string; status?: 'OPEN' | 'ADDRESSED' | 'DISMISSED' };
      if (!body.statement?.trim()) {
        reply.status(400);
        return { error: 'INVALID_REQUEST', message: 'statement é obrigatório para registrar uma questão jurídica.' };
      }
      try {
        const issue = await legalIssueRepository.createIssue({
          tenantId: req.principal.tenantId,
          matterId,
          createdBy: req.principal.userId,
          statement: body.statement,
          status: body.status,
        });
        await recordAudit({
          sessionId: `issue_${issue.id}`,
          tenantId: req.principal.tenantId,
          userId: req.principal.userId,
          toolName: 'strategy.issue.created',
          durationMs: 0,
          status: 'SUCCESS',
          payload: { issueId: issue.id, matterId, status: issue.status },
        });
        reply.status(201);
        return issue;
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Não foi possível registrar a questão jurídica.';
        reply.status(message.startsWith('MATTER_NOT_FOUND') ? 404 : 400);
        return { error: message.startsWith('MATTER_NOT_FOUND') ? 'MATTER_NOT_FOUND' : 'INVALID_REQUEST', message };
      }
    },
  );

  app.get(
    '/api/v2/matters/:matterId/theses',
    { preHandler: authAdapter.createPreHandler(['matter:read']) },
    async (req, reply) => {
      if (!matterRepository || !legalThesisRepository) {
        reply.status(503);
        return { error: 'PERSISTENCE_UNAVAILABLE', message: 'Persistência do mapa de teses não está disponível.' };
      }
      const { matterId } = req.params as { matterId: string };
      if (!(await matterRepository.getMatter(req.principal.tenantId, matterId))) {
        reply.status(404);
        return { error: 'MATTER_NOT_FOUND', message: 'Matter não localizado para o tenant autenticado.' };
      }
      const items = await legalThesisRepository.listTheses(req.principal.tenantId, matterId);
      return { items, total: items.length };
    },
  );

  app.get(
    '/api/v2/matters/:matterId/thesis-map',
    { preHandler: authAdapter.createPreHandler(['matter:read']) },
    async (req, reply) => {
      if (!matterRepository || !strategyService) {
        reply.status(503);
        return { error: 'PERSISTENCE_UNAVAILABLE', message: 'Serviço de estratégia não está disponível.' };
      }
      const { matterId } = req.params as { matterId: string };
      try {
        if (!(await matterRepository.getMatter(req.principal.tenantId, matterId))) {
          reply.status(404);
          return { error: 'MATTER_NOT_FOUND', message: 'Matter não localizado para o tenant autenticado.' };
        }
        const map = await strategyService.buildThesisMap({
          tenantId: req.principal.tenantId,
          userId: req.principal.userId,
          matterId,
        });
        await recordAudit({
          sessionId: `matter_${matterId}`,
          tenantId: req.principal.tenantId,
          userId: req.principal.userId,
          toolName: 'strategy.build_thesis_map',
          durationMs: 0,
          status: 'SUCCESS',
          payload: { matterId, issueCount: map.issues.length, thesisCount: map.theses.length },
        });
        return map;
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Não foi possível montar o mapa de teses.';
        reply.status(message.startsWith('MATTER_NOT_FOUND') ? 404 : 400);
        return { error: message.startsWith('MATTER_NOT_FOUND') ? 'MATTER_NOT_FOUND' : 'INVALID_REQUEST', message };
      }
    },
  );

  app.post(
    '/api/v2/matters/:matterId/theses',
    { preHandler: authAdapter.createPreHandler(['matter:write']) },
    async (req, reply) => {
      if (!matterRepository || !strategyService) {
        reply.status(503);
        return { error: 'PERSISTENCE_UNAVAILABLE', message: 'Serviço de estratégia não está disponível.' };
      }
      const { matterId } = req.params as { matterId: string };
      const body = (req.body ?? {}) as {
        title?: unknown;
        statement?: unknown;
        rationale?: unknown;
        issueIds?: unknown;
        factIds?: unknown;
        evidenceIds?: unknown;
        authorityIds?: unknown;
        status?: unknown;
      };
      const ids = (value: unknown): string[] => Array.isArray(value)
        ? value.filter((item): item is string => typeof item === 'string')
        : [];
      if (typeof body.title !== 'string' || body.title.trim().length < 3 || typeof body.statement !== 'string' || body.statement.trim().length < 10) {
        reply.status(400);
        return { error: 'INVALID_REQUEST', message: 'title e statement são obrigatórios para registrar uma tese.' };
      }
      try {
        const thesis = await strategyService.createThesis(
          { tenantId: req.principal.tenantId, userId: req.principal.userId, matterId },
          {
            title: body.title.trim(),
            statement: body.statement.trim(),
            rationale: typeof body.rationale === 'string' ? body.rationale : undefined,
            issueIds: ids(body.issueIds),
            factIds: ids(body.factIds),
            evidenceIds: ids(body.evidenceIds),
            authorityIds: ids(body.authorityIds),
            status: body.status === 'REVIEWED' || body.status === 'REJECTED' ? body.status : 'PROPOSED',
          },
        );
        await recordAudit({
          sessionId: `thesis_${thesis.id}`,
          tenantId: req.principal.tenantId,
          userId: req.principal.userId,
          toolName: 'strategy.thesis.created',
          durationMs: 0,
          status: 'SUCCESS',
          payload: { thesisId: thesis.id, matterId, issueCount: thesis.issueIds.length, factCount: thesis.factIds.length },
        });
        reply.status(201);
        return thesis;
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Não foi possível registrar a tese.';
        const notFound = /^(MATTER|THESIS_.*)_NOT_FOUND/.test(message);
        reply.status(notFound ? 404 : 400);
        return { error: notFound ? message.split(':')[0] : 'INVALID_REQUEST', message };
      }
    },
  );

  app.get(
    '/api/v2/matters/:matterId/authorities',
    { preHandler: authAdapter.createPreHandler(['matter:read']) },
    async (req, reply) => {
      if (!matterRepository || !matterAuthorityRepository) {
        reply.status(503);
        return { error: 'PERSISTENCE_UNAVAILABLE', message: 'Persistência de authorities não está disponível.' };
      }
      const { matterId } = req.params as { matterId: string };
      if (!(await matterRepository.getMatter(req.principal.tenantId, matterId))) {
        reply.status(404);
        return { error: 'MATTER_NOT_FOUND', message: 'Matter não localizado para o tenant autenticado.' };
      }
      const items = await matterAuthorityRepository.listAuthorities(req.principal.tenantId, matterId);
      return { items, total: items.length };
    },
  );

  app.post(
    '/api/v2/matters/:matterId/authorities',
    { preHandler: authAdapter.createPreHandler(['matter:write']) },
    async (req, reply) => {
      if (!matterRepository || !matterAuthorityRepository) {
        reply.status(503);
        return { error: 'PERSISTENCE_UNAVAILABLE', message: 'Persistência de authorities não está disponível.' };
      }
      const { matterId } = req.params as { matterId: string };
      const body = (req.body ?? {}) as { authority?: unknown };
      const candidate = body.authority ?? req.body;
      const parsed = CaseLawSchema.safeParse(candidate);
      if (!parsed.success) {
        reply.status(400);
        return {
          error: 'INVALID_REQUEST',
          message: 'authority deve conter uma autoridade judicial com proveniência válida.',
          details: parsed.error.issues,
        };
      }

      try {
        const result = await matterAuthorityRepository.saveAuthority({
          tenantId: req.principal.tenantId,
          matterId,
          savedBy: req.principal.userId,
          authority: parsed.data,
        });
        await recordAudit({
          sessionId: `matter_${matterId}`,
          tenantId: req.principal.tenantId,
          userId: req.principal.userId,
          toolName: 'matter.authority.saved',
          durationMs: 0,
          status: 'SUCCESS',
          payload: {
            matterId,
            authorityId: result.record.authority.id,
            dedupeKey: result.record.authority.dedupeKey,
            created: result.created,
          },
        });
        reply.status(result.created ? 201 : 200);
        return result;
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Não foi possível salvar a autoridade.';
        reply.status(message.startsWith('MATTER_NOT_FOUND') ? 404 : 409);
        return {
          error: message.startsWith('MATTER_NOT_FOUND') ? 'MATTER_NOT_FOUND' : 'AUTHORITY_SAVE_FAILED',
          message,
        };
      }
    },
  );

  app.get(
    '/api/v2/matters/:matterId/facts',
    { preHandler: authAdapter.createPreHandler(['matter:read']) },
    async (req, reply) => {
      if (!matterRepository || !factsEvidenceService) {
        reply.status(503);
        return { error: 'PERSISTENCE_UNAVAILABLE', message: 'Persistência de fatos não está disponível.' };
      }
      const { matterId } = req.params as { matterId: string };
      if (!(await matterRepository.getMatter(req.principal.tenantId, matterId))) {
        reply.status(404);
        return { error: 'MATTER_NOT_FOUND', message: 'Matter não localizado para o tenant autenticado.' };
      }
      const result = await factsEvidenceService.listFacts({
        tenantId: req.principal.tenantId,
        userId: req.principal.userId,
        matterId,
      });
      return { items: result.items, coverage: result.coverage, total: result.items.length };
    },
  );

  app.post(
    '/api/v2/matters/:matterId/facts',
    { preHandler: authAdapter.createPreHandler(['matter:write']) },
    async (req, reply) => {
      if (!matterRepository || !factsEvidenceService) {
        reply.status(503);
        return { error: 'PERSISTENCE_UNAVAILABLE', message: 'Persistência de fatos não está disponível.' };
      }
      const { matterId } = req.params as { matterId: string };
      const body = (req.body ?? {}) as {
        statement?: string;
        category?: 'FACTUAL' | 'PROCEDURAL' | 'TEMPORAL' | 'DAMAGE' | 'OTHER';
        status?: 'ASSERTED' | 'CONFIRMED' | 'DISPUTED' | 'REJECTED';
      };
      if (!body.statement?.trim()) {
        reply.status(400);
        return { error: 'INVALID_REQUEST', message: 'statement é obrigatório para registrar um fato.' };
      }
      try {
        const fact = await factsEvidenceService.createFact(
          { tenantId: req.principal.tenantId, userId: req.principal.userId, matterId },
          { statement: body.statement, category: body.category, status: body.status },
        );
        await recordAudit({
          sessionId: `fact_${fact.id}`,
          tenantId: req.principal.tenantId,
          userId: req.principal.userId,
          toolName: 'facts.created',
          durationMs: 0,
          status: 'SUCCESS',
          payload: { factId: fact.id, matterId, category: fact.category, status: fact.status },
        });
        return fact;
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Não foi possível registrar o fato.';
        reply.status(message.startsWith('MATTER_NOT_FOUND') ? 404 : 400);
        return { error: message.startsWith('MATTER_NOT_FOUND') ? 'MATTER_NOT_FOUND' : 'INVALID_REQUEST', message };
      }
    },
  );

  app.get(
    '/api/v2/matters/:matterId/evidence',
    { preHandler: authAdapter.createPreHandler(['matter:read']) },
    async (req, reply) => {
      if (!matterRepository || !factsEvidenceService) {
        reply.status(503);
        return { error: 'PERSISTENCE_UNAVAILABLE', message: 'Persistência de provas não está disponível.' };
      }
      const { matterId } = req.params as { matterId: string };
      if (!(await matterRepository.getMatter(req.principal.tenantId, matterId))) {
        reply.status(404);
        return { error: 'MATTER_NOT_FOUND', message: 'Matter não localizado para o tenant autenticado.' };
      }
      const items = await factsEvidenceService.listEvidence(
        { tenantId: req.principal.tenantId, userId: req.principal.userId, matterId },
      );
      return { items, total: items.length };
    },
  );

  app.post(
    '/api/v2/matters/:matterId/evidence',
    { preHandler: authAdapter.createPreHandler(['matter:write']) },
    async (req, reply) => {
      if (!matterRepository || !factsEvidenceService) {
        reply.status(503);
        return { error: 'PERSISTENCE_UNAVAILABLE', message: 'Persistência de provas não está disponível.' };
      }
      const { matterId } = req.params as { matterId: string };
      const body = (req.body ?? {}) as {
        title?: string;
        description?: string;
        evidenceType?: 'DOCUMENT' | 'TESTIMONY' | 'RECORD' | 'EXPERT_REPORT' | 'OTHER';
        status?: 'AVAILABLE' | 'MISSING' | 'CONTESTED';
      };
      if (!body.title?.trim()) {
        reply.status(400);
        return { error: 'INVALID_REQUEST', message: 'title é obrigatório para registrar uma prova.' };
      }
      try {
        const evidence = await factsEvidenceService.createEvidence(
          { tenantId: req.principal.tenantId, userId: req.principal.userId, matterId },
          {
            title: body.title,
            description: body.description,
            evidenceType: body.evidenceType,
            status: body.status,
          },
        );
        await recordAudit({
          sessionId: `evidence_${evidence.id}`,
          tenantId: req.principal.tenantId,
          userId: req.principal.userId,
          toolName: 'evidence.created',
          durationMs: 0,
          status: 'SUCCESS',
          payload: { evidenceItemId: evidence.id, matterId, evidenceType: evidence.evidenceType, status: evidence.status },
        });
        return evidence;
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Não foi possível registrar a prova.';
        reply.status(message.startsWith('MATTER_NOT_FOUND') ? 404 : 400);
        return { error: message.startsWith('MATTER_NOT_FOUND') ? 'MATTER_NOT_FOUND' : 'INVALID_REQUEST', message };
      }
    },
  );

  app.post(
    '/api/v2/matters/:matterId/facts/:factId/support',
    { preHandler: authAdapter.createPreHandler(['matter:write']) },
    async (req, reply) => {
      if (!matterRepository || !factsEvidenceService) {
        reply.status(503);
        return { error: 'PERSISTENCE_UNAVAILABLE', message: 'Persistência de suporte não está disponível.' };
      }
      const { matterId, factId } = req.params as { matterId: string; factId: string };
      const body = (req.body ?? {}) as {
        anchorId?: string;
        evidenceItemId?: string;
        relation?: 'SUPPORTS' | 'CONTRADICTS' | 'CONTEXT';
        note?: string;
      };
      if (!body.anchorId && !body.evidenceItemId) {
        reply.status(400);
        return { error: 'INVALID_REQUEST', message: 'anchorId ou evidenceItemId é obrigatório para mapear suporte.' };
      }
      try {
        const relation = body.relation ?? 'SUPPORTS';
        const context = { tenantId: req.principal.tenantId, userId: req.principal.userId, matterId };
        const factSourceLink = body.anchorId
          ? await factsEvidenceService.linkFactToAnchor(context, {
              factId,
              documentAnchorId: body.anchorId,
              relation,
              note: body.note,
            })
          : undefined;
        const evidenceLink = body.evidenceItemId
          ? await factsEvidenceService.linkEvidenceToFact(context, {
              factId,
              evidenceItemId: body.evidenceItemId,
              relation,
              note: body.note,
            })
          : undefined;
        await recordAudit({
          sessionId: `fact_${factId}`,
          tenantId: req.principal.tenantId,
          userId: req.principal.userId,
          toolName: 'facts.support.mapped',
          durationMs: 0,
          status: 'SUCCESS',
          payload: { matterId, factId, anchorId: body.anchorId, evidenceItemId: body.evidenceItemId, relation },
        });
        return { factSourceLink, evidenceLink };
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Não foi possível mapear o suporte.';
        const notFound = /^(MATTER|FACT|EVIDENCE|ANCHOR)_NOT_FOUND/.test(message);
        reply.status(notFound ? 404 : 400);
        return { error: notFound ? message.split(':')[0] : 'INVALID_REQUEST', message };
      }
    },
  );

  app.get(
    '/api/v2/matters/:matterId/evidence/coverage',
    { preHandler: authAdapter.createPreHandler(['matter:read']) },
    async (req, reply) => {
      if (!matterRepository || !factsEvidenceService) {
        reply.status(503);
        return { error: 'PERSISTENCE_UNAVAILABLE', message: 'Persistência de cobertura não está disponível.' };
      }
      const { matterId } = req.params as { matterId: string };
      if (!(await matterRepository.getMatter(req.principal.tenantId, matterId))) {
        reply.status(404);
        return { error: 'MATTER_NOT_FOUND', message: 'Matter não localizado para o tenant autenticado.' };
      }
      const coverage = await factsEvidenceService.getCoverage(
        { tenantId: req.principal.tenantId, userId: req.principal.userId, matterId },
      );
      await recordAudit({
        sessionId: `matter_${matterId}`,
        tenantId: req.principal.tenantId,
        userId: req.principal.userId,
        toolName: 'evidence.coverage.read',
        durationMs: 0,
        status: 'SUCCESS',
        payload: { matterId, factCount: coverage.length },
      });
      return { items: coverage, total: coverage.length };
    },
  );

  app.get(
    '/api/v2/matters/:matterId/timeline',
    { preHandler: authAdapter.createPreHandler(['matter:read']) },
    async (req, reply) => {
      if (!matterRepository || !factsEvidenceService) {
        reply.status(503);
        return { error: 'PERSISTENCE_UNAVAILABLE', message: 'Persistência da linha do tempo não está disponível.' };
      }
      const { matterId } = req.params as { matterId: string };
      if (!(await matterRepository.getMatter(req.principal.tenantId, matterId))) {
        reply.status(404);
        return { error: 'MATTER_NOT_FOUND', message: 'Matter não localizado para o tenant autenticado.' };
      }
      const items = await factsEvidenceService.listTimeline(
        { tenantId: req.principal.tenantId, userId: req.principal.userId, matterId },
      );
      return { items, total: items.length };
    },
  );

  app.post(
    '/api/v2/matters/:matterId/timeline',
    { preHandler: authAdapter.createPreHandler(['matter:write']) },
    async (req, reply) => {
      if (!matterRepository || !factsEvidenceService) {
        reply.status(503);
        return { error: 'PERSISTENCE_UNAVAILABLE', message: 'Persistência da linha do tempo não está disponível.' };
      }
      const { matterId } = req.params as { matterId: string };
      const body = (req.body ?? {}) as {
        title?: string;
        eventDate?: string;
        description?: string;
        sourceAnchorId?: string;
      };
      if (!body.title?.trim() || !body.eventDate?.trim()) {
        reply.status(400);
        return { error: 'INVALID_REQUEST', message: 'title e eventDate são obrigatórios para registrar um evento.' };
      }
      try {
        const event = await factsEvidenceService.createTimeline(
          { tenantId: req.principal.tenantId, userId: req.principal.userId, matterId },
          {
            title: body.title,
            eventDate: body.eventDate,
            description: body.description,
            sourceAnchorId: body.sourceAnchorId,
          },
        );
        await recordAudit({
          sessionId: `timeline_${event.id}`,
          tenantId: req.principal.tenantId,
          userId: req.principal.userId,
          toolName: 'timeline.created',
          durationMs: 0,
          status: 'SUCCESS',
          payload: { timelineEventId: event.id, matterId, eventDate: event.eventDate },
        });
        return event;
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Não foi possível registrar o evento.';
        const notFound = /^(MATTER|ANCHOR)_NOT_FOUND/.test(message);
        reply.status(notFound ? 404 : 400);
        return { error: notFound ? message.split(':')[0] : 'INVALID_REQUEST', message };
      }
    },
  );

  // 5. Research memo do matter: contexto forense, pesquisa e revisão humana
  app.get(
    '/api/v2/matters/:matterId/research-memos',
    { preHandler: authAdapter.createPreHandler(['matter:read']) },
    async (req, reply) => {
      if (!matterRepository || !researchMemoRepository) {
        reply.status(503);
        return { error: 'PERSISTENCE_UNAVAILABLE', message: 'Persistência de memorandos não está disponível.' };
      }
      const { matterId } = req.params as { matterId: string };
      if (!(await matterRepository.getMatter(req.principal.tenantId, matterId))) {
        reply.status(404);
        return { error: 'MATTER_NOT_FOUND', message: 'Matter não localizado para o tenant autenticado.' };
      }
      const items = await researchMemoRepository.listMemos(req.principal.tenantId, matterId);
      return { items, total: items.length };
    },
  );

  app.post(
    '/api/v2/matters/:matterId/research-memos',
    { preHandler: authAdapter.createPreHandler(['matter:write', 'research:read']) },
    async (req, reply) => {
      if (req.principal.authMethod === 'oauth_access_token') return reply.status(403).send({ error: 'OAUTH_MCP_ONLY' });
      if (!matterRepository || !legalIssueRepository || !researchMemoRepository || !factsEvidenceService) {
        reply.status(503);
        return { error: 'PERSISTENCE_UNAVAILABLE', message: 'A infraestrutura do research memo não está disponível.' };
      }

      const { matterId } = req.params as { matterId: string };
      const body = (req.body ?? {}) as {
        query?: unknown;
        court?: unknown;
        limit?: unknown;
        issueIds?: unknown;
      };
      const query = typeof body.query === 'string' ? body.query.trim() : '';
      const requestedCourt = typeof body.court === 'string' && body.court.trim() ? body.court.trim() : undefined;
      const court = getSearchableCourt(requestedCourt);
      const limit = body.limit === undefined ? 10 : body.limit;
      if (
        query.length < 3 ||
        typeof limit !== 'number' ||
        !Number.isInteger(limit) ||
        limit < 1 ||
        limit > 20
      ) {
        reply.status(400);
        return { error: 'INVALID_REQUEST', message: 'query deve conter pelo menos 3 caracteres e limit deve ser um inteiro entre 1 e 20.' };
      }
      if (!court) return unsupportedCourtResponse(reply, requestedCourt);

      const idempotencyKey = readIdempotencyKey(req.headers);
      if (!idempotencyKey) return missingIdempotencyResponse(reply);

      const issueIdsProvided = body.issueIds !== undefined;
      if (issueIdsProvided && (!Array.isArray(body.issueIds) || !body.issueIds.every((item) => typeof item === 'string'))) {
        reply.status(400);
        return { error: 'INVALID_REQUEST', message: 'issueIds deve ser uma lista de identificadores.' };
      }

      if (!(await matterRepository.getMatter(req.principal.tenantId, matterId))) {
        reply.status(404);
        return { error: 'MATTER_NOT_FOUND', message: 'Matter não localizado para o tenant autenticado.' };
      }

      const requestedIssueIds = issueIdsProvided
        ? [...new Set((body.issueIds as string[]).map((item) => item.trim()).filter(Boolean))]
        : undefined;
      const allIssues = await legalIssueRepository.listIssues(req.principal.tenantId, matterId);
      const selectedIssues = requestedIssueIds === undefined
        ? allIssues
        : allIssues.filter((issue) => requestedIssueIds.includes(issue.id));
      if (requestedIssueIds && selectedIssues.length !== requestedIssueIds.length) {
        reply.status(404);
        return { error: 'LEGAL_ISSUE_NOT_FOUND', message: 'Uma ou mais questões jurídicas não pertencem ao matter autenticado.' };
      }

      const sessionId = `memo_${idempotencyKey}`;
      const startedAt = Date.now();
      const requestAbort = createRequestAbortSignal(req.raw);
      try {
        if (!legalResearchMemoExecutionService) throw new Error('WORKFLOW_UNAVAILABLE');
        const workflow = await legalResearchMemoExecutionService.execute({ matterId, query, court: 'STJ', limit,
          issueIds: selectedIssues.map((issue) => issue.id), idempotencyKey }, {
          tenantId: req.principal.tenantId, userId: req.principal.userId, sessionId,
          abortSignal: requestAbort.signal, source: 'REST',
          scopes: req.principal.scopes, authMethod: req.principal.authMethod,
        });
        setBillingHeaders(reply, { billingMode: 'FREE', chargedCents: 0,
          remainingBalanceCents: await ledgerService.getAvailableBalanceCents(req.principal.tenantId),
          isReplay: workflow.idempotentReplay });

        const factsResult = await factsEvidenceService.listFacts({
          tenantId: req.principal.tenantId,
          userId: req.principal.userId,
          matterId,
        });
        const evidence = await factsEvidenceService.listEvidence({
          tenantId: req.principal.tenantId,
          userId: req.principal.userId,
          matterId,
        });
        if (!workflow.idempotentReplay) {
          await recordAudit({
            sessionId,
            tenantId: req.principal.tenantId,
            userId: req.principal.userId,
            toolName: 'research.memo.generated',
            durationMs: Date.now() - startedAt,
            status: 'SUCCESS',
            payload: {
              memoId: workflow.record.id,
              matterId,
              query,
              issueCount: selectedIssues.length,
              authorityCount: workflow.record.memo.applicableAuthorities.length,
              documentCount: (await matterRepository.listDocuments(req.principal.tenantId, matterId)).length,
              factCount: factsResult.items.length,
              evidenceCount: evidence.length,
            },
          });
        }
        return {
          workflowId: workflow.workflowId,
          workflowVersion: workflow.workflowVersion,
          executionId: workflow.executionId,
          executionSource: workflow.source,
          memo: workflow.record.memo,
          record: workflow.record,
          issues: selectedIssues,
          context: {
            documentCount: (await matterRepository.listDocuments(req.principal.tenantId, matterId)).length,
            factCount: factsResult.items.length,
            evidenceCount: evidence.length,
            coverage: factsResult.coverage,
          },
          research: workflow.research,
          billed: false,
          idempotentReplay: workflow.idempotentReplay,
        };
      } catch (error) {
        const details = error as { code?: unknown; details?: unknown; message?: unknown };
        const code = typeof details.code === 'string' ? details.code : '';
        const message = typeof details.message === 'string' ? details.message : 'Não foi possível gerar o research memo.';
        const sourceFailure = code.startsWith('SOURCE_PROVIDER_') || code === 'JURISPRUDENCE_DATA_PLANE_UNAVAILABLE';
        const idempotencyConflict = code === 'IDEMPOTENCY_CONFLICT' || message.startsWith('IDEMPOTENCY_CONFLICT');
        await recordAudit({
          sessionId,
          tenantId: req.principal.tenantId,
          userId: req.principal.userId,
          toolName: 'research.memo.generated',
          durationMs: Date.now() - startedAt,
          status: 'FAILED',
          payload: { matterId, query, issueCount: selectedIssues.length, error: message },
        });
        reply.status(sourceFailure ? 503 : idempotencyConflict ? 409 : 400);
        return {
          error: sourceFailure ? 'SOURCE_PROVIDER_UNAVAILABLE' : idempotencyConflict ? 'IDEMPOTENCY_CONFLICT' : 'WORKFLOW_EXECUTION_FAILED',
          message,
          details: details.details,
        };
      } finally {
        requestAbort.dispose();
      }
    },
  );

  app.post(
    '/api/v2/matters/:matterId/research-memos/:memoId/review',
    { preHandler: authAdapter.createPreHandler(['matter:write']) },
    async (req, reply) => {
      if (!researchMemoRepository) {
        reply.status(503);
        return { error: 'PERSISTENCE_UNAVAILABLE', message: 'Persistência de revisão de memorandos não está disponível.' };
      }
      const { matterId, memoId } = req.params as { matterId: string; memoId: string };
      const body = (req.body ?? {}) as { decision?: unknown; reason?: unknown };
      if (body.decision !== 'APPROVED' && body.decision !== 'REJECTED') {
        reply.status(400);
        return { error: 'INVALID_REQUEST', message: 'decision deve ser APPROVED ou REJECTED.' };
      }
      try {
        const record = await researchMemoRepository.reviewMemo({
          tenantId: req.principal.tenantId,
          matterId,
          memoId,
          decision: body.decision,
          reviewedBy: req.principal.userId,
          reason: typeof body.reason === 'string' ? body.reason : undefined,
        });
        await recordAudit({
          sessionId: `memo_${memoId}`,
          tenantId: req.principal.tenantId,
          userId: req.principal.userId,
          toolName: 'research.memo.reviewed',
          durationMs: 0,
          status: 'SUCCESS',
          payload: { memoId, matterId, decision: record.status },
        });
        return { memo: record.memo, record };
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Não foi possível registrar a revisão humana.';
        reply.status(message.includes('NOT_FOUND') ? 404 : 409);
        return { error: message.includes('NOT_FOUND') ? 'RESEARCH_MEMO_NOT_FOUND' : 'RESEARCH_MEMO_REVIEW_FAILED', message };
      }
    },
  );

  // 5. REST v2: Draft Studio, revisão e aprovação humana
  app.get(
    '/api/v2/matters/:matterId/drafts',
    { preHandler: authAdapter.createPreHandler(['matter:read']) },
    async (req, reply) => {
      if (!draftRepository || !matterRepository) {
        reply.status(503);
        return { error: 'PERSISTENCE_UNAVAILABLE', message: 'Persistência de rascunhos não está disponível.' };
      }
      const { matterId } = req.params as { matterId: string };
      if (!(await matterRepository.getMatter(req.principal.tenantId, matterId))) {
        reply.status(404);
        return { error: 'MATTER_NOT_FOUND', message: 'Matter não localizado para o tenant autenticado.' };
      }
      const archived = (req.query as { archived?: string } | undefined)?.archived === 'true';
      const items = await draftRepository.listDrafts(req.principal.tenantId, matterId, { archived });
      return { items, total: items.length, ...(draftSaveRecovery ? { saveRecovery: true } : {}) };
    },
  );

  app.post(
    '/api/v2/matters/:matterId/drafts',
    { preHandler: authAdapter.createPreHandler(['draft:write']) },
    async (req, reply) => {
      if (!draftingService) {
        reply.status(503);
        return { error: 'PERSISTENCE_UNAVAILABLE', message: 'Persistência de rascunhos não está disponível.' };
      }
      const { matterId } = req.params as { matterId: string };
      const parsed = draftSaveInput.safeParse(req.body ?? {});
      if (!parsed.success) {
        reply.status(400);
        return { error: 'INVALID_REQUEST', message: 'Título, seções e vínculos do rascunho são inválidos.', details: parsed.error.flatten() };
      }
      const { commandId, ...content } = parsed.data;
      if (commandId && !draftSaveRecovery) return draftSaveUnavailable(reply);
      const context = { tenantId: req.principal.tenantId, userId: req.principal.userId, matterId };
      let committed = false;
      try {
        const { result, replayed } = commandId
          ? await draftingService.saveCommand(context, commandId, content)
          : { result: await draftingService.createDraft(context, content), replayed: false };
        committed = true;
        if (replayed) return reply.header('X-Idempotent-Replay', 'true').send(result);
        await recordAudit({
          sessionId: `draft_${result.draft.id}`,
          tenantId: req.principal.tenantId,
          userId: req.principal.userId,
          toolName: 'drafting.create_draft',
          durationMs: 0,
          status: 'SUCCESS',
          payload: { draftId: result.draft.id, draftVersionId: result.version.id, sectionCount: result.sections.length },
        });
        await emitWebhook({
          tenantId: req.principal.tenantId,
          type: 'draft.created',
          payload: { matterId, draftId: result.draft.id, draftVersionId: result.version.id },
        });
        return result;
      } catch (error) {
        if (commandId) return draftSaveCommandFailure(reply, error, committed);
        const message = error instanceof Error ? error.message : 'Não foi possível criar o rascunho.';
        reply.status(message.startsWith('MATTER_NOT_FOUND') ? 404 : 400);
        return { error: message.startsWith('MATTER_NOT_FOUND') ? 'MATTER_NOT_FOUND' : 'INVALID_REQUEST', message };
      }
    },
  );

  function draftSaveUnavailable(reply: FastifyReply) {
    return reply.code(503).send({ error: 'DRAFT_SAVE_RECOVERY_DISABLED', message: 'A recuperação de salvamento está indisponível.' });
  }

  function draftSaveCommandFailure(reply: FastifyReply, error: unknown, committed = false) {
    const message = error instanceof Error ? error.message : '';
    if (!committed) {
      const code = message.split(':')[0];
      if (['DRAFT_SAVE_COMMAND_CONFLICT', 'DRAFT_VERSION_CONFLICT', 'DRAFT_ARCHIVED', 'MATTER_NOT_ACTIVE', 'LIFECYCLE_CONFLICT'].includes(code))
        return reply.code(409).send({ error: code, message: code === 'DRAFT_SAVE_COMMAND_CONFLICT'
          ? 'Este comando já foi usado com outro alvo ou conteúdo.' : message });
      if (['MATTER_NOT_FOUND', 'DRAFT_NOT_FOUND'].includes(code))
        return reply.code(404).send({ error: code, message });
      if (['DRAFT_SAVE_VERSION_REQUIRED', 'DRAFT_PARENT_INVALID', 'DRAFT_THESIS_NOT_FOUND', 'DRAFT_SECTION_NOT_FOUND'].includes(code))
        return reply.code(400).send({ error: code, message });
    }
    return reply.code(503).send({ error: 'DRAFT_SAVE_UNCONFIRMED', message: 'Não foi possível confirmar o salvamento. Consulte o resultado antes de tentar novamente.' });
  }

  app.get(
    '/api/v2/matters/:matterId/draft-save-commands/:commandId',
    { preHandler: authAdapter.createPreHandler(['draft:write']) },
    async (req, reply) => {
      if (!draftingService || !draftSaveRecovery) return draftSaveUnavailable(reply);
      reply.header('Cache-Control', 'no-store');
      const params = z.object({ matterId: z.guid(), commandId: z.uuid() }).safeParse(req.params);
      if (!params.success) return reply.code(400).send({ error: 'INVALID_REQUEST', message: 'Comando inválido.' });
      const { matterId, commandId } = params.data;
      try {
        const result = await draftingService.recoverSave(
          { tenantId: req.principal.tenantId, userId: req.principal.userId, matterId }, commandId,
        );
        if (!result) return reply.code(404).send({ error: 'DRAFT_SAVE_COMMAND_NOT_FOUND', message: 'Comando de salvamento não localizado.' });
        return result;
      } catch (error) {
        return draftSaveCommandFailure(reply, error);
      }
    },
  );

  app.get(
    '/api/v2/matters/:matterId/drafts/:draftId',
    { preHandler: authAdapter.createPreHandler(['matter:read']) },
    async (req, reply) => {
      if (!draftingService) {
        reply.status(503);
        return { error: 'PERSISTENCE_UNAVAILABLE', message: 'Persistência de rascunhos não está disponível.' };
      }
      const { matterId, draftId } = req.params as { matterId: string; draftId: string };
      try {
        return await draftingService.getDraft(
          { tenantId: req.principal.tenantId, userId: req.principal.userId, matterId },
          draftId,
          req.principal.authMethod === 'session' ? 'web_history' : 'work',
        );
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Não foi possível consultar o rascunho.';
        reply.status(message.startsWith('DRAFT_NOT_FOUND') ? 404 : 400);
        return { error: message.startsWith('DRAFT_NOT_FOUND') ? 'DRAFT_NOT_FOUND' : 'INVALID_REQUEST', message };
      }
    },
  );

  // Arquivar e restaurar rascunho (U4): nada é apagado; só o status muda, e cada ação deixa registro de auditoria.
  for (const action of ['archive', 'restore'] as const) {
    app.post(
      `/api/v2/matters/:matterId/drafts/:draftId/${action}`,
      { preHandler: authAdapter.createPreHandler(['draft:write']) },
      async (req, reply) => {
        if (!draftingService) {
          return reply.code(503).send({ error: 'PERSISTENCE_UNAVAILABLE', message: 'Persistência de rascunhos não está disponível.' });
        }
        const params = z.object({ matterId: z.guid(), draftId: z.guid() }).safeParse(req.params);
        if (!params.success) return reply.code(400).send({ error: 'INVALID_REQUEST', message: 'Rascunho inválido.' });
        const { matterId, draftId } = params.data;
        try {
          const draft = await draftingService.setArchived(
            { tenantId: req.principal.tenantId, userId: req.principal.userId, matterId },
            draftId,
            action === 'archive',
          );
          await recordAudit({
            sessionId: `draft_${draftId}`,
            tenantId: req.principal.tenantId,
            userId: req.principal.userId,
            toolName: action === 'archive' ? 'drafting.archive_draft' : 'drafting.restore_draft',
            durationMs: 0,
            status: 'SUCCESS',
            payload: { draftId, matterId, status: draft.status },
          });
          return { draft };
        } catch (error) {
          const message = error instanceof Error ? error.message : 'Não foi possível atualizar o rascunho.';
          const code = message.split(':')[0];
          if (['DRAFT_NOT_FOUND', 'MATTER_NOT_FOUND'].includes(code)) return reply.code(404).send({ error: code, message });
          if (['DRAFT_APPROVAL_PENDING', 'MATTER_NOT_ACTIVE', 'LIFECYCLE_CONFLICT'].includes(code)) {
            return reply.code(409).send({ error: code, message });
          }
          return reply.code(400).send({ error: 'INVALID_REQUEST', message });
        }
      },
    );
  }

  app.get(
    '/api/v2/matters/:matterId/drafts/:draftId/versions/:versionId',
    { preHandler: authAdapter.createPreHandler(['matter:read']) },
    async (req, reply) => {
      reply.header('Cache-Control', 'no-store');
      if (!draftRepository || !database)
        return reply.code(503).send({ error: 'PERSISTENCE_UNAVAILABLE', message: 'Histórico de versões indisponível.' });
      const params = z.object({ matterId: z.guid(), draftId: z.guid(), versionId: z.guid() }).safeParse(req.params);
      if (!params.success) return reply.code(400).send({ error: 'INVALID_REQUEST', message: 'Versão inválida.' });
      const { matterId, draftId, versionId } = params.data;
      const { tenantId, userId, authMethod } = req.principal;
      const version = await draftRepository.getVersion(tenantId, matterId, draftId, versionId);
      const notFound = () => reply.code(404).send({ error: 'DRAFT_VERSION_NOT_FOUND', message: 'Versão não localizada neste caso.' });
      if (!version) return notFound();
      // O histórico também inclui textos recebidos e ainda não adotados. Vale a mesma permissão do recibo.
      if (version.version.source === 'SYSTEM') {
        if (authMethod !== 'session') return notFound();
        const receipts = await new DraftAiReceiptRepository(database).listForOwner({ tenantId, userId }, matterId, draftId);
        if (!receipts.some((receipt) => receipt.versionId === versionId)) return notFound();
      }
      return version;
    },
  );

  app.post(
    '/api/v2/matters/:matterId/drafts/:draftId/versions',
    { preHandler: authAdapter.createPreHandler(['draft:write']) },
    async (req, reply) => {
      if (!draftingService) {
        reply.status(503);
        return { error: 'PERSISTENCE_UNAVAILABLE', message: 'Persistência de rascunhos não está disponível.' };
      }
      const { matterId, draftId } = req.params as { matterId: string; draftId: string };
      const parsed = draftSaveInput.extend({ expectedCurrentVersionId: z.string().guid().optional() }).safeParse(req.body ?? {});
      if (!parsed.success) {
        reply.status(400);
        return { error: 'INVALID_REQUEST', message: 'Conteúdo da nova versão é inválido.', details: parsed.error.flatten() };
      }
      const { commandId, ...content } = parsed.data;
      if (commandId && !draftSaveRecovery) return draftSaveUnavailable(reply);
      const context = { tenantId: req.principal.tenantId, userId: req.principal.userId, matterId };
      let committed = false;
      try {
        const { result, replayed } = commandId
          ? await draftingService.saveCommand(context, commandId, content, draftId)
          : { result: await draftingService.updateDraft(context, draftId, content), replayed: false };
        committed = true;
        if (replayed) return reply.header('X-Idempotent-Replay', 'true').send(result);
        await recordAudit({
          sessionId: `draft_${draftId}`,
          tenantId: req.principal.tenantId,
          userId: req.principal.userId,
          toolName: 'drafting.update_draft',
          durationMs: 0,
          status: 'SUCCESS',
          payload: { draftId, draftVersionId: result.version.id, versionNumber: result.version.versionNumber },
        });
        await emitWebhook({
          tenantId: req.principal.tenantId,
          type: 'draft.versioned',
          payload: { matterId, draftId, draftVersionId: result.version.id, versionNumber: result.version.versionNumber },
        });
        return result;
      } catch (error) {
        if (commandId) return draftSaveCommandFailure(reply, error, committed);
        const message = error instanceof Error ? error.message : 'Não foi possível criar a versão.';
        if (message.startsWith('DRAFT_VERSION_CONFLICT')) return reply.code(409).send({ error: 'DRAFT_VERSION_CONFLICT', message });
        if (message.startsWith('DRAFT_ARCHIVED')) return reply.code(409).send({ error: 'DRAFT_ARCHIVED', message });
        reply.status(message.startsWith('DRAFT_NOT_FOUND') ? 404 : 400);
        return { error: message.startsWith('DRAFT_NOT_FOUND') ? 'DRAFT_NOT_FOUND' : 'INVALID_REQUEST', message };
      }
    },
  );

  app.post(
    '/api/v2/matters/:matterId/drafts/:draftId/review',
    { preHandler: authAdapter.createPreHandler(['matter:read', 'draft:write']) },
    async (req, reply) => {
      if (!draftReviewService) {
        reply.status(503);
        return { error: 'PERSISTENCE_UNAVAILABLE', message: 'Serviço de revisão não está disponível.' };
      }
      const { matterId, draftId } = req.params as { matterId: string; draftId: string };
      const parsed = z.object({ type: z.enum(['citations', 'fact_support', 'adversarial', 'all']).optional(), versionId: z.string().guid().optional() }).strict().safeParse(req.body ?? {});
      if (!parsed.success) return reply.status(400).send({ error: 'INVALID_REQUEST', message: 'Informe o tipo de conferência e uma versão válida.' });
      const body = parsed.data;
      const context = { tenantId: req.principal.tenantId, userId: req.principal.userId, matterId };
      try {
        const result = body.type === 'citations'
          ? await draftReviewService.verifyCitations(context, draftId, body.versionId)
          : body.type === 'fact_support'
            ? await draftReviewService.checkFactSupport(context, draftId, body.versionId)
            : body.type === 'adversarial'
              ? await draftReviewService.adversarialReview(context, draftId, body.versionId)
              : body.type === 'all' || body.type === undefined
                ? await draftReviewService.runAll(context, draftId, body.versionId)
                : undefined;
        if (!result) {
          reply.status(400);
          return { error: 'INVALID_REQUEST', message: 'type deve ser citations, fact_support, adversarial ou all.' };
        }
        await recordAudit({
          sessionId: `draft_${draftId}`,
          tenantId: req.principal.tenantId,
          userId: req.principal.userId,
          toolName: `review.${body.type ?? 'all'}`,
          durationMs: 0,
          status: result.run.state === 'COMPLETE' ? 'SUCCESS' : 'FAILED',
          payload: { draftId, draftVersionId: result.draftVersionId, reviewRunId: result.run.id, state: result.run.state, status: result.status, findingCount: result.findings.length },
        });
        if (result.run.state === 'COMPLETE') await emitWebhook({
          tenantId: req.principal.tenantId,
          type: 'draft.review.completed',
          payload: { matterId, draftId, draftVersionId: result.draftVersionId, reviewRunId: result.run.id, status: result.status, findingCount: result.findings.length },
        });
        return result;
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Não foi possível revisar o rascunho.';
        reply.status(message.includes('NOT_FOUND') ? 404 : 400);
        return { error: message.includes('NOT_FOUND') ? 'DRAFT_NOT_FOUND' : 'INVALID_REQUEST', message };
      }
    },
  );

  app.get('/api/v2/matters/:matterId/drafts/:draftId/review-runs', { preHandler: authAdapter.createPreHandler(['matter:read']) }, async (req, reply) => {
    if (!draftRepository || !draftReviewRuns) return reply.status(503).send({ error: 'PERSISTENCE_UNAVAILABLE' });
    const { matterId, draftId } = req.params as { matterId: string; draftId: string };
    const query = z.object({ versionId: z.string().guid().optional() }).strict().safeParse(req.query);
    if (!query.success) return reply.status(400).send({ error: 'INVALID_REQUEST', message: 'Informe uma versão válida.' });
    const { versionId } = query.data;
    const version = versionId ? await draftRepository.getVersion(req.principal.tenantId, matterId, draftId, versionId) : await draftRepository.getCurrentVersion(req.principal.tenantId, matterId, draftId);
    if (!version) return reply.status(404).send({ error: 'DRAFT_VERSION_NOT_FOUND', message: 'Versão não localizada neste caso.' });
    return { items: await draftReviewRuns.list({ tenantId: req.principal.tenantId, matterId, userId: req.principal.userId }, draftId, version.version.id) };
  });
  app.get('/api/v2/matters/:matterId/facts/:factId/support', { preHandler: authAdapter.createPreHandler(['matter:read']) }, async (req, reply) => {
    if (!factsEvidenceService) return reply.status(503).send({ error: 'PERSISTENCE_UNAVAILABLE' });
    const { matterId, factId } = req.params as { matterId: string; factId: string };
    try { return await factsEvidenceService.findSupport({ tenantId: req.principal.tenantId, userId: req.principal.userId, matterId }, { factId }); }
    catch (error) {
      if (error instanceof Error && error.message.startsWith('FACT_NOT_FOUND')) return reply.status(404).send({ error: 'FACT_NOT_FOUND', message: 'Fato não localizado neste caso.' });
      throw error;
    }
  });

  app.post(
    '/api/v2/matters/:matterId/drafts/:draftId/approval',
    { preHandler: authAdapter.createPreHandler(['draft:write']) },
    async (req, reply) => {
      if (!draftingService) {
        reply.status(503);
        return { error: 'PERSISTENCE_UNAVAILABLE', message: 'Persistência de aprovações não está disponível.' };
      }
      const { matterId, draftId } = req.params as { matterId: string; draftId: string };
      const body = (req.body ?? {}) as { versionId?: string };
      try {
        const result = await draftingService.requestApproval(
          { tenantId: req.principal.tenantId, userId: req.principal.userId, matterId },
          draftId,
          body.versionId,
        );
        await recordAudit({
          sessionId: `draft_${draftId}`,
          tenantId: req.principal.tenantId,
          userId: req.principal.userId,
          toolName: 'drafting.request_approval',
          durationMs: 0,
          status: 'SUCCESS',
          payload: { draftId, approvalRequestId: result.request.id, draftVersionId: result.request.draftVersionId },
        });
        await emitWebhook({
          tenantId: req.principal.tenantId,
          type: 'draft.approval.requested',
          payload: { matterId, draftId, approvalRequestId: result.request.id, draftVersionId: result.request.draftVersionId },
        });
        return result;
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Não foi possível solicitar aprovação.';
        reply.status(message.includes('NOT_FOUND') ? 404 : 409);
        return { error: message.includes('NOT_FOUND') ? 'DRAFT_NOT_FOUND' : 'APPROVAL_REQUEST_REJECTED', message };
      }
    },
  );

  app.post('/api/v2/matters/:matterId/drafts/:draftId/approval/:requestId/reissue',
    { preHandler: authAdapter.createPreHandler(['draft:write']) }, async (req, reply) => {
      if (req.principal.authMethod !== 'session') return reply.code(403).send({error:'SESSION_REQUIRED',message:'Entre no ForgeLex para recuperar a aprovação.'});
      if (!draftingService) return reply.code(503).send({error:'PERSISTENCE_UNAVAILABLE'});
      const {matterId,draftId,requestId} = req.params as {matterId:string;draftId:string;requestId:string};
      const {versionId} = (req.body ?? {}) as {versionId?:string};
      if (!versionId) return reply.code(400).send({error:'INVALID_REQUEST'});
      try {
        const result = await draftingService.reissueApproval({tenantId:req.principal.tenantId,userId:req.principal.userId,matterId},draftId,requestId,versionId);
        await recordAudit({sessionId:`draft_${draftId}`,tenantId:req.principal.tenantId,userId:req.principal.userId,toolName:'drafting.reissue_approval',durationMs:0,status:'SUCCESS',payload:{draftId,requestId,versionId}});
        return result;
      } catch (error) { return reply.code(409).send({error:'APPROVAL_RECOVERY_REJECTED',message:error instanceof Error?error.message:'A aprovação não pode ser recuperada.'}); }
    });

  app.get(
    '/api/v2/matters/:matterId/draft-approvals',
    { preHandler: authAdapter.createPreHandler(['matter:read']) },
    async (req, reply) => {
      if (!draftRepository) {
        reply.status(503);
        return { error: 'PERSISTENCE_UNAVAILABLE', message: 'Persistência de aprovações não está disponível.' };
      }
      const { matterId } = req.params as { matterId: string };
      const items = await draftRepository.listApprovalRequests(req.principal.tenantId, matterId);
      return { items, total: items.length };
    },
  );

  app.post(
    '/api/v2/draft-approvals/resolve',
    { preHandler: authAdapter.createPreHandler(['draft:write']) },
    async (req, reply) => {
      if (!draftingService) {
        reply.status(503);
        return { error: 'PERSISTENCE_UNAVAILABLE', message: 'Persistência de aprovações não está disponível.' };
      }
      const body = (req.body ?? {}) as { token?: string; decision?: 'APPROVED' | 'REJECTED'; reason?: string };
      if (!body.token?.trim() || !body.decision || !['APPROVED', 'REJECTED'].includes(body.decision)) {
        reply.status(400);
        return { error: 'INVALID_REQUEST', message: 'token e decision APPROVED/REJECTED são obrigatórios.' };
      }
      try {
        const result = await draftingService.resolveApproval(
          { tenantId: req.principal.tenantId, userId: req.principal.userId },
          body.token,
          body.decision,
          body.reason,
        );
        await recordAudit({
          sessionId: `draft_${result.request.draftId}`,
          tenantId: req.principal.tenantId,
          userId: req.principal.userId,
          toolName: 'drafting.resolve_approval',
          durationMs: 0,
          status: 'SUCCESS',
          payload: { draftId: result.request.draftId, approvalRequestId: result.request.id, decision: body.decision },
        });
        await emitWebhook({
          tenantId: req.principal.tenantId,
          type: 'draft.approval.resolved',
          payload: { matterId: result.request.matterId, draftId: result.request.draftId, approvalRequestId: result.request.id, decision: body.decision },
        });
        return { request: result.request, decision: result.decision };
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Não foi possível resolver a aprovação.';
        reply.status(message.includes('INVALID') || message.includes('EXPIRED') || message.includes('USED') ? 400 : 404);
        return { error: 'APPROVAL_RESOLUTION_FAILED', message };
      }
    },
  );

  // 6. REST v2: Busca de Jurisprudência Faturável e Idempotente
  app.get(
    '/api/v2/jurisprudencias',
    { preHandler: authAdapter.createPreHandler(['research:read']) },
    async (req, reply) => {
      const query = req.query as { q?: string; court?: string; limit?: string; judgmentYear?: string };
      const q = typeof query.q === 'string' ? query.q.trim() : '';
      const court = getSearchableCourt(query.court);
      const limit = query.limit ? Number(query.limit) : 10;
      const judgmentYear = query.judgmentYear === undefined ? undefined : /^\d{4}$/.test(query.judgmentYear) ? Number(query.judgmentYear) : NaN;
      const parsed = SearchCaseLawInputSchema.safeParse({ query: q, court: query.court, limit, judgmentYear });
      if (!parsed.success) {
        return reply.status(400).send({ error: 'INVALID_REQUEST', message: 'Informe q com ao menos 2 caracteres, limit entre 1 e 20 e ano do julgamento entre 1989 e o ano corrente.' });
      }
      if (!court) return unsupportedCourtResponse(reply, query.court);
      const idempotencyKey = readIdempotencyKey(req.headers);
      if (!idempotencyKey) return missingIdempotencyResponse(reply);
      const requestAbort = createRequestAbortSignal(req.raw);
      try {
        return await runBillableSearchCaseLaw({ principal: req.principal, reply, query: q, court, limit, judgmentYear, idempotencyKey, abortSignal: requestAbort.signal });
      } finally {
        requestAbort.dispose();
      }
    }
  );

  app.post(
    '/api/v2/research/search-case-law',
    { preHandler: authAdapter.createPreHandler(['research:read']) },
    async (req, reply) => {
      const body = (req.body ?? {}) as { query?: unknown; court?: unknown; limit?: unknown; judgmentYear?: unknown };
      const query = typeof body.query === 'string' ? body.query.trim() : '';
      const court = typeof body.court === 'string' ? body.court : undefined;
      const limit = body.limit === undefined ? 10 : body.limit;
      const parsed = SearchCaseLawInputSchema.safeParse({ query, court, limit, judgmentYear: body.judgmentYear });
      if (!parsed.success) {
        return reply.status(400).send({ error: 'INVALID_REQUEST', message: 'Informe query com ao menos 2 caracteres, limit entre 1 e 20 e ano do julgamento entre 1989 e o ano corrente.' });
      }

      const idempotencyKey = readIdempotencyKey(req.headers);
      if (!idempotencyKey) return missingIdempotencyResponse(reply);

      const requestAbort = createRequestAbortSignal(req.raw);
      try {
        return await runBillableSearchCaseLaw({
          principal: req.principal, reply, query, court, limit: parsed.data.limit, judgmentYear: parsed.data.judgmentYear, idempotencyKey, abortSignal: requestAbort.signal,
        });
      } finally {
        requestAbort.dispose();
      }
    },
  );

  app.post(
    '/api/v2/research/get-authority',
    { preHandler: authAdapter.createPreHandler(['research:read']) },
    async (req, reply) => {
      const body = (req.body ?? {}) as { court?: unknown; processNumber?: unknown; judgmentDate?: unknown };
      const court = typeof body.court === 'string' ? body.court : '';
      const processNumber = typeof body.processNumber === 'string' ? body.processNumber : '';
      const judgmentDate = typeof body.judgmentDate === 'string' ? body.judgmentDate : undefined;

      if (court.trim().length < 2 || processNumber.trim().length === 0) {
        reply.status(400);
        return {
          error: 'INVALID_REQUEST',
          message: 'court e processNumber são obrigatórios para obter a autoridade.',
        };
      }

      const searchableCourt = getSearchableCourt(court);
      if (!searchableCourt) return unsupportedCourtResponse(reply, court);
      if (!jurisprudenceSearchService) return persistentResearchDataPlaneUnavailable(reply);
      const idempotencyKey = readIdempotencyKey(req.headers);
      if (!idempotencyKey) return missingIdempotencyResponse(reply);
      const sessionId = `rest_${idempotencyKey}`;
      const startedAt = Date.now();

      const requestAbort = createRequestAbortSignal(req.raw);
      try {
        const execution = await ledgerService.executeOperation({
          tenantId: req.principal.tenantId,
          userId: req.principal.userId,
          idempotencyKey,
          billing: getForgeLexBillingPolicy('research.get_authority'),
          usage: {
            capability: 'research.get_authority',
            toolName: 'research.get_authority',
            provider: researchBillingProvider,
            requestId: idempotencyKey,
            sessionId,
            userId: req.principal.userId,
          },
          operation: async () => (await executeLegalGatewayTool('research.get_authority', {
            court: searchableCourt, processNumber, judgmentDate,
          }, { sessionId, tenantId: req.principal.tenantId, userId: req.principal.userId, abortSignal: requestAbort.signal })).data,
        });

        setBillingHeaders(reply, execution);
        if (!execution.isReplay) {
          await recordAudit({
            sessionId,
            tenantId: req.principal.tenantId,
            userId: req.principal.userId,
            toolName: 'research.get_authority',
            durationMs: Date.now() - startedAt,
            status: 'SUCCESS',
            payload: { court: searchableCourt, processNumber, judgmentDate, status: execution.data.status },
          });
        }
        if (!execution.isReplay && execution.data.status === 'VERIFIED_OFFICIAL') {
          await emitWebhook({
            tenantId: req.principal.tenantId,
            type: 'research.authority.verified',
            payload: { court, processNumber, judgmentDate, status: execution.data.status },
          });
        }
        return execution.data;
      } catch (error) {
        const details = error as { code?: unknown; details?: unknown; message?: unknown };
        const message = typeof details.message === 'string' ? details.message : 'Falha ao obter a autoridade.';
        await recordAudit({
          sessionId,
          tenantId: req.principal.tenantId,
          userId: req.principal.userId,
          toolName: 'research.get_authority',
          durationMs: Date.now() - startedAt,
          status: 'FAILED',
          payload: { court: searchableCourt, processNumber, judgmentDate, error: message },
        });
        const failure = classifyResearchError(error);
        const { status, ...body } = failure;
        return reply.status(status).send(body);
      } finally {
        requestAbort.dispose();
      }
    },
  );

  app.post(
    '/api/v2/research/verify-authority',
    { preHandler: authAdapter.createPreHandler(['research:read']) },
    async (req, reply) => {
      const body = req.body as { court?: string; processNumber?: string; judgmentDate?: string };
      const court = body.court ?? '';
      const processNumber = body.processNumber ?? '';

      if (court.trim().length < 2 || processNumber.trim().length === 0) {
        reply.status(400);
        return {
          error: 'INVALID_REQUEST',
          message: 'court e processNumber são obrigatórios para verificar a autoridade.',
        };
      }
      const searchableCourt = getSearchableCourt(court);
      if (!searchableCourt) return unsupportedCourtResponse(reply, court);
      if (!jurisprudenceSearchService) return persistentResearchDataPlaneUnavailable(reply);
      const idempotencyKey = readIdempotencyKey(req.headers);
      if (!idempotencyKey) return missingIdempotencyResponse(reply);
      const sessionId = `rest_${idempotencyKey}`;
      const startedAt = Date.now();

      const requestAbort = createRequestAbortSignal(req.raw);
      try {
        const execution = await ledgerService.executeOperation({
          tenantId: req.principal.tenantId,
          userId: req.principal.userId,
          idempotencyKey,
          billing: getForgeLexBillingPolicy('research.verify_authority'),
          usage: {
            capability: 'research.verify_authority',
            toolName: 'research.verify_authority',
          provider: researchBillingProvider,
            requestId: idempotencyKey,
            sessionId,
            userId: req.principal.userId,
          },
          operation: async () => (await executeLegalGatewayTool('research.verify_authority', {
            court: searchableCourt, processNumber, judgmentDate: body.judgmentDate,
          }, { sessionId, tenantId: req.principal.tenantId, userId: req.principal.userId, abortSignal: requestAbort.signal })).data,
        });

        setBillingHeaders(reply, execution);
        if (!execution.isReplay) {
          await recordAudit({
            sessionId,
            tenantId: req.principal.tenantId,
            userId: req.principal.userId,
            toolName: 'research.verify_authority',
            durationMs: Date.now() - startedAt,
            status: 'SUCCESS',
            payload: { court: searchableCourt, processNumber, judgmentDate: body.judgmentDate, status: execution.data.status },
          });
        }
        if (!execution.isReplay && execution.data.status === 'VERIFIED_OFFICIAL') {
          await emitWebhook({
            tenantId: req.principal.tenantId,
            type: 'research.authority.verified',
            payload: { court, processNumber, judgmentDate: body.judgmentDate, status: execution.data.status },
          });
        }
        return execution.data;
      } catch (err: any) {
        await recordAudit({
          sessionId,
          tenantId: req.principal.tenantId,
          userId: req.principal.userId,
          toolName: 'research.verify_authority',
          durationMs: Date.now() - startedAt,
          status: 'FAILED',
          payload: { court: searchableCourt, processNumber, judgmentDate: body.judgmentDate, error: err?.message },
        });
        const { status, ...failureBody } = classifyResearchError(err);
        return reply.status(status).send(failureBody);
      } finally {
        requestAbort.dispose();
      }
    }
  );

  // 6. Remote MCP Endpoint (POST /mcp)
  const mcpRateLimiter = createMcpRateLimiter(readMcpRateLimitPerMinute(environment.FORGELEX_MCP_RATE_LIMIT_PER_MINUTE));
  app.post(
    '/mcp',
    { preHandler: authAdapter.createPreHandler(['mcp']) },
    async (req, reply) => {
      const body = req.body as any;
      reply.header('Cache-Control','no-store');
      if (body?.jsonrpc === '2.0' && typeof body.method === 'string' && body.method.startsWith('notifications/') && body.id === undefined) return reply.code(202).send();
      if (body?.jsonrpc === '2.0' && body.method === 'tools/call') {
        const rate = mcpRateLimiter.consume(req.principal.tenantId, req.principal.userId);
        if (!rate.allowed) {
          reply.header('Retry-After', String(rate.retryAfterSeconds));
          return reply.code(429).send({
            jsonrpc: '2.0',
            id: typeof body.id === 'string' || typeof body.id === 'number' ? body.id : null,
            error: {
              code: -32000,
              message: 'Muitas chamadas em pouco tempo. Aguarde e tente novamente.',
              data: { code: 'MCP_RATE_LIMITED', retryable: true, retryAfterSeconds: rate.retryAfterSeconds },
            },
          });
        }
      }
      if (mcpOAuth.enabled && body?.jsonrpc === '2.0' && body.method === 'tools/call' && body.params?.name === 'forgelex.connection_status') {
        if ((typeof body.id !== 'string' && typeof body.id !== 'number') || (body.params.arguments && (typeof body.params.arguments !== 'object' || Array.isArray(body.params.arguments) || Object.keys(body.params.arguments).length))) return { jsonrpc: '2.0', id: body.id ?? null, error: { code: -32602, message: 'A verificação exige um identificador de requisição e não aceita argumentos.' } };
        const status = { authenticated: true, resource: mcpResourceUrl, authMethod: req.principal.authMethod, verifiedAt: new Date().toISOString(), billable: false };
        if (req.principal.oauthClientId) await recordAudit({
          sessionId: `mcp_oauth_${req.principal.oauthClientId}`, tenantId: req.principal.tenantId,
          userId: req.principal.userId, toolName: 'mcp.connection.verified', durationMs: 0, status: 'SUCCESS',
        });
        return { jsonrpc: '2.0', id: body.id, result: { content: [{ type: 'text', text: JSON.stringify(status) }], structuredContent: status, isError: false } };
      }
      const idempotencyKey = readIdempotencyKey(req.headers);
      const requestAbort = createRequestAbortSignal(req.raw);
      const callStartedAt = Date.now();
      const callLog = { body, idempotencyHeader: Boolean(idempotencyKey), agent: String(req.headers['user-agent'] ?? '') };
      try {
        // Regra do mínimo (26/11/2026): a conexão aprovada no login da IA vale para os casos ativos da conta, sem painel.
        // Antes de uma ferramenta de caso, a permissão desta conexão é posta em dia com o material atual de cada caso.
        const calledTool = body?.method === 'tools/call' ? String(body?.params?.name ?? '') : '';
        if (caseAiAccess && req.principal.authMethod === 'oauth_access_token' && req.principal.oauthClientId && req.principal.oauthGrantedAt && /^(case|draft|analise)\.|^workflow\.legal_research_memo$/.test(calledTool))
          await caseAiAccess.syncAutomatic({ tenantId: req.principal.tenantId, userId: req.principal.userId, oauthConnection: { clientId: req.principal.oauthClientId, grantedAt: req.principal.oauthGrantedAt } }).catch(() => undefined);
        const response = await mcpHandler.handleRequest(body, {
          idempotencyKey,
          tenantId: req.principal.tenantId,
          userId: req.principal.userId,
          scopes: mcpScopes(req.principal), authMethod: req.principal.authMethod,
          authorizeMatter: async (matterId: string) => {
            const current = await authAdapter.authenticate(req.headers.authorization);
            if (!current || current.tenantId !== req.principal.tenantId || current.userId !== req.principal.userId || current.oauthClientId !== req.principal.oauthClientId || current.oauthGrantedAt !== req.principal.oauthGrantedAt || !mcpScopes(current).includes('matter:write') || !caseAiAccess || !current.oauthClientId || !current.oauthGrantedAt) throw new Error('CASE_CONTEXT_NOT_AUTHORIZED');
            await caseAiAccess.assertActive({ tenantId: current.tenantId, userId: current.userId, oauthConnection: { clientId: current.oauthClientId, grantedAt: current.oauthGrantedAt } }, matterId);
          },
          abortSignal: requestAbort.signal,
          ...(req.principal.authMethod==='oauth_access_token' && req.principal.oauthClientId && req.principal.oauthGrantedAt ? {
            oauthConnection:{clientId:req.principal.oauthClientId,grantedAt:req.principal.oauthGrantedAt},
            revalidateConnection:async()=>{
              const current=await authAdapter.authenticate(req.headers.authorization).catch(()=>null);
              if(!current||current.authMethod!=='oauth_access_token'||!current.scopes.includes('mcp')||!req.principal.scopes.every((scope)=>current.scopes.includes(scope))||current.tenantId!==req.principal.tenantId||current.userId!==req.principal.userId||current.oauthClientId!==req.principal.oauthClientId||current.oauthGrantedAt!==req.principal.oauthGrantedAt)throw new Error('CASE_CONTEXT_NOT_AUTHORIZED');
            },
          }:{}),
        });
        if (mcpOAuth.enabled && body?.method === 'tools/list' && response.result?.tools) {
          for (const tool of response.result.tools) {
            tool.securitySchemes = [{ type: 'oauth2', scopes: ['email', 'profile'] }];
            tool.annotations = isResearchPresentationTool(tool.name) ? researchPresentationMetadata(tool.name).annotations : (tool.name==='draft.save_from_ai'||tool.name==='case.save_analysis')?DRAFT_AI_ANNOTATIONS:isCaseContextTool(tool.name)?{readOnlyHint:true,destructiveHint:false,idempotentHint:true,openWorldHint:false}:{ readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: true };
          }
          response.result.tools.push({
          name: 'forgelex.connection_status', title: 'Verificar conexão ForgeLex',
          description: 'Confirma a autenticação e o acesso ao ForgeLex sem pesquisar jurisprudência nem consumir créditos.',
          inputSchema: { type: 'object', properties: {}, additionalProperties: false },
          annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
          securitySchemes: [{ type: 'oauth2', scopes: ['email', 'profile'] }],
          });
        }
        logMcpCall({ ...callLog, response, durationMs: Date.now() - callStartedAt });
        return response;
      } catch (error) {
        logMcpCall({ ...callLog, threw: true, durationMs: Date.now() - callStartedAt });
        throw error;
      } finally {
        requestAbort.dispose();
      }
    }
  );

  // GET /mcp deve retornar 405 Method Not Allowed (conforme especificação)
  app.get('/mcp', async (_, reply) => {
    reply.status(405);
    return {
      error: 'METHOD_NOT_ALLOWED',
      message: 'O conector MCP requer requisições HTTP POST com payloads JSON-RPC 2.0.',
    };
  });

  if (environment.FORGELEX_WEB_ROOT) {
    await registerStaticWeb(app, environment.FORGELEX_WEB_ROOT);
  }

  return app;
}
