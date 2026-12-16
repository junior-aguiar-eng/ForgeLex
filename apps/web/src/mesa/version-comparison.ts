import type { Citation, DraftSection, EditableSection } from '../desk/draft-studio-model';

export interface SectionDiff {
  before?: EditableSection;
  after?: EditableSection;
  linksChanged: boolean;
}

function links(section: EditableSection) {
  return JSON.stringify([
    section.linkedFactIds,
    section.linkedEvidenceIds,
    section.linkedAuthorityIds,
    section.linkedThesisIds,
  ]);
}

// As versões recebem novos IDs. O ordinal ordena as seções e também é usado na gravação das citações.
export function compareSections(saved: DraftSection[], editing: EditableSection[]) {
  const changes: SectionDiff[] = [];
  let left = 0;
  let right = 0;
  while (left < saved.length || right < editing.length) {
    const oldOrdinal = saved[left]?.ordinal ?? Infinity;
    const newOrdinal = editing[right] ? (editing[right].ordinal ?? right) : Infinity;
    const before = oldOrdinal <= newOrdinal ? saved[left++] : undefined;
    const after = newOrdinal <= oldOrdinal ? editing[right++] : undefined;
    const linksChanged = Boolean(before && after && links(before) !== links(after));
    if (!before || !after || before.title !== after.title || before.content !== after.content || linksChanged)
      changes.push({ before, after, linksChanged });
  }
  return changes;
}

interface References {
  sections: DraftSection[];
  citations: Citation[];
}

function citationContents({ sections, citations }: References) {
  const ordinals = new Map(sections.map((s) => [s.id, s.ordinal]));
  return citations
    .map((c) => JSON.stringify([ordinals.get(c.sectionId), c.targetType, c.targetId, c.citationText, c.verified]))
    .sort();
}

export function citationsChanged(before: References, after: References) {
  return JSON.stringify(citationContents(before)) !== JSON.stringify(citationContents(after));
}
