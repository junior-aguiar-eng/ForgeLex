import { ApiRequestError, requestApi } from '../api-client';

interface CaseRecord {
  id: string;
  title: string;
  lifecycleState?: string;
  lifecycleRevision?: number;
}

const api = <T>(path: string, init?: RequestInit) => requestApi<T>(path, init, { sessionOnly: true });
const post = (body: unknown) => ({ method: 'POST', body: JSON.stringify(body) });

/**
 * Exclusão definitiva do caso de uma conversa (etapa 13, decisão de Boni de 01/12/2026). O servidor só apaga caso que
 * está na lixeira e exige o nome do caso como confirmação; por isso o caso ativo vai antes à lixeira. Leva o caso
 * inteiro, com todas as conversas e peças dele. Conversa sem caso não tem exclusão definitiva aqui (etapa 14).
 */
export async function purgeConversationCase(matterId: string): Promise<void> {
  const path = `/api/v2/matters/${encodeURIComponent(matterId)}`;
  const { matter } = await api<{ matter: CaseRecord }>(path);
  let revision = matter.lifecycleRevision ?? 0;
  if (matter.lifecycleState !== 'TRASHED') {
    // A resposta da lixeira traz a revisão nova, não o nome: o nome da confirmação vem da leitura acima.
    const trashed = await api<{ lifecycleRevision?: number }>(
      `${path}/trash`,
      post({ expectedLifecycleRevision: revision }),
    );
    revision = trashed?.lifecycleRevision ?? revision + 1;
  }
  await api(`${path}/purge`, post({ expectedLifecycleRevision: revision, confirmation: matter.title })).catch(
    (problem) => {
      // O servidor já apagou e só falta confirmar no diário: não é preciso excluir de novo.
      if (problem instanceof ApiRequestError && problem.code === 'PURGE_CONFIRMATION_PENDING') return;
      throw problem;
    },
  );
}
