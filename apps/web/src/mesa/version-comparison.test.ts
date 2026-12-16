import { describe, expect, it } from 'vitest';
import { compareSections, citationsChanged } from './version-comparison';

function section(ordinal: number, content: string) {
  return {
    id: 'a' + ordinal,
    ordinal,
    title: 'Seção ' + ordinal,
    content,
    linkedFactIds: [],
    linkedEvidenceIds: [],
    linkedAuthorityIds: [],
    linkedThesisIds: [],
  };
}

describe('Comparação da peça', () => {
  it('compara texto exato, inclusive espaços e títulos, independentemente dos IDs novos', () => {
    const before = [section(0, 'igual'), section(1, 'texto'), section(2, 'corpo')];
    const after = [{ ...before[0], id: 'outro' }, section(1, 'texto\n'), { ...before[2], title: 'Conclusão' }];
    expect(compareSections(before, after)).toEqual([
      { before: before[1], after: after[1], linksChanged: false },
      { before: before[2], after: after[2], linksChanged: false },
    ]);
  });
  it('mostra inclusões e retiradas sem confundir seções de ordinais não contíguos', () => {
    const common = section(2, 'igual');
    const extra = section(1, '');
    const last = section(4, 'final');
    expect(compareSections([extra, common], [common, last])).toEqual([
      { before: extra, after: undefined, linksChanged: false },
      { before: undefined, after: last, linksChanged: false },
    ]);
  });
  it('compara vínculos e citações pelo conteúdo e pela seção, sem depender de IDs gerados', () => {
    const before = section(1, 'igual');
    const after = { ...before, id: 'nova' };
    expect(compareSections([before], [{ ...after, linkedFactIds: ['fato'] }])[0].linksChanged).toBe(true);
    const citation = {
      id: 'a',
      sectionId: before.id,
      targetType: 'FACT' as const,
      targetId: 'fato',
      citationText: 'trecho',
      verified: false,
    };
    const from = { sections: [before], citations: [citation] };
    const to = { sections: [after], citations: [{ ...citation, id: 'b', sectionId: 'nova' }] };
    expect(citationsChanged(from, to)).toBe(false);
    to.citations[0].verified = true;
    expect(citationsChanged(from, to)).toBe(true);
  });
});
