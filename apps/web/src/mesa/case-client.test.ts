import { beforeEach, describe, expect, it, vi } from 'vitest';
import { requestApi, ApiRequestError } from '../api-client';
import { cases, caseMessage, matchesSearch } from './case-client';

vi.mock('../api-client', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../api-client')>()),
  requestApi: vi.fn(),
}));

describe('Mesa – gerenciamento de casos', () => {
  const signal = new AbortController().signal;
  const api = vi.mocked(requestApi);
  const session = { sessionOnly: true };
  beforeEach(() => api.mockReset());
  it('cria apenas o caso e devolve o identificador para vincular a primeira versão', async () => {
    api.mockResolvedValueOnce({ id: 'm1', title: 'Ação de alimentos' });
    expect((await cases.create('Ação de alimentos')).id).toBe('m1');
    expect(api).toHaveBeenCalledExactlyOnceWith(
      '/api/v2/matters',
      {
        method: 'POST',
        body: JSON.stringify({ title: 'Ação de alimentos' }),
      },
      session,
    );
  });
  it('arquiva e restaura a peça dentro do mesmo caso sem trocar o conteúdo', async () => {
    const piece = { matterId: 'm1', id: 'd1', title: 'Inicial', status: 'DRAFT' as const, updatedAt: '' };
    await cases.archiveDraft(piece, true);
    await cases.archiveDraft(piece, false);
    expect(api.mock.calls).toEqual(
      ['archive', 'restore'].map((action) => [
        '/api/v2/matters/m1/drafts/d1/' + action,
        { method: 'POST', body: undefined },
        session,
      ]),
    );
  });
  it('mantém documentos, peças e fontes no caso correspondente e não reutiliza o cache', async () => {
    api
      .mockResolvedValueOnce({ documents: [{ id: 'a' }] })
      .mockResolvedValueOnce({ items: [] })
      .mockResolvedValueOnce({ items: [] });
    expect(await cases.documents('caso/1', 'trash', signal)).toEqual([{ id: 'a' }]);
    await cases.drafts('caso/1', true, signal);
    await cases.authorities('caso/1', signal);
    expect(api.mock.calls).toEqual(
      ['?view=trash', '/drafts?archived=true', '/authorities'].map((suffix) => [
        '/api/v2/matters/caso%2F1' + suffix,
        { cache: 'no-store', signal },
        session,
      ]),
    );
  });
  it('envia a revisão do alvo, sem confirmação de exclusão nas operações reversíveis', async () => {
    const doc = { matterId: 'm1', id: 'd1', title: 'Recibo', lifecycleRevision: 7 };
    await cases.transition(doc, 'trash');
    await cases.transition({ ...doc, lifecycleRevision: 8 }, 'restore');
    expect(api.mock.calls).toEqual(
      ['trash', 'restore'].map((action, idx) => [
        '/api/v2/matters/m1/documents/d1/' + action,
        { method: 'POST', body: JSON.stringify({ expectedLifecycleRevision: 7 + idx }) },
        session,
      ]),
    );
  });
  it('usa confirmação explícita para exclusão permanente do caso e não repete operação pendente', async () => {
    const error = new ApiRequestError('pendente', 'PURGE_CONFIRMATION_PENDING', 503);
    api.mockRejectedValueOnce(error);
    const matter = { id: 'm1', createdBy: 'a', title: 'Indenização', lifecycleRevision: 5 };
    await expect(cases.transition(matter, 'purge', matter.title)).rejects.toBe(error);
    expect(caseMessage(error)).toMatch(/Não repita/);
    expect(api).toHaveBeenCalledExactlyOnceWith(
      '/api/v2/matters/m1/purge',
      {
        method: 'POST',
        body: JSON.stringify({ expectedLifecycleRevision: 5, confirmation: matter.title }),
      },
      session,
    );
  });
  it('guardar texto não encaminha o conteúdo ao agente', async () => {
    const input = { title: 'Recibo', originalFilename: 'recibo.txt', mimeType: 'text/plain', content: 'Valor' };
    await cases.addDocument('m1', input);
    expect(api).toHaveBeenCalledExactlyOnceWith(
      '/api/v2/matters/m1/documents',
      { method: 'POST', body: JSON.stringify(input) },
      session,
    );
  });
  it('pesquisa nomes sem diferenciar acentos e caixa', () => {
    expect(matchesSearch(' Acao ', 'Ação indenizatória')).toBe(true);
    expect(matchesSearch('indenização', 'Ação de alimentos')).toBe(false);
  });
});
