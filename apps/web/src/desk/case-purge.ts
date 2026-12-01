import { ApiRequestError, requestApi } from '../api-client';

interface CaseRecord {
  id: string;
  title: string;
  lifecycleState?: string;
  lifecycleRevision: number;
}

const api = <T>(path: string, init?: RequestInit) => requestApi<T>(path, init, { sessionOnly: true });
const post = (body: unknown) => ({ method: 'POST', body: JSON.stringify(body) });
const casePath = (matterId: string) => `/api/v2/matters/${encodeURIComponent(matterId)}`;

/** O caso da conversa, para a confirmação dizer o que será apagado. */
export async function readConversationCase(matterId: string): Promise<CaseRecord> {
  return (await api<{ matter: CaseRecord }>(casePath(matterId))).matter;
}

/**
 * Exclusão definitiva de conversa sem caso (etapa 14): a conversa já está na lixeira; o servidor confere dono,
 * lixeira e ausência de caso, registra no diário e apaga.
 */
export async function purgeConversation(executionId: string): Promise<'done' | 'pending'> {
  try {
    await api(`/api/agentic/executions/${encodeURIComponent(executionId)}/purge`, post({ confirm: true }));
    return 'done';
  } catch (problem) {
    // A intenção já está no diário e a confirmação final fica com a conciliação: não repetir, e não dizer "excluída".
    if (problem instanceof ApiRequestError && problem.code === 'PURGE_CONFIRMATION_PENDING') return 'pending';
    throw new Error(conversationFailure(problem), { cause: problem });
  }
}

function conversationFailure(problem: unknown): string {
  if (problem instanceof ApiRequestError && problem.code === 'PURGE_RETENTION_HOLD')
    return 'Esta conversa está sob retenção e não pode ser excluída agora.';
  if (problem instanceof ApiRequestError && problem.code === 'PURGE_AGENTIC_PENDING')
    return 'Esta conversa ainda tem trabalho em andamento. Tente de novo quando ele terminar.';
  if (problem instanceof ApiRequestError && problem.code === 'MATTER_PURGE_JOURNAL_UNAVAILABLE')
    return 'A exclusão definitiva está temporariamente indisponível. A conversa continua na lixeira.';
  return 'Não foi possível excluir de vez. A conversa continua na lixeira; tente de novo mais tarde.';
}

/** O motivo que a Mesa mostra quando a exclusão não acontece. */
function failureMessage(problem: unknown): string {
  if (problem instanceof ApiRequestError && problem.code === 'PURGE_RETENTION_HOLD')
    return 'Este caso está sob retenção e não pode ser excluído agora.';
  if (problem instanceof ApiRequestError && problem.code === 'MATTER_PURGE_JOURNAL_UNAVAILABLE')
    return 'A exclusão definitiva está temporariamente indisponível. O caso continua como estava.';
  return 'Não foi possível excluir de vez. O caso continua como estava; tente de novo mais tarde.';
}

/**
 * Exclusão definitiva do caso de uma conversa (etapa 13, decisão de Boni de 01/12/2026). O servidor só apaga caso que
 * está na lixeira e exige o nome do caso como confirmação; por isso o caso ativo vai antes à lixeira. Leva o caso
 * inteiro, com todas as conversas e peças dele. Conversa sem caso não tem exclusão definitiva aqui (etapa 14).
 *
 * Se a exclusão falhar depois da lixeira, o caso volta ao estado anterior: sem a Pasta, a Mesa não tem outro jeito de
 * tirá-lo da lixeira.
 */
export async function purgeConversationCase(matterId: string): Promise<void> {
  const path = casePath(matterId);
  const matter = await readConversationCase(matterId);
  let revision = matter.lifecycleRevision;
  let trashedHere = false;
  if (matter.lifecycleState !== 'TRASHED') {
    // A resposta da lixeira traz a revisão nova, não o nome: o nome da confirmação vem da leitura acima.
    try {
      revision = (
        await api<{ lifecycleRevision: number }>(`${path}/trash`, post({ expectedLifecycleRevision: revision }))
      ).lifecycleRevision;
    } catch (problem) {
      throw new Error(failureMessage(problem), { cause: problem });
    }
    trashedHere = true;
  }
  try {
    await api(`${path}/purge`, post({ expectedLifecycleRevision: revision, confirmation: matter.title }));
  } catch (problem) {
    // O servidor já apagou e só falta confirmar no diário: não é preciso excluir de novo.
    if (problem instanceof ApiRequestError && problem.code === 'PURGE_CONFIRMATION_PENDING') return;
    if (trashedHere) {
      const restored = await api(`${path}/restore`, post({ expectedLifecycleRevision: revision })).then(
        () => true,
        () => false,
      );
      if (!restored)
        throw new Error('Não foi possível excluir de vez, e o caso ficou na lixeira. Tente de novo.', {
          cause: problem,
        });
    }
    throw new Error(failureMessage(problem), { cause: problem });
  }
}
