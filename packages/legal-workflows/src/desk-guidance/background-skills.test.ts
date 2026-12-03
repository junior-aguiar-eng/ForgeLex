import { describe, expect, it } from 'vitest';
import { createSkillCatalog } from '@forgelex/legal-agents';
import {
  MAX_BACKGROUND_MATTERS,
  backgroundSkillAreas,
  listBackgroundSkills,
  resolveBackgroundSkills,
} from './background-skills.js';

const contentHash = 'a'.repeat(64);
const matter = (topic: string, area: string, status: 'eligible' | 'pending' = 'eligible') => ({
  id: `m-${topic}`,
  version: 1,
  status,
  kind: 'MATTER' as const,
  area,
  topic,
  roles: ['matter-analyst'],
  contentHash,
  byteLength: 10,
});
const form = (documentType: string, areas: string[], transversal = false) => ({
  id: `f-${documentType}`,
  version: 1,
  status: 'eligible' as const,
  kind: 'FORM' as const,
  areas,
  documentType,
  ...(transversal ? { transversal: true } : {}),
  roles: ['legal-drafter'],
  contentHash,
  byteLength: 10,
});
const matters = [
  { id: 'vicio-produto', label: 'Vício do produto', area: 'consumidor' },
  { id: 'voo-cancelado', label: 'Voo cancelado', area: 'consumidor' },
  { id: 'negativacao', label: 'Negativação indevida', area: 'consumidor' },
  { id: 'cobranca', label: 'Cobrança indevida', area: 'consumidor' },
  { id: 'horas-extras', label: 'Horas extras', area: 'trabalho' },
];
const catalog = createSkillCatalog({
  version: 'v1',
  entries: [
    ...matters.map(({ id, area }) => matter(id, area)),
    matter('pendente', 'consumidor', 'pending'),
    form('inicial-consumo', ['consumidor']),
    form('reclamacao', ['trabalho']),
    form('replica', [], true),
  ],
});
const pieces = [
  { id: 'inicial-consumo', label: 'Petição inicial consumerista' },
  { id: 'reclamacao', label: 'Reclamação trabalhista' },
  { id: 'replica', label: 'Réplica' },
].map((piece) => ({ ...piece, areas: [], transversal: false, triggers: [] }));
const list = (areas: string[], maxBytes = 10_000) =>
  listBackgroundSkills({ catalog, pieces, matters, areas, maxBytes });
const resolve = (skillIds: string[], input: Partial<Parameters<typeof resolveBackgroundSkills>[0]> = {}) =>
  resolveBackgroundSkills({
    catalog,
    skillIds,
    plan: { action: 'create_document', issues: [{ id: 'q1', sourceIds: ['user:1', 'fora'] }] },
    sourceIds: ['user:1'],
    activeRoles: ['matter-analyst', 'legal-drafter'],
    ...input,
  }).selections;
const ids = (selections: ReturnType<typeof resolve>) => selections.map(({ skill }) => skill.id);

describe('fichas nos bastidores (etapa 15)', () => {
  it('lista só as fichas elegíveis da área, com as Formas transversais', () => {
    expect(backgroundSkillAreas(catalog)).toEqual(['consumidor', 'trabalho']);
    const result = list(['consumidor', 'consumidor', 'inexistente']);
    expect([...result.matters].sort()).toEqual([
      'm-cobranca: Cobrança indevida',
      'm-negativacao: Negativação indevida',
      'm-vicio-produto: Vício do produto',
      'm-voo-cancelado: Voo cancelado',
    ]);
    expect([...result.forms].sort()).toEqual(['f-inicial-consumo: Petição inicial consumerista', 'f-replica: Réplica']);
    expect(list(['inexistente'])).toEqual({ matters: [], forms: [] });
  });

  it('deixa de fora, inteira, a área que não cabe', () => {
    expect(list(['consumidor', 'trabalho'], 130)).toEqual({
      matters: ['m-horas-extras: Horas extras'],
      forms: ['f-reclamacao: Reclamação trabalhista', 'f-replica: Réplica'],
    });
  });

  it('vincula as fichas indicadas às questões do plano, só com fontes autorizadas', () => {
    const selections = resolve(['m-vicio-produto', 'f-inicial-consumo']);
    expect(ids(selections)).toEqual(['f-inicial-consumo', 'm-vicio-produto']);
    expect(selections[0]).toMatchObject({ roles: ['legal-drafter'], reason: { kind: 'FORM', area: 'consumidor' } });
    expect(selections[1]).toMatchObject({
      roles: ['matter-analyst'],
      reason: { kind: 'MATTER', area: 'consumidor', issues: [{ id: 'q1', sourceIds: ['user:1'] }] },
    });
  });

  it('ignora ficha inventada, pendente, repetida ou de papel inativo', () => {
    expect(ids(resolve(['x', 'm-pendente', ' m-voo-cancelado', 'm-voo-cancelado']))).toEqual(['m-voo-cancelado']);
    expect(resolve(['m-voo-cancelado'], { activeRoles: ['legal-drafter'] })).toEqual([]);
  });

  it('limita as Matérias e aceita uma única Forma, só para redigir', () => {
    const all = [...matters.map(({ id }) => `m-${id}`), 'f-inicial-consumo', 'f-replica'];
    const selections = resolve(all);
    expect(selections.filter(({ skill }) => skill.kind === 'MATTER')).toHaveLength(MAX_BACKGROUND_MATTERS);
    expect(selections.filter(({ skill }) => skill.kind === 'FORM').map(({ skill }) => skill.id)).toEqual([
      'f-inicial-consumo',
    ]);
    expect(resolve(['f-replica'], { plan: { action: 'review_text', issues: [] } })).toEqual([]);
  });
});
