import { SupportingSurface } from '../desk/SupportingSurface';
import { ConversationHistoryView, useConversationHistory } from '../desk/ConversationHistory';
import { ReevaluationNotice, WorkingIndicator, WorkspaceHeader, pastResponses } from '../desk/ConversationParts';
import type { DeskPiece, DeskRequest } from '../agentic-workspace/desk-model';
import { editorLink } from '../agentic-workspace/execution-model';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { ApiRequestError } from '../api-client';
import { useAuth } from '../auth/AuthContext';
import { WorkspaceClient, type StartInput } from '../agentic-workspace/client';
import { Composer } from '../agentic-workspace/Composer';
import { GuidancePanel } from '../agentic-workspace/GuidancePanel';
import { useDeskGuidance, type DeskGuidanceRoute } from '../agentic-workspace/use-desk-guidance';
import type { GuidanceField, GuidanceState } from '../agentic-workspace/guidance-model';
import { EvidenceChangesPanel } from '../agentic-workspace/EvidenceChangesPanel';
import { Conversation } from '../agentic-workspace/Conversation';
import { ResultCard } from '../agentic-workspace/ResultCard';
import { SideTable, type SideTab } from '../agentic-workspace/SideTable';
import { ClosedPilotPanel } from '../agentic-workspace/ClosedPilotPanel';
import { CommercialAuthorizationPanel, CommercialReceiptPanel } from '../agentic-workspace/CommercialPanel';
import type { CommercialAuthorization } from '../agentic-workspace/commercial-model';
import { useExecutionEvents } from '../agentic-workspace/use-execution-events';
import { WorkStages } from '../agentic-workspace/WorkStages';
import { workStages } from '../agentic-workspace/work-stages';
import { activeTheme } from '../theme/active-theme';
import { useDocumentTitles } from '../agentic-workspace/use-document-titles';
import { presentDelivery, type PresentedDelivery } from '../agentic-workspace/present-delivery';
import {
  statusText,
  type Answer,
  type Delivery,
  type Execution,
  type PublicAction,
  type Question,
} from '../agentic-workspace/execution-model';
import { DocumentReaderDialog } from '../components/DocumentReaderDialog';
import type { DocumentSource } from '../documents/document-reader-model';

/** Shared execution lifecycle. A custom layout can place the same transcript, prompts and receipts in independent panels. */
export interface AgentSession {
  client: WorkspaceClient;
  commercial: boolean;
  busy: boolean;
  available: boolean;
  compose: boolean;
  independent: boolean;
  reviewing: boolean;
  problem: string;
  landing: boolean;
  conversation: ReactNode;
  run?: Execution;
  guidance?: GuidanceState;
  results: { delivery: Delivery; view: PresentedDelivery }[];
  status: string;
  submit: (input: StartInput, authorization?: CommercialAuthorization) => void;
}

interface WorkspacePanel {
  assistant: ReactNode;
  render: (session: AgentSession) => ReactNode;
  onSources: (deliveryId: string, source?: number) => void;
}

const initialId = () => new URLSearchParams(window.location.search).get('executionId');
export function AgenticWorkspaceScreen({
  onEditor,
  active: isActiveSurface,
  onExecutionChange,
  onConversationChange,
  onDeskEditorialAvailability,
  selectionKey,
  guidanceRoute,
  requestedExecutionId,
  piece,
  piecePending,
  request,
  emptyState,
  historyContainer,
  panel,
}: {
  panel?: WorkspacePanel;
  onEditor: (url: string, keepSelected?: boolean) => void;
  piece?: DeskPiece | null;
  piecePending?: boolean;
  request?: DeskRequest;
  /** Atalhos do estado vazio (nova casca da Mesa); só aparecem antes do primeiro pedido e sem orientação ativa. */
  emptyState?: ReactNode;
  historyContainer?: HTMLElement | null;
  active: boolean;
  requestedExecutionId?: string | null;
  onExecutionChange: (id: string | null, switched: boolean) => void;
  onDeskEditorialAvailability?: (enabled: boolean) => void;
  onConversationChange?: (run: Execution) => void;
  selectionKey?: () => string;
  guidanceRoute?: DeskGuidanceRoute;
}) {
  const { status: authStatus } = useAuth();
  const client = useMemo(() => new WorkspaceClient(), []);
  const [id, setId] = useState<string | null>(() =>
      requestedExecutionId === undefined ? initialId() : requestedExecutionId,
    ),
    [run, setRun] = useState<Execution>(),
    [actions, setActions] = useState<PublicAction[]>([]);
  const [available, setAvailable] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState('');
  const [closedPilot, setClosedPilot] = useState<boolean>();
  const [commercial, setCommercial] = useState(false);
  const [guidanceEnabled, setGuidanceEnabled] = useState(false);
  const navigationEpoch = useRef(0);
  const guidanceSelectionKey = guidanceRoute?.selectionKey;
  const currentGuidanceScope = useCallback(
    () => JSON.stringify([navigationEpoch.current, guidanceSelectionKey?.()]),
    [guidanceSelectionKey],
  );
  const guidance = useDeskGuidance(
    client,
    guidanceRoute && { ...guidanceRoute, selectionKey: currentGuidanceScope },
    guidanceEnabled && !id,
    isActiveSurface,
  );
  const [editGuidance, setEditGuidance] = useState<{ field: GuidanceField; id: string; revision: number }>();
  const guidanceField =
    editGuidance &&
    editGuidance.id === guidance.state?.conversationId &&
    editGuidance.revision === guidance.state.contextRevision
      ? editGuidance.field
      : undefined;
  const [paidCommand, setPaidCommand] = useState<{
    kind: string;
    body: unknown;
    send: (key: string, authorization: CommercialAuthorization) => Promise<Execution>;
  }>();
  useEffect(() => {
    if (paidCommand?.kind !== 'start') return;
    const input = paidCommand.body as StartInput;
    if (
      piecePending ||
      (piece &&
        (piece.dirty || input.matterId !== piece.matterId || input.context?.draft?.versionId !== piece.versionId))
    )
      setPaidCommand(undefined);
  }, [piece, piecePending, paidCommand]);
  const [deliveries, setDeliveries] = useState<Delivery[]>([]),
    [reading, setReading] = useState<DocumentSource>(),
    [correction, setCorrection] = useState<Question>();
  const [side, setSide] = useState<{ open: boolean; tab: SideTab; source: number | null }>({
    open: false,
    tab: 'sources',
    source: null,
  });
  const generation = useRef(0),
    command = useRef<{ hash: string; key: string }>(),
    mounted = useRef(true);
  const submittedRun = useRef<string>();
  const [readAttempt, setReadAttempt] = useState(0);
  const events = useExecutionEvents(client, id, readAttempt);
  const denied = /ACCESS_REVOKED|UNAUTHENTICATED|NOT_FOUND/.test(error || events.error);
  const titles = useDocumentTitles(run?.matterId ?? null, Boolean(run) && !denied && !panel);
  const changeId = useCallback(
    (next: string | null, switched = false) => {
      setId(next);
      onExecutionChange(next, switched);
    },
    [onExecutionChange],
  );
  useEffect(() => {
    if (run && run.id === id) onConversationChange?.(run);
  }, [id, run, onConversationChange]);
  const fail = useCallback(
    (e: unknown) => setError(e instanceof ApiRequestError ? e.code : 'EXECUTION_UNAVAILABLE'),
    [],
  );
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  useEffect(() => {
    let active = true;
    if (authStatus !== 'authenticated') return;
    client
      .actions()
      .then((r) => {
        if (active) {
          setActions(r.actions);
          setAvailable(r.available);
          setClosedPilot(r.closedPilot ?? false);
          setCommercial(r.commercial === true && !r.closedPilot);
          setGuidanceEnabled(r.guidance === true && !r.closedPilot);
          onDeskEditorialAvailability?.(r.deskEditorial === true && !r.closedPilot);
        }
      })
      .catch((e) => {
        if (active) fail(e);
      });
    return () => {
      active = false;
    };
  }, [client, authStatus, fail, onDeskEditorialAvailability, readAttempt]);
  const [pastDeliveries, setPastDeliveries] = useState<{ delivery: Delivery; createdAt: string }[]>([]);
  const transcript = useRef<HTMLDivElement>(null);
  const historyLoaded = useRef('');
  const [historyUnavailable, setHistoryUnavailable] = useState(false);
  const resetSelection = useCallback(() => {
    navigationEpoch.current++;
    generation.current++;
    command.current = undefined;
    submittedRun.current = undefined;
    historyLoaded.current = '';
    setRun(undefined);
    setDeliveries([]);
    setPastDeliveries([]);
    setHistoryUnavailable(false);
    setReading(undefined);
    setCorrection(undefined);
    setPaidCommand(undefined);
    setBusy(false);
    setError('');
    setSide({ open: false, tab: 'sources', source: null });
  }, []);
  useLayoutEffect(() => {
    if (requestedExecutionId === undefined || requestedExecutionId === id) return;
    resetSelection();
    setId(requestedExecutionId);
  }, [requestedExecutionId, id, resetSelection]);
  useEffect(() => {
    const element = transcript.current;
    if (element) element.scrollTop = element.scrollHeight;
  }, [run?.id, run?.status, deliveries.length, pastDeliveries.length]);
  const refresh = useCallback(async () => {
    if (!id) return;
    const ticket = ++generation.current;
    try {
      let value = await client.get(id);
      for (let i = 0; value.successorId && !value.deliveryIds.length && i < 20; i++)
        value = await client.get(value.successorId);
      if (!mounted.current || ticket !== generation.current) return;
      if (value.id !== id) {
        if (submittedRun.current === id) submittedRun.current = value.id;
        setRun(undefined);
        setDeliveries([]);
        changeId(value.id);
        return;
      }
      setRun(value);
      const results = await Promise.all(value.deliveryIds.map((d) => client.delivery(d)));
      const prior = (value.history ?? []).filter((entry) => entry.executionId !== value.id);
      const historyKey = JSON.stringify([value.id, prior.map((entry) => entry.deliveryIds)]);
      if (historyKey !== historyLoaded.current) {
        const past = await Promise.allSettled(
          prior.flatMap((entry) =>
            entry.deliveryIds.map(async (deliveryId) => {
              const delivery = await client.delivery(deliveryId);
              return { delivery, createdAt: delivery.createdAt ?? entry.createdAt };
            }),
          ),
        );
        if (mounted.current && ticket === generation.current) {
          setPastDeliveries(past.flatMap((item) => (item.status === 'fulfilled' ? [item.value] : [])));
          setHistoryUnavailable(past.some((item) => item.status === 'rejected'));
          historyLoaded.current = historyKey;
        }
      }
      if (mounted.current && ticket === generation.current) setDeliveries(results);
    } catch (e) {
      if (mounted.current && ticket === generation.current) fail(e);
    }
  }, [client, id, changeId, fail]);
  useEffect(() => {
    void refresh();
  }, [refresh, events.cursor, readAttempt]);
  const invoke = async (kind: string, body: unknown, fn: (key: string) => Promise<Execution>) => {
    if (busy) return;
    const hash = JSON.stringify({ kind, id, body });
    if (command.current?.hash !== hash) command.current = { hash, key: crypto.randomUUID() };
    setBusy(true);
    setError('');
    const epoch = navigationEpoch.current;
    const target = selectionKey?.();
    const isCurrent = () => mounted.current && epoch === navigationEpoch.current && target === selectionKey?.();
    try {
      const value = await fn(command.current.key);
      if (!isCurrent()) return;
      generation.current++;
      command.current = undefined;
      submittedRun.current = value.id;
      setRun(value);
      setDeliveries([]);
      setCorrection(undefined);
      setPaidCommand(undefined);
      setSide((old) => ({ ...old, open: false, source: null }));
      changeId(value.id);
    } catch (e) {
      if (isCurrent()) fail(e);
    } finally {
      if (mounted.current && epoch === navigationEpoch.current) setBusy(false);
    }
  };
  const start = (input: StartInput, authorization?: CommercialAuthorization) => {
    if (commercial && authorization) {
      void invoke('start', { ...input, ...authorization }, (key) =>
        client.commercialStart({ ...input, ...authorization }, key),
      );
      return;
    }
    if (commercial) {
      setPaidCommand({
        kind: 'start',
        body: input,
        send: (key, authorization) => client.commercialStart({ ...input, ...authorization }, key),
      });
      return;
    }
    void invoke('start', input, (key) => client.start(input, key));
  };
  const onAnswer = (answer: Answer) => {
    if (run) {
      if (commercial) {
        setPaidCommand({
          kind: correction ? 'correction' : 'answer',
          body: answer,
          send: (key, authorization) =>
            correction
              ? client.correct(run.id, { ...answer, ...authorization }, key)
              : client.answer(run.id, { ...answer, ...authorization }, key),
        });
        return;
      }
      void invoke(correction ? 'correction' : 'answer', answer, (key) =>
        correction ? client.correct(run.id, answer, key) : client.answer(run.id, answer, key),
      );
    }
  };
  const newWork = () => {
    resetSelection();
    changeId(null, true);
  };
  const openExecution = (next: string) => {
    if (busy || next === id) return;
    resetSelection();
    changeId(next, true);
  };
  const currentStatus = events.executionId === id && events.status ? events.status : (run?.status ?? '');
  const currentQuestion =
    correction ?? (currentStatus === 'WAITING_USER' ? (events.question ?? run?.question ?? null) : null);
  const active = ['QUEUED', 'RUNNING'].includes(currentStatus);
  const history = useConversationHistory({
    client,
    enabled: !panel && authStatus === 'authenticated' && closedPilot === false,
    id,
    matterId: run?.matterId ?? null,
    status: currentStatus,
    busy,
    epoch: navigationEpoch,
    onNew: newWork,
  });

  const shownError = error || (events.executionId === id ? events.error : '');
  const interrupted = currentStatus === 'FAILED' || currentStatus === 'CANCELLED';
  const reconciliation = events.executionId === id && events.reconciliation;
  const results = useMemo(
    () => deliveries.map((delivery) => ({ delivery, view: presentDelivery(delivery.delivery) })),
    [deliveries],
  );
  const latest = results.at(-1);
  const openedPiece = useRef<string>();
  useEffect(() => {
    if (!isActiveSurface || denied || !run || run.id !== id || !latest || run.status !== 'COMPLETED') return;
    const url = editorLink(run, latest.delivery);
    if (url && openedPiece.current !== latest.delivery.id) {
      openedPiece.current = latest.delivery.id;
      onEditor(url, submittedRun.current !== run.id);
    }
  }, [isActiveSurface, denied, id, run, latest, onEditor]);
  const reevaluate = Boolean(run?.requiresReevaluation);
  // Without a result there is nothing to open: keep the lawyer's own text in view after a failure or revocation.
  const showSide = side.open || denied || (!latest && ['FAILED', 'CANCELLED'].includes(currentStatus));
  const canFollowUp = Boolean(
    run && !closedPilot && !denied && !reevaluate && !active && currentStatus === 'COMPLETED' && !correction,
  );
  const draftCandidate = deliveries.find((d) => d.draftId && d.versionId);
  if (authStatus !== 'authenticated')
    return (
      <div className="page-container py-10">
        <h1 className="font-editorial text-3xl">Trabalho</h1>
        <p>Entre na sua conta para iniciar e recuperar seu trabalho.</p>
      </div>
    );
  const landing = !run && !id;
  // Tema gelo: o andamento vira a lista de etapas do trabalho (V3).
  const ice = activeTheme() === 'gelo';
  const centered = ice && landing && closedPilot === false && !guidance.id && !piece;
  const paidBar = (kinds: 'start' | 'other') =>
    commercial &&
    paidCommand &&
    !denied &&
    (kinds === 'start') === (paidCommand.kind === 'start') && (
      <CommercialAuthorizationPanel
        client={client}
        busy={busy}
        onBack={() => setPaidCommand(undefined)}
        onConfirm={(authorization) =>
          void invoke(paidCommand.kind, { body: paidCommand.body, ...authorization }, (key) =>
            paidCommand.send(key, authorization),
          )
        }
      />
    );
  const failureMessage = statusText('FAILED', shownError);
  const notices = (
    <>
      {panel && !denied && (shownError || currentStatus === 'FAILED') ? (
        <div role="alert" className="work-error" data-chat-update>
          <p>{failureMessage}</p>
          {reconciliation && (
            <p>
              {shownError !== 'RECONCILIATION_REQUIRED' && 'Esta execução precisa de conferência. '}Não haverá reenvio
              automático.
            </p>
          )}
          {(closedPilot === undefined || (id && !run) || shownError === 'EXECUTION_UNAVAILABLE') && (
            <button
              className="outline"
              disabled={busy}
              onClick={() => {
                setError('');
                setReadAttempt((value) => value + 1);
              }}
            >
              Recarregar Mesa
            </button>
          )}
        </div>
      ) : (
        shownError && (
          <p role="alert" className="break-words rounded-xl border border-amber-300 bg-amber-50 p-4">
            {statusText('FAILED', shownError)}{' '}
            {!shownError.match(
              /ACCESS|BUDGET|BALANCE|FUNDS|NOT_FOUND|APPROVED_|ATTACHMENT_TOO_LARGE|ALREADY_ANALYZED|COMMERCIAL_|TASK_CONTEXT_LIMIT|TURN_LIMIT_EXCEEDED|RECONCILIATION_REQUIRED/,
            ) && 'O serviço está indisponível. Seu pedido permanece nesta tela.'}
          </p>
        )
      )}
      {closedPilot && (
        <ClosedPilotPanel
          client={client}
          executionId={run?.id}
          refreshKey={`${currentStatus}:${events.cursor}`}
          active={active || currentStatus === 'WAITING_USER'}
          onStarted={(execution) => {
            submittedRun.current = execution.id;
            setRun(execution);
            setDeliveries([]);
            changeId(execution.id);
          }}
        />
      )}
    </>
  );
  const guide = (
    <>
      {guidance.id && (
        <GuidancePanel
          guidance={guidance}
          field={guidanceField}
          blocked={busy || Boolean(paidCommand)}
          onEdit={(field) =>
            setEditGuidance(
              field && guidance.state
                ? { field, id: guidance.state.conversationId, revision: guidance.state.contextRevision }
                : undefined,
            )
          }
        />
      )}
    </>
  );
  const conversation = run && (
    <>
      {reevaluate && <ReevaluationNotice runId={run.id} currentExecutionId={run.currentExecutionId} />}
      {!denied && historyUnavailable && (
        <p className="text-xs text-muted">Algumas respostas anteriores estão indisponíveis.</p>
      )}
      <Conversation
        inPanel={Boolean(panel)}
        deliveries={!denied ? pastResponses(pastDeliveries) : []}
        question={closedPilot || denied || reevaluate ? null : currentQuestion}
        messages={run.messages}
        busy={busy || Boolean(paidCommand)}
        onAnswer={onAnswer}
        onCorrect={
          !closedPilot && !active && !reevaluate && !run.successorId && currentStatus === 'COMPLETED'
            ? (q) => {
                if (!busy && !paidCommand) setCorrection({ ...q, contextRevision: run.contextRevision });
              }
            : undefined
        }
      />
      {paidBar('other')}
      {active && (
        <WorkingIndicator
          cancelRequested={run.cancelRequested}
          busy={busy}
          onCancel={() => void invoke('cancel', {}, (key) => client.cancel(run.id, key))}
        />
      )}
      {panel && notices}
      {!panel && reconciliation && (
        <p role="status">
          O trabalho precisa de conferência antes de outra tentativa. O consumo eventualmente ocorrido não é repetido
          automaticamente.
        </p>
      )}
      {!denied &&
        !busy &&
        results.map(({ delivery, view }) => (
          <ResultCard
            key={delivery.id}
            compact
            assistant={panel?.assistant}
            run={run}
            delivery={delivery}
            view={view}
            activeSource={side.open && latest?.delivery.id === delivery.id ? side.source : null}
            onSource={(n) =>
              panel ? panel.onSources(delivery.id, n) : setSide({ open: true, tab: 'sources', source: n })
            }
            onPending={() =>
              panel ? panel.onSources(delivery.id) : setSide({ open: true, tab: 'pending', source: null })
            }
            onSources={() =>
              panel ? panel.onSources(delivery.id) : setSide({ open: true, tab: 'sources', source: null })
            }
            onEditor={onEditor}
            receipt={
              commercial && delivery.id === latest?.delivery.id ? (
                <CommercialReceiptPanel
                  client={client}
                  executionId={run.id}
                  refreshKey={`${currentStatus}:${events.cursor}`}
                />
              ) : undefined
            }
          />
        ))}
      {commercial && !denied && !results.length && !active && (
        <CommercialReceiptPanel client={client} executionId={run.id} refreshKey={`${currentStatus}:${events.cursor}`} />
      )}
      {!closedPilot &&
        ['FAILED', 'CANCELLED'].includes(currentStatus) &&
        !reevaluate &&
        !denied &&
        !reconciliation &&
        (!panel || events.status === currentStatus) && (
          <button
            className="btn-primary min-h-11"
            disabled={busy || Boolean(paidCommand)}
            onClick={() =>
              commercial
                ? setPaidCommand({
                    kind: 'continue',
                    body: {},
                    send: (key, authorization) => client.continue(run.id, key, authorization),
                  })
                : void invoke('continue', {}, (key) => client.continue(run.id, key))
            }
          >
            Continuar trabalho
          </button>
        )}
      {run.matterId &&
        !denied &&
        !closedPilot &&
        !active &&
        (!canFollowUp || /APPROVED_CONTEXT_CHANGED|APPROVED_FACT_REQUIRED/.test(shownError)) && (
          <EvidenceChangesPanel key={run.matterId} matterId={run.matterId} disabled={busy} />
        )}
    </>
  );
  if (panel) {
    const waiting = Boolean(guidance.id && (!guidance.state || guidance.state.question || guidanceField));
    const independent = Boolean(run && run.id === id && interrupted && !reevaluate && !denied && !closedPilot);
    return panel.render({
      client,
      commercial,
      busy: busy || Boolean(paidCommand) || guidance.busy,
      available: isActiveSurface && available,
      compose: closedPilot === false && !denied && ((landing && !waiting) || canFollowUp || independent),
      independent,
      reviewing: Boolean(paidCommand),
      problem: shownError,
      landing: landing && !guidance.id && closedPilot === false,
      conversation: (
        <>
          {(!run || denied) && notices}
          {guide}
          {!denied && conversation}
          {paidBar('start')}
        </>
      ),
      run: denied ? undefined : run,
      guidance: guidance.state,
      results: denied ? [] : results,
      status: currentStatus,
      submit: start,
    });
  }
  return (
    <div
      data-agentic-workspace
      aria-busy={busy}
      // Mesa vazia no gelo: a área ocupa a altura visível (menos a barra de cima) para a caixa ficar no centro.
      className={`flex h-full min-h-0 min-w-0 flex-col px-4 py-3 text-ink-soft ${centered ? 'min-h-[calc(100dvh-3rem)]' : ''}`}
    >
      <div className="flex min-h-0 flex-1 flex-col">
        <div className="flex min-h-0 min-w-0 flex-1 flex-col space-y-4">
          <ConversationHistoryView
            history={history}
            enabled={closedPilot === false}
            container={historyContainer}
            onNew={newWork}
            onOpen={openExecution}
          />
          {/* Gelo, Mesa vazia (27/11): espaços flexíveis acima e abaixo põem saudação e caixa de pedido no centro. */}
          {centered && <div aria-hidden="true" className="flex-1" />}
          <WorkspaceHeader
            centered={centered}
            landing={landing}
            guided={Boolean(guidance.id)}
            hasPiece={Boolean(piece)}
            busy={busy}
            onNew={newWork}
            showNew={!ice}
          />
          <p
            role="status"
            aria-label="Andamento"
            aria-live="polite"
            className={!ice && (active || shownError) ? 'text-sm text-muted' : 'sr-only'}
          >
            {statusText(currentStatus, shownError)}
          </p>
          {ice && !landing && (
            <WorkStages
              stages={workStages({
                status: currentStatus,
                sources: events.executionId === id ? events.sources : 0,
                deliveries: deliveries.length,
                error: shownError,
              })}
            />
          )}
          {showSide && !side.open && (
            <button
              className="text-sm underline"
              type="button"
              onClick={() => setSide((old) => ({ ...old, open: true }))}
            >
              Ver contexto preservado
            </button>
          )}
          {notices}
          {closedPilot === false && landing && (
            <div
              className={`mx-auto w-full ${centered ? 'max-w-[680px]' : 'max-w-3xl'} space-y-4 ${guidance.id ? 'min-h-0 overflow-y-auto px-1 pb-3' : ''}`}
            >
              {guide}
              <Composer
                key={navigationEpoch.current}
                client={client}
                piece={piece}
                piecePending={piecePending}
                request={request}
                actions={actions}
                commercial={commercial}
                authorizeOnSend
                busy={busy || Boolean(paidCommand)}
                available={isActiveSurface && available}
                onFail={fail}
                onSubmit={start}
                onGuide={guidanceEnabled ? guidance.start : undefined}
                guidanceId={guidance.id}
                guidanceState={guidance.state}
                guidanceBusy={guidance.busy}
                guidanceEditing={Boolean(guidanceField)}
                guidanceError={!guidance.id ? guidance.feedback : undefined}
              />
              {!guidance.id && emptyState}
              {paidBar('start')}
            </div>
          )}
          {centered && <div aria-hidden="true" className="flex-[1.2]" />}
          {run && (
            <div className="min-h-0 flex-1 grid gap-6">
              <div className="mx-auto flex min-h-0 w-full min-w-0 max-w-3xl flex-col">
                <div ref={transcript} data-chat-transcript className="space-y-5 min-h-0 flex-1 overflow-y-auto pr-1">
                  {conversation}
                </div>
                {canFollowUp && (
                  <div className="shrink-0 space-y-4 pt-3">
                    <Composer
                      key={`${navigationEpoch.current}:${run.id}:${run.contextRevision}`}
                      client={client}
                      piece={piece}
                      piecePending={piecePending}
                      request={request}
                      actions={actions}
                      commercial={commercial}
                      authorizeOnSend
                      busy={busy || Boolean(paidCommand)}
                      available={isActiveSurface && available}
                      followUp={{
                        conversationId: run.conversationId,
                        contextRevision: run.contextRevision,
                        text: run.context.text,
                        matterId: run.matterId,
                        documents: run.context.documents,
                        draft: run.context.draft,
                        draftCandidate: draftCandidate
                          ? { draftId: draftCandidate.draftId!, versionId: draftCandidate.versionId! }
                          : undefined,
                      }}
                      onFail={fail}
                      onSubmit={start}
                    />
                    {paidBar('start')}
                  </div>
                )}
              </div>
              {showSide && side.open && (
                <SupportingSurface modal onClose={() => setSide((old) => ({ ...old, open: false, source: null }))}>
                  <SideTable
                    tab={side.tab}
                    onTab={(tab) => setSide((old) => ({ ...old, tab }))}
                    onClose={() => setSide((old) => ({ ...old, open: false, source: null }))}
                    view={denied ? undefined : latest?.view}
                    activeSource={side.source}
                    run={run}
                    context={denied ? { text: run.context.text, origin: 'USER', documents: [] } : run.context}
                    titles={denied ? {} : titles}
                    onRead={(source) => {
                      setSide((old) => ({ ...old, open: false, source: null }));
                      setReading(source);
                    }}
                    onEditor={(url) => {
                      setSide((old) => ({ ...old, open: false, source: null }));
                      onEditor(url);
                    }}
                    contextOnly={denied || !latest}
                  />
                </SupportingSurface>
              )}
            </div>
          )}
          {reading && !denied && (
            <DocumentReaderDialog source={reading} token="" onClose={() => setReading(undefined)} />
          )}
        </div>
      </div>
    </div>
  );
}
