import type { DraftVersion, EditableSection } from '../desk/draft-studio-model';
import type { SavedDraftExport } from '../documents/draft-docx';

export interface EditorReference {
  id: string;
  sectionIndex: number;
  quote: string;
  checked: boolean;
  label: string;
}

export function referenceRanges(text: string, references: EditorReference[]) {
  const ranges = references.flatMap((ref) => {
    const start = ref.quote.trim() ? text.indexOf(ref.quote) : -1;
    return start < 0 ? [] : [{ ...ref, start, end: start + ref.quote.length }];
  });
  // Overlapping citations stay available in Conferência. Never duplicate text on the page.
  let end = 0;
  return ranges
    .sort((a, b) => a.start - b.start || b.end - a.end)
    .filter((range) => {
      if (range.start < end) return false;
      end = range.end;
      return true;
    });
}

// A textarea presents CRLF as a single LF. The agent needs offsets into the untouched source.
export function sourceOffset(text: string, position: number) {
  let offset = 0;
  for (let index = 0; index < position && offset < text.length; index++) {
    offset += text[offset] === '\r' && text[offset + 1] === '\n' ? 2 : 1;
  }
  return offset;
}

export function sectionResults(sections: Pick<EditableSection, 'title' | 'content'>[], query: string) {
  const needle = query.trim().toLocaleLowerCase('pt-BR');
  return sections.flatMap(({ title, content }, index) => {
    const text = content.replace(/\r\n?/g, '\n');
    const start = text.toLocaleLowerCase('pt-BR').indexOf(needle);
    if (start < 0 && !title.toLocaleLowerCase('pt-BR').includes(needle)) return [];
    const left = Math.max(0, start - 20);
    const right = left + 95;
    return [
      {
        index,
        title,
        start: Math.max(start, 0),
        end: start < 0 ? 0 : start + needle.length,
        excerpt: needle ? (left ? '…' : '') + text.slice(left, right) + (right < text.length ? '…' : '') : '',
      },
    ];
  });
}

export function openPieceExport(
  title: string,
  sections: Pick<EditableSection, 'title' | 'content'>[],
  version: number,
  savedVersion?: DraftVersion,
): SavedDraftExport {
  const saved = savedVersion?.versionNumber === version ? savedVersion : undefined;
  return {
    title,
    local: !saved,
    version: saved ?? {
      id: 'local',
      versionNumber: version + 1,
      contentHash: '',
      status: 'DRAFT',
      createdAt: '',
    },
    sections: sections.map(({ title, content }, ordinal) => ({ id: String(ordinal), ordinal, title, content })),
    citations: [],
  };
}
