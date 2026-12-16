import { describe, expect, it } from 'vitest';
import { openPieceExport, referenceRanges, sectionResults, sourceOffset } from './editor-model';

describe('editor da Mesa', () => {
  it('mantém a ordem da peça no índice e localiza o trecho com os offsets exibidos no campo', () => {
    const sections = [
      { title: 'Fatos', content: 'Em Maceió,\r\n😀  AÇÃO [1].' },
      { title: 'Fundamentação', content: 'Segundo o pedido.' },
    ];
    expect(sectionResults(sections, '').map((item) => item.title)).toEqual(['Fatos', 'Fundamentação']);
    expect(sectionResults(sections, 'fundamentação')).toMatchObject([{ index: 1, start: 0, end: 0 }]);
    expect(sectionResults(sections, 'inexistente')).toEqual([]);
    const [match] = sectionResults(sections, ' aÇão [1] ');
    const raw = sections[match.index].content;
    expect(raw.replace('\r\n', '\n').slice(match.start, match.end)).toBe('AÇÃO [1]');
    expect(raw.slice(sourceOffset(raw, match.start), sourceOffset(raw, match.end))).toBe('AÇÃO [1]');
  });
  it('preserva caracteres ao realçar citações repetidas, ausentes ou sobrepostas', () => {
    const text = 'Valor R$ 30,00. Prazo 12 dias.';
    const refs = ['12 dias', 'R$ 30', 'R$ 30,00', 'R$ 30,00', '30,00', 'inexistente', ''].map((quote, i) => ({
      quote,
      id: String(i),
      checked: false,
      sectionIndex: 0,
      label: quote,
    }));
    const ranges = referenceRanges(text, refs);
    expect(ranges.map((r) => text.slice(r.start, r.end))).toEqual(['R$ 30,00', '12 dias']);
    expect(ranges.map((r) => r.id)).toEqual(['2', '0']);
  });
  it('a cópia contém só texto e títulos, sem atribuir aprovação a uma edição local', () => {
    const sections = [
      { title: 'Partes', content: 'A & B', linkedFactIds: ['fato'] },
      { title: 'Pedido', content: '<Pedido>\n' },
    ];
    const saved = {
      id: 'versao',
      versionNumber: 2,
      status: 'APPROVED' as const,
      contentHash: 'hash',
      createdAt: 'data',
    };
    const local = openPieceExport('Peça', sections, 2);
    expect(local).toMatchObject({
      local: true,
      version: { status: 'DRAFT', contentHash: '' },
      citations: [],
    });
    expect(local.sections).toEqual([
      { id: '0', ordinal: 0, title: 'Partes', content: 'A & B' },
      { id: '1', ordinal: 1, title: 'Pedido', content: '<Pedido>\n' },
    ]);
    expect(openPieceExport('Peça', sections, 1, saved).local).toBe(true);
    expect(openPieceExport('Peça', sections, 2, saved)).toMatchObject({ local: false, version: saved });
  });
});
