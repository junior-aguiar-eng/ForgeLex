import { describe, it, expect } from 'vitest';
import { agentRequest } from './agent-request';

const base = { message: '  Ajuste o pedido  ', matterId: 'caso', documents: [], attachments: [] };
const piece = {
  matterId: 'caso',
  title: 'Inicial',
  draftId: 'p',
  versionId: 'v1',
  dirty: false,
  editSelection: { versionId: 'v1', sectionId: 's', start: 0, end: 5, before: 'Prazo' },
};
const conversation = {
  conversationId: 'c',
  contextRevision: 3,
  matterId: 'caso',
  context: { text: 'Anterior', documents: [{ documentId: 'outro' }], deskEdit: piece.editSelection },
};

describe('Materiais do pedido da Mesa', () => {
  it('renova o contexto e não herda materiais desmarcados de um pedido anterior', () => {
    expect(agentRequest({ ...base, conversation })).toEqual({
      objective: 'Ajuste o pedido',
      matterId: 'caso',
      conversationId: 'c',
      contextRevision: 3,
      useGuidance: false,
      context: { text: 'Ajuste o pedido', origin: 'USER', documents: [] },
    });
  });
  it('vincula a seleção e os documentos às versões conferidas', () => {
    const documents = [{ documentId: 'a', versionId: 'a2' }];
    const input = agentRequest({
      ...base,
      conversation,
      piece,
      documents,
      attachments: [{ id: 'b', name: 'b.txt', text: 'Fatura', status: 'done' }],
    });
    expect(input.context).toMatchObject({
      origin: 'MIXED',
      documents,
      draft: { draftId: 'p', versionId: 'v1' },
      proposeChanges: true,
      deskEdit: piece.editSelection,
    });
    expect(input.context?.text).toContain('Fatura');
  });
  it('impede mistura entre casos, versão superada e anexo incompleto', () => {
    expect(() => agentRequest({ ...base, conversation, matterId: 'outro' })).toThrow(/caso/);
    expect(() => agentRequest({ ...base, piece: { ...piece, versionId: 'v2' } })).toThrow(/trecho/);
    expect(() =>
      agentRequest({ ...base, attachments: [{ id: 'b', name: 'b.txt', text: '', status: 'reading' }] }),
    ).toThrow(/anexos/);
  });
  it('limita o contexto completo antes do envio', () => {
    expect(() => agentRequest({ ...base, previousText: 'á'.repeat(60000) })).toThrow(/112.000 bytes/);
    expect(() => agentRequest({ ...base, previousText: 'a'.repeat(100001) })).toThrow(/100.000/);
  });
});
