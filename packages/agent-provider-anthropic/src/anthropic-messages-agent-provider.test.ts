import { describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import type { AgentEvent, AgentTool } from '@forgelex/agent-core';
import {
  ANTHROPIC_API_VERSION,
  ANTHROPIC_MESSAGES_URL,
  AnthropicMessagesAgentProvider,
  anthropicWireToolNames,
} from './anthropic-messages-agent-provider.js';

function sseFrames(frames: Array<{ event: string; data: unknown }>): Response {
  const body = frames.map((f) => `event: ${f.event}\ndata: ${JSON.stringify(f.data)}\n\n`).join('');
  return new Response(body, { status: 200, headers: { 'content-type': 'text/event-stream' } });
}

const sessionId = '11111111-1111-4111-8111-111111111111';

describe('AnthropicMessagesAgentProvider', () => {
  it('executes multi-turn tool calls, honors finishOnTools and aggregates cache read/write usage', async () => {
    const readTool: AgentTool<{ id: string }, { text: string }> = {
      name: 'case.read_selected',
      description: 'Read selected document',
      impactLevel: 'L0_OBSERVATION',
      inputSchema: z.object({ id: z.string() }),
      outputSchema: z.object({ text: z.string() }),
      execute: async ({ id }) => ({ success: true, data: { text: `doc:${id}` } }),
    };
    const submitTool: AgentTool<{ summary: string }, { accepted: boolean }> = {
      name: 'task.submit',
      description: 'Submit task output',
      impactLevel: 'L1_ANALYSIS',
      inputSchema: z.object({ summary: z.string() }),
      outputSchema: z.object({ accepted: z.boolean() }),
      execute: async () => ({ success: true, data: { accepted: true } }),
    };

    const requests: Array<{ url: string; headers: Record<string, string>; body: any }> = [];
    const fetchMock = vi.fn(async (url: RequestInfo | URL, init?: RequestInit) => {
      const parsed = JSON.parse(String(init?.body));
      requests.push({
        url: String(url),
        headers: Object.fromEntries(new Headers(init?.headers).entries()),
        body: parsed,
      });

      if (requests.length === 1) {
        return sseFrames([
          {
            event: 'message_start',
            data: {
              type: 'message_start',
              message: {
                id: 'msg_turn1',
                model: 'claude-sonnet-5-6',
                usage: {
                  input_tokens: 200,
                  cache_creation_input_tokens: 500,
                  cache_read_input_tokens: 0,
                  output_tokens: 5,
                },
              },
            },
          },
          {
            event: 'content_block_start',
            data: {
              type: 'content_block_start',
              index: 0,
              content_block: { type: 'tool_use', id: 'toolu_1', name: 'forgelex_case_read_selected', input: {} },
            },
          },
          {
            event: 'content_block_delta',
            data: {
              type: 'content_block_delta',
              index: 0,
              delta: { type: 'input_json_delta', partial_json: '{"id":"d1"}' },
            },
          },
          { event: 'content_block_stop', data: { type: 'content_block_stop', index: 0 } },
          {
            event: 'message_delta',
            data: { type: 'message_delta', delta: { stop_reason: 'tool_use' }, usage: { output_tokens: 30 } },
          },
          { event: 'message_stop', data: { type: 'message_stop' } },
        ]);
      }

      return sseFrames([
        {
          event: 'message_start',
          data: {
            type: 'message_start',
            message: {
              id: 'msg_turn2',
              model: 'claude-sonnet-5-6',
              usage: {
                input_tokens: 100,
                cache_creation_input_tokens: 0,
                cache_read_input_tokens: 500,
                output_tokens: 5,
              },
            },
          },
        },
        {
          event: 'content_block_start',
          data: {
            type: 'content_block_start',
            index: 0,
            content_block: { type: 'tool_use', id: 'toolu_2', name: 'forgelex_task_submit', input: {} },
          },
        },
        {
          event: 'content_block_delta',
          data: {
            type: 'content_block_delta',
            index: 0,
            delta: { type: 'input_json_delta', partial_json: '{"summary":"ok"}' },
          },
        },
        { event: 'content_block_stop', data: { type: 'content_block_stop', index: 0 } },
        {
          event: 'message_delta',
          data: { type: 'message_delta', delta: { stop_reason: 'tool_use' }, usage: { output_tokens: 40 } },
        },
        { event: 'message_stop', data: { type: 'message_stop' } },
      ]);
    });

    const provider = new AnthropicMessagesAgentProvider({
      apiKey: 'sk-ant-synthetic',
      model: 'claude-sonnet-5-6',
      maxTokens: 2048,
      fetch: fetchMock as typeof globalThis.fetch,
    });

    const events: AgentEvent[] = [];
    for await (const event of provider.run({
      sessionId,
      tenantId: 't1',
      userId: 'u1',
      prompt: 'Analise o documento.',
      systemPolicy: 'Política de teste.',
      tools: [readTool, submitTool],
      maxTurns: 4,
      finishOnTools: ['task.submit'],
      abortSignal: new AbortController().signal,
    })) {
      events.push(event);
    }

    expect(requests).toHaveLength(2);
    expect(requests[0]?.url).toBe(ANTHROPIC_MESSAGES_URL);
    expect(requests[0]?.headers['anthropic-version']).toBe(ANTHROPIC_API_VERSION);
    expect(requests[0]?.headers['x-api-key']).toBe('sk-ant-synthetic');
    expect(requests[0]?.body.system[0].cache_control).toEqual({ type: 'ephemeral' });
    expect(requests[0]?.body.tools[1].cache_control).toEqual({ type: 'ephemeral' });
    expect(requests[0]?.body.tool_choice).toEqual({ type: 'auto', disable_parallel_tool_use: true });
    expect(anthropicWireToolNames([readTool, submitTool])).toEqual([
      'forgelex_case_read_selected',
      'forgelex_task_submit',
    ]);

    const completed = events.find((e) => e.type === 'lifecycle:completed');
    expect(completed).toMatchObject({
      type: 'lifecycle:completed',
      output: '{"accepted":true}',
      totalTurns: 2,
      usage: {
        provider: 'anthropic',
        model: 'claude-sonnet-5-6',
        inputTokens: 1300,
        outputTokens: 70,
        cachedInputTokens: 500,
        cacheWriteInputTokens: 500,
      },
    });
  });

  it('suspends for human approval on L2_MUTATION tools and redacts secrets on HTTP failure', async () => {
    const mutatingTool: AgentTool<{ id: string }, { ok: boolean }> = {
      name: 'draft.save',
      description: 'Save draft',
      impactLevel: 'L4_EXTERNAL_EFFECT',
      inputSchema: z.object({ id: z.string() }),
      outputSchema: z.object({ ok: z.boolean() }),
      execute: async () => ({ success: true, data: { ok: true } }),
    };

    const approvalProvider = new AnthropicMessagesAgentProvider({
      apiKey: 'sk-ant-secret-value',
      fetch: vi.fn(async () =>
        sseFrames([
          {
            event: 'message_start',
            data: {
              type: 'message_start',
              message: { id: 'msg_1', model: 'claude-sonnet-5-6', usage: { input_tokens: 10, output_tokens: 1 } },
            },
          },
          {
            event: 'content_block_start',
            data: {
              type: 'content_block_start',
              index: 0,
              content_block: { type: 'tool_use', id: 'toolu_mut', name: 'forgelex_draft_save', input: { id: 'x' } },
            },
          },
          { event: 'content_block_stop', data: { type: 'content_block_stop', index: 0 } },
          {
            event: 'message_delta',
            data: { type: 'message_delta', delta: { stop_reason: 'tool_use' }, usage: { output_tokens: 10 } },
          },
          { event: 'message_stop', data: { type: 'message_stop' } },
        ]),
      ) as typeof globalThis.fetch,
    });

    const events: AgentEvent[] = [];
    for await (const e of approvalProvider.run({
      sessionId,
      tenantId: 't1',
      userId: 'u1',
      prompt: 'Salvar',
      tools: [mutatingTool],
      abortSignal: new AbortController().signal,
    })) {
      events.push(e);
    }
    expect(events.some((e) => e.type === 'tool:waiting_approval')).toBe(true);
    expect(approvalProvider.getSessionState(sessionId)?.getStatus()).toBe('WAITING_HUMAN_APPROVAL');

    const failProvider = new AnthropicMessagesAgentProvider({
      apiKey: 'sk-ant-secret-value',
      fetch: vi.fn(
        async () => new Response('invalid key sk-ant-secret-value', { status: 401 }),
      ) as typeof globalThis.fetch,
    });
    const failEvents: AgentEvent[] = [];
    for await (const e of failProvider.run({
      sessionId,
      tenantId: 't1',
      userId: 'u1',
      prompt: 'Teste',
      tools: [],
      abortSignal: new AbortController().signal,
    })) {
      failEvents.push(e);
    }
    const err = failEvents.find((e) => e.type === 'error');
    expect(err?.type).toBe('error');
    if (err?.type === 'error') {
      expect(err.message).not.toContain('sk-ant-secret-value');
      expect(err.message).toContain('[REDACTED]');
    }
  });
});
