import { useEffect, useState, type MutableRefObject } from 'react';
import { createPortal } from 'react-dom';
import { CanvasDialog } from '../screens/draft-review/DraftCanvas';
import { UndoNotice } from '../components/UndoNotice';
import type { WorkspaceClient } from '../agentic-workspace/client';
import { RecentConversations, type PurgeActions, type RecentItem } from '../agentic-workspace/RecentConversations';
import { activeTheme } from '../theme/active-theme';
import { purgeConversation, purgeConversationCase, readConversationCase } from './case-purge';

/**
 * Histórico de conversas da Mesa: lista, lixeira, exclusão com "Desfazer" e o diálogo do celular. Excluir é
 * reversível: o aviso oferece "Desfazer" e o histórico guarda a conversa em "Conversas excluídas".
 */
export function useConversationHistory({
  client,
  enabled,
  id,
  matterId = null,
  status,
  busy,
  epoch,
  onNew,
}: {
  client: WorkspaceClient;
  /** Só com a sessão autenticada e fora do piloto fechado. */
  enabled: boolean;
  id: string | null;
  /** Caso da conversa aberta: se ele for excluído de vez, a Mesa volta ao início. */
  matterId?: string | null;
  status: string;
  busy: boolean;
  /** Contador de navegação da tela: uma exclusão que termina depois de trocar de conversa não reabre a Mesa. */
  epoch: MutableRefObject<number>;
  onNew: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [recent, setRecent] = useState<RecentItem[]>([]);
  const [trash, setTrash] = useState(false);
  const [pending, setPending] = useState<RecentItem>();
  const [historyBusy, setHistoryBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  useEffect(() => {
    if (!enabled) return;
    let active = true;
    client
      .recent(trash)
      .then((r) => active && setRecent(r.items))
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [client, enabled, id, status, trash, historyBusy]);
  const update = async (item: RecentItem, hidden: boolean) => {
    if (historyBusy) return;
    setHistoryBusy(true);
    setError('');
    const startedAt = epoch.current;
    try {
      await client.setConversationHidden(item.executionId, hidden);
      setRecent((items) => items.filter((row) => row.executionId !== item.executionId));
      if (hidden && item.executionId === id && startedAt === epoch.current) onNew();
      setPending(hidden ? item : undefined);
    } catch {
      setError('Não foi possível atualizar o histórico. Tente novamente.');
    } finally {
      setHistoryBusy(false);
    }
  };
  // Gelo (etapa 13): na lixeira, a conversa de um caso pode ser excluída de vez, com o caso inteiro.
  const ask = async (item: RecentItem) => {
    if (!item.matterId) return null;
    setError('');
    setNotice('');
    try {
      return (await readConversationCase(item.matterId)).title;
    } catch {
      setError('Não foi possível abrir o caso desta conversa. Tente novamente.');
      return undefined;
    }
  };
  const purge = async (item: RecentItem) => {
    if (historyBusy) return;
    setHistoryBusy(true);
    setError('');
    setNotice('');
    const startedAt = epoch.current;
    try {
      let outcome: 'done' | 'pending' = 'done';
      if (item.matterId) {
        await purgeConversationCase(item.matterId);
        setRecent((items) => items.filter((row) => row.matterId !== item.matterId));
      } else {
        outcome = await purgeConversation(item.executionId);
        setRecent((items) => items.filter((row) => row.executionId !== item.executionId));
      }
      const open = item.executionId === id || (item.matterId != null && item.matterId === matterId);
      if (open && startedAt === epoch.current) onNew();
      setNotice(
        item.matterId
          ? 'Caso excluído de vez.'
          : outcome === 'pending'
            ? 'A exclusão foi registrada e está sendo confirmada.'
            : 'Conversa excluída de vez.',
      );
    } catch (problem) {
      setError(problem instanceof Error && problem.message ? problem.message : 'Não foi possível excluir de vez.');
    } finally {
      setHistoryBusy(false);
    }
  };
  const purgeActions: PurgeActions = { ask, run: (item) => void purge(item) };
  const listProps = (onOpen: (next: string) => void) => ({
    items: recent,
    currentId: id,
    onNew,
    onOpen,
    trash,
    busy: busy || historyBusy,
    onTrashToggle: () => {
      setRecent([]);
      setTrash((value) => !value);
      setError('');
    },
    onHistory: (item: RecentItem, hidden: boolean) => {
      setError('');
      void update(item, hidden);
    },
    ...(activeTheme() === 'gelo' ? { purge: purgeActions } : {}),
  });
  return { open, setOpen, pending, setPending, historyBusy, error, notice, update, listProps };
}

export type ConversationHistory = ReturnType<typeof useConversationHistory>;

/** A lista fixa (portal), o botão e o diálogo do celular, o erro e o aviso de exclusão. */
export function ConversationHistoryView({
  history,
  enabled,
  container,
  onNew,
  onOpen,
}: {
  history: ConversationHistory;
  /** Fora do piloto fechado. */
  enabled: boolean;
  container?: HTMLElement | null;
  onNew: () => void;
  onOpen: (next: string) => void;
}) {
  const props = history.listProps(onOpen);
  // Gelo: no celular a gaveta já traz as conversas; o botão "Conversas" repetiria a lista.
  const ice = activeTheme() === 'gelo';
  return (
    <>
      {enabled && container && createPortal(<RecentConversations {...props} expanded />, container)}
      {enabled && !ice && (
        <button type="button" onClick={() => history.setOpen(true)} className="text-sm text-stone-600 lg:hidden">
          Conversas
        </button>
      )}
      {history.open && (
        <CanvasDialog title="Conversas" onClose={() => history.setOpen(false)}>
          <RecentConversations
            {...props}
            expanded
            onNew={() => {
              onNew();
              history.setOpen(false);
            }}
            onOpen={(next) => {
              onOpen(next);
              history.setOpen(false);
            }}
          />
        </CanvasDialog>
      )}
      {history.error && <p role="alert">{history.error}</p>}
      {history.notice && (
        <p role="status" className="text-sm text-stone-700">
          {history.notice}
        </p>
      )}
      {history.pending && (
        <UndoNotice
          message={`Conversa excluída do histórico: ${history.pending.title}. As peças e os recibos foram preservados.`}
          busy={history.historyBusy}
          onUndo={() => void history.update(history.pending!, false)}
          onDismiss={() => history.setPending(undefined)}
        />
      )}
    </>
  );
}
