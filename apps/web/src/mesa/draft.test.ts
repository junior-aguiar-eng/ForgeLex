import { expect, it } from 'vitest';
import { editableVersion, mergeSuggestions, proposalChanges, type VersionContent } from './draft';

const base: VersionContent = {
  version: { id: 'v1', status: 'DRAFT', versionNumber: 1, createdAt: '2026-12-16', contentHash: 'hash' },
  sections: ['Fatos', 'Pedidos'].map((title, index) => ({
    id: 's' + index,
    title,
    ordinal: index + 1,
    content: 'Trecho ' + index,
    linkedFactIds: ['f' + index],
    linkedThesisIds: [],
    linkedEvidenceIds: [],
    linkedAuthorityIds: [],
  })),
  citations: [0, 1].map((index) => ({
    id: 'c' + index,
    sectionId: 's' + index,
    targetType: 'FACT',
    targetId: 'f' + index,
    citationText: 'Trecho ' + index,
    verified: true,
  })),
};
it('recupera o texto sem repetir os IDs das seções nem desligar citações', () => {
  const restored = editableVersion(base);
  expect(restored.sections[0]).not.toHaveProperty('id');
  expect(restored.citations.map((c) => c.sectionOrdinal)).toEqual([1, 2]);
  expect(() => editableVersion({ ...base, sections: [] })).toThrow(/referência/);
});
it('aplica apenas seções aceitas e exige nova conferência do texto alterado', () => {
  const next = [
    { title: 'Fatos', content: 'Trecho 0 corrigido' },
    { title: 'Pedidos', content: 'Outro pedido' },
  ];
  expect(proposalChanges(base.sections, next)).toHaveLength(2);
  const edit = mergeSuggestions(base, next, [0]);
  expect(edit.sections.map((s) => s.content)).toEqual(['Trecho 0 corrigido', 'Trecho 1']);
  expect(edit.citations.map((c) => c.verified)).toEqual([false, true]);
  expect(base.citations[0].verified).toBe(true);
  expect(mergeSuggestions(base, next, [1]).citations.map((c) => c.targetId)).toEqual(['f0']);
});
