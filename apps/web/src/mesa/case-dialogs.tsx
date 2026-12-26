import { useState, useRef, useEffect, type ReactNode } from 'react';
import {
  Archive,
  ChevronRight,
  FilePlus2,
  FileText,
  Folder,
  FolderOpen,
  History,
  MessageSquare,
  Plus,
  RotateCcw,
  Search,
  SquarePen,
  Trash2,
} from 'lucide-react';
import { useAuth } from '../auth/AuthContext';
import { purgeConversation } from '../desk/case-purge';
import type { RecentItem } from '../agentic-workspace/RecentConversations';
import type { CaseNavigationProps } from './CaseNavigation';
import { MesaDialog, IconButton } from './controls';
import { cases, caseMessage, historyClient, matchesSearch, type CaseRecord, type CaseDocument } from './case-client';
import { useInactiveItems, useSavedPieces, type useCaseData } from './case-data';
import { CaseDocumentForm } from './case-document';

interface Props extends CaseNavigationProps {
  dialog: string;
  data: ReturnType<typeof useCaseData>;
}

function Browse({ dialog, data, onDialog, onSelect, onBind, revision }: Props) {
  const [query, setQuery] = useState('');
  const [caseId, setCaseId] = useState(data.matter?.id ?? '');
  const isLibrary = dialog === 'Abrir peça';
  const isRecent = dialog === 'Recentes';
  const isHome = dialog === 'Início';
  const binding = dialog === 'Salvar no caso';
  const selected = data.matters.find((m) => m.id === caseId);
  const elsewhere = useSavedPieces(
    isLibrary && selected && selected.id !== data.matter?.id ? selected.id : undefined,
    revision,
  );
  const pieces = (isLibrary && selected?.id !== data.matter?.id ? elsewhere.items : data.pieces).filter((d) =>
    matchesSearch(query, d.title + ' ' + ((isLibrary ? selected : data.matter)?.title ?? '')),
  );
  const matters = data.matters.filter((m) => matchesSearch(query, m.title));
  const chats = data.recent.filter((c) => matchesSearch(query, c.title));
  const busy = elsewhere.loading || data.loading;
  const error = elsewhere.error || data.error;
  const visibleCases = !isLibrary && !isRecent;
  const visiblePieces = !binding && !isRecent;
  const visibleChats = isHome || isRecent;
  return (
    <>
      {isHome && (
        <div className="row">
          <button className="primary" onClick={() => onDialog('Novo trabalho')}>
            <Plus />
            Novo trabalho
          </button>
          <button onClick={() => onDialog('Abrir peça')}>
            <FolderOpen />
            Abrir peça
          </button>
        </div>
      )}
      {isLibrary && (
        <>
          <p>Abrir uma edição salva mantém as conversas independentes. Nenhum vínculo será criado.</p>
          <label>
            Caso
            <select className="min-w-0" value={caseId} onChange={(event) => setCaseId(event.target.value)}>
              <option value="">Escolha o caso</option>
              {data.matters.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.title}
                </option>
              ))}
            </select>
          </label>
        </>
      )}
      {binding && (
        <>
          <p>Escolha onde salvar a peça. A conversa continua independente.</p>
          <button className="primary" onClick={() => onDialog('Salvar em novo caso')}>
            <Plus />
            Novo caso
          </button>
        </>
      )}
      <input
        type="search"
        data-initial=""
        aria-label={isRecent ? 'Buscar conversa' : 'Buscar caso ou peça'}
        placeholder={isRecent ? 'Buscar conversa…' : 'Buscar caso ou peça…'}
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      <h3>
        {isHome
          ? 'Continuar trabalho'
          : isRecent
            ? 'Conversas recentes'
            : isLibrary
              ? 'Edições salvas'
              : 'Casos em uso'}
      </h3>
      {visibleChats &&
        chats.map((c) => (
          <button
            key={c.executionId}
            className="item"
            onClick={() => onSelect({ matterId: c.matterId ?? undefined, executionId: c.executionId })}
          >
            <MessageSquare />
            <span>
              {c.title}
              <small>{data.matters.find((m) => m.id === c.matterId)?.title ?? 'Conversa'}</small>
            </span>
            <ChevronRight />
          </button>
        ))}
      {visiblePieces &&
        pieces.map((d) => (
          <button
            key={d.id}
            className="item"
            onClick={() => onSelect({ matterId: d.matterId, draftId: d.id, piece: true })}
          >
            <FileText />
            <span>
              {d.title}
              <small>{(isLibrary ? selected : data.matter)?.title}</small>
            </span>
            <ChevronRight />
          </button>
        ))}
      {visibleCases &&
        matters.map((m) => (
          <button key={m.id} className="item" onClick={() => (binding ? onBind(m.id) : onSelect({ matterId: m.id }))}>
            <FolderOpen />
            {m.title}
            <ChevronRight />
          </button>
        ))}
      {busy ? (
        <p role="status">Carregando…</p>
      ) : error ? (
        <p role="alert">{error}</p>
      ) : (
        !((visibleChats && chats.length) || (visibleCases && matters.length) || (visiblePieces && pieces.length)) && (
          <p>Nenhum trabalho encontrado.</p>
        )
      )}
      {isRecent && (
        <>
          <button className="link" onClick={() => onDialog('Histórico de conversas')}>
            <History />
            Histórico de conversas
          </button>
          <button className="link" onClick={() => onDialog('Abrir peça')}>
            <Search />
            Procurar edição salva
          </button>
        </>
      )}
    </>
  );
}

type Action = <T>(work: () => Promise<T>, success?: (result: T) => void) => void;
type Target = CaseDocument | CaseRecord | RecentItem;

function Inactive({
  view,
  props,
  run,
  ask,
}: {
  view: Parameters<typeof useInactiveItems>[1];
  props: Props;
  run: Action;
  ask: (target: Target) => void;
}) {
  const { selection, revision, onSelect, busy, dirty, data } = props;
  const [id, setId] = useState(selection.matterId);
  const { matters, pieces, docs, chats, error, loading } = useInactiveItems(id, view, revision);
  const history = view === 'Histórico de conversas';
  const count = matters.length + pieces.length + docs.length + chats.length + (history ? data.recent.length : 0);
  const restore = (item: CaseDocument | CaseRecord) => (
    <div key={item.id}>
      <button className="item" onClick={() => run(() => cases.transition(item, 'restore'))}>
        <RotateCcw />
        <span>
          {item.title}
          <small>{'matterId' in item ? 'Restaurar documento' : 'Restaurar caso'}</small>
        </span>
      </button>
      {view === 'Lixeira' && (
        <button className="link" disabled={busy || dirty} onClick={() => ask(item)}>
          Ver alcance da exclusão
        </button>
      )}
    </div>
  );
  return (
    <>
      {history &&
        data.recent.map((item) => (
          <button
            className="item"
            key={item.executionId}
            onClick={() => onSelect({ executionId: item.executionId, matterId: item.matterId ?? undefined })}
          >
            <MessageSquare />
            <span>
              {item.title}
              <small>Abrir conversa</small>
            </span>
            <ChevronRight />
          </button>
        ))}
      {matters.map(restore)}
      {chats.map((item) => (
        <div key={item.executionId} className="row">
          <button
            className="item"
            onClick={() => run(() => historyClient.setConversationHidden(item.executionId, false))}
          >
            <RotateCcw />
            <span>
              {item.title}
              <small>Restaurar em Recentes</small>
            </span>
          </button>
          {view === 'Lixeira' && !item.matterId && (
            <IconButton disabled={busy || dirty} label={'Excluir de vez: ' + item.title} onClick={() => ask(item)}>
              <Trash2 />
            </IconButton>
          )}
        </div>
      ))}
      {!history && data.matters.length > 0 && (
        <label>
          Itens do caso
          <select className="min-w-0" value={id ?? ''} onChange={(event) => setId(event.target.value || undefined)}>
            <option value="">Escolha o caso</option>
            {data.matters.map((m) => (
              <option key={m.id} value={m.id}>
                {m.title}
              </option>
            ))}
          </select>
        </label>
      )}
      {pieces.map((item) => (
        <button key={item.id} className="item" onClick={() => run(() => cases.archiveDraft(item, false))}>
          <RotateCcw />
          <span>
            {item.title}
            <small>Restaurar peça</small>
          </span>
        </button>
      ))}
      {docs.map(restore)}
      {loading ? (
        <p role="status">Carregando…</p>
      ) : error ? (
        <p role="alert">{error}</p>
      ) : (
        count === 0 && (
          <p>{view === 'Arquivados' ? 'Nenhum item arquivado.' : history ? 'Sem conversas.' : 'Lixeira vazia.'}</p>
        )
      )}
    </>
  );
}

export function CaseDialogs(props: Props) {
  const {
    dialog,
    data,
    selection,
    onDialog: open,
    onSelect,
    onBind,
    onRefresh,
    onRenamePiece,
    dirty,
    busy,
    title,
  } = props;
  const { matter, docs, pieces } = data;
  const { account } = useAuth();
  const manager =
    matter && account && (matter.createdBy === account.user.id || ['ADMIN', 'OWNER'].includes(account.membership.role));
  const draft = pieces.find((d) => d.id === selection.draftId);
  const [name, setName] = useState('');
  const [target, setTarget] = useState<Target>();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const mounted = useRef(false);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  const locked = busy || dirty;
  function next(label: string | null, value = '') {
    setName(value);
    setError('');
    open(label);
  }
  const run: Action = async (work, success) => {
    if (pending) return;
    setPending(true);
    setError('');
    try {
      const result = await work();
      if (mounted.current) {
        onRefresh();
        open(null);
        success?.(result);
      }
    } catch (problem) {
      if (mounted.current) setError(caseMessage(problem));
    } finally {
      if (mounted.current) setPending(false);
    }
  };
  const ask = (item: Target) => {
    setTarget(item);
    next('Alcance da exclusão');
  };
  const leave = () => onSelect({});
  let body: ReactNode;
  switch (dialog) {
    case 'Início':
    case 'Recentes':
    case 'Casos':
    case 'Abrir peça':
    case 'Salvar no caso':
      body = <Browse {...props} />;
      break;
    case 'Novo trabalho':
      body = (
        <>
          <button className="item" onClick={leave}>
            <MessageSquare />
            <span>
              Novo pedido<small>Começar uma conversa sem caso</small>
            </span>
            <ChevronRight />
          </button>
          <button className="item" onClick={() => next('Nova peça')}>
            <FilePlus2 />
            Nova peça
            <ChevronRight />
          </button>
          <button className="item" onClick={() => next('Novo caso')}>
            <Folder />
            Novo caso
            <ChevronRight />
          </button>
        </>
      );
      break;
    case 'Salvar em novo caso':
    case 'Nova peça':
    case 'Novo caso':
    case 'Renomear caso':
    case 'Renomear peça': {
      const rename = dialog.startsWith('Renomear');
      const piece = dialog.endsWith('peça');
      const bind = dialog === 'Salvar em novo caso';
      const submit = () => {
        const value = name.trim();
        if (piece) {
          if (rename) {
            open(null);
            onRenamePiece(value);
          } else onSelect({ matterId: matter?.id, piece: true }, value);
        } else if (rename && matter) run(() => cases.rename(matter.id, value));
        else if (!rename) {
          run(
            () => cases.create(value),
            ({ id }) => (bind ? onBind(id) : onSelect({ matterId: id })),
          );
        }
      };
      body = (
        <>
          {piece && !rename && (
            <p>
              {matter ? 'A peça ficará em “' + matter.title + '”.' : 'Escolha um caso ao salvar a primeira versão.'}
            </p>
          )}
          <label>
            {rename ? 'Título' : piece ? 'Nome da peça' : 'Nome do novo caso'}
            <input
              data-initial=""
              value={name}
              onChange={(event) => setName(event.target.value)}
              maxLength={75}
              minLength={3}
            />
          </label>
          <button disabled={busy || name.trim().length < 3} className="primary" onClick={submit}>
            {rename ? 'Renomear' : bind ? 'Salvar v1' : 'Criar'}
          </button>
        </>
      );
      break;
    }
    case 'Gerenciar trabalho':
      body = (
        <>
          <h3>{matter?.title || 'Sem caso'}</h3>
          {locked && <p>Conclua o pedido ou salve as alterações antes de arquivar ou remover itens.</p>}
          <button className="item" disabled={busy} onClick={() => next('Renomear peça', title)}>
            <SquarePen />
            Renomear peça
          </button>
          {selection.executionId && (
            <button
              className="item"
              disabled={locked}
              onClick={() => run(() => historyClient.setConversationHidden(selection.executionId!, true), leave)}
            >
              <MessageSquare />
              Retirar conversa de Recentes
            </button>
          )}
          {draft && (
            <button
              className="item"
              disabled={locked}
              onClick={() =>
                run(
                  () => cases.archiveDraft(draft, true),
                  () => onSelect({ matterId: draft.matterId }),
                )
              }
            >
              <Archive />
              Arquivar peça
            </button>
          )}
          {manager && (
            <>
              <button className="item" onClick={() => next('Renomear caso', matter.title)}>
                <SquarePen />
                Renomear caso
              </button>
              {docs.length > 0 && (
                <button className="item" onClick={() => next('Gerenciar documentos')}>
                  <FileText />
                  Gerenciar documentos
                </button>
              )}
              <button
                className="item"
                disabled={locked}
                onClick={() => run(() => cases.transition(matter, 'archive'), leave)}
              >
                <Archive />
                Arquivar caso
              </button>
              <button className="item danger" disabled={locked} onClick={() => next('Mover caso para a lixeira')}>
                <Trash2 />
                Mover caso para a lixeira
              </button>
            </>
          )}
        </>
      );
      break;
    case 'Adicionar documento':
      body = matter && (
        <CaseDocumentForm
          caseTitle={matter.title}
          onSave={(input) =>
            run(
              () => cases.addDocument(matter.id, input),
              () => props.onDocumentSaved(matter.title),
            )
          }
        />
      );
      break;
    case 'Gerenciar documentos':
      body = docs.map((doc) => (
        <div key={doc.id}>
          <h3>{doc.title}</h3>
          <div className="row">
            <button disabled={locked} onClick={() => run(() => cases.transition(doc, 'archive'))}>
              <Archive />
              Arquivar
            </button>
            <button
              disabled={locked}
              className="danger"
              onClick={() => {
                setTarget(doc);
                next('Mover documento para a lixeira');
              }}
            >
              <Trash2 />
              Mover para a lixeira
            </button>
          </div>
        </div>
      ));
      break;
    case 'Mover caso para a lixeira':
    case 'Mover documento para a lixeira': {
      const item = dialog === 'Mover caso para a lixeira' ? matter : target;
      body = item && !('executionId' in item) && (
        <>
          <p>
            “{item.title}”{'matterId' in item ? ' sairá' : ' e os itens do caso sairão'} da Mesa. Você pode restaurar na
            Lixeira.
          </p>
          <button data-initial="" onClick={() => open(null)}>
            Cancelar
          </button>
          <button
            disabled={locked}
            className="danger"
            onClick={() => run(() => cases.transition(item, 'trash'), 'matterId' in item ? undefined : leave)}
          >
            Mover para a lixeira
          </button>
        </>
      );
      break;
    }
    case 'Lixeira':
    case 'Arquivados':
    case 'Histórico de conversas':
      body = <Inactive view={dialog} props={props} run={run} ask={ask} />;
      break;
    case 'Alcance da exclusão':
      if (!target) return null;
      body = (
        <>
          <h3>{target.title}</h3>
          <p>
            {'executionId' in target
              ? 'Esta conversa sem caso será apagada.'
              : 'matterId' in target
                ? 'Este documento e suas versões serão apagados.'
                : 'O caso inteiro será apagado, incluindo documentos, peças, versões e todas as conversas do caso, inclusive as retiradas de Recentes.'}{' '}
            Não dá para desfazer.
          </p>
          <label>
            Digite o título para confirmar
            <input value={name} onChange={(event) => setName(event.target.value)} />
          </label>
          <button data-initial="" onClick={() => next('Lixeira')}>
            Cancelar
          </button>
          <button
            disabled={locked || name !== target.title}
            className="danger"
            onClick={() =>
              run(
                async () => {
                  if ('executionId' in target) {
                    const result = await purgeConversation(target.executionId);
                    if (result === 'pending')
                      throw new Error('Exclusão aguardando confirmação. Não repita a operação.');
                  } else await cases.transition(target, 'purge', 'matterId' in target ? target.id : name);
                },
                'executionId' in target && target.executionId === selection.executionId ? leave : undefined,
              )
            }
          >
            Excluir de vez
          </button>
        </>
      );
      break;
    default:
      return null;
  }
  return (
    <MesaDialog
      key={dialog}
      title={dialog}
      onClose={() => {
        if (!pending) open(null);
      }}
    >
      {error && <p role="alert">{error}</p>}
      {pending && <p role="status">Aguarde…</p>}
      <fieldset className="contents [&>button]:mt-1.5 [&>.row]:flex-wrap" disabled={pending}>
        {body}
      </fieldset>
    </MesaDialog>
  );
}
