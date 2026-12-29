import type { DeskPiece, DeskRequest } from './desk-model';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ATTACHMENTS_ENABLED } from '../config/site-capabilities';
import { AttachButton, AttachmentChips } from './AttachmentChips';
import { attachmentContext, hasReadingAttachment } from './attachments';
import { useAttachments } from './use-attachments';
import { ApiRequestError } from '../api-client';
import type { WorkspaceClient, StartInput } from './client';
import { reais, type CommercialAuthorization, type CommercialQuote } from './commercial-model';
import type { ActionId, Context, PublicAction } from './execution-model';
import type { GuidanceStart, GuidanceState } from './guidance-model';

export interface ComposerFollowUp {
  conversationId: string;
  contextRevision: number;
  text: string;
  matterId: string | null;
  documents: Context['documents'];
  draft?: Context['draft'];
  /** The draft this result produced; offered when the next action is a review of it. */
  draftCandidate?: Context['draft'];
  action?: ActionId;
}

/** One request box. Regra do mínimo (26/11/2026): só texto, anexo e Enviar. */
export function Composer({
  client,
  actions,
  commercial,
  authorizeOnSend = false,
  busy,
  available,
  followUp,
  piece,
  piecePending = false,
  request,
  onFail,
  onSubmit,
  onGuide,
  guidanceId,
  guidanceState,
  guidanceBusy = false,
  guidanceEditing = false,
  guidanceError,
}: {
  client: WorkspaceClient;
  actions: PublicAction[];
  commercial: boolean;
  authorizeOnSend?: boolean;
  busy: boolean;
  available: boolean;
  followUp?: ComposerFollowUp;
  piece?: DeskPiece | null;
  piecePending?: boolean;
  request?: DeskRequest;
  onFail: (error: unknown) => void;
  onSubmit: (input: StartInput, authorization?: CommercialAuthorization) => void;
  onGuide?: (input: GuidanceStart) => void;
  guidanceId?: string;
  guidanceState?: GuidanceState;
  guidanceBusy?: boolean;
  guidanceEditing?: boolean;
  guidanceError?: string;
}) {
  const [objective, setObjective] = useState<string>();
  const attachments = useAttachments();
  const reading = ATTACHMENTS_ENABLED && hasReadingAttachment(attachments.items);
  const [descriptionOpen, setDescriptionOpen] = useState(false);
  const lastGuidance = useRef<string>();
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const wasGuided = useRef(false);
  useEffect(() => {
    if (!guidanceId && wasGuided.current && document.activeElement === document.body) inputRef.current?.focus();
    wasGuided.current = Boolean(guidanceId);
  }, [guidanceId]);
  useEffect(() => {
    if (!guidanceState || lastGuidance.current === guidanceState.conversationId) return;
    lastGuidance.current = guidanceState.conversationId;
    setObjective(guidanceState.objective || undefined);
    setDescriptionOpen(false);
  }, [guidanceState]);
  useEffect(() => {
    if (request) {
      setObjective(request.text);
      inputRef.current?.focus();
    }
  }, [request]);

  const [quoteFailed, setQuoteFailed] = useState(false);
  const [quote, setQuote] = useState<CommercialQuote>();

  useEffect(() => {
    if (!commercial) return;
    let active = true;
    client
      .commercialQuote()
      .then((value) => active && setQuote(value))
      .catch(() => active && setQuoteFailed(true));
    return () => {
      active = false;
    };
  }, [client, commercial]);

  const description = guidanceState?.description;
  const message = objective ?? (description && description.length <= 15000 ? description : '');
  const goal = message.trim();
  // O campo cresce com o texto, sem barra de rolagem, até 60% da altura da tela.
  useLayoutEffect(() => {
    const field = inputRef.current;
    if (!field) return;
    field.style.height = 'auto';
    field.style.height = `${field.scrollHeight}px`;
  }, [message, descriptionOpen]);

  // One visible message supplies the written context; existing conversations retain theirs.
  const inheritedText = followUp?.text ?? '';
  const text = inheritedText || goal;
  const selected = followUp?.documents ?? [];
  const selectedDraft = followUp?.draft;
  const followUpMatter = followUp?.matterId ?? '';

  const [preparing, setPreparing] = useState(false);
  const preparation = useRef(0);
  useLayoutEffect(() => {
    const ticket = preparation.current;
    return () => {
      preparation.current = ticket + 1;
    };
  }, [available]);

  const conversationMatter = guidanceState ? guidanceState.matterId : followUp?.matterId;
  const pieceConflict = Boolean(
    piece && conversationMatter !== undefined && (piece.matterId || null) !== conversationMatter,
  );
  const guided = Boolean(guidanceId);
  const canSendGuide = Boolean(guidanceState && !guidanceState.question && !guidanceEditing);
  const authorization =
    commercial && authorizeOnSend && quote
      ? { confirmed: true as const, policyVersion: quote.policyVersion }
      : undefined;

  const send = async () => {
    if (!goal || busy || preparing || !available || piecePending || pieceConflict || guidanceBusy || reading) return;
    if (commercial && authorizeOnSend && (!quote || quote.availableCents < quote.maxCostCents)) return;
    if (guided && !canSendGuide) return;
    const ticket = preparation.current;
    const index = window.history.state?.forgelexIndex;
    const isCurrent = () => ticket === preparation.current && index === window.history.state?.forgelexIndex;
    setPreparing(true);
    try {
      const currentPiece = piece?.prepare ? await piece.prepare() : piece;
      if (!isCurrent()) return;
      if (currentPiece?.dirty) throw new Error('A peça ainda está sendo atualizada.');
      const conversation = guidanceState ?? followUp;
      const matterId = currentPiece ? currentPiece.matterId : conversation ? (conversation.matterId ?? '') : '';
      if (conversation && (matterId || null) !== conversation.matterId)
        throw new Error('A peça pertence a outro caso.');
      const actionId = guidanceState
        ? actions.find((item) => item.id === guidanceState.decisions.action.value)?.id
        : followUp?.action;
      const draft = currentPiece
        ? currentPiece.draftId && currentPiece.versionId
          ? { draftId: currentPiece.draftId, versionId: currentPiece.versionId }
          : undefined
        : selectedDraft;
      // Anexos (U5): só o texto extraído segue com o pedido, somado ao contexto escrito.
      const attached = ATTACHMENTS_ENABLED ? attachmentContext(attachments.items) : '';
      const contextText = (base: string, block = attached) => [base, block].filter(Boolean).join('\n\n');
      const pieceDiffersFromFollowUp = Boolean(currentPiece && currentPiece.matterId !== followUpMatter);
      const build = (block: string): StartInput => ({
        objective: goal,
        ...(actionId ? { actionId } : {}),
        ...(conversation
          ? { conversationId: conversation.conversationId, contextRevision: conversation.contextRevision }
          : {}),
        ...(followUp && !guided ? { useGuidance: false } : {}),
        ...(matterId ? { matterId } : {}),
        ...(!guided || currentPiece || selected.length || draft || block
          ? {
              context: {
                text: contextText(
                  currentPiece?.localText
                    ? `Peça aberta (conteúdo do usuário):\n${currentPiece.localText}`
                    : pieceDiffersFromFollowUp
                      ? goal
                      : text,
                  block,
                ),
                origin: pieceDiffersFromFollowUp
                  ? 'USER'
                  : selected.length
                    ? text.trim()
                      ? 'MIXED'
                      : 'DOCUMENT'
                    : 'USER',
                documents: pieceDiffersFromFollowUp ? [] : selected,
                ...(draft ? { draft } : {}),
                ...(currentPiece?.editSelection && currentPiece.editSelection.versionId === draft?.versionId
                  ? { deskEdit: currentPiece.editSelection }
                  : {}),
              },
            }
          : {}),
      });
      const base = currentPiece?.localText ? `Peça aberta (conteúdo do usuário):\n${currentPiece.localText}` : text;
      if (attached && contextText(base, attached).length > 100_000) {
        throw new ApiRequestError('Anexo grande demais.', 'ATTACHMENT_TOO_LARGE', 400);
      }
      onSubmit(build(attached), authorization);
      attachments.clear();
    } catch (error) {
      if (isCurrent()) onFail(error);
    } finally {
      setPreparing(false);
    }
  };

  if (guided && !guidanceState) return null;
  const pendingQuestion = guidanceEditing || Boolean(guidanceState?.question);
  return (
    <section aria-label="Novo pedido" className="space-y-3">
      {piece && !pieceConflict && (!guided || canSendGuide) && (
        <p className="text-xs text-subtle">{`Sobre a peça: ${piece.title}`} · Ao enviar, uso o texto aberto.</p>
      )}
      {piece?.editSelection && !pieceConflict && (
        <div className="flex items-start gap-2 text-sm text-ink-soft">
          <span className="min-w-0 flex-1 truncate">Trecho para editar · {piece.editSelection.before}</span>
          <button type="button" className="shrink-0 underline" onClick={piece.clearEditSelection}>
            Retirar seleção
          </button>
        </div>
      )}
      {piecePending && (
        <p role="status" className="text-xs text-muted">
          A peça selecionada precisa estar disponível para enviar.
        </p>
      )}
      {pieceConflict && (
        <p role="status" className="text-xs text-muted">
          Abra uma nova conversa para trabalhar com a peça de outro caso.
        </p>
      )}
      {pendingQuestion && !descriptionOpen && (goal || !guidanceState?.question?.allowFreeText) && (
        <button
          type="button"
          className="min-h-11 lg:min-h-9 rounded-lg px-2 text-sm lg:text-[13px] font-medium text-accent-strong hover:bg-canvas"
          onClick={() => {
            setDescriptionOpen(true);
            requestAnimationFrame(() => inputRef.current?.focus());
          }}
        >
          {goal ? 'Editar descrição do pedido' : 'Descrever o pedido'}
        </button>
      )}
      <div
        hidden={pendingQuestion && !descriptionOpen}
        role="group"
        aria-label="Mensagem"
        className="space-y-2 rounded-3xl border border-line-subtle bg-white p-4 shadow-[0_1px_2px_rgb(var(--fl-shadow-ink)/0.04),0_12px_32px_-16px_rgb(var(--fl-shadow-ink)/0.18)] transition-shadow has-[textarea:focus-visible]:border-accent-strong has-[textarea:focus-visible]:ring-1 has-[textarea:focus-visible]:ring-accent-strong"
      >
        <textarea
          ref={inputRef}
          aria-label="O que você precisa fazer?"
          className="max-h-[60dvh] min-h-[7rem] w-full resize-none overflow-y-auto border-0 bg-transparent p-1 text-[1.0625rem] leading-7 text-ink placeholder:text-subtle focus-visible:outline-none"
          maxLength={15000}
          rows={guided ? 3 : 4}
          value={message}
          onChange={(e) => setObjective(e.target.value)}
          placeholder={
            guided
              ? 'Descreva o que você precisa resolver…'
              : followUp
                ? 'Peça um ajuste, pesquise fundamentos ou revise o texto…'
                : 'Descreva o que você precisa. Você pode incluir a peça e as fontes do pedido.'
          }
        />
        {ATTACHMENTS_ENABLED && (
          <AttachmentChips
            attachments={attachments.items}
            notice={attachments.notice}
            busy={busy || preparing}
            onReplace={attachments.replace}
            onRemove={attachments.remove}
            onRecognize={(id) => void attachments.recognize(id)}
            onCancelRecognize={attachments.cancelRecognize}
            onEdit={attachments.edit}
          />
        )}
        <div className="flex flex-wrap items-center gap-x-1 gap-y-0">
          {ATTACHMENTS_ENABLED && (
            <AttachButton disabled={busy || preparing} count={attachments.items.length} onFiles={attachments.add} />
          )}
          {(!guided || canSendGuide) && (
            <button
              type="button"
              className="btn-primary ml-auto min-h-11 lg:min-h-9 rounded-full disabled:cursor-default disabled:opacity-50"
              disabled={
                busy ||
                preparing ||
                piecePending ||
                pieceConflict ||
                guidanceBusy ||
                !available ||
                reading ||
                !goal ||
                (commercial && authorizeOnSend && (!quote || quote.availableCents < quote.maxCostCents))
              }
              onClick={() => void send()}
            >
              Enviar
            </button>
          )}
        </div>
      </div>
      {commercial && !quote && (
        <p role="status" className="px-2 text-xs text-muted">
          {quoteFailed ? 'Preço indisponível. Recarregue a página para consultar novamente.' : 'Consultando preço…'}
        </p>
      )}
      {commercial && quote && (
        <p className="px-2 text-xs leading-5 text-muted">
          Até {reais(quote.maxCostCents)} por trabalho (o não usado é devolvido) · Saldo {reais(quote.availableCents)}
          {quote.availableCents < quote.maxCostCents && (
            <strong className="font-semibold text-ink-soft"> · Saldo insuficiente</strong>
          )}{' '}
          · Processado por IA ·{' '}
          <a href="/legal/privacidade.html" target="_blank" rel="noreferrer" className="underline">
            Privacidade
          </a>
        </p>
      )}

      {!guided && onGuide && (
        <div className="space-y-1">
          {guidanceBusy && (
            <p role="status" className="text-sm text-ink-soft">
              Preparando seu pedido…
            </p>
          )}
          {guidanceError && (
            <p role="alert" className="text-sm text-ink-soft">
              {guidanceError}
            </p>
          )}
        </div>
      )}
      {!available && <p className="text-sm text-muted">O processamento deste trabalho ainda não está disponível.</p>}
    </section>
  );
}
