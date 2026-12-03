import { createHash } from 'node:crypto';
import type { CaseTaskRole, SkillCatalog, SkillSelection } from '@forgelex/legal-agents';
import type { DeskMatter } from './matter-suggestions.js';
import { rankPieces, type DeskPiece } from './piece-ranking.js';

/**
 * Fichas do catálogo escolhidas nos bastidores (etapa 15). A Mesa do gelo não pergunta área, peça nem matéria: o
 * pedido segue como o usuário escreveu. O servidor escolhe, sem provedor e de forma determinística, a Forma da peça
 * pedida e até `MAX_MATTERS` Matérias ligadas às questões do plano. Nada daqui chega ao navegador, e a falta de ficha
 * não vira aviso ao usuário: sem candidata, o trabalho segue como antes.
 */
export const MAX_BACKGROUND_MATTERS = 3;

/** Entra no hash de resolução do vínculo no lugar do hash da orientação, que aqui não existe. */
export const BACKGROUND_SKILLS_RULES_HASH = createHash('sha256')
  .update('forgelex-background-skills-v1', 'utf8')
  .digest('hex');

export interface BackgroundSkillRequest {
  readonly catalog: SkillCatalog;
  readonly pieces: readonly DeskPiece[];
  readonly matters: readonly DeskMatter[];
  readonly objective: string;
  readonly plan: {
    readonly action: string;
    readonly documentType?: string;
    readonly issues: readonly {
      readonly id: string;
      readonly statement: string;
      readonly sourceIds: readonly string[];
    }[];
  };
  readonly sourceIds: readonly string[];
  readonly activeRoles: readonly CaseTaskRole[];
}

export function resolveBackgroundSkills(input: BackgroundSkillRequest): { selections: SkillSelection[] } {
  const activeRoles = new Set(input.activeRoles);
  const sources = new Set(input.sourceIds);
  const eligible = input.catalog.entries.filter(
    (skill) => skill.status === 'eligible' && skill.roles.some((role) => activeRoles.has(role)),
  );
  const selections = new Map<string, SkillSelection>();
  const select = (skill: SkillSelection['skill'], reason: SkillSelection['reason']) =>
    selections.set(skill.id, { skill, roles: skill.roles.filter((role) => activeRoles.has(role)).sort(), reason });

  // Matérias: a mais bem ranqueada para cada questão do plano; sem questões, o próprio pedido faz as vezes de questão.
  const matterOf = new Map(input.matters.map((matter) => [`${matter.area}|${matter.id}`, matter]));
  const issues = input.plan.issues.length
    ? input.plan.issues
    : [{ id: 'pedido', statement: input.objective, sourceIds: [] as string[] }];
  const chosen: { matter: DeskMatter; issues: { id: string; sourceIds: string[] }[] }[] = [];
  const candidates = input.matters.map((matter) => ({
    id: `${matter.area}|${matter.id}`,
    label: matter.label,
    areas: [matter.area],
    transversal: false,
    triggers: [],
  }));
  for (const issue of [...issues].sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0))) {
    const [top] = rankPieces({ pieces: candidates, text: issue.statement });
    if (!top) continue;
    const matter = matterOf.get(top.piece.id)!;
    const evidence = { id: issue.id, sourceIds: [...new Set(issue.sourceIds.filter((id) => sources.has(id)))].sort() };
    const known = chosen.find((item) => item.matter === matter);
    if (known) known.issues.push(evidence);
    else if (chosen.length < MAX_BACKGROUND_MATTERS) chosen.push({ matter, issues: [evidence] });
  }
  for (const { matter, issues: evidence } of chosen) {
    const matches = eligible.filter(
      (skill) => skill.kind === 'MATTER' && skill.area === matter.area && skill.topic === matter.id,
    );
    if (matches.length === 1)
      select(matches[0], { kind: 'MATTER', area: matter.area, topic: matter.id, issues: evidence });
  }

  // Forma: só para redigir peça. A peça vem do tipo que o planejador declarou e do pedido; a área, das Matérias.
  if (input.plan.action === 'create_document') {
    const areas = new Set(chosen.map(({ matter }) => matter.area));
    const [piece] = rankPieces({
      pieces: input.pieces,
      text: [input.plan.documentType ?? '', input.objective].join(' '),
    });
    if (piece) {
      const ofType = eligible.filter((skill) => skill.kind === 'FORM' && skill.documentType === piece.piece.id);
      const specific = ofType.filter(
        (skill) => skill.kind === 'FORM' && !skill.transversal && skill.areas.some((area) => areas.has(area)),
      );
      // Sem área conhecida pelas Matérias, só a moldura transversal: a Forma de outra área não entra por exclusão.
      const narrowed = specific.length
        ? specific
        : ofType.filter((skill) => skill.kind === 'FORM' && skill.transversal);
      if (narrowed.length === 1) {
        const [form] = narrowed;
        if (form.kind === 'FORM')
          select(form, {
            kind: 'FORM',
            area: form.transversal ? 'transversal' : (form.areas.find((area) => areas.has(area)) ?? form.areas[0]),
            documentType: form.documentType,
            ...(form.transversal ? { transversal: true as const } : {}),
          });
      }
    }
  }
  return { selections: [...selections.keys()].sort().map((id) => selections.get(id)!) };
}
