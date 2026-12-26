import { useCallback, useEffect, useLayoutEffect, useState } from 'react';
import { FileCheck2, FileText, Folder, History, Maximize2, Sparkles, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useAuth } from '../auth/AuthContext';
import { hasDeskPiece, selectDeskPiece, type DeskSelection } from '../agentic-workspace/desk-selection';
import type { DeskRequest } from '../agentic-workspace/desk-model';
import type { Matter } from '../desk/draft-studio-model';
import { deskLocation, readDeskLocation, writeDeskLocation } from '../navigation/desk-location';
import { DraftStudioScreen } from '../screens/DraftStudioScreen';
import { IconButton, MesaDialog } from './controls';
import type { MesaDraft } from './draft';
import { useDeskLayout, type Panel } from './use-layout';
import './mesa.css';
import { CaseNavigation } from './CaseNavigation';
import { DeskHeader } from './DeskHeader';
import { PieceEditor } from './PieceEditor';
import { AgentPanel } from './AgentPanel';
import { VersionsPanel } from './VersionsPanel';

const tabs = [
  ['Agente', Sparkles],
  ['Conferência', FileCheck2],
  ['Versões', History],
] as const;
const pages = [
  ['Trabalho', Folder],
  ['Peça', FileText],
  ['Agente', Sparkles],
] as const;

export default function LegalDesk({ location }: { location: string }) {
  const selection = readDeskLocation(location);
  const [work, setWork] = useState<{ epoch: number; title?: string }>({ epoch: 0 });
  const [editorial, setEditorial] = useState(false);
  const layout = useDeskLayout(hasDeskPiece(selection));
  const { showPage, showPanel } = layout;
  const reset = useCallback(
    (next: DeskSelection, title?: string) => {
      setWork((old) => ({ epoch: old.epoch + 1, title }));
      showPanel('Agente');
      if (hasDeskPiece(next) && !next.executionId) showPage('Peça');
    },
    [showPage, showPanel],
  );
  useLayoutEffect(() => {
    if (window.location.pathname !== '/app/trabalho') writeDeskLocation(readDeskLocation(location));
  }, [location]);
  return (
    <DraftStudioScreen
      key={work.epoch}
      requestedLocation={deskLocation(selectDeskPiece({}, selection))}
      initialTitle={work.title}
      selectedVersionId={selection.versionId}
      deskEditorialEnabled={editorial}
      renderMesa={(draft) => (
        <Workspace
          layout={layout}
          draft={draft}
          selection={selection}
          onHistory={reset}
          onEditorial={setEditorial}
          onOpen={(next, title) => {
            writeDeskLocation(next, 'push');
            reset(next, title);
          }}
        />
      )}
    />
  );
}

interface WorkspaceProps {
  layout: ReturnType<typeof useDeskLayout>;
  draft: MesaDraft;
  selection: DeskSelection;
  onOpen(next: DeskSelection, title?: string): void;
  onHistory(next: DeskSelection): void;
  onEditorial(enabled: boolean): void;
}

function Workspace({ layout, draft, selection, onOpen, onHistory, onEditorial }: WorkspaceProps) {
  const { getDeskSelection, setDeskSelection, setActiveTab } = useApp();
  const { signOut } = useAuth();
  const { page, tab, mobile, mainSupport, showPage, showPanel } = layout;
  const { piece, details, busy, dirty, readOnly, conflict, sections } = draft;
  const [matter, setMatter] = useState<Matter>();
  const [dialog, setDialog] = useState<string | null>(null);
  const [caseDialog, setCaseDialog] = useState<string | null>(null);
  const [revision, setRevision] = useState(0);
  const [restored, setRestored] = useState(0);
  const [request, setRequest] = useState<DeskRequest>();
  const [target, setTarget] = useState<{ documentId?: string; referenceId?: string }>({});
  const [message, setMessage] = useState('');
  const [pending, setPending] = useState<{ next: DeskSelection; title?: string }>();
  const refresh = useCallback(() => setRevision((n) => n + 1), []);
  const current = details?.currentVersion;
  const name = matter?.title || (selection.matterId ? 'Caso' : 'Sem caso');
  const title = piece.title || 'Nova peça';
  const hasText = sections.some((s) => s.content.trim());
  const disabled = busy || readOnly;
  const canSave = dirty && !disabled && !!piece.title.trim() && hasText;
  const references = (draft.detachedReferences ? [] : (current?.citations ?? [])).map((c) => ({
    id: c.id,
    sectionIndex: current!.sections.findIndex((s) => s.id === c.sectionId),
    quote: c.citationText,
    checked: draft.verifiedIds.includes(c.id),
    label: c.citationText,
  }));
  const count = references.filter((r) => !r.checked).length;
  const close = () => setDialog(null);
  const panel = useCallback(
    (next: Panel) => {
      setTarget({});
      showPanel(next);
    },
    [showPanel],
  );
  const text = useCallback(
    (index?: number) => {
      showPage('Peça');
      if (index !== undefined)
        requestAnimationFrame(() => {
          const field = document.getElementById('mesa-section-' + index);
          field?.focus({ preventScroll: true });
          field?.scrollIntoView({ block: 'center' });
        });
    },
    [showPage],
  );
  const openEditor = (url: string, keepSelected = false) => {
    const active = getDeskSelection();
    const next = readDeskLocation(url);
    if (next.executionId !== active.executionId || (keepSelected && (active.draftId || active.deliveryId || dirty)))
      return;
    if (piece.canOpenDelivery?.(hasDeskPiece(active)) === false) {
      setMessage('Sua edição foi preservada. A entrega está disponível na conversa.');
      return;
    }
    setDeskSelection(selectDeskPiece(active, next));
    text();
  };
  const select = (next: DeskSelection, newTitle?: string) => {
    setCaseDialog(null);
    if (busy) {
      setMessage('Aguarde a conclusão da operação.');
      return;
    }
    if (dirty) {
      setPending({ next, title: newTitle });
      setDialog('Alterações não salvas');
      return;
    }
    onOpen(next, newTitle);
  };
  const save = async (continueAfter = false, confirmed = false) => {
    if (!canSave) return;
    close();
    if (!selection.matterId) {
      setCaseDialog('Salvar no caso');
      return;
    }
    if (conflict && !confirmed) {
      panel('Versões');
      setDialog('A versão mudou');
      return;
    }
    if (await draft.save()) {
      if (continueAfter && pending) onOpen(pending.next, pending.title);
      else refresh();
    }
  };
  useEffect(() => {
    const protect = (event: Event) => {
      if (busy || (dirty && !window.confirm('Descartar a edição não salva e sair da Mesa?'))) event.preventDefault();
      else onHistory(readDeskLocation(window.location.href));
    };
    window.addEventListener('forgelex:before-navigate', protect);
    return () => window.removeEventListener('forgelex:before-navigate', protect);
  }, [busy, dirty, onHistory]);
  useEffect(() => {
    const shortcut = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') {
        event.preventDefault();
        if (!document.querySelector('dialog[open]')) void save();
      }
    };
    window.addEventListener('keydown', shortcut);
    return () => window.removeEventListener('keydown', shortcut);
  });
  useEffect(() => {
    if (!message && !draft.notice) return;
    const timer = setTimeout(() => {
      setMessage('');
      if (!draft.error) draft.clearNotice();
    }, 5500);
    return () => clearTimeout(timer);
  }, [message, draft.notice, draft.error]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (conflict) panel('Versões');
  }, [conflict, panel]);
  const adjust = (index: number, start: number, end: number) => {
    const quote = sections[index].content.slice(start, end);
    if (!dirty && current && (!selection.versionId || selection.versionId === piece.versionId))
      draft.adjust(index, start, end);
    const prefix =
      dirty || !current ? 'Ajuste este trecho da peça: “' + quote + '”. ' : 'Ajuste o trecho selecionado. ';
    setRequest((old) => ({ id: (old?.id ?? 0) + 1, text: prefix }));
    panel('Agente');
    requestAnimationFrame(() => document.querySelector<HTMLTextAreaElement>('.mesa .compose textarea')?.focus());
  };
  const visiblePiece = hasDeskPiece(selection) || dirty || page === 'Peça';
  const historical = !!(selection.versionId && piece.versionId && selection.versionId !== piece.versionId);
  const blocked = readOnly || conflict || historical;
  return (
    <div className={layout.className} data-page={page}>
      <button className="skip" onClick={layout.showNav}>
        Ir à navegação
      </button>
      <button className="skip" onClick={() => text(0)}>
        Ir ao texto
      </button>
      <button
        className="skip"
        onClick={() => {
          panel('Agente');
          requestAnimationFrame(() => document.querySelector<HTMLElement>('.mesa .tabs button')?.focus());
        }}
      >
        Ir ao agente
      </button>
      {layout.drawer && <button className="veil" aria-label="Fechar navegação" onClick={layout.collapse} />}
      <CaseNavigation
        selection={selection}
        title={title}
        dirty={dirty}
        busy={busy}
        revision={revision}
        mobileActive={mobile && page === 'Trabalho'}
        onDialog={setCaseDialog}
        dialog={caseDialog}
        onSelect={select}
        onMatterChange={setMatter}
        onRefresh={refresh}
        onDocumentSaved={(caseTitle) => setMessage(`Documento guardado em ${caseTitle} → Documentos.`)}
        onPanel={panel}
        onRenamePiece={(value) => {
          if (!hasDeskPiece(selection)) {
            setDeskSelection({ ...selection, piece: true });
            text();
          }
          draft.rename(value);
        }}
        onProfile={() => setDialog('Minha conta')}
        onCollapse={layout.collapse}
        onShowPiece={() => text()}
        onDocument={(id) => {
          setTarget({ documentId: id });
          showPanel('Conferência');
        }}
        onBind={(id) => {
          setCaseDialog(null);
          draft.bind(id);
        }}
      />
      <DeskHeader
        name={name}
        title={visiblePiece ? title : selection.executionId ? 'Conversa' : 'Novo pedido'}
        hasPiece={visiblePiece}
        version={current?.version.versionNumber ?? 0}
        dirty={dirty}
        busy={busy}
        inCase={!!selection.matterId}
        canSave={canSave}
        canExport={hasText}
        focus={layout.focus}
        narrow={layout.narrow}
        onShowNav={layout.showNav}
        onBack={() => {
          if (layout.focus) layout.toggleFocus();
          else if (Number(history.state?.forgelexIndex) > 0) history.back();
          else setCaseDialog('Início');
        }}
        onCases={() => setCaseDialog('Casos')}
        onManage={() => setCaseDialog('Gerenciar trabalho')}
        onVersions={() => panel('Versões')}
        onAgent={() => panel('Agente')}
        onSave={() => void save()}
        onExport={() => setDialog('Exportar')}
        onSettings={() => setDialog('Exibição e acessibilidade')}
      />
      <PieceEditor
        key={JSON.stringify([piece.draftId, piece.deliveryId, restored])}
        sections={sections}
        onChange={(values) => {
          if (!hasDeskPiece(selection)) setDeskSelection({ ...selection, piece: true });
          draft.edit(values);
        }}
        title={piece.title}
        onTitleChange={draft.rename}
        area={matter?.practiceArea || 'Peça jurídica'}
        subtitle={matter?.title ?? ''}
        version={current?.version.versionNumber ?? 0}
        dirty={dirty}
        savedVersion={current?.version}
        disabled={disabled}
        zoom={layout.zoom}
        onZoom={layout.setZoom}
        focus={layout.focus}
        onFocusToggle={layout.toggleFocus}
        exportOpen={dialog === 'Exportar'}
        onCloseExport={close}
        references={references}
        onAdjust={adjust}
        onCheck={(id) => {
          setTarget({ referenceId: id });
          showPanel('Conferência');
        }}
        onHelp={() => setDialog('Ajuda')}
      />
      <div className="support" role={mainSupport ? 'main' : 'region'} aria-label="Apoio">
        {mainSupport && (
          <h1 className="sr">
            {name} · {tab}
          </h1>
        )}
        <nav className="tabs" aria-label="Painéis de apoio">
          {tabs.map(([label, Icon]) => (
            <button key={label} aria-pressed={tab === label} onClick={() => panel(label)}>
              <Icon />
              {label}
              {label === 'Conferência' && count > 0 && <b className="count">{count}</b>}
            </button>
          ))}
        </nav>
        <AgentPanel
          active
          tab={tab}
          onPanel={panel}
          selection={selection}
          piece={hasText || piece.draftId ? piece : null}
          request={request}
          onApply={(base, changes) => {
            draft.apply(base, changes);
            setRestored((n) => n + 1);
            text();
          }}
          details={draft.detachedReferences ? null : details}
          facts={draft.facts}
          evidence={draft.evidence}
          authorities={draft.authorities}
          {...target}
          onReturnToText={text}
          onEditor={openEditor}
          onRefresh={refresh}
          revision={revision}
          onEditorialAvailability={onEditorial}
          busy={busy || blocked}
          onReview={draft.review}
          onVerify={draft.verify}
          verifiedIds={draft.verifiedIds}
          onAddDocument={() => setCaseDialog('Adicionar documento')}
        />
        {tab === 'Versões' && (
          <VersionsPanel
            details={details}
            sections={sections}
            dirty={dirty}
            busy={disabled}
            conflict={conflict}
            onRestore={(version) => {
              draft.restore(version);
              setRestored((n) => n + 1);
              text();
            }}
            onSearch={() => setCaseDialog('Abrir peça')}
            onReturnToText={text}
          >
            {draft.recovery}
            {draft.editorial}
            {draft.approval}
          </VersionsPanel>
        )}
      </div>
      <nav className="mobilebar" aria-label="Áreas da Mesa">
        {pages.map(([label, Icon]) => (
          <button key={label} aria-pressed={page === label} onClick={() => showPage(label)}>
            <Icon />
            {label}
          </button>
        ))}
      </nav>
      <div role="status" className="toast">
        {message || (!draft.error && draft.notice)}
      </div>
      {historical && !draft.error && !busy && (
        <div className="row notice">
          <span role="status">O link aponta para outra versão. A peça aberta é a mais recente.</span>
          <button
            className="outline"
            onClick={() => setDeskSelection({ ...selection, versionId: piece.versionId, deliveryId: undefined })}
          >
            Usar versão aberta
          </button>
        </div>
      )}
      {draft.error && (
        <div className="row notice">
          <span role="alert">{draft.error}</span>
          {draft.recovery && tab !== 'Versões' && (
            <button className="link" onClick={() => panel('Versões')}>
              Ver versões
            </button>
          )}
          <IconButton label="Dispensar aviso" onClick={draft.clearNotice}>
            <X />
          </IconButton>
        </div>
      )}
      {dialog && dialog !== 'Exportar' && (
        <MesaDialog key={dialog} title={dialog} onClose={close}>
          {dialog === 'Exibição e acessibilidade' && (
            <>
              <label>
                <input
                  type="checkbox"
                  checked={layout.contrast}
                  onChange={(e) => layout.setContrast(e.target.checked)}
                />
                Alto contraste
              </label>
              <label>
                <input type="checkbox" checked={layout.large} onChange={(e) => layout.setLarge(e.target.checked)} />
                Texto maior
              </label>
              <label>
                Tamanho da peça · {layout.zoom}%
                <input
                  type="range"
                  min="80"
                  max="180"
                  step="10"
                  value={layout.zoom}
                  onChange={(e) => layout.setZoom(+e.target.value)}
                />
              </label>
              <button
                className="item"
                onClick={() => {
                  layout.toggleFocus();
                  close();
                }}
              >
                <Maximize2 />
                {layout.focus ? 'Sair do foco' : 'Foco na peça'}
              </button>
              <button className="link" onClick={() => setDialog('Ajuda')}>
                Como usar a Mesa
              </button>
              <p>
                Use Tab para navegar, Esc para fechar, Ctrl ou ⌘ + S para salvar e Shift + Enter para quebrar a linha no
                pedido.
              </p>
            </>
          )}
          {dialog === 'Ajuda' && (
            <>
              <p>
                Em Novo trabalho, abra um caso, crie uma peça ou comece uma conversa. Selecione um trecho da peça para
                pedir um ajuste ao agente.
              </p>
              <p>
                Use Conferência para consultar os documentos e verificar as referências. Em Versões, compare o texto com
                uma edição salva. A recuperação só cria uma nova versão quando você salva.
              </p>
              <p>
                Pedidos enviados aparecem em Recentes. O texto de anexos acompanha a conversa. Para reutilizá-lo em um
                caso, escolha Documentos → Guardar texto.
              </p>
              <p>
                Use Salvar para criar uma versão em Peças. Ao enviar uma peça editada de um caso ao agente, a edição é
                salva antes do pedido. O texto ainda não enviado fica apenas nesta aba.
              </p>
            </>
          )}
          {dialog === 'Minha conta' && (
            <>
              <button className="item" onClick={() => setActiveTab('connections')}>
                Conectar IA
              </button>
              <button className="item" onClick={() => setActiveTab('credits')}>
                Conta e créditos
              </button>
              <button className="item" onClick={() => setDialog('Ajuda')}>
                Ajuda
              </button>
              <button
                className="item"
                disabled={busy}
                onClick={() => {
                  if (!dirty || window.confirm('Descartar alterações e sair?')) void signOut();
                }}
              >
                Sair
              </button>
            </>
          )}
          {dialog === 'Alterações não salvas' && pending && (
            <>
              <p>Há uma edição não salva.</p>
              <button onClick={close}>Continuar editando</button>
              <button className="primary" disabled={!canSave} onClick={() => void save(true)}>
                {selection.matterId ? 'Salvar e continuar' : 'Salvar'}
              </button>
              <button onClick={() => onOpen(pending.next, pending.title)}>Descartar e continuar</button>
            </>
          )}
          {dialog === 'A versão mudou' && (
            <>
              <p>
                Existe uma versão mais recente. Confira as diferenças em Versões. Se salvar sua edição, ela será a
                próxima versão e a anterior continuará no histórico.
              </p>
              <button onClick={close}>Voltar à comparação</button>
              <button className="primary" onClick={() => void save(false, true)}>
                Salvar como nova versão
              </button>
            </>
          )}
        </MesaDialog>
      )}
    </div>
  );
}
