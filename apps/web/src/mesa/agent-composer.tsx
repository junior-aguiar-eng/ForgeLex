import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ArrowUp, ChevronDown, FileText, Paperclip, SearchCheck, Sparkles, X } from 'lucide-react';
import { AttachButton, AttachmentChips } from '../agentic-workspace/AttachmentChips';
import { useAttachments } from '../agentic-workspace/use-attachments';
import { CommercialPriceReview } from '../agentic-workspace/CommercialPanel';
import { reais, type CommercialAuthorization, type CommercialQuote } from '../agentic-workspace/commercial-model';
import type { AgentSession } from '../screens/AgenticWorkspaceScreen';
import { DocumentReaderDialog } from '../components/DocumentReaderDialog';
import { ATTACHMENTS_ENABLED } from '../config/site-capabilities';
import { useApp } from '../context/AppContext';
import { requestApi } from '../api-client';
import { IconButton, MesaDialog } from './controls';
import type { AgentPanelProps } from './AgentPanel';
import { agentRequest, contextLimit, writtenContext, type AgentDocument } from './agent-request';

type Dialog = 'Materiais do pedido' | 'Conferir e enviar';

export function AgentComposer({
  desk,
  session,
  documents,
  documentsError,
  selected,
  toggle,
  onMaterials,
}: {
  desk: AgentPanelProps;
  session: AgentSession;
  documents: AgentDocument[];
  documentsError: boolean;
  selected: string[];
  toggle(id: string): void;
  onMaterials(open: boolean): void;
}) {
  const { getDeskSelection } = useApp();
  const { piece, selection, request } = desk;
  const { matterId } = selection;
  const { run, guidance, client, commercial } = session;
  const [message, setMessage] = useState(session.independent ? '' : guidance?.objective || '');
  const [dialog, setDialog] = useState<Dialog>();
  const [preview, setPreview] = useState<string>();
  const [quote, setQuote] = useState<CommercialQuote>();
  const [priceFailed, setPriceFailed] = useState(false);
  const [omit, setOmit] = useState(false);
  const [usePrevious, setUsePrevious] = useState(false);
  const [preparing, setPreparing] = useState(false);
  const [error, setError] = useState('');
  const [pinned, setPinned] = useState<Record<string, string>>({});
  const [pinError, setPinError] = useState(false);
  const input = useRef<HTMLTextAreaElement>(null);
  const attachments = useAttachments();
  const { active, revision } = desk;
  const sending = dialog === 'Conferir e enviar';
  const show = active && !!dialog;
  const include = Boolean(piece) && !omit;
  const snippet = include ? piece?.editSelection : undefined;
  const busy = preparing || session.busy || desk.busy;
  const previousText = usePrevious ? run?.context.text : undefined;
  const limit =
    message.trim().length > 15000
      ? 'O pedido passa de 15.000 caracteres. Mantenha as instruções aqui e anexe o texto longo em Materiais.'
      : attachments.items.find((item) => item.pdf && !item.text)?.message ||
        contextLimit(writtenContext(message, previousText, include ? piece?.localText : undefined, attachments.items));
  const unavailable =
    busy ||
    !!limit ||
    !message.trim() ||
    !session.available ||
    Boolean(piece?.loadingSelection || (selection.draftId && !piece));
  const blocked =
    unavailable ||
    attachments.items.some((item) => item.status !== 'done' || !item.text.trim()) ||
    selected.some((id) => !pinned[id] || !documents.some((doc) => doc.id === id));
  const count = selected.length + attachments.items.length;
  const mounted = useRef(false);
  const unsent = !!message.trim() || attachments.items.length > 0;
  useEffect(() => {
    if (!unsent) return;
    const protect = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', protect);
    return () => window.removeEventListener('beforeunload', protect);
  }, [unsent]);
  useLayoutEffect(() => {
    mounted.current = active;
    return () => {
      mounted.current = false;
    };
  }, [active]);
  useEffect(() => {
    onMaterials(show);
    return () => onMaterials(false);
  }, [onMaterials, show]);
  useEffect(() => {
    if (!request) return;
    setMessage(request.text);
    setOmit(false);
    input.current?.focus();
  }, [request]);
  useEffect(() => {
    if (!commercial || !active) return;
    let current = true;
    setPriceFailed(false);
    setQuote(undefined);
    client.commercialQuote().then(
      (value) => {
        if (current) setQuote(value);
      },
      () => {
        if (current) setPriceFailed(true);
      },
    );
    return () => {
      current = false;
    };
  }, [active, client, commercial, sending]);

  // Pin only the selected versions, not every document in the case.
  useEffect(() => {
    setPinned({});
    setPinError(false);
    if (!matterId || !selected.length) return;
    const controller = new AbortController();
    const read = async (id: string) => {
      const bundle = await requestApi<{ version: { id: string } }>(
        `/api/v2/matters/${encodeURIComponent(matterId)}/documents/${encodeURIComponent(id)}`,
        { signal: controller.signal, cache: 'no-store' },
        { sessionOnly: true },
      );
      return [id, bundle.version.id];
    };
    void Promise.all(selected.map(read)).then(
      (pairs) => {
        if (!controller.signal.aborted) setPinned(Object.fromEntries(pairs));
      },
      () => {
        if (!controller.signal.aborted) setPinError(true);
      },
    );
    return () => controller.abort();
  }, [matterId, revision, selected]);

  const open = (name: Dialog) => {
    setError('');
    setDialog(name);
  };
  const send = async (authorization?: CommercialAuthorization) => {
    if (!sending || blocked || (commercial && (!authorization || authorization.policyVersion !== quote?.policyVersion)))
      return;
    const index = window.history.state?.forgelexIndex;
    setPreparing(true);
    setError('');
    try {
      const target = include ? (piece?.prepare ? await piece.prepare() : piece) : null;
      const current = getDeskSelection();
      if (
        !mounted.current ||
        index !== window.history.state?.forgelexIndex ||
        current.matterId !== matterId ||
        current.executionId !== selection.executionId ||
        (target?.draftId && current.draftId && current.draftId !== target.draftId)
      )
        return;
      if (snippet && !target?.editSelection) throw new Error('A versão mudou. Confira a seleção e envie novamente.');
      const request = agentRequest({
        message,
        matterId,
        piece: target,
        conversation: session.independent ? undefined : (run ?? guidance),
        guided: !session.independent && Boolean(guidance),
        previousText,
        documents: selected.map((documentId) => ({ documentId, versionId: pinned[documentId] })),
        attachments: attachments.items,
      });
      setDialog(undefined);
      session.submit(request, authorization);
    } catch (e) {
      if (mounted.current) setError(e instanceof Error ? e.message : 'Não foi possível preparar os materiais.');
    } finally {
      if (mounted.current) setPreparing(false);
    }
  };
  return (
    <>
      {session.independent ? (
        <small className="recovery-hint">Novo pedido em outra conversa. Confira os materiais antes de enviar.</small>
      ) : (
        <div className="quick">
          <button
            onClick={() => {
              setMessage((old) => old || 'Ajuste ' + (snippet ? 'o trecho selecionado' : 'o texto') + ': ');
              input.current?.focus();
            }}
          >
            <Sparkles />
            Pedir ajuste
          </button>
          <button onClick={() => desk.onPanel('Conferência')}>
            <SearchCheck />
            Conferir fontes
          </button>
        </div>
      )}
      {!show && limit && (
        <p className="material-limit" role="alert">
          {limit}
        </p>
      )}
      <div className="compose">
        {snippet && (
          <div className="mini">
            <span>{snippet.before}</span>
            <IconButton label="Limpar trecho" onClick={piece?.clearEditSelection}>
              <X />
            </IconButton>
          </div>
        )}
        <textarea
          ref={input}
          aria-label="Pedido ao agente"
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          rows={2}
          placeholder={session.independent ? 'Escreva um novo pedido…' : 'Peça um ajuste ou faça uma pergunta…'}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing && !unavailable) {
              event.preventDefault();
              open('Conferir e enviar');
            }
          }}
        />
        <div className="row">
          <button
            className="context"
            aria-label="Materiais do pedido"
            aria-haspopup="dialog"
            onClick={() => open('Materiais do pedido')}
          >
            {ATTACHMENTS_ENABLED ? <Paperclip /> : <FileText />}
            <span>
              {include
                ? piece?.title +
                  (piece?.dirty
                    ? ' · edição local'
                    : desk.details?.currentVersion
                      ? ' · v' + desk.details.currentVersion.version.versionNumber
                      : '')
                : 'Materiais'}
            </span>
            {count > 0 && ' + ' + count}
            <ChevronDown />
          </button>
          <IconButton
            className="send primary"
            disabled={unavailable}
            label="Enviar pedido"
            onClick={() => open('Conferir e enviar')}
          >
            <ArrowUp />
          </IconButton>
        </div>
      </div>
      <small className="free" role="status">
        {!session.available
          ? 'Processamento indisponível'
          : commercial
            ? quote
              ? `Até ${reais(quote.maxCostCents)} · Saldo ${reais(quote.availableCents)}`
              : priceFailed
                ? 'Preço indisponível'
                : 'Consultando preço…'
            : 'Revise as respostas antes de usar.'}
      </small>
      {show && (
        <MesaDialog
          title={dialog!}
          onClose={() => {
            if (!preparing) setDialog(undefined);
          }}
        >
          {sending && <div className="question whitespace-pre-wrap">{message}</div>}
          {session.independent && (
            <p>Este é um novo pedido. O trabalho anterior continua no histórico e não será repetido.</p>
          )}
          <h3>O que o agente receberá</h3>
          {piece && (
            <label>
              <input
                type="checkbox"
                checked={include}
                disabled={busy}
                onChange={(event) => setOmit(!event.target.checked)}
              />
              {piece?.title} · texto completo
            </label>
          )}
          {include && piece?.dirty && matterId && (
            <small>Ao confirmar, a edição será salva em Peças do caso antes de iniciar o pedido.</small>
          )}
          {include && !matterId && (
            <small>O texto acompanha o pedido. Use Salvar para guardar a peça em um caso.</small>
          )}
          {snippet && <p>Trecho em foco · “{snippet.before}”</p>}
          {run?.context.text && (
            <>
              <label>
                <input
                  type="checkbox"
                  checked={usePrevious}
                  disabled={busy}
                  onChange={(event) => setUsePrevious(event.target.checked)}
                />
                Incluir contexto escrito do pedido anterior
              </label>
              <details>
                <summary>Ver contexto anterior</summary>
                <p className="whitespace-pre-wrap">{run.context.text}</p>
              </details>
            </>
          )}
          <small>
            O pedido e os materiais marcados serão processados por IA e registrados na conversa.{' '}
            {matterId && 'Fatos e provas já aprovados no caso também integram o contexto.'}
          </small>
          <h3>Anexos e documentos</h3>
          {documentsError && <p role="alert">Não foi possível carregar os documentos.</p>}
          {documents.map((doc) => (
            <div className="row" key={doc.id}>
              <label>
                <input
                  type="checkbox"
                  checked={selected.includes(doc.id)}
                  disabled={busy}
                  onChange={() => toggle(doc.id)}
                />
                {doc.title}
              </label>
              <button className="link" onClick={() => setPreview(doc.id)}>
                Prévia do texto
              </button>
            </div>
          ))}
          {selected
            .filter((id) => !documents.some((doc) => doc.id === id))
            .map((id) => (
              <button key={id} onClick={() => toggle(id)}>
                Retirar documento indisponível
              </button>
            ))}
          {pinError && <p role="alert">Não foi possível confirmar a versão de um documento. Selecione novamente.</p>}
          {ATTACHMENTS_ENABLED && (
            <>
              <AttachmentChips
                attachments={attachments.items}
                onPages={attachments.selectPages}
                notice={attachments.notice}
                busy={busy}
                onReplace={attachments.replace}
                onRemove={attachments.remove}
                onRecognize={(id) => void attachments.recognize(id)}
                onCancelRecognize={attachments.cancelRecognize}
                onEdit={attachments.edit}
              />
              <AttachButton showLabel disabled={busy} count={attachments.items.length} onFiles={attachments.add} />
              <small>
                Anexar inclui o texto na conversa e não cria um documento no caso. Para guardá-lo, abra o caso e use
                Documentos → Guardar texto. O arquivo original fica com você.
              </small>
            </>
          )}
          {limit && !attachments.items.some((item) => item.pdf && item.message === limit) && (
            <p className="material-limit" role="alert">
              {limit}
            </p>
          )}
          {error && <p role="alert">{error}</p>}
          {sending ? (
            commercial ? (
              quote ? (
                <CommercialPriceReview quote={quote} busy={blocked} onConfirm={(auth) => void send(auth)} />
              ) : (
                <p role="status">
                  {priceFailed ? 'Preço indisponível. Feche e tente novamente.' : 'Consultando preço…'}
                </p>
              )
            ) : (
              <button className="primary" disabled={blocked} onClick={() => void send()}>
                Confirmar e enviar
              </button>
            )
          ) : (
            <button className="primary" onClick={() => setDialog(undefined)}>
              Concluir
            </button>
          )}
        </MesaDialog>
      )}
      {show && preview && matterId && (
        <DocumentReaderDialog
          token=""
          source={{ matterId, documentId: preview, versionId: pinned[preview] }}
          onClose={() => setPreview(undefined)}
        />
      )}
    </>
  );
}
