import { agenticTenantKey, holdAgenticTenant } from './agentic-tenant-guard.js';
import type { Client } from '@libsql/client';
import type { ConversationPurgeIntent, ConversationPurgeTarget } from '@forgelex/domain';
import { createHash, randomUUID } from 'node:crypto';

interface Executor {
  execute(statement: {
    sql: string;
    args: (string | number | null)[];
  }): Promise<{ rows: unknown[]; rowsAffected: number }>;
}

/** A conversa que a Mesa pede para excluir de vez, achada pela execução que a lista de histórico mostra. */
export interface PurgeableConversation {
  conversationId: string;
  matterId: string | null;
  hidden: boolean;
}

/**
 * O que sai junto com a conversa sem caso. É o mesmo recorte `agentic_*` da exclusão de caso
 * (`matter-purge-repository.ts`), filtrado pela conversa e só para conversa sem caso. Ficam os registros financeiros
 * (`commercial_*`, `inference_*`, lançamentos de saldo), a auditoria e a prova da operação.
 */
const byExecution =
  'execution_id IN (SELECT e.id FROM agentic_executions e JOIN agentic_conversations c ON c.id=e.conversation_id WHERE c.tenant_id=? AND c.id=? AND c.matter_id IS NULL)';
const byConversation =
  'conversation_id IN (SELECT id FROM agentic_conversations WHERE tenant_id=? AND id=? AND matter_id IS NULL)';
const queries = (target: ConversationPurgeTarget) => {
  const args = [target.tenantId, target.conversationId];
  return [
    ...[
      'agentic_commands',
      'agentic_execution_jobs',
      'agentic_execution_calls',
      'agentic_events',
      'agentic_task_deliveries',
    ].map((table) => ({ table, where: byExecution, args })),
    ...['agentic_messages', 'agentic_contexts', 'agentic_executions'].map((table) => ({
      table,
      where: byConversation,
      args,
    })),
    { table: 'agentic_conversations', where: 'tenant_id=? AND id=? AND matter_id IS NULL', args },
  ];
};

export class ConversationPurgeRepository {
  constructor(private readonly client: Client) {}

  /** Só o dono vê a própria conversa; de outra pessoa ou de outro tenant, ela não existe. */
  async findByExecution(tenantId: string, userId: string, executionId: string): Promise<PurgeableConversation> {
    const rows = await this.client.execute({
      sql: 'SELECT c.id,c.matter_id,c.history_hidden_at FROM agentic_executions e JOIN agentic_conversations c ON c.id=e.conversation_id WHERE e.id=? AND c.tenant_id=? AND c.user_id=?',
      args: [executionId, tenantId, userId],
    });
    const row = rows.rows[0] as { id?: unknown; matter_id?: unknown; history_hidden_at?: unknown } | undefined;
    if (!row) throw new Error('CONVERSATION_NOT_FOUND');
    return {
      conversationId: String(row.id),
      matterId: row.matter_id ? String(row.matter_id) : null,
      hidden: Boolean(row.history_hidden_at),
    };
  }

  async findCommitted(
    target: ConversationPurgeTarget,
    fingerprint: string,
  ): Promise<{ operationId: string } | undefined> {
    const rows = await this.client.execute({
      sql: "SELECT operation_id FROM agentic_conversation_purge_operations WHERE tenant_id=? AND conversation_id=? AND fingerprint=? AND local_state='COMMITTED'",
      args: [target.tenantId, target.conversationId, fingerprint],
    });
    const row = rows.rows[0] as { operation_id?: unknown } | undefined;
    return row ? { operationId: String(row.operation_id) } : undefined;
  }

  async purge(
    target: ConversationPurgeTarget,
    userId: string,
    intent: ConversationPurgeIntent,
  ): Promise<{ purgedAt: string }> {
    if (intent.target.tenantId !== target.tenantId || intent.target.conversationId !== target.conversationId)
      throw new Error('PURGE_INTENT_INVALID');
    const tx = await this.client.transaction();
    let commitStarted = false;
    try {
      await holdAgenticTenant(tx, target.tenantId);
      const rows = await tx.execute({
        sql: 'SELECT user_id,matter_id,history_hidden_at FROM agentic_conversations WHERE id=? AND tenant_id=?',
        args: [target.conversationId, target.tenantId],
      });
      const row = rows.rows[0] as { user_id?: unknown; matter_id?: unknown; history_hidden_at?: unknown } | undefined;
      if (!row || String(row.user_id) !== userId) throw new Error('CONVERSATION_NOT_FOUND');
      // A conversa de um caso sai com o caso (exclusão de caso); aqui só a solta.
      if (row.matter_id) throw new Error('CONVERSATION_HAS_CASE');
      // Como o caso, só sai de vez o que já está na lixeira.
      if (!row.history_hidden_at) throw new Error('CONVERSATION_NOT_IN_TRASH');
      const now = new Date().toISOString();
      await this.blockers(tx as unknown as Executor, target, now);
      const counts = await this.apply(tx as unknown as Executor, target);
      await tx.execute({
        sql: 'INSERT INTO agentic_conversation_purge_operations(operation_id,tenant_id,conversation_id,fingerprint,local_state,prepared_at,completed_at,counts_json) VALUES(?,?,?,?,?,?,?,?)',
        args: [
          intent.operationId,
          target.tenantId,
          target.conversationId,
          intent.fingerprint,
          'COMMITTED',
          intent.preparedAt,
          now,
          JSON.stringify(counts),
        ],
      });
      const metadata = JSON.stringify({
        conversationId: target.conversationId,
        operationId: intent.operationId,
        action: 'purge',
        result: 'COMMITTED',
        counts,
      });
      await tx.execute({
        sql: 'INSERT INTO audit_logs(id,session_id,tenant_id,user_id,tool_name,duration_ms,status,payload_hash,cost_metadata,created_at) VALUES(?,?,?,?,?,0,?,?,?,?)',
        args: [
          randomUUID(),
          `conversation_${target.conversationId}`,
          target.tenantId,
          userId,
          'agentic.conversation.purge',
          'SUCCESS',
          createHash('sha256').update(metadata).digest('hex'),
          metadata,
          now,
        ],
      });
      commitStarted = true;
      await tx.commit();
      return { purgedAt: now };
    } catch (error) {
      if (commitStarted) throw Object.assign(new Error('PURGE_OUTCOME_UNKNOWN'), { cause: error });
      try {
        await tx.rollback();
      } catch {
        throw Object.assign(new Error('PURGE_OUTCOME_UNKNOWN'), { cause: error });
      }
      try {
        await this.client.execute({
          sql: 'INSERT INTO agentic_conversation_purge_operations(operation_id,tenant_id,conversation_id,fingerprint,local_state,prepared_at,completed_at,counts_json) VALUES(?,?,?,?,?,?,?,?) ON CONFLICT(operation_id) DO NOTHING',
          args: [
            intent.operationId,
            target.tenantId,
            target.conversationId,
            intent.fingerprint,
            'ROLLED_BACK',
            intent.preparedAt,
            new Date().toISOString(),
            '{}',
          ],
        });
      } catch {
        /* The verified rollback still permits a durable ABORTED terminal. */
      }
      throw Object.assign(error instanceof Error ? error : new Error('PURGE_FAILED'), { rollbackVerified: true });
    }
  }

  /**
   * Pré-checagem fora da transação (revisão de segurança da etapa 14): recusa antes de escrever no diário o que a
   * transação recusaria, para um clique repetido não acumular intenções abortadas no GCS. A transação confere de novo.
   */
  async assertPurgeable(target: ConversationPurgeTarget): Promise<void> {
    await this.blockers(this.client as unknown as Executor, target, new Date().toISOString());
  }

  /** Retenção de sessões ativa, orçamento aberto ou trabalho em andamento impedem a exclusão. */
  private async blockers(tx: Executor, target: ConversationPurgeTarget, now: string): Promise<void> {
    const args = [target.tenantId, target.conversationId];
    const held = await tx.execute({
      sql: "SELECT r.id FROM retention_exceptions r JOIN account_closures a ON a.id=r.closure_id WHERE a.tenant_id=? AND r.status='ACTIVE' AND r.starts_at<=? AND (r.ends_at IS NULL OR r.ends_at>?) AND r.category='SESSIONS' LIMIT 1",
      args: [target.tenantId, now, now],
    });
    if (held.rows.length) throw new Error('PURGE_RETENTION_HOLD');
    {
      const dialect = (this.client as Client & { forgelexDialect?: 'sqlite' | 'postgres' }).forgelexDialect ?? 'sqlite';
      const tables = await tx.execute({
        sql:
          dialect === 'postgres'
            ? 'SELECT tablename AS name FROM pg_catalog.pg_tables WHERE schemaname=current_schema() AND tablename=?'
            : "SELECT name FROM sqlite_master WHERE type='table' AND name=?",
        args: ['inference_budgets'],
      });
      if (tables.rows.length) {
        const budgets = await tx.execute({
          sql: 'SELECT b.payload_json FROM inference_budgets b JOIN agentic_executions e ON e.id=b.execution_id WHERE e.conversation_id IN (SELECT id FROM agentic_conversations WHERE tenant_id=? AND id=?)',
          args,
        });
        for (const row of budgets.rows as Array<{ payload_json: unknown }>) {
          let budget: { status?: string; remainingPaidCents?: number; remainingPromoCents?: number };
          try {
            budget = JSON.parse(String(row.payload_json));
          } catch {
            throw new Error('PURGE_INFERENCE_PENDING');
          }
          if (budget.status !== 'RELEASED' || budget.remainingPaidCents !== 0 || budget.remainingPromoCents !== 0)
            throw new Error('PURGE_INFERENCE_PENDING');
        }
      }
      const pending = await tx.execute({
        sql: "SELECT j.execution_id FROM agentic_execution_jobs j JOIN agentic_executions e ON e.id=j.execution_id WHERE e.conversation_id IN (SELECT id FROM agentic_conversations WHERE tenant_id=? AND id=?) AND (j.state NOT IN ('COMPLETED','FAILED','CANCELLED') OR j.budget_release_pending<>0) LIMIT 1",
        args,
      });
      if (pending.rows.length) throw new Error('PURGE_AGENTIC_PENDING');
    }
  }

  private async apply(tx: Executor, target: ConversationPurgeTarget): Promise<Record<string, number>> {
    const counts: Record<string, number> = {};
    for (const query of queries(target))
      counts[query.table] = (
        await tx.execute({ sql: `DELETE FROM ${query.table} WHERE ${query.where}`, args: query.args })
      ).rowsAffected;
    return counts;
  }

  async localOutcome(operationId: string): Promise<'committed' | 'rolled_back' | 'unknown'> {
    const rows = await this.client.execute({
      sql: 'SELECT local_state FROM agentic_conversation_purge_operations WHERE operation_id=?',
      args: [operationId],
    });
    const state = (rows.rows[0] as { local_state?: unknown } | undefined)?.local_state;
    return state === 'COMMITTED' ? 'committed' : state === 'ROLLED_BACK' ? 'rolled_back' : 'unknown';
  }

  /** Depois de restaurar um backup: apaga de novo o que o diário diz que foi apagado. */
  async reapply(intent: ConversationPurgeIntent): Promise<void> {
    const tx = await this.client.transaction();
    try {
      const key = agenticTenantKey(intent.target.tenantId);
      await tx.execute({
        sql: 'INSERT INTO agentic_tenant_guards(tenant_key,closed) VALUES(?,0) ON CONFLICT(tenant_key) DO NOTHING',
        args: [key],
      });
      await tx.execute({ sql: 'UPDATE agentic_tenant_guards SET closed=closed WHERE tenant_key=?', args: [key] });
      // Só grava a prova se a conversa voltou com o backup: sem ela (inclusive depois de encerrar a conta, que
      // minimiza o tenant das provas), regravar ligaria de novo o tenant real à conversa.
      const existing = await tx.execute({
        sql: 'SELECT id FROM agentic_conversations WHERE tenant_id=? AND id=?',
        args: [intent.target.tenantId, intent.target.conversationId],
      });
      await this.apply(tx as unknown as Executor, intent.target);
      if (existing.rows.length)
        await tx.execute({
          sql: 'INSERT INTO agentic_conversation_purge_operations(operation_id,tenant_id,conversation_id,fingerprint,local_state,prepared_at,completed_at,counts_json) VALUES(?,?,?,?,?,?,?,?) ON CONFLICT(operation_id) DO NOTHING',
          args: [
            intent.operationId,
            intent.target.tenantId,
            intent.target.conversationId,
            intent.fingerprint,
            'COMMITTED',
            intent.preparedAt,
            intent.preparedAt,
            '{}',
          ],
        });
      await tx.commit();
    } catch (error) {
      await tx.rollback();
      throw error;
    }
  }

  async verifyResiduals(target: ConversationPurgeTarget): Promise<void> {
    // Sem o filtro de caso: se a conversa ganhou caso no meio do caminho, sobra e a verificação acusa.
    const args = [target.tenantId, target.conversationId];
    const conversation = await this.client.execute({
      sql: 'SELECT (SELECT COUNT(*) FROM agentic_conversations WHERE tenant_id=? AND id=?) + (SELECT COUNT(*) FROM agentic_executions WHERE conversation_id=?) + (SELECT COUNT(*) FROM agentic_messages WHERE conversation_id=?) + (SELECT COUNT(*) FROM agentic_contexts WHERE conversation_id=?) + (SELECT COUNT(*) FROM agentic_task_deliveries WHERE conversation_id=?) AS count',
      args: [...args, target.conversationId, target.conversationId, target.conversationId, target.conversationId],
    });
    if (Number((conversation.rows[0] as { count?: unknown } | undefined)?.count))
      throw new Error('PURGE_RESIDUAL_DATA');
  }
}
