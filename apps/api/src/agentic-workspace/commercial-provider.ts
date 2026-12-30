import { createHash, randomUUID } from 'node:crypto';
import {
  ANTHROPIC_MESSAGES_URL,
  AnthropicMessagesAgentProvider,
  anthropicWireToolNames,
} from '@forgelex/agent-provider-anthropic';
import { structuredLog } from '../observability.js';
import { safeAgentFailure, type AgentFailureDiagnostic } from '@forgelex/agent-core';
import type { AgentProvider } from '@forgelex/agent-core';
import { MAX_COMMERCIAL_REQUEST_BYTES, type AgenticOwner, type TaskBinding } from '@forgelex/domain';
import { COMMERCIAL_POLICY, commercialCallUpperBound, type CommercialInferenceService } from '@forgelex/billing-ledger';
import { CASE_TASK_POLICY, withBoundedOutputLimit, type CaseTaskProviderInput } from '@forgelex/legal-workflows';
import { AGENT_TOOL_NAMES, anthropicResponseUsage, readBounded } from './provider-transport.js';

/** The commercial policy is the single source of truth for the model, its rates and its output ceiling. */
export const COMMERCIAL_MODEL = COMMERCIAL_POLICY.model;
/** Every role but the drafter, which writes the whole piece in one answer. */
const ROLE_OUTPUT_TOKENS = 6144;
/** Full petition drafts can take over a minute to stream completely. */
const CALL_TIMEOUT_MS = 150_000;

export interface CommercialCallRecord {
  phase: 'RESERVED' | 'RESPONSE' | 'USAGE' | 'SETTLED' | 'FAILED';
  executionId: string;
  callId: string;
  timestamp: string;
  requestSha256: string;
  upperBoundMicroUsd: number;
  httpStatus?: number;
  requestId?: string;
  providerErrorType?: string;
  providerErrorMessage?: string;
  responseId?: string;
  usage?: {
    inputTokens: number;
    outputTokens: number;
    cachedInputTokens: number;
    cacheWriteInputTokens?: number;
  };
  diagnostic?: AgentFailureDiagnostic;
  costState?: 'SETTLED' | 'UNCERTAIN' | 'NOT_DISPATCHED';
  accountingUpdateFailed?: boolean;
}

export interface CommercialProviderOptions {
  /** Awaited before dispatch and settlement. Campaigns must supply a durable sink. */
  recordCall?: (event: CommercialCallRecord) => Promise<void>;

  apiKey?: string;
  getAuthHeaders?: () => Promise<Record<string, string>>;
  finance: Pick<CommercialInferenceService, 'authorizeCall' | 'settleCall' | 'markUncertain' | 'markNotDispatched'>;
  /** Rechecks live account, execution, reservation and selected-source snapshot before each HTTP. */
  assertContext: (executionId: string, packet?: CaseTaskProviderInput['selectedPacket']) => Promise<AgenticOwner>;
  transport?: typeof globalThis.fetch;
}

const editorialCallId = (id: string) => `editorial:${createHash('sha256').update(id).digest('hex')}`;

export function createCommercialAnthropicRuntime(options: CommercialProviderOptions) {
  return createBudgetedAnthropicRuntime(options, AGENT_TOOL_NAMES, () => randomUUID());
}

/** Same financial transport, but only a single durable call to the editorial submission tool. */
export function createEditorialAnthropicTransport(options: CommercialProviderOptions) {
  return createBudgetedAnthropicRuntime(options, ['forgelex_editorial_submit'], editorialCallId).fetchFor;
}

function countToolResults(messages: unknown): number {
  if (!Array.isArray(messages)) return 0;
  let count = 0;
  for (const message of messages) {
    if (!message || typeof message !== 'object' || !Array.isArray((message as { content?: unknown }).content)) continue;
    for (const block of (message as { content: unknown[] }).content) {
      if (block && typeof block === 'object' && (block as { type?: unknown }).type === 'tool_result') {
        count += 1;
      }
    }
  }
  return count;
}

function createBudgetedAnthropicRuntime(
  options: CommercialProviderOptions,
  toolNames: readonly string[],
  callIdFor: (executionId: string) => string,
) {
  if (!options.getAuthHeaders && !options.apiKey?.trim()) throw new Error('COMMERCIAL_KEY_REQUIRED');
  const providers = new WeakSet<AgentProvider>();
  const fetchFor =
    (
      executionId: string,
      packet?: CaseTaskProviderInput['selectedPacket'],
      allowedTools = toolNames,
      maxOutputTokens = ROLE_OUTPUT_TOKENS,
    ): typeof globalThis.fetch =>
    async (url, init) => {
      const settings = { ...COMMERCIAL_POLICY, maxOutputTokens };
      if (String(url) !== ANTHROPIC_MESSAGES_URL) throw new Error('COMMERCIAL_DESTINATION_INVALID');
      if (init?.signal?.aborted) throw new Error('SESSION_CANCELLED');
      let body: any;
      try {
        body = JSON.parse(String(init?.body));
      } catch {
        throw new Error('COMMERCIAL_REQUEST_INVALID');
      }
      if (
        !body ||
        init?.method !== 'POST' ||
        body.model !== settings.model ||
        body.stream !== true ||
        !Array.isArray(body.messages) ||
        body.messages.length === 0 ||
        body.mcp_servers ||
        body.container ||
        !Array.isArray(body.tools ?? []) ||
        (body.tools ?? []).some(
          (t: any) =>
            !t ||
            typeof t !== 'object' ||
            (t.type !== undefined && t.type !== 'custom') ||
            typeof t.name !== 'string' ||
            !allowedTools.includes(t.name),
        )
      )
        throw new Error('COMMERCIAL_REQUEST_INVALID');

      body.max_tokens = settings.maxOutputTokens;
      if (typeof body.system === 'string') {
        body.system = withBoundedOutputLimit(body.system, settings.maxOutputTokens);
      } else if (Array.isArray(body.system)) {
        body.system = body.system.map((block: any) =>
          block && typeof block === 'object' && block.type === 'text' && typeof block.text === 'string'
            ? { ...block, text: withBoundedOutputLimit(block.text, settings.maxOutputTokens) }
            : block,
        );
      }
      if ((body.tools ?? []).length > 0) {
        // Claude Sonnet 5.6 rejects forced tool_choice ({ type: 'tool' | 'any' }) with HTTP 400.
        body.tool_choice = { type: 'auto', disable_parallel_tool_use: true };
      }
      // One tool per round. Another lookup on the last round would leave no turn
      // for task.submit. Keep tool_choice='auto' (and tools unchanged for prompt caching) and
      // append a final-turn directive to the last user message after its tool_result block.
      if (
        body.tools?.some((tool: { name: string }) => tool.name === 'forgelex_task_submit') &&
        countToolResults(body.messages) === CASE_TASK_POLICY.maxTurns - 1
      ) {
        const directive =
          'Último turno disponível deste papel: não chame mais ferramentas de consulta; conclua agora chamando forgelex_task_submit.';
        const lastMessage = body.messages[body.messages.length - 1];
        if (lastMessage && lastMessage.role === 'user') {
          if (Array.isArray(lastMessage.content)) {
            body.messages = [
              ...body.messages.slice(0, -1),
              { ...lastMessage, content: [...lastMessage.content, { type: 'text', text: directive }] },
            ];
          } else if (typeof lastMessage.content === 'string') {
            body.messages = [
              ...body.messages.slice(0, -1),
              { ...lastMessage, content: `${lastMessage.content}\n\n${directive}` },
            ];
          }
        }
      }

      const serialized = JSON.stringify(body),
        bytes = Buffer.byteLength(serialized);
      if (bytes > MAX_COMMERCIAL_REQUEST_BYTES) {
        // Sizes only: never the content. Tells "over the ceiling" apart from "malformed request".
        structuredLog('warn', 'commercial_request_too_large', {
          executionId,
          bytes,
          limitBytes: MAX_COMMERCIAL_REQUEST_BYTES,
        });
        throw new Error('COMMERCIAL_REQUEST_TOO_LARGE');
      }
      const owner = await options.assertContext(executionId, packet);
      // A token is at least one byte, so the serialized size bounds the input tokens; 8192 covers the provider's own framing.
      const inputTokens = bytes + 8192;
      // Micro-USD from the policy rates. Conservative upper bound covers 5-min cache writes (1.25x).
      const upperBoundMicroUsd = commercialCallUpperBound(settings, inputTokens, settings.maxOutputTokens);
      if (upperBoundMicroUsd > COMMERCIAL_POLICY.maxInferenceMicroUsd) throw new Error('BUDGET_EXCEEDED');
      const callId = callIdFor(executionId);
      const authorization = await options.finance.authorizeCall(owner, executionId, {
        callId,
        inputTokens,
        maxOutputTokens: settings.maxOutputTokens,
        upperBoundMicroUsd,
      });
      if (!authorization.shouldExecute) throw new Error('CALL_ALREADY_AUTHORIZED');
      let dispatched = false;
      let usageSettled = false;
      let stage: AgentFailureDiagnostic['failureStage'] = 'RECORD_RESERVATION';
      let httpStatus: number | undefined, requestId: string | undefined;
      const record = async (phase: CommercialCallRecord['phase'], fields: Partial<CommercialCallRecord> = {}) => {
        const event: CommercialCallRecord = {
          executionId,
          callId,
          timestamp: new Date().toISOString(),
          requestSha256: createHash('sha256').update(serialized).digest('hex'),
          upperBoundMicroUsd,
          httpStatus,
          requestId,
          ...fields,
          phase,
        };
        if (options.recordCall) await options.recordCall(event);
        else {
          structuredLog('info', 'commercial_call_trace', {
            ...event,
            // Numeric counts are not credentials; avoid the generic token-key redactor.
            ...(event.usage
              ? {
                  usage: {
                    input: event.usage.inputTokens,
                    output: event.usage.outputTokens,
                    cachedInput: event.usage.cachedInputTokens,
                    ...(event.usage.cacheWriteInputTokens
                      ? { cacheWriteInput: event.usage.cacheWriteInputTokens }
                      : {}),
                  },
                }
              : {}),
          });
        }
      };
      try {
        await record('RESERVED');
        stage = 'REVALIDATE';
        if (init?.signal?.aborted) throw new Error('SESSION_CANCELLED');
        await options.assertContext(executionId, packet);
        if (init?.signal?.aborted) throw new Error('SESSION_CANCELLED');
        const headers = new Headers(init?.headers);
        headers.set('X-Client-Request-Id', callId);
        stage = 'DISPATCH';
        dispatched = true;
        const response = await (options.transport ?? globalThis.fetch)(url, {
          ...init,
          body: serialized,
          headers,
          redirect: 'error',
          signal: AbortSignal.any([...(init?.signal ? [init.signal] : []), AbortSignal.timeout(CALL_TIMEOUT_MS)]),
        });
        httpStatus = response.status;
        const receivedId = response.headers.get('request-id') ?? response.headers.get('x-request-id');
        if (receivedId && /^req_[A-Za-z0-9_-]{1,120}$/.test(receivedId)) requestId = receivedId;
        let providerErrorType: string | undefined;
        let providerErrorMessage: string | undefined;
        if (!response.ok) {
          try {
            const parsedError = JSON.parse((await response.text()).slice(0, 2048)) as {
              type?: unknown;
              error?: { type?: unknown; message?: unknown };
            };
            if (
              parsedError?.type === 'error' &&
              typeof parsedError.error?.type === 'string' &&
              /^[a-z0-9_]{1,64}$/.test(parsedError.error.type)
            ) {
              providerErrorType = parsedError.error.type;
              if (typeof parsedError.error.message === 'string' && parsedError.error.message.trim()) {
                providerErrorMessage = parsedError.error.message.trim().slice(0, 240);
              }
            }
          } catch {
            // Non-JSON error bodies are intentionally ignored to avoid logging untrusted payloads.
          }
        }
        await record('RESPONSE', {
          ...(providerErrorType ? { providerErrorType } : {}),
          ...(providerErrorMessage ? { providerErrorMessage } : {}),
        });
        if (!response.ok)
          throw Object.assign(new Error('COMMERCIAL_HTTP_FAILED'), {
            status: response.status,
            requestId,
          });
        stage = 'READ_RESPONSE';
        const wire = await readBounded(response);
        stage = 'PARSE_USAGE';
        const usage = anthropicResponseUsage(wire, settings.model);
        if (usage.inputTokens > inputTokens || usage.outputTokens > settings.maxOutputTokens)
          throw new Error('COMMERCIAL_RESPONSE_INVALID');
        const measured = {
          inputTokens: usage.inputTokens,
          outputTokens: usage.outputTokens,
          cachedInputTokens: usage.cachedInputTokens,
          ...(usage.cacheWriteInputTokens ? { cacheWriteInputTokens: usage.cacheWriteInputTokens } : {}),
        };
        await record('USAGE', {
          usage: measured,
          ...(usage.requestId && /^msg_[A-Za-z0-9_-]{1,160}$/.test(usage.requestId)
            ? { responseId: usage.requestId }
            : {}),
        });
        stage = 'SETTLE_USAGE';
        const settled = await options.finance.settleCall(owner, executionId, callId, {
          inputTokens: usage.inputTokens,
          outputTokens: usage.outputTokens,
          cachedInputTokens: usage.cachedInputTokens,
          ...(usage.cacheWriteInputTokens ? { cacheWriteInputTokens: usage.cacheWriteInputTokens } : {}),
        });
        if (settled.status !== 'SETTLED') throw new Error('COMMERCIAL_RESPONSE_INVALID');
        usageSettled = true;
        await record('SETTLED', {
          usage: measured,
          costState: 'SETTLED',
        });
        if (usage.failureCode) throw new Error(usage.failureCode);
        return new Response(wire, { status: response.status, headers: { 'content-type': 'text/event-stream' } });
      } catch (error) {
        const failure = Object.assign(new Error('COMMERCIAL_CALL_FAILED', { cause: error }), {
          status: httpStatus,
          requestId,
          clientRequestId: callId,
          failureStage: stage,
        });
        let accountingUpdateFailed = false;
        try {
          if (dispatched && !usageSettled) await options.finance.markUncertain(owner, executionId, callId);
          else if (!dispatched) await options.finance.markNotDispatched(owner, executionId, callId);
        } catch {
          accountingUpdateFailed = true;
        }
        // A secondary logging failure must not erase the original safe diagnosis.
        await record('FAILED', {
          diagnostic: safeAgentFailure(failure),
          accountingUpdateFailed,
          costState: usageSettled ? 'SETTLED' : dispatched || accountingUpdateFailed ? 'UNCERTAIN' : 'NOT_DISPATCHED',
        }).catch(() => undefined);
        // Keep existing stable messages for callers, but never log arbitrary messages.
        if (error instanceof Error) failure.message = error.message;
        throw failure;
      }
    };
  return {
    fetchFor: (executionId: string, packet?: CaseTaskProviderInput['selectedPacket']) => fetchFor(executionId, packet),
    createProvider(input: CaseTaskProviderInput) {
      const maxTokens = input.role === 'legal-drafter' ? COMMERCIAL_POLICY.maxOutputTokens : ROLE_OUTPUT_TOKENS;
      const provider = new AnthropicMessagesAgentProvider({
        ...(options.getAuthHeaders ? { getAuthHeaders: options.getAuthHeaders } : { apiKey: options.apiKey }),
        model: COMMERCIAL_MODEL,
        maxTokens,
        fetch: fetchFor(
          input.binding.executionId,
          input.selectedPacket,
          anthropicWireToolNames(input.registry.list()),
          maxTokens,
        ),
      });
      providers.add(provider);
      return provider;
    },
    async authorizeRealProvider(binding: TaskBinding, provider: AgentProvider) {
      if (!providers.has(provider)) throw new Error('REAL_PROVIDER_NOT_ENABLED');
      const owner = await options.assertContext(binding.executionId);
      if (binding.tenantId !== owner.tenantId || binding.userId !== owner.userId) throw new Error('ACCESS_REVOKED');
    },
  };
}
