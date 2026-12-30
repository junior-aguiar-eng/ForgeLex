import { randomUUID } from 'node:crypto';
import { agenticE2EPlan } from './agentic-workspace-e2e-fixture.mjs';

// Local fixture only. Exercises the real Anthropic commercial transport, authorization and metering,
// but cannot make a network request or use a real provider key.
export function commercialE2ETransport(_url, init) {
  const body = JSON.parse(String(init?.body));
  const systemText = Array.isArray(body.system)
    ? body.system.map((part) => (typeof part === 'string' ? part : (part?.text ?? ''))).join('\n\n')
    : String(body.system ?? '');
  const role = JSON.parse(systemText.split('\n\n')[0]).profile.role;
  const user = body.messages.find((item) => item.role === 'user' && typeof item.content === 'string');
  const packet = JSON.parse(user.content).untrustedContext;
  const alreadySubmitted = body.messages.some(
    (item) => Array.isArray(item.content) && item.content.some((part) => part.type === 'tool_result'),
  );
  const id = randomUUID().replaceAll('-', '');
  const toolInput = agenticE2EPlan({ role, packet }).find((step) => step.toolCall?.name === 'task.submit').toolCall
    .input;
  const submitTool = body.tools.find((tool) => tool.name.endsWith('task_submit'));

  const frames = [
    {
      event: 'message_start',
      data: {
        type: 'message_start',
        message: {
          id: 'msg_' + id,
          type: 'message',
          role: 'assistant',
          model: 'claude-sonnet-5-6',
          content: [],
          stop_reason: null,
          usage: {
            input_tokens: 100,
            cache_creation_input_tokens: 0,
            cache_read_input_tokens: 0,
            output_tokens: 1,
          },
        },
      },
    },
    ...(alreadySubmitted
      ? [
          {
            event: 'content_block_start',
            data: { type: 'content_block_start', index: 0, content_block: { type: 'text', text: '' } },
          },
          {
            event: 'content_block_delta',
            data: { type: 'content_block_delta', index: 0, delta: { type: 'text_delta', text: 'Concluído.' } },
          },
          { event: 'content_block_stop', data: { type: 'content_block_stop', index: 0 } },
        ]
      : [
          {
            event: 'content_block_start',
            data: {
              type: 'content_block_start',
              index: 0,
              content_block: { type: 'tool_use', id: 'toolu_' + id, name: submitTool.name, input: {} },
            },
          },
          {
            event: 'content_block_delta',
            data: {
              type: 'content_block_delta',
              index: 0,
              delta: { type: 'input_json_delta', partial_json: JSON.stringify(toolInput) },
            },
          },
          { event: 'content_block_stop', data: { type: 'content_block_stop', index: 0 } },
        ]),
    {
      event: 'message_delta',
      data: {
        type: 'message_delta',
        delta: { stop_reason: alreadySubmitted ? 'end_turn' : 'tool_use' },
        usage: { output_tokens: 20 },
      },
    },
    { event: 'message_stop', data: { type: 'message_stop' } },
  ];

  return Promise.resolve(
    new Response(frames.map((frame) => `event: ${frame.event}\ndata: ${JSON.stringify(frame.data)}\n\n`).join(''), {
      headers: { 'content-type': 'text/event-stream' },
    }),
  );
}
