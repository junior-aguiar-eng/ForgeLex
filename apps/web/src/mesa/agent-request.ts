import type { StartInput } from '../agentic-workspace/client';
import type { DeskPiece } from '../agentic-workspace/desk-model';
import type { Context } from '../agentic-workspace/execution-model';
import { attachmentContext, type Attachment } from '../agentic-workspace/attachments';
import { MAX_SOURCE_TEXT_BYTES, MAX_SOURCE_TEXT_CHARS } from '../../../../packages/domain/src/contracts/agentic-limits';

/** Mesmo texto e mesmos limites na conferência e no envio, inclusive separadores e nomes de anexos. */
export function writtenContext(
  message: string,
  previous: string | undefined,
  localPiece: string | undefined,
  attachments: readonly Attachment[],
) {
  return [
    previous || message.trim(),
    localPiece && `Peça aberta (conteúdo do usuário):\n${localPiece}`,
    attachmentContext(attachments),
  ]
    .filter(Boolean)
    .join('\n\n');
}

export function contextLimit(text: string) {
  if (text.length > MAX_SOURCE_TEXT_CHARS)
    return `O texto tem ${text.length.toLocaleString('pt-BR')} caracteres. O limite é ${MAX_SOURCE_TEXT_CHARS.toLocaleString('pt-BR')}. Divida o material ou retire anexos.`;
  const bytes = new TextEncoder().encode(text).length;
  if (bytes > MAX_SOURCE_TEXT_BYTES)
    return `O texto ocupa ${bytes.toLocaleString('pt-BR')} bytes. O limite é ${MAX_SOURCE_TEXT_BYTES.toLocaleString('pt-BR')} bytes. Divida o material ou retire anexos.`;
  return '';
}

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
  const text = writtenContext(objective, previousText, piece?.localText, attachments);
  const limit = contextLimit(text);
  if (limit) throw new Error(limit);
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
