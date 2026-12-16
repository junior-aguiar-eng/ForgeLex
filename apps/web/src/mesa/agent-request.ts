import type { StartInput } from '../agentic-workspace/client';
import type { DeskPiece } from '../agentic-workspace/desk-model';
import type { Context } from '../agentic-workspace/execution-model';
import { attachmentContext, type Attachment } from '../agentic-workspace/attachments';

export interface AgentDocument {
  id: string;
  title: string;
  lifecycleState?: string;
}

/** Rebuild context on every submission. Never forward server-owned fields or a previous edit selection. */
export function agentRequest({
  message,
  matterId,
  conversation,
  previousText,
  piece,
  documents,
  attachments,
  guided,
}: {
  message: string;
  matterId?: string;
  conversation?: { conversationId: string; contextRevision: number; matterId: string | null };
  previousText?: string;
  piece?: DeskPiece | null;
  documents: Context['documents'];
  attachments: readonly Attachment[];
  guided?: boolean;
}): StartInput {
  const objective = message.trim();
  if (!objective || objective.length > 15000) throw new Error('Confira o tamanho do pedido.');
  if (
    (conversation && conversation.matterId !== (matterId || null)) ||
    (piece && piece.matterId !== (matterId || '')) ||
    (!matterId && documents.length)
  ) {
    throw new Error('A conversa e os materiais precisam pertencer ao mesmo caso.');
  }
  if (attachments.some((item) => item.status !== 'done' || !item.text.trim()))
    throw new Error('Confira ou remova os anexos sem texto antes de enviar.');
  if (documents.length > 100) throw new Error('Selecione no máximo 100 documentos.');
  if (piece?.dirty || piece?.loadingSelection) throw new Error('Salve a peça antes de enviar.');
  const draft = piece?.draftId && piece.versionId ? { draftId: piece.draftId, versionId: piece.versionId } : undefined;
  if (piece && !draft && !piece.localText?.trim()) throw new Error('Não foi possível preparar o texto desta peça.');
  if (piece?.editSelection && piece.editSelection.versionId !== draft?.versionId)
    throw new Error('A peça foi atualizada. Selecione o trecho novamente.');
  const text = [
    previousText || objective,
    piece?.localText && `Peça aberta (conteúdo do usuário):\n${piece.localText}`,
    attachmentContext(attachments),
  ]
    .filter(Boolean)
    .join('\n\n');
  if (text.length > 100000) throw new Error('O contexto passa de 100.000 caracteres. Reduza o texto ou os anexos.');
  return {
    objective,
    ...(matterId ? { matterId } : {}),
    ...(conversation
      ? {
          conversationId: conversation.conversationId,
          contextRevision: conversation.contextRevision,
          ...(!guided ? { useGuidance: false as const } : {}),
        }
      : {}),
    context: {
      text,
      origin: documents.length ? 'MIXED' : 'USER',
      documents,
      ...(draft ? { draft, proposeChanges: true as const } : {}),
      ...(piece?.editSelection ? { deskEdit: piece.editSelection } : {}),
    },
  };
}
