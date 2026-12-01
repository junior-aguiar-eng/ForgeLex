import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiRequestError } from '../api-client';
import { purgeConversation, purgeConversationCase, readConversationCase } from './case-purge';

const requestApi = vi.hoisted(() => vi.fn());
vi.mock('../api-client', async (original) => ({
  ...(await original<typeof import('../api-client')>()),
  requestApi,
}));

const id = '7d4bd2c1-0a43-4c8e-9a3e-2a8f2a0e1b11';
const path = `/api/v2/matters/${id}`;
type Reply = unknown | ApiRequestError;

/** Responde por rota (`GET`, `trash`, `purge`, `restore`) e guarda o que foi enviado. */
function server(replies: Record<string, Reply>) {
  const calls: { route: string; body?: unknown }[] = [];
  requestApi.mockImplementation(async (url: string, init?: RequestInit) => {
    const route = url === path ? 'GET' : url.slice(path.length + 1);
    calls.push({ route, ...(init?.body ? { body: JSON.parse(String(init.body)) } : {}) });
    const reply = replies[route];
    if (reply instanceof ApiRequestError) throw reply;
    return reply;
  });
  return calls;
}
const fail = (code: string, status = 409) => new ApiRequestError('falha', code, status);
const active = { matter: { id, title: 'Caso Silva', lifecycleState: 'ACTIVE', lifecycleRevision: 3 } };

describe('exclusão definitiva do caso de uma conversa', () => {
  beforeEach(() => {
    requestApi.mockReset();
  });

  it('lê o caso para a confirmação nomeá-lo', async () => {
    server({ GET: active });
    expect((await readConversationCase(id)).title).toBe('Caso Silva');
  });

  it('caso ativo: vai à lixeira e é apagado com a revisão nova e o nome como confirmação', async () => {
    const calls = server({ GET: active, trash: { lifecycleRevision: 4 }, purge: {} });
    await purgeConversationCase(id);
    expect(calls).toEqual([
      { route: 'GET' },
      { route: 'trash', body: { expectedLifecycleRevision: 3 } },
      { route: 'purge', body: { expectedLifecycleRevision: 4, confirmation: 'Caso Silva' } },
    ]);
  });

  it('caso já na lixeira: não passa pela lixeira de novo', async () => {
    const calls = server({
      GET: { matter: { ...active.matter, lifecycleState: 'TRASHED', lifecycleRevision: 7 } },
      purge: {},
    });
    await purgeConversationCase(id);
    expect(calls.map((call) => call.route)).toEqual(['GET', 'purge']);
    expect(calls[1]?.body).toEqual({ expectedLifecycleRevision: 7, confirmation: 'Caso Silva' });
  });

  it('caso arquivado: vai à lixeira antes de ser apagado', async () => {
    const calls = server({
      GET: { matter: { ...active.matter, lifecycleState: 'ARCHIVED' } },
      trash: { lifecycleRevision: 4 },
      purge: {},
    });
    await purgeConversationCase(id);
    expect(calls.map((call) => call.route)).toEqual(['GET', 'trash', 'purge']);
  });

  it('confirmação pendente no diário conta como apagado: não restaura nem acusa erro', async () => {
    const calls = server({
      GET: active,
      trash: { lifecycleRevision: 4 },
      purge: fail('PURGE_CONFIRMATION_PENDING', 503),
    });
    await expect(purgeConversationCase(id)).resolves.toBeUndefined();
    expect(calls.map((call) => call.route)).toEqual(['GET', 'trash', 'purge']);
  });

  it('falha na exclusão depois da lixeira: o caso volta ao estado anterior e o motivo aparece', async () => {
    const calls = server({
      GET: active,
      trash: { lifecycleRevision: 4 },
      purge: fail('PURGE_RETENTION_HOLD'),
      restore: {},
    });
    await expect(purgeConversationCase(id)).rejects.toThrow('sob retenção');
    expect(calls.at(-1)).toEqual({ route: 'restore', body: { expectedLifecycleRevision: 4 } });
  });

  it('falha num caso que já estava na lixeira: não o restaura', async () => {
    const calls = server({
      GET: { matter: { ...active.matter, lifecycleState: 'TRASHED' } },
      purge: fail('MATTER_PURGE_JOURNAL_UNAVAILABLE', 503),
    });
    await expect(purgeConversationCase(id)).rejects.toThrow('temporariamente indisponível');
    expect(calls.map((call) => call.route)).toEqual(['GET', 'purge']);
  });

  it('se nem a restauração responder, a mensagem diz que o caso ficou na lixeira', async () => {
    server({
      GET: active,
      trash: { lifecycleRevision: 4 },
      purge: fail('LIFECYCLE_FAILED', 500),
      restore: fail('API_UNAVAILABLE', 503),
    });
    await expect(purgeConversationCase(id)).rejects.toThrow('ficou na lixeira');
  });

  it('falha ao pôr na lixeira: nada é apagado', async () => {
    const calls = server({ GET: active, trash: fail('LIFECYCLE_CONFLICT') });
    await expect(purgeConversationCase(id)).rejects.toThrow('continua como estava');
    expect(calls.map((call) => call.route)).toEqual(['GET', 'trash']);
  });
});

describe('exclusão definitiva de conversa sem caso', () => {
  beforeEach(() => {
    requestApi.mockReset();
  });

  it('pede ao servidor com a confirmação no corpo', async () => {
    requestApi.mockResolvedValue({ purgedAt: 'agora' });
    await expect(purgeConversation('run-1')).resolves.toBe('done');
    expect(requestApi).toHaveBeenCalledWith(
      '/api/agentic/executions/run-1/purge',
      { method: 'POST', body: JSON.stringify({ confirm: true }) },
      { sessionOnly: true },
    );
  });

  it('confirmação pendente no diário não é repetida nem anunciada como concluída', async () => {
    requestApi.mockRejectedValue(fail('PURGE_CONFIRMATION_PENDING', 503));
    await expect(purgeConversation('run-1')).resolves.toBe('pending');
  });

  it('diz o motivo quando não apaga', async () => {
    requestApi.mockRejectedValue(fail('PURGE_AGENTIC_PENDING'));
    await expect(purgeConversation('run-1')).rejects.toThrow('trabalho em andamento');
    requestApi.mockRejectedValue(fail('MATTER_PURGE_JOURNAL_UNAVAILABLE', 503));
    await expect(purgeConversation('run-1')).rejects.toThrow('continua na lixeira');
  });
});
