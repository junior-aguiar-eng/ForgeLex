import { useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import {
  ChevronDown,
  ChevronRight,
  Download,
  FileCheck2,
  Info,
  List,
  Maximize2,
  Minimize2,
  Minus,
  Plus,
  Printer,
  Redo2,
  Scale,
  Search,
  Sparkles,
  Undo2,
  X,
} from 'lucide-react';
import type { DraftVersion, EditableSection } from '../desk/draft-studio-model';
import { printDraftPdf } from '../documents/draft-print';
import { IconButton, MesaDialog } from './controls';
import { openPieceExport, referenceRanges, sectionResults, sourceOffset, type EditorReference } from './editor-model';
import './editor-paper.css';

export interface PieceEditorProps {
  sections: EditableSection[];
  onChange(sections: EditableSection[]): void;
  title: string;
  onTitleChange(title: string): void;
  subtitle: string;
  area: string;
  version: number;
  dirty?: boolean;
  savedVersion?: DraftVersion;
  disabled: boolean;
  zoom: number;
  onZoom(zoom: number): void;
  focus: boolean;
  onFocusToggle(): void;
  exportOpen: boolean;
  onCloseExport(): void;
  onAdjust(sectionIndex: number, start: number, end: number): void;
  references: EditorReference[];
  onCheck(id?: string): void;
  onHelp(): void;
}

type Snippet = { index: number; start: number; end: number; quote: string };
type Edit = { index: number; before: string; after: string };
const fieldId = (index: number) => (index < 0 ? 'mesa-title' : 'mesa-section-' + index);

function focusText(index: number, start: number, end = start) {
  const field = document.getElementById(fieldId(index)) as HTMLTextAreaElement | null;
  if (!field) return;
  field.focus({ preventScroll: true });
  field.setSelectionRange(start, end);
  const mirror = field.previousElementSibling;
  if (!mirror) return;
  // Center the actual match even when a section spans several screens.
  const walker = document.createTreeWalker(mirror, NodeFilter.SHOW_TEXT);
  let offset = start;
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const length = node.textContent?.length ?? 0;
    if (offset <= length) {
      const range = document.createRange();
      range.setStart(node, offset);
      range.collapse(true);
      const scroll = field.closest('.paperScroll');
      const rect = range.getBoundingClientRect();
      if (scroll && rect.height) {
        scroll.scrollTop += rect.top - scroll.getBoundingClientRect().top - scroll.clientHeight / 2;
        return;
      }
      break;
    }
    offset -= length;
  }
  field.scrollIntoView({ block: 'center' });
}

function PaperField({
  value,
  label,
  index,
  disabled,
  references,
  onEdit,
  onCheck,
  onSelect,
}: {
  value: string;
  label: string;
  index: number;
  disabled: boolean;
  references: EditorReference[];
  onEdit: (index: number, text: string) => void;
  onCheck: (id: string) => void;
  onSelect: (snippet?: Snippet) => void;
}) {
  const mirror = useRef<HTMLSpanElement>(null);
  const children: ReactNode[] = [];
  let offset = 0;
  for (const ref of referenceRanges(value, references)) {
    children.push(
      value.slice(offset, ref.start),
      <mark key={ref.id} data-ref={ref.id} className={ref.checked ? 'checked' : undefined}>
        {ref.quote}
      </mark>,
    );
    offset = ref.end;
  }
  children.push(value.slice(offset));
  return (
    <span className="paper-field">
      <span aria-hidden="true" className="mirror" ref={mirror}>
        {children}
        {'\u200b'}
      </span>
      <textarea
        id={fieldId(index)}
        aria-label={label}
        rows={1}
        spellCheck={false}
        placeholder={index < 0 ? 'Título da peça' : 'Escreva aqui…'}
        value={value}
        readOnly={disabled}
        onChange={(event) =>
          onEdit(index, index < 0 ? event.currentTarget.value.replace(/\n/g, ' ') : event.currentTarget.value)
        }
        onKeyDown={(event) => {
          if (index < 0 && event.key === 'Enter' && !event.nativeEvent.isComposing) event.preventDefault();
        }}
        onSelect={({ currentTarget: field }) => {
          if (index < 0 || field.selectionStart === field.selectionEnd) return onSelect();
          const start = sourceOffset(value, field.selectionStart);
          const end = sourceOffset(value, field.selectionEnd);
          const quote = value.slice(start, end);
          onSelect(quote.trim() ? { index, start, end, quote } : undefined);
        }}
        onClick={({ clientX, clientY, currentTarget }) => {
          if (currentTarget.selectionStart !== currentTarget.selectionEnd) return;
          onSelect();
          for (const mark of mirror.current?.querySelectorAll('mark') ?? []) {
            if (
              Array.from(mark.getClientRects()).some(
                ({ left, right, top, bottom }) =>
                  clientX >= left && clientX <= right && clientY >= top && clientY <= bottom,
              )
            ) {
              onCheck(mark.dataset.ref!);
              break;
            }
          }
        }}
      />
    </span>
  );
}

function ExportDialog({
  title,
  sections,
  version,
  dirty,
  savedVersion,
  onCloseExport,
  words,
}: PieceEditorProps & { words: number }) {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const exportPiece = async (format: 'docx' | 'pdf') => {
    setBusy(true);
    try {
      const data = openPieceExport(title, sections, version, dirty ? undefined : savedVersion);
      if (format === 'pdf') printDraftPdf(data);
      else {
        const { downloadDraftDocx } = await import('../documents/draft-docx');
        await downloadDraftDocx(data);
      }
      onCloseExport();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Não foi possível exportar a peça.');
      setBusy(false);
    }
  };
  return (
    <MesaDialog title="Exportar" onClose={onCloseExport}>
      <p>
        {title} · {dirty || !version ? 'Edição não salva' : 'Versão ' + version} · {words} palavras
      </p>
      <p>A cópia contém o texto aberto, sem conversa, anexos ou marcações de conferência. Revise antes de usar.</p>
      <button className="item" disabled={busy} onClick={() => void exportPiece('docx')}>
        <Download />
        Baixar Word (.docx)
      </button>
      <button className="item" disabled={busy} onClick={() => void exportPiece('pdf')}>
        <Printer />
        Imprimir ou salvar em PDF
      </button>
      {error && <p role="alert">{error}</p>}
    </MesaDialog>
  );
}

export function PieceEditor(props: PieceEditorProps) {
  const {
    sections,
    onChange,
    title,
    onTitleChange,
    subtitle,
    area,
    version,
    disabled,
    zoom,
    onZoom,
    focus,
    onFocusToggle,
    exportOpen,
    onAdjust,
    references,
    onCheck,
    onHelp,
  } = props;
  const [dialog, setDialog] = useState<'Índice da peça' | 'Localizar na peça'>();
  const [query, setQuery] = useState('');
  const [snippet, setSnippet] = useState<Snippet>();
  const undo = useRef<Edit[]>([]);
  const redo = useRef<Edit[]>([]);
  const words = sections.reduce((n, section) => n + (section.content.match(/\S+/g)?.length ?? 0), 0);
  const pending = references.filter((ref) => !ref.checked).length;
  const current = (index: number) => (index < 0 ? title : sections[index]?.content);
  const change = (index: number, text: string) => {
    setSnippet(undefined);
    if (index < 0) onTitleChange(text);
    else onChange(sections.map((section, i) => (i === index ? { ...section, content: text } : section)));
  };
  const edit = (index: number, after: string) => {
    const before = current(index);
    if (disabled || before === after) return;
    undo.current = [...undo.current.slice(-79), { index, before, after }];
    redo.current = [];
    change(index, after);
  };
  const ready = (forward: boolean) => {
    const step = (forward ? redo : undo).current.at(-1);
    return !disabled && step && current(step.index) === (forward ? step.before : step.after);
  };
  const history = (forward: boolean) => {
    if (!ready(forward)) return;
    const step = (forward ? redo : undo).current.pop()!;
    (forward ? undo : redo).current.push(step);
    change(step.index, forward ? step.after : step.before);
  };
  const keyDown = (event: KeyboardEvent) => {
    if (event.nativeEvent.isComposing) return;
    if (event.key === 'Escape' && snippet) {
      event.stopPropagation();
      setSnippet(undefined);
    }
    if (!(event.metaKey || event.ctrlKey) || event.altKey) return;
    const key = event.key.toLowerCase();
    if (key === 'z' || key === 'y') {
      event.preventDefault();
      history(event.shiftKey || key === 'y');
    }
    if (key === 'f' && !event.shiftKey) {
      event.preventDefault();
      setDialog('Localizar na peça');
    }
  };
  const close = () => {
    setDialog(undefined);
    setQuery('');
  };
  const results = dialog ? sectionResults(sections, query) : [];
  const selected =
    snippet && current(snippet.index)?.slice(snippet.start, snippet.end) === snippet.quote ? snippet : undefined;
  const field = (index: number, label: string) => (
    <PaperField
      index={index}
      value={current(index)}
      label={label}
      disabled={disabled}
      references={references.filter((r) => r.sectionIndex === index)}
      onEdit={edit}
      onCheck={onCheck}
      onSelect={setSnippet}
    />
  );
  return (
    <>
      <main aria-label="Peça em edição" onKeyDown={keyDown}>
        <div className="tools">
          <IconButton label="Índice da peça" onClick={() => setDialog('Índice da peça')}>
            <List />
            <span>Índice</span>
            <ChevronDown />
          </IconButton>
          <i />
          <IconButton
            aria-keyshortcuts="Control+Z Meta+Z"
            label="Desfazer"
            disabled={!ready(false)}
            onClick={() => history(false)}
          >
            <Undo2 />
          </IconButton>
          <IconButton
            aria-keyshortcuts="Control+Y Meta+Shift+Z"
            label="Refazer"
            disabled={!ready(true)}
            onClick={() => history(true)}
          >
            <Redo2 />
          </IconButton>
          <i />
          <IconButton
            aria-keyshortcuts="Control+F Meta+F"
            label="Localizar na peça"
            onClick={() => setDialog('Localizar na peça')}
          >
            <Search />
          </IconButton>
          <div className="spacer" />
          <IconButton label="Diminuir texto" disabled={zoom <= 80} onClick={() => onZoom(Math.max(80, zoom - 10))}>
            <Minus />
          </IconButton>
          <IconButton label="Restaurar tamanho" onClick={() => onZoom(100)}>
            {zoom}%
          </IconButton>
          <IconButton label="Ampliar texto" disabled={zoom >= 180} onClick={() => onZoom(Math.min(180, zoom + 10))}>
            <Plus />
          </IconButton>
          <i />
          <IconButton label={focus ? 'Sair do foco' : 'Foco na peça'} onClick={onFocusToggle}>
            {focus ? <Minimize2 /> : <Maximize2 />}
          </IconButton>
        </div>
        <div className="paperScroll" tabIndex={0} role="region" aria-label="Texto da peça">
          <article style={{ fontSize: zoom / 100 + 'em' }}>
            <div className="paperhead">
              <span>
                <Scale />
                {area}
              </span>
              <span>Minuta {version > 0 && '· v' + version}</span>
            </div>
            <h1 aria-label={title || 'Nova peça'}>{field(-1, 'Título da peça')}</h1>
            {subtitle && <p className="subtitle">{subtitle}</p>}
            {sections.map((section, index) => (
              <section key={index} className={'section s' + index}>
                {!/^(Endereçamento|Partes|Texto da peça)$/i.test(section.title) && section.title && (
                  <h2>{section.title}</h2>
                )}
                {field(index, section.title || 'Seção ' + (index + 1))}
              </section>
            ))}
            <p className="end">Minuta para revisão</p>
          </article>
        </div>
        {selected && (
          <div className="snippet">
            <span>“{selected.quote}”</span>
            <button
              disabled={disabled}
              onClick={() => {
                onAdjust(selected.index, selected.start, selected.end);
                setSnippet(undefined);
              }}
            >
              <Sparkles />
              Ajustar trecho
            </button>
            {references.length > 0 && (
              <button
                onClick={() =>
                  onCheck(
                    references.find((ref) => ref.sectionIndex === selected.index && selected.quote.includes(ref.quote))
                      ?.id,
                  )
                }
              >
                <Scale />
                Conferir fundamento
              </button>
            )}
            <IconButton label="Retirar seleção" onClick={() => setSnippet(undefined)}>
              <X />
            </IconButton>
          </div>
        )}
        <div className="status">
          <span>
            {words} {words === 1 ? 'palavra' : 'palavras'}
          </span>
          <button onClick={() => onCheck()}>
            <FileCheck2 />
            {pending} a conferir
          </button>
          <button onClick={onHelp}>
            <Info />
            Ajuda
          </button>
        </div>
      </main>
      {dialog && (
        <MesaDialog title={dialog} onClose={close}>
          {dialog === 'Localizar na peça' && (
            <input
              type="search"
              data-initial
              value={query}
              placeholder="Buscar no texto…"
              aria-label="Procurar texto"
              onChange={(e) => setQuery(e.target.value)}
            />
          )}
          {results.map((result) => (
            <button
              className="item"
              key={result.index}
              onClick={() => {
                close();
                requestAnimationFrame(() => focusText(result.index, result.start, result.end));
              }}
            >
              <span>
                {result.title || 'Seção ' + (result.index + 1)}
                {result.excerpt && <small>{result.excerpt}</small>}
              </span>
              <ChevronRight />
            </button>
          ))}
          {!results.length && <p role="status">Nenhum resultado.</p>}
        </MesaDialog>
      )}
      {exportOpen && <ExportDialog {...props} words={words} />}
    </>
  );
}
