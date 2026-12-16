import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ArrowDown } from 'lucide-react';
import { AgenticWorkspaceScreen, type AgentSession } from '../screens/AgenticWorkspaceScreen';
import type { DeskPiece, DeskRequest } from '../agentic-workspace/desk-model';
import type { DeskSelection } from '../agentic-workspace/desk-selection';
import { statusText, type Execution } from '../agentic-workspace/execution-model';
import type { GuidanceState } from '../agentic-workspace/guidance-model';
import { useApp } from '../context/AppContext';
import { deskLocation } from '../navigation/desk-location';
import type { DraftDetails, EvidenceItem, Fact, SavedAuthority } from '../desk/draft-studio-model';
import { Suggestions } from './Suggestions';
import type { MesaDraft } from './draft';
import { ForgeMark } from '../components/BrandLogo';
import { AgentComposer } from './agent-composer';
import { AgentChecks } from './agent-checks';
import { cases, type CaseDocument } from './case-client';
import './agent-panel.css';

type Tab = 'Agente' | 'Conferência' | 'Versões';
export interface AgentPanelProps {
  active: boolean;
  tab: Tab;
  onPanel(tab: Tab): void;
  selection: DeskSelection;
  piece: DeskPiece | null;
  request?: DeskRequest;
  details: DraftDetails | null;
  facts: Fact[];
  evidence: EvidenceItem[];
  authorities: SavedAuthority[];
  referenceId?: string;
  documentId?: string;
  onReturnToText(sectionIndex?: number): void;
  onEditor(url: string, keepSelected?: boolean): void;
  onRefresh(): void;
  revision: number;
  onEditorialAvailability(enabled: boolean): void;
  onReview(): void;
  onApply: MesaDraft['apply'];
  onVerify(citationId: string, verified: boolean): void;
  busy: boolean;
  verifiedIds: string[];
  onAddDocument?(): void;
}

export function AgentPanel(props: AgentPanelProps) {
  const { selection, active, onPanel } = props;
  const { getDeskSelection, setDeskSelection } = useApp();
  const consumed = useRef<DeskRequest>();
  const clearSelection = useRef(props.piece?.clearEditSelection);
  useLayoutEffect(() => {
    consumed.current = props.request;
    clearSelection.current = props.piece?.clearEditSelection;
  }, [props.request, props.piece]);
  const [source, setSource] = useState<{ deliveryId: string; n?: number }>();
  const changeExecution = useCallback(
    (executionId: string | null) => {
      setSource(undefined);
      clearSelection.current?.();
      setDeskSelection({ ...getDeskSelection(), executionId: executionId ?? undefined });
    },
    [getDeskSelection, setDeskSelection],
  );
  const remember = useCallback(
    (run: Execution) => {
      const current = getDeskSelection();
      if (current.executionId !== run.id) return;
      const resume =
        !current.draftId &&
        !current.deliveryId &&
        !current.piece &&
        !props.piece?.dirty &&
        run.context.proposeChanges &&
        run.matterId === current.matterId
          ? run.context.draft
          : undefined;
      setDeskSelection({
        ...current,
        ...resume,
        conversationId: run.conversationId,
        contextRevision: run.contextRevision,
      });
    },
    [getDeskSelection, setDeskSelection, props.piece?.dirty],
  );
  const scope = useCallback(() => deskLocation(getDeskSelection()), [getDeskSelection]);
  const guidanceScope = useCallback(() => {
    const { executionId, conversationId, contextRevision, matterId } = getDeskSelection();
    return deskLocation({ executionId, conversationId, contextRevision, matterId });
  }, [getDeskSelection]);
  const publish = useCallback(
    (state?: GuidanceState) => {
      const current = getDeskSelection();
      if (!current.executionId)
        setDeskSelection({
          ...current,
          conversationId: state?.conversationId,
          contextRevision: state?.contextRevision,
        });
    },
    [getDeskSelection, setDeskSelection],
  );
  return (
    <AgenticWorkspaceScreen
      active={active}
      requestedExecutionId={active ? (selection.executionId ?? null) : undefined}
      onExecutionChange={changeExecution}
      onConversationChange={remember}
      onDeskEditorialAvailability={props.onEditorialAvailability}
      onEditor={props.onEditor}
      selectionKey={scope}
      guidanceRoute={{
        id: selection.executionId ? undefined : selection.conversationId,
        revision: selection.contextRevision,
        selectionKey: guidanceScope,
        publish,
      }}
      piece={props.piece}
      panel={{
        assistant: (
          <div className="assistant">
            <ForgeMark />
            ForgeLex<span>Agente</span>
          </div>
        ),
        onSources: (deliveryId, n) => {
          setSource({ deliveryId, n });
          onPanel('Conferência');
        },
        render: (session) => (
          <AgentContent
            key={JSON.stringify([selection.matterId, selection.executionId])}
            session={session}
            desk={consumed.current === props.request ? { ...props, request: undefined } : props}
            source={source}
          />
        ),
      }}
    />
  );
}

function AgentContent({
  session,
  desk,
  source,
}: {
  session: AgentSession;
  desk: AgentPanelProps;
  source?: { deliveryId: string; n?: number };
}) {
  const { tab, selection, revision, active } = desk;
  const matterId = selection.matterId;
  const [documents, setDocuments] = useState<CaseDocument[]>([]);
  const [documentsError, setDocumentsError] = useState(false);
  const [materials, setMaterials] = useState(false);
  const load = active && (tab === 'Conferência' || materials);
  const [selected, setSelected] = useState<string[]>([]);
  const toggle = (id: string) =>
    setSelected((old) => (old.includes(id) ? old.filter((value) => value !== id) : [...old, id]));
  useEffect(() => {
    if (!matterId || !load) return;
    const controller = new AbortController();
    setDocumentsError(false);
    void cases.documents(matterId, 'active', controller.signal).then(
      (items) => {
        if (!controller.signal.aborted) setDocuments(items);
      },
      () => {
        if (!controller.signal.aborted) {
          setDocuments([]);
          setDocumentsError(true);
        }
      },
    );
    return () => controller.abort();
  }, [matterId, load, revision]);

  const transcript = useRef<HTMLDivElement>(null);
  const [jump, setJump] = useState(false);
  const inChat = tab === 'Agente';
  const end = () => {
    const pane = transcript.current;
    if (pane) pane.scrollTop = pane.scrollHeight;
  };
  useLayoutEffect(() => {
    if (inChat && !jump) end();
  }, [inChat, jump, session.status, session.results, session.run?.messages, session.busy]);

  return (
    <>
      <div
        ref={transcript}
        className="pane agent-chat"
        data-chat-transcript
        tabIndex={0}
        role="region"
        aria-label="Histórico do agente"
        hidden={!inChat}
        onScroll={(e) => {
          const pane = e.currentTarget;
          setJump(pane.scrollHeight - pane.scrollTop - pane.clientHeight > 45);
        }}
      >
        <p role="status" className="sr">
          {statusText(session.status)}
        </p>
        {session.landing && (
          <div className="welcome">
            <ForgeMark />
            <h2>Como posso ajudar?</h2>
            <p>Escreva um pedido ou selecione um trecho na peça para pedir uma revisão.</p>
          </div>
        )}
        {session.conversation}
        {session.run?.permissions?.editDraft !== false &&
          session.results.map(({ delivery }) => <Suggestions key={delivery.id} desk={desk} delivery={delivery} />)}
      </div>
      {session.compose && (
        <div className="bottom" hidden={!inChat}>
          {jump && (
            <button className="jump primary" onClick={end}>
              <ArrowDown />
              Ir à última atualização
            </button>
          )}
          <AgentComposer
            desk={desk}
            session={session}
            documents={documents}
            documentsError={documentsError}
            selected={selected}
            toggle={toggle}
            onMaterials={setMaterials}
          />
        </div>
      )}
      {tab === 'Conferência' && (
        <AgentChecks
          key={JSON.stringify([desk.documentId, desk.referenceId, desk.piece?.versionId, source])}
          desk={desk}
          documents={documents}
          documentsError={documentsError}
          session={session}
          source={source}
          selected={selected}
          toggle={toggle}
        />
      )}
    </>
  );
}
