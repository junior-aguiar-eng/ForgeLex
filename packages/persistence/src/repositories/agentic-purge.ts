import { AgenticExecutionSchema, type ConversationPurgeTarget, type LifecycleTarget } from '@forgelex/domain';
import { z } from 'zod';

type Target = ConversationPurgeTarget | LifecycleTarget;
interface Executor {
  execute(statement: { sql: string; args: string[] }): Promise<{ rows: unknown[] }>;
}

const terminal = ['COMPLETED', 'FAILED', 'CANCELLED'];
const cents = z.number().int().nonnegative();
const receiptSchema = z.object({
  tenantId: z.string(),
  userId: z.string(),
  executionId: z.string(),
  status: z.string(),
  policyVersion: z.string().min(1),
  policy: z.object({ version: z.string(), provider: z.enum(['openai', 'anthropic']), model: z.string().min(1) }),
  reservedCents: cents.positive(),
  chargedCents: cents,
  releasedCents: cents,
  expiredPromoCents: cents,
  uncertainMicroUsd: z.literal(0),
  finalizedAt: z.string().min(1),
});
const idleJobSchema = z.object({
  tenantId: z.string(),
  userId: z.string(),
  executionId: z.string(),
  state: z.string(),
  leaseToken: z.null(),
  leaseExpiresAt: z.null(),
  budgetReleasePending: z.literal(false),
  pendingCallId: z.string().nullable(),
});

function pending(): never {
  throw new Error('PURGE_AGENTIC_PENDING');
}

function parse<T>(schema: z.ZodType<T>, raw: unknown): T {
  try {
    return schema.parse(JSON.parse(String(raw)));
  } catch {
    return pending();
  }
}

// Um passo agêntico pode corresponder a zero ou várias chamadas comerciais. Conferir todas
// por execução, sem supor que o id do passo seja o id da chamada ao provedor.
async function assertCommercialTerminal(tx: Executor, row: Record<string, unknown>) {
  const execution = parse(AgenticExecutionSchema, row.execution_json);
  const job = parse(idleJobSchema, row.job_json);
  const receipt = parse(receiptSchema, row.finance_json);
  const { policy, policyVersion } = receipt;
  if (
    !terminal.includes(execution.status) ||
    execution.id !== row.id ||
    execution.tenantId !== row.tenant_id ||
    execution.userId !== row.user_id ||
    execution.provider !== policy.provider ||
    execution.model !== policy.model ||
    !['commercial:' + policyVersion, 'editorial:' + policyVersion].includes(execution.authorizationId ?? '') ||
    policy.version !== policyVersion ||
    receipt.status !== row.finance_status ||
    !terminal.includes(receipt.status) ||
    receipt.reservedCents !== receipt.chargedCents + receipt.releasedCents + receipt.expiredPromoCents ||
    job.state !== row.state ||
    (job.state !== 'RECONCILIATION' && (job.state !== execution.status || job.pendingCallId !== null)) ||
    [job, receipt].some((r) => r.executionId !== row.id || r.tenantId !== row.tenant_id || r.userId !== row.user_id)
  )
    pending();
  const steps = await tx.execute({
    sql: 'SELECT state,call_id FROM agentic_execution_calls WHERE execution_id=?',
    args: [execution.id],
  });
  const states = steps.rows as { state: string; call_id: string }[];
  if (states.some((s) => s.state !== 'CONFIRMED' && s.state !== 'RECONCILIATION')) pending();
  if (
    job.state === 'RECONCILIATION' &&
    !states.some((s) => s.call_id === job.pendingCallId && s.state === 'RECONCILIATION')
  )
    pending();
}

// A prévia é somente leitura. A exclusão repete esta verificação sob o bloqueio do tenant.
// A operação elimina o job na mesma transação, sem reabrir recibos ou reemitir comandos.
export async function checkAgenticPurge(tx: Executor, target: Target, postgres: boolean): Promise<string[]> {
  const conversation = 'conversationId' in target;
  const args = [target.tenantId, conversation ? target.conversationId : target.matterId];
  const scope = `FROM agentic_executions e JOIN agentic_conversations c ON c.id=e.conversation_id`;
  const where = `WHERE c.tenant_id=? AND ${conversation ? 'c.id=? AND c.matter_id IS NULL' : 'c.matter_id=?'}`;
  const tables = await tx.execute({
    sql: postgres
      ? 'SELECT tablename AS name FROM pg_catalog.pg_tables WHERE schemaname=current_schema() AND tablename IN (?,?,?)'
      : "SELECT name FROM sqlite_master WHERE type='table' AND name IN (?,?,?)",
    args: ['inference_budgets', 'commercial_executions', 'commercial_calls'],
  });
  const names = new Set(tables.rows.map((r) => (r as { name: string }).name));
  if (names.has('inference_budgets')) {
    const budgets = await tx.execute({
      sql: `SELECT b.payload_json ${scope} JOIN inference_budgets b ON b.execution_id=e.id ${where}`,
      args,
    });
    for (const row of budgets.rows as { payload_json: string }[]) {
      try {
        const b = JSON.parse(row.payload_json);
        if (b.status === 'RELEASED' && b.remainingPaidCents === 0 && b.remainingPromoCents === 0) continue;
      } catch {
        // Orçamento ilegível não comprova liberação.
      }
      throw new Error('PURGE_INFERENCE_PENDING');
    }
  }
  const commercial = names.has('commercial_executions');
  if (commercial !== names.has('commercial_calls')) pending();
  const financeFields = commercial
    ? `,f.status AS finance_status,f.payload_json AS finance_json,
      f.tenant_id AS finance_tenant,f.user_id AS finance_user,
      EXISTS (SELECT 1 FROM commercial_calls a WHERE a.execution_id=e.id AND
        (f.execution_id IS NULL OR a.tenant_id<>e.tenant_id OR a.user_id<>e.user_id OR
        a.status NOT IN ('SETTLED','VOID'))) AS blocked_call`
    : '';
  const result = await tx.execute({
    sql: `SELECT e.id,e.tenant_id,e.user_id,e.payload_json AS execution_json,
      j.state,j.tenant_id AS job_tenant,j.user_id AS job_user,j.lease_expires_at,j.budget_release_pending,j.payload_json AS job_json
      ${financeFields}
      ${scope} LEFT JOIN agentic_execution_jobs j ON j.execution_id=e.id
      ${commercial ? 'LEFT JOIN commercial_executions f ON f.execution_id=e.id' : ''}
      ${where}`,
    args,
  });
  const rows = result.rows as Record<string, unknown>[];
  for (const row of rows) {
    if (row.tenant_id !== target.tenantId || row.blocked_call) pending();
    if (
      row.state !== null &&
      (row.job_tenant !== row.tenant_id ||
        row.job_user !== row.user_id ||
        row.lease_expires_at !== null ||
        Number(row.budget_release_pending) !== 0 ||
        (!terminal.includes(String(row.state)) && row.state !== 'RECONCILIATION'))
    )
      pending();
    if (row.finance_status != null) {
      if (row.finance_tenant !== row.tenant_id || row.finance_user !== row.user_id) pending();
      await assertCommercialTerminal(tx, row);
    } else if (row.state === 'RECONCILIATION') pending();
  }
  return rows.map((row) => String(row.id));
}

// Após apagar os pais, uma consulta por JOIN já não enxerga filhos órfãos.
// Guardar os ids só em memória até verificar a transação, sem gravá-los no diário.
export async function verifyExecutionPurge(tx: Executor, ids: string[]) {
  for (let start = 0; start < ids.length; start += 400) {
    const args = ids.slice(start, start + 400);
    const placeholders = args.map(() => '(?)').join(',');
    const residual = await tx.execute({
      sql: `WITH removed(id) AS (VALUES ${placeholders})
        SELECT 1 FROM agentic_commands WHERE execution_id IN (SELECT id FROM removed)
        UNION ALL SELECT 1 FROM agentic_execution_jobs WHERE execution_id IN (SELECT id FROM removed)
        UNION ALL SELECT 1 FROM agentic_execution_calls WHERE execution_id IN (SELECT id FROM removed)
        UNION ALL SELECT 1 FROM agentic_events WHERE execution_id IN (SELECT id FROM removed)
        UNION ALL SELECT 1 FROM agentic_messages WHERE execution_id IN (SELECT id FROM removed)
        UNION ALL SELECT 1 FROM agentic_task_deliveries WHERE execution_id IN (SELECT id FROM removed)
        UNION ALL SELECT 1 FROM agentic_executions WHERE id IN (SELECT id FROM removed) LIMIT 1`,
      args,
    });
    if (residual.rows.length) throw new Error('PURGE_RESIDUAL_DATA');
  }
}
