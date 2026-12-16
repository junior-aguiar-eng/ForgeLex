import { ApiRequestError, requestApi } from '../api-client';
import { saveFailureMessage, type CaseDocumentInput } from '../agentic-workspace/attachments';
import { WorkspaceClient } from '../agentic-workspace/client';
import type { Draft, Matter, SavedAuthority } from '../desk/draft-studio-model';
import type { LifecycleRecord, LifecycleView, LifecycleAction } from '../screens/matter-lifecycle/lifecycle-model';

export interface CaseRecord extends Matter, LifecycleRecord {
  createdBy: string;
  lifecycleRevision: number;
}

export interface CaseDocument extends LifecycleRecord {
  matterId: string;
  lifecycleRevision: number;
}

const root = '/api/v2/matters';
const path = (id: string) => root + '/' + encodeURIComponent(id);
const read = <T>(url: string, signal?: AbortSignal) =>
  requestApi<T>(url, { cache: 'no-store', signal }, { sessionOnly: true });
const write = <T>(url: string, payload?: unknown, method = 'POST') =>
  requestApi<T>(url, { method, body: JSON.stringify(payload) }, { sessionOnly: true });
const items = async <T>(url: string, signal: AbortSignal) => (await read<{ items: T[] }>(url, signal)).items;
const documents = async (id: string, view: LifecycleView, signal: AbortSignal) =>
  (await read<{ documents: CaseDocument[] }>(path(id) + '?view=' + view, signal)).documents;

export const historyClient = new WorkspaceClient();
export const cases = {
  list: (view: LifecycleView, signal: AbortSignal) => items<CaseRecord>(root + '?view=' + view, signal),
  drafts: (id: string, archived: boolean, signal: AbortSignal) =>
    items<Draft>(path(id) + '/drafts' + (archived ? '?archived=true' : ''), signal),
  documents,
  authorities: (id: string, signal: AbortSignal) => items<SavedAuthority>(path(id) + '/authorities', signal),
  create: (title: string) => write<CaseRecord>(root, { title }),
  rename: (id: string, title: string) =>
    write<Pick<CaseRecord, 'id' | 'title' | 'lifecycleRevision'>>(path(id), { title }, 'PATCH'),
  addDocument: (id: string, input: CaseDocumentInput) => write(path(id) + '/documents', input),
  archiveDraft: (draft: Draft, archive: boolean) =>
    write(path(draft.matterId) + '/drafts/' + encodeURIComponent(draft.id) + (archive ? '/archive' : '/restore')),
  transition(item: CaseRecord | CaseDocument, action: LifecycleAction, confirmation?: string) {
    const url = 'matterId' in item ? path(item.matterId) + '/documents/' + encodeURIComponent(item.id) : path(item.id);
    return write<LifecycleRecord>(url + '/' + action, {
      expectedLifecycleRevision: item.lifecycleRevision,
      ...(action === 'purge' ? { confirmation } : {}),
    });
  },
};

export function caseMessage(error: unknown) {
  if (error instanceof ApiRequestError) {
    if (error.code === 'PURGE_CONFIRMATION_PENDING') return 'Exclusão aguardando confirmação. Não repita a operação.';
    if (error.code === 'PURGE_RETENTION_HOLD') return 'O item está sob retenção e não pode ser excluído agora.';
    if (error.status === 403) return 'Você não tem permissão para esta operação.';
    if (error.status === 409)
      return 'O item mudou ou tem uma pendência. Atualize a lista e confira antes de tentar novamente.';
    return saveFailureMessage(error.code, error.message);
  }
  return error instanceof Error ? error.message : 'Não foi possível concluir a operação.';
}

export function matchesSearch(query: string, title: string) {
  const fold = (s: string) => s.trim().toLocaleLowerCase('pt-BR').normalize('NFD').replace(/\p{M}/gu, '');
  return fold(title).includes(fold(query));
}
