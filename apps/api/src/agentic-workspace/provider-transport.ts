import { normalizeProviderUsage } from '@forgelex/agent-core';

/** Native tools shared by the closed-pilot and commercial request guards. */
export const AGENT_TOOL_NAMES: readonly string[] = [
  'forgelex_case_read_selected',
  'forgelex_task_get_sources',
  'forgelex_task_submit',
];

export async function readBounded(response: Response) {
  if (!response.body) throw new Error('PILOT_RESPONSE_INVALID');
  const reader = response.body.getReader();
  const parts: Uint8Array[] = [];
  let bytes = 0;
  try {
    while (true) {
      const chunk = await reader.read();
      if (chunk.done) break;
      bytes += chunk.value.byteLength;
      if (bytes > 2000000) throw new Error('PILOT_RESPONSE_INVALID');
      parts.push(chunk.value);
    }
    return Buffer.concat(parts).toString('utf8');
  } finally {
    await reader.cancel().catch(() => undefined);
  }
}
export function responseUsage(body: string, model: string) {
  for (const frame of body.split(/\r?\n\r?\n/).reverse()) {
    const data = frame
      .split(/\r?\n/)
      .filter((l) => l.startsWith('data:'))
      .map((l) => l.slice(5).trimStart())
      .join('\n');
    if (!data || data === '[DONE]') continue;
    let event: any;
    try {
      event = JSON.parse(data);
    } catch {
      continue;
    }
    if (!['response.completed', 'response.incomplete', 'response.failed'].includes(event.type)) continue;
    const r = event.response;
    if (r?.model !== model || (r.service_tier && r.service_tier !== 'default'))
      throw new Error('PILOT_RESPONSE_INVALID');
    const usage = normalizeProviderUsage('openai', r.model, r, r.id);
    if (!usage) throw new Error('PILOT_RESPONSE_INVALID');
    const cached = r.usage?.input_tokens_details?.cached_tokens ?? 0;
    if (!Number.isSafeInteger(cached) || cached < 0 || cached > usage.inputTokens)
      throw new Error('PILOT_RESPONSE_INVALID');
    const reasoningTokens = r.usage?.output_tokens_details?.reasoning_tokens ?? usage.reasoningTokens;
    if (
      reasoningTokens !== undefined &&
      (!Number.isSafeInteger(reasoningTokens) || reasoningTokens < 0 || reasoningTokens > usage.outputTokens)
    )
      throw new Error('PILOT_RESPONSE_INVALID');
    const failureCode =
      event.type === 'response.incomplete'
        ? r.incomplete_details?.reason === 'max_output_tokens'
          ? 'COMMERCIAL_OUTPUT_LIMIT'
          : 'COMMERCIAL_RESPONSE_INCOMPLETE'
        : event.type === 'response.failed'
          ? 'COMMERCIAL_RESPONSE_FAILED'
          : undefined;
    return { ...usage, cachedInputTokens: cached, reasoningTokens, failureCode };
  }
  throw new Error('PILOT_RESPONSE_INVALID');
}
/** agents@0.18 expects numeric token details. Financial parsing retains the original wire. */
export function sdkCompatibleSse(text: string) {
  return text
    .split('\n')
    .map((line) => {
      if (!line.startsWith('data:')) return line;
      let event: any;
      try {
        event = JSON.parse(line.slice(5));
      } catch {
        return line;
      }
      const detail = event.response?.usage?.input_tokens_details;
      if (detail?.cache_write_tokens !== undefined && detail.cache_write_tokens !== 0)
        throw new Error('PILOT_RESPONSE_INVALID');
      if (detail?.cache_write_tokens_details && typeof detail.cache_write_tokens_details === 'object') {
        if (Object.values(detail.cache_write_tokens_details).some((v) => v !== 0))
          throw new Error('PILOT_RESPONSE_INVALID');
        delete detail.cache_write_tokens_details;
      }
      return 'data: ' + JSON.stringify(event);
    })
    .join('\n');
}

function readNonNegativeInt(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 ? value : undefined;
}

export function anthropicResponseUsage(body: string, model: string) {
  let messageId: string | undefined;
  let sawStart = false;
  let sawStop = false;
  let stopReason: string | null | undefined;
  let uncachedInput: number | undefined;
  let cacheCreationInput: number | undefined;
  let cacheReadInput: number | undefined;
  let outputTokens: number | undefined;
  let streamError = false;

  for (const frame of body.split(/\r?\n\r?\n/)) {
    const data = frame
      .split(/\r?\n/)
      .filter((l) => l.startsWith('data:'))
      .map((l) => l.slice(5).trimStart())
      .join('\n');
    if (!data || data === '[DONE]') continue;
    let event: any;
    try {
      event = JSON.parse(data);
    } catch {
      continue;
    }
    if (event.type === 'message_start') {
      const m = event.message;
      if (m?.model !== model) throw new Error('PILOT_RESPONSE_INVALID');
      sawStart = true;
      if (typeof m.id === 'string' && m.id) messageId = m.id;
      uncachedInput = readNonNegativeInt(m.usage?.input_tokens) ?? uncachedInput;
      if ((m.usage?.cache_creation?.ephemeral_1h_input_tokens ?? 0) !== 0) throw new Error('PILOT_RESPONSE_INVALID');
      cacheCreationInput = readNonNegativeInt(m.usage?.cache_creation_input_tokens) ?? cacheCreationInput;
      cacheReadInput = readNonNegativeInt(m.usage?.cache_read_input_tokens) ?? cacheReadInput;
      outputTokens = readNonNegativeInt(m.usage?.output_tokens) ?? outputTokens;
    } else if (event.type === 'message_delta') {
      if (typeof event.delta?.stop_reason === 'string' || event.delta?.stop_reason === null) {
        stopReason = event.delta.stop_reason;
      }
      uncachedInput = readNonNegativeInt(event.usage?.input_tokens) ?? uncachedInput;
      if ((event.usage?.cache_creation?.ephemeral_1h_input_tokens ?? 0) !== 0)
        throw new Error('PILOT_RESPONSE_INVALID');
      cacheCreationInput = readNonNegativeInt(event.usage?.cache_creation_input_tokens) ?? cacheCreationInput;
      cacheReadInput = readNonNegativeInt(event.usage?.cache_read_input_tokens) ?? cacheReadInput;
      outputTokens = readNonNegativeInt(event.usage?.output_tokens) ?? outputTokens;
    } else if (event.type === 'message_stop') {
      sawStop = true;
    } else if (event.type === 'error') {
      streamError = true;
    }
  }

  if (!sawStart || (!sawStop && !streamError) || uncachedInput === undefined || outputTokens === undefined) {
    throw new Error('PILOT_RESPONSE_INVALID');
  }
  const cachedInputTokens = cacheReadInput ?? 0;
  const cacheWriteInputTokens = cacheCreationInput ?? 0;
  const inputTokens = uncachedInput + cachedInputTokens + cacheWriteInputTokens;
  if (!Number.isSafeInteger(inputTokens) || inputTokens < 0) {
    throw new Error('PILOT_RESPONSE_INVALID');
  }
  const failureCode = streamError
    ? 'COMMERCIAL_RESPONSE_FAILED'
    : stopReason === 'max_tokens'
      ? 'COMMERCIAL_OUTPUT_LIMIT'
      : stopReason === 'refusal'
        ? 'COMMERCIAL_RESPONSE_FAILED'
        : undefined;
  return {
    provider: 'anthropic' as const,
    model,
    inputTokens,
    outputTokens,
    cachedInputTokens,
    cacheWriteInputTokens,
    requestId: messageId,
    failureCode,
  };
}
