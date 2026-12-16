import type { ReactNode } from 'react';
import type { DraftDetails, EditableSection, EvidenceItem, Fact, SavedAuthority } from '../desk/draft-studio-model';
import type { DeskPiece } from '../agentic-workspace/desk-model';

export type VersionContent = NonNullable<DraftDetails['currentVersion']>;

/** A recuperação só prepara a edição. Os IDs de seção são criados pelo servidor a cada salvamento. */
export function editableVersion(version: VersionContent) {
  return {
    sections: version.sections.map(
      ({ ordinal, title, content, linkedFactIds, linkedEvidenceIds, linkedAuthorityIds, linkedThesisIds }) => ({
        ordinal,
        title,
        content,
        linkedFactIds,
        linkedEvidenceIds,
        linkedAuthorityIds,
        linkedThesisIds,
      }),
    ),
    citations: version.citations.map(({ sectionId, targetType, targetId, citationText, verified }) => {
      const section = version.sections.find((item) => item.id === sectionId);
      if (!section) throw new Error('A referência não pertence a uma seção desta versão.');
      return { sectionOrdinal: section.ordinal, targetType, targetId, citationText, verified };
    }),
  };
}

export interface MesaDraft {
  piece: DeskPiece;
  details: DraftDetails | null;
  sections: EditableSection[];
  facts: Fact[];
  evidence: EvidenceItem[];
  authorities: SavedAuthority[];
  verifiedIds: string[];
  busy: boolean;
  readOnly: boolean;
  conflict: boolean;
  dirty: boolean;
  error: string | null;
  notice: string | null;
  recovery: ReactNode;
  editorial: ReactNode;
  approval: ReactNode;
  rename(title: string): void;
  edit(sections: EditableSection[]): void;
  adjust(index: number, start: number, end: number): void;
  verify(id: string, verified: boolean): void;
  review(): void;
  apply(versionId: string, changes: DraftEdit): void;
  detachedReferences: boolean;
  bind(matterId: string): void;
  save(): Promise<boolean>;
  restore(version: VersionContent): void;
  clearNotice(): void;
}

type ProposedSection = Pick<EditableSection, 'title' | 'content'>;
export function proposalChanges(base: ProposedSection[], proposal: ProposedSection[]) {
  return Array.from({ length: Math.max(base.length, proposal.length) }, (_, index) => ({
    index,
    before: base[index],
    after: proposal[index],
  })).filter(({ before, after }) => before?.title !== after?.title || before?.content !== after?.content);
}

export type DraftEdit = ReturnType<typeof editableVersion>;

/** Keep links on the same section. Never transfer a verification to a newly generated passage. */
export function mergeSuggestions(base: VersionContent, proposal: ProposedSection[], accepted: number[]): DraftEdit {
  const original = editableVersion(base);
  const sections: DraftEdit['sections'] = [];
  const citations: DraftEdit['citations'] = [];
  for (let index = 0; index < Math.max(base.sections.length, proposal.length); index++) {
    const before = original.sections[index];
    const changed = accepted.includes(index);
    const next = changed ? proposal[index] : before;
    if (!next) continue;
    const ordinal = sections.length;
    const keep = before && before.title === next.title;
    const links = keep
      ? before
      : { linkedFactIds: [], linkedAuthorityIds: [], linkedEvidenceIds: [], linkedThesisIds: [] };
    sections.push({ ...links, title: next.title, content: next.content, ordinal });
    if (keep)
      for (const citation of original.citations) {
        if (citation.sectionOrdinal !== before.ordinal || (changed && !next.content.includes(citation.citationText)))
          continue;
        citations.push({ ...citation, sectionOrdinal: ordinal, verified: !changed && citation.verified });
      }
  }
  return { sections, citations };
}
