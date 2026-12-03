import { describe, expect, it } from 'vitest';
import { createSkillCatalog } from '@forgelex/legal-agents';
import { MAX_BACKGROUND_MATTERS, resolveBackgroundSkills } from './background-skills.js';

const hash = 'a'.repeat(64);
const matter = (topic: string, area = 'familia') => ({
  id: `m-${topic}`,
  version: 1,
  status: 'eligible' as const,
  kind: 'MATTER' as const,
  area,
  topic,
  roles: ['matter-analyst'],
  contentHash: hash,
  byteLength: 10,
});
const form = (id: string, documentType: string, areas: string[], transversal = false) => ({
  id,
  version: 1,
  status: 'eligible' as const,
  kind: 'FORM' as const,
  areas,
  documentType,
  ...(transversal ? { transversal: true } : {}),
  roles: ['legal-drafter'],
  contentHash: hash,
  byteLength: 10,
});
const matters = [
  { id: 'alimentos-gravidicos', label: 'Alimentos gravídicos', area: 'familia' },
  { id: 'guarda-compartilhada', label: 'Guarda compartilhada', area: 'familia' },
  { id: 'usucapiao-extraordinaria', label: 'Usucapião extraordinária', area: 'civel' },
  { id: 'dano-moral-bancario', label: 'Dano moral bancário', area: 'consumidor' },
];
const catalog = createSkillCatalog({
  version: 'v1',
  entries: [
    ...matters.map((item) => matter(item.id, item.area)),
    form('f-inicial-familia', 'peticao-inicial', ['familia']),
    form('f-inicial-civel', 'peticao-inicial', ['civel']),
    form('f-contestacao', 'contestacao', [], true),
  ],
});
const pieces = [
  { id: 'peticao-inicial', label: 'Petição inicial', areas: ['familia', 'civel'], transversal: false, triggers: [] },
  { id: 'contestacao', label: 'Contestação', areas: [], transversal: true, triggers: [] },
];
const base = {
  catalog,
  pieces,
  matters,
  sourceIds: ['user:1'],
  activeRoles: ['matter-analyst', 'legal-drafter'] as const,
};
const ids = (result: ReturnType<typeof resolveBackgroundSkills>) => result.selections.map(({ skill }) => skill.id);

describe('resolveBackgroundSkills (etapa 15)', () => {
  it('liga a Matéria à questão do plano, com as fontes autorizadas', () => {
    const result = resolveBackgroundSkills({
      ...base,
      objective: 'Quero entender o caso',
      plan: {
        action: 'research_question',
        issues: [{ id: 'q1', statement: 'Cabem alimentos gravídicos?', sourceIds: ['user:1', 'fora'] }],
      },
    });
    expect(ids(result)).toEqual(['m-alimentos-gravidicos']);
    expect(result.selections[0].reason).toEqual({
      kind: 'MATTER',
      area: 'familia',
      topic: 'alimentos-gravidicos',
      issues: [{ id: 'q1', sourceIds: ['user:1'] }],
    });
    expect(result.selections[0].roles).toEqual(['matter-analyst']);
  });

  it('desempata a Forma pela área das Matérias escolhidas', () => {
    const result = resolveBackgroundSkills({
      ...base,
      objective: 'Petição inicial de usucapião extraordinária',
      plan: {
        action: 'create_document',
        documentType: 'Petição inicial',
        issues: [{ id: 'q1', statement: 'Usucapião extraordinária do imóvel', sourceIds: ['user:1'] }],
      },
    });
    expect(ids(result)).toEqual(['f-inicial-civel', 'm-usucapiao-extraordinaria']);
  });

  it('sem área que desempate, não escolhe Forma entre duas da mesma peça', () => {
    const result = resolveBackgroundSkills({
      ...base,
      objective: 'Petição inicial',
      plan: { action: 'create_document', issues: [] },
    });
    expect(ids(result)).toEqual([]);
  });

  it('sem área conhecida, não usa a única Forma de outra área', () => {
    const single = createSkillCatalog({
      version: 'v3',
      entries: [form('f-inicial-trabalhista', 'peticao-inicial', ['trabalho'])],
    });
    const result = resolveBackgroundSkills({
      ...base,
      catalog: single,
      objective: 'Petição inicial',
      plan: { action: 'create_document', issues: [] },
    });
    expect(ids(result)).toEqual([]);
  });

  it('usa a Forma transversal quando é a única da peça', () => {
    const result = resolveBackgroundSkills({
      ...base,
      objective: 'Preciso de uma contestação',
      plan: { action: 'create_document', issues: [] },
    });
    expect(ids(result)).toEqual(['f-contestacao']);
    expect(result.selections[0].reason).toEqual({
      kind: 'FORM',
      area: 'transversal',
      documentType: 'contestacao',
      transversal: true,
    });
  });

  it('não escolhe Forma quando o trabalho não redige peça', () => {
    const result = resolveBackgroundSkills({
      ...base,
      objective: 'Revisar a contestação',
      plan: { action: 'review_text', issues: [] },
    });
    expect(ids(result)).toEqual([]);
  });

  it(`limita a ${MAX_BACKGROUND_MATTERS} Matérias e junta questões da mesma Matéria`, () => {
    const result = resolveBackgroundSkills({
      ...base,
      objective: 'Vários temas',
      plan: {
        action: 'research_question',
        issues: [
          { id: 'q1', statement: 'Alimentos gravídicos', sourceIds: ['user:1'] },
          { id: 'q2', statement: 'Valor dos alimentos gravídicos', sourceIds: [] },
          { id: 'q3', statement: 'Guarda compartilhada', sourceIds: [] },
          { id: 'q4', statement: 'Usucapião extraordinária', sourceIds: [] },
          { id: 'q5', statement: 'Dano moral bancário', sourceIds: [] },
        ],
      },
    });
    expect(result.selections.filter(({ skill }) => skill.kind === 'MATTER')).toHaveLength(MAX_BACKGROUND_MATTERS);
    const alimentos = result.selections.find(({ skill }) => skill.id === 'm-alimentos-gravidicos')!;
    expect(alimentos.reason).toMatchObject({ issues: [{ id: 'q1' }, { id: 'q2' }] });
    expect(ids(result)).not.toContain('m-dano-moral-bancario');
  });

  it('sem questões no plano, o próprio pedido serve de questão', () => {
    const result = resolveBackgroundSkills({
      ...base,
      objective: 'Dúvida sobre guarda compartilhada',
      plan: { action: 'research_question', issues: [] },
    });
    expect(ids(result)).toEqual(['m-guarda-compartilhada']);
  });

  it('ignora ficha pendente e ficha de papel inativo', () => {
    const pending = createSkillCatalog({
      version: 'v2',
      entries: [{ ...matter('alimentos-gravidicos'), status: 'pending' }, matter('guarda-compartilhada')],
    });
    expect(
      ids(
        resolveBackgroundSkills({
          ...base,
          catalog: pending,
          objective: 'Alimentos gravídicos',
          plan: { action: 'research_question', issues: [] },
        }),
      ),
    ).toEqual([]);
    expect(
      ids(
        resolveBackgroundSkills({
          ...base,
          activeRoles: ['legal-drafter'],
          objective: 'Guarda compartilhada',
          plan: { action: 'research_question', issues: [] },
        }),
      ),
    ).toEqual([]);
  });

  it('pedido sem relação com o catálogo não traz ficha', () => {
    const result = resolveBackgroundSkills({
      ...base,
      objective: 'Qual o prazo do recurso ordinário trabalhista?',
      plan: { action: 'research_question', issues: [] },
    });
    expect(ids(result)).toEqual([]);
  });
});
