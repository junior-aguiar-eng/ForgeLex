import { createHash } from 'node:crypto';
import type { CaseTaskRole, SkillCatalog, SkillSelection } from '@forgelex/legal-agents';
import type { DeskMatter } from './matter-suggestions.js';
import type { DeskPiece } from './piece-ranking.js';

type SkillCatalogEntry = SkillSelection['skill'];

/**
 * Fichas do catálogo aplicadas nos bastidores (etapa 15). A Mesa do gelo não pergunta área, peça nem matéria: quem
 * planeja o pedido consulta a lista de fichas da área e indica as que servem, ou nenhuma. O servidor só aceita ficha
 * que existe, está elegível e cabe no trabalho; indicação inválida é ignorada, sem erro nem aviso ao usuário.
 */
export const MAX_BACKGROUND_MATTERS = 3;
/** Teto da lista mostrada ao planejador em um pedido: as duas maiores áreas não entram juntas. */
export const MAX_BACKGROUND_LIST_BYTES = 40_000;

/** Entra no hash de resolução do vínculo no lugar do hash da orientação, que aqui não existe. */
export const BACKGROUND_SKILLS_RULES_HASH = createHash('sha256')
  .update('forgelex-background-skills-v2', 'utf8')
  .digest('hex');

const eligible = (catalog: SkillCatalog) => catalog.entries.filter((skill) => skill.status === 'eligible');
const areasOf = (skill: SkillCatalogEntry): readonly string[] => (skill.kind === 'MATTER' ? [skill.area] : skill.areas);

/** Áreas que têm ficha elegível, para o planejador escolher onde procurar. */
export function backgroundSkillAreas(catalog: SkillCatalog): string[] {
  return [...new Set(eligible(catalog).flatMap(areasOf))].sort();
}

export interface BackgroundSkillList {
  /** Cada item é `id: rótulo`. */
  readonly matters: string[];
  readonly forms: string[];
}

/** Lista por área, na ordem pedida. Área que não cabe em `maxBytes` fica de fora inteira; a desconhecida é ignorada. */
export function listBackgroundSkills(input: {
  readonly catalog: SkillCatalog;
  readonly pieces: readonly DeskPiece[];
  readonly matters: readonly DeskMatter[];
  readonly areas: readonly string[];
  readonly maxBytes: number;
}): BackgroundSkillList {
  const matterLabels = new Map(input.matters.map((matter) => [`${matter.area}|${matter.id}`, matter.label]));
  const pieceLabels = new Map(input.pieces.map((piece) => [piece.id, piece.label]));
  const result: BackgroundSkillList = { matters: [], forms: [] };
  const listed = new Set<string>();
  let room = input.maxBytes;
  const add = (skills: readonly SkillCatalogEntry[]) => {
    const items = skills.flatMap((skill) => {
      const label =
        skill.kind === 'MATTER'
          ? matterLabels.get(`${skill.area}|${skill.topic}`)
          : pieceLabels.get(skill.documentType);
      return label && !listed.has(skill.id) ? [{ skill, text: `${skill.id}: ${label}` }] : [];
    });
    const bytes = items.reduce((sum, { text }) => sum + Buffer.byteLength(JSON.stringify(text)) + 3, 0);
    if (bytes > room) return;
    room -= bytes;
    for (const { skill, text } of items) {
      listed.add(skill.id);
      (skill.kind === 'MATTER' ? result.matters : result.forms).push(text);
    }
  };
  const skills = eligible(input.catalog);
  const known = new Set(backgroundSkillAreas(input.catalog));
  const areas = [...new Set(input.areas)].filter((area) => known.has(area));
  for (const area of areas) add(skills.filter((skill) => areasOf(skill).includes(area)));
  // As Formas transversais servem a qualquer área.
  if (areas.length) add(skills.filter((skill) => skill.kind === 'FORM' && skill.transversal));
  return result;
}

/** Confere as fichas indicadas pelo planejador: até `MAX_BACKGROUND_MATTERS` Matérias e, para redigir, uma Forma. */
export function resolveBackgroundSkills(input: {
  readonly catalog: SkillCatalog;
  readonly skillIds: readonly string[];
  readonly plan: {
    readonly action: string;
    readonly issues: readonly { readonly id: string; readonly sourceIds: readonly string[] }[];
  };
  readonly sourceIds: readonly string[];
  readonly activeRoles: readonly CaseTaskRole[];
}): { selections: SkillSelection[] } {
  const activeRoles = new Set(input.activeRoles);
  const sources = new Set(input.sourceIds);
  const issues = input.plan.issues.length ? input.plan.issues : [{ id: 'pedido', sourceIds: [] as string[] }];
  const evidence = issues.map(({ id, sourceIds }) => ({
    id,
    sourceIds: [...new Set(sourceIds.filter((source) => sources.has(source)))].sort(),
  }));
  const byId = new Map(eligible(input.catalog).map((skill) => [skill.id, skill]));
  const selections: SkillSelection[] = [];
  let matters = 0;
  let forms = 0;
  for (const id of new Set(input.skillIds.map((value) => value.trim()))) {
    const skill = byId.get(id);
    const roles = skill?.roles.filter((role) => activeRoles.has(role)).sort();
    if (!skill || !roles?.length) continue;
    if (skill.kind === 'MATTER') {
      if (matters++ >= MAX_BACKGROUND_MATTERS) continue;
      const reason = { kind: 'MATTER' as const, area: skill.area, topic: skill.topic, issues: evidence };
      selections.push({ skill, roles, reason });
    } else {
      if (input.plan.action !== 'create_document' || forms++ >= 1) continue;
      selections.push({
        skill,
        roles,
        reason: {
          kind: 'FORM',
          area: skill.transversal ? 'transversal' : skill.areas[0],
          documentType: skill.documentType,
          ...(skill.transversal ? { transversal: true as const } : {}),
        },
      });
    }
  }
  return { selections: selections.sort((a, b) => (a.skill.id < b.skill.id ? -1 : 1)) };
}
