import type { ConversationPurgeIntent } from '@forgelex/domain';
import type { ConversationPurgeRepository } from '@forgelex/persistence';
import { createHmac, randomUUID } from 'node:crypto';
import type { MatterPurgeJournal } from '../matters/matter-purge-journal.js';
import type { PurgeRecoveryPort } from '../matters/matter-purge-restore.js';

/**
 * Exclusão definitiva de conversa sem caso (etapa 14, decisão de Boni de 01/12/2026). Segue o protocolo da exclusão
 * de caso (`MatterPurgeService`): intenção no diário antes de apagar, transação com prova local, verificação de
 * resíduos e terminal no diário. Uma falha depois da intenção responde `PURGE_CONFIRMATION_PENDING`: o diário e a
 * conciliação decidem, e a reaplicação após backup não deixa a conversa voltar.
 */
export class ConversationPurgeService {
  constructor(
    private readonly repository: ConversationPurgeRepository,
    private readonly recovery: Pick<PurgeRecoveryPort, 'verifyResiduals'>,
    private readonly journal: MatterPurgeJournal,
    private readonly secret: string,
  ) {
    if (Buffer.byteLength(secret) < 32) throw new Error('MATTER_PURGE_JOURNAL_CONFIG_INVALID');
  }

  async execute(tenantId: string, userId: string, executionId: string): Promise<{ purgedAt: string }> {
    const conversation = await this.repository.findByExecution(tenantId, userId, executionId);
    if (conversation.matterId) throw new Error('CONVERSATION_HAS_CASE');
    if (!conversation.hidden) throw new Error('CONVERSATION_NOT_IN_TRASH');
    const target = { tenantId, conversationId: conversation.conversationId };
    // Recusa antes do diário o que a transação recusaria (retenção, orçamento aberto, trabalho em andamento).
    await this.repository.assertPurgeable(target);
    const fingerprint = createHmac('sha256', this.secret)
      .update('forgelex-conversation-purge-command\0')
      .update(JSON.stringify([target.tenantId, target.conversationId]))
      .digest('hex');
    const previous = await this.repository.findCommitted(target, fingerprint);
    if (previous) {
      try {
        await this.recovery.verifyResiduals(target);
        await this.journal.complete(previous.operationId);
        return { purgedAt: new Date().toISOString() };
      } catch {
        throw Object.assign(new Error('PURGE_CONFIRMATION_PENDING'), { operationId: previous.operationId });
      }
    }
    const operationId = createHmac('sha256', this.secret)
      .update('forgelex-conversation-purge-operation\0')
      .update(randomUUID())
      .digest('hex');
    const intent: ConversationPurgeIntent = {
      operationId,
      target,
      expectedLifecycleRevision: 0,
      fingerprint,
      preparedAt: new Date().toISOString(),
    };
    await this.journal.prepare(intent);
    let result: { purgedAt: string };
    try {
      result = await this.repository.purge(target, userId, intent);
    } catch (error) {
      if ((error as { rollbackVerified?: boolean }).rollbackVerified) {
        try {
          await this.journal.abortVerified(operationId);
        } catch {
          throw Object.assign(new Error('PURGE_CONFIRMATION_PENDING'), { operationId });
        }
        throw error;
      }
      throw Object.assign(new Error('PURGE_CONFIRMATION_PENDING'), { operationId });
    }
    try {
      await this.recovery.verifyResiduals(target);
      await this.journal.complete(operationId);
    } catch {
      throw Object.assign(new Error('PURGE_CONFIRMATION_PENDING'), { operationId });
    }
    return result;
  }
}
