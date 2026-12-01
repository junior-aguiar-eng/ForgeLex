import { isConversationPurgeTarget, type PurgeIntent } from '@forgelex/domain';
import type { ConversationPurgeRepository, MatterPurgeRepository } from '@forgelex/persistence';
import type { PurgeRecoveryPort } from './matter-purge-restore.js';

/**
 * Um diário, dois tipos de exclusão definitiva: caso (ou documento) e conversa sem caso (etapa 14). A reaplicação
 * depois de um backup e a conciliação de operações pendentes seguem o tipo do alvo.
 */
export class PurgeRecovery implements PurgeRecoveryPort {
  constructor(
    private readonly matters: MatterPurgeRepository,
    private readonly conversations: ConversationPurgeRepository,
  ) {}
  async localOutcome(operationId: string): Promise<'committed' | 'rolled_back' | 'unknown'> {
    const matter = await this.matters.localOutcome(operationId);
    return matter !== 'unknown' ? matter : this.conversations.localOutcome(operationId);
  }
  async reapply(intent: PurgeIntent): Promise<void> {
    if (isConversationPurgeTarget(intent.target))
      return this.conversations.reapply({ ...intent, target: intent.target, expectedLifecycleRevision: 0 });
    return this.matters.reapply({ ...intent, target: intent.target });
  }
  async verifyResiduals(target: PurgeIntent['target']): Promise<void> {
    if (isConversationPurgeTarget(target)) return this.conversations.verifyResiduals(target);
    return this.matters.verifyResiduals(target);
  }
}
