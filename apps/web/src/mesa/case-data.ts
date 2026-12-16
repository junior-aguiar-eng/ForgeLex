import { useEffect, useState } from 'react';
import { cases, historyClient, caseMessage } from './case-client';

type Query<T> = (key: string, signal: AbortSignal) => Promise<T[]>;

// A requisição anterior pode terminar depois de uma troca de caso. Nunca exibir
// os itens de outro caso, nem durante o primeiro render após a troca.
function useList<T>(read: Query<T>, key: string | undefined, revision: number, selectedId?: string) {
  const [response, setResponse] = useState<{ key: string; revision: number; items: T[]; error?: string }>();
  useEffect(() => {
    if (!key) return;
    const request = new AbortController();
    void read(key, request.signal).then(
      (items) => {
        if (!request.signal.aborted) setResponse({ key, revision, items });
      },
      (problem) => {
        if (!request.signal.aborted) setResponse({ key, revision, items: [], error: caseMessage(problem) });
      },
    );
    return () => request.abort();
  }, [key, read, revision, selectedId]);
  const result = response?.key === key ? response : undefined;
  return { items: result?.items ?? [], error: result?.error, loading: !!key && result?.revision !== revision };
}

const active = (_: string, signal: AbortSignal) => cases.list('active', signal);
const drafts = (id: string, signal: AbortSignal) => cases.drafts(id, false, signal);
const documents = (id: string, signal: AbortSignal) => cases.documents(id, 'active', signal);
const recent = async () => (await historyClient.recent()).items;
const hidden = async () => (await historyClient.recent(true)).items;
const archived = (_: string, signal: AbortSignal) => cases.list('archived', signal);
const trash = (_: string, signal: AbortSignal) => cases.list('trash', signal);
const archivedDrafts = (id: string, signal: AbortSignal) => cases.drafts(id, true, signal);
const archivedDocs = (id: string, signal: AbortSignal) => cases.documents(id, 'archived', signal);
const trashedDocs = (id: string, signal: AbortSignal) => cases.documents(id, 'trash', signal);

export function useCaseData(
  matterId: string | undefined,
  executionId: string | undefined,
  revision: number,
  draftId?: string,
) {
  const matters = useList(active, 'active', revision);
  const pieces = useList(drafts, matterId, revision, draftId);
  const docs = useList(documents, matterId, revision);
  const sources = useList(cases.authorities, matterId, revision);
  const chats = useList(recent, executionId || 'recent', revision);
  const resources = [matters, pieces, docs, sources, chats];
  return {
    matters: matters.items,
    matter: matters.items.find((m) => m.id === matterId),
    pieces: pieces.items,
    docs: docs.items,
    sources: sources.items,
    recent: chats.items,
    loading: resources.some((r) => r.loading),
    error: resources.find((r) => r.error)?.error,
  };
}

export function useSavedPieces(id: string | undefined, revision: number) {
  return useList(drafts, id, revision);
}

export function useInactiveItems(
  id: string | undefined,
  view: 'Arquivados' | 'Lixeira' | 'Histórico de conversas',
  revision: number,
) {
  const archive = view === 'Arquivados';
  const matters = useList(archive ? archived : trash, view === 'Histórico de conversas' ? undefined : view, revision);
  const pieces = useList(archivedDrafts, archive ? id : undefined, revision);
  const docs = useList(
    archive ? archivedDocs : trashedDocs,
    view === 'Histórico de conversas' ? undefined : id,
    revision,
  );
  const chats = useList(hidden, archive ? undefined : view, revision);
  const resources = [matters, pieces, docs, chats];
  return {
    matters: matters.items,
    pieces: pieces.items,
    docs: docs.items,
    chats: chats.items,
    loading: resources.some((r) => r.loading),
    error: resources.find((r) => r.error)?.error,
  };
}
