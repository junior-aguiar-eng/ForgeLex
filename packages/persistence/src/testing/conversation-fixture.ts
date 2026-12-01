import type { Client } from '@libsql/client';

const now = new Date().toISOString();

/** Conversa com execução, mensagem, contexto, evento, entrega, job e comando: tudo o que a exclusão leva. */
export async function seedConversation(
  client: Client,
  id: string,
  options: { tenantId?: string; userId?: string; matterId?: string | null; hidden?: boolean; job?: string } = {},
) {
  const tenantId = options.tenantId ?? 'tenant-a';
  const userId = options.userId ?? 'user-a';
  const run = `${id}-run`;
  await client.execute({
    sql: 'INSERT INTO agentic_conversations(id,tenant_id,user_id,objective,matter_id,context_revision,created_at,history_hidden_at) VALUES(?,?,?,?,?,1,?,?)',
    args: [
      id,
      tenantId,
      userId,
      `conteúdo privado ${id}`,
      options.matterId ?? null,
      now,
      options.hidden === false ? null : now,
    ],
  });
  await client.execute({
    sql: 'INSERT INTO agentic_contexts(id,conversation_id,revision,payload_json,created_at) VALUES(?,?,1,?,?)',
    args: [`${id}-ctx`, id, '{}', now],
  });
  await client.execute({
    sql: 'INSERT INTO agentic_executions(id,tenant_id,user_id,conversation_id,idempotency_key,input_hash,payload_json,event_sequence) VALUES(?,?,?,?,?,?,?,0)',
    args: [run, tenantId, userId, id, `${id}-key`, 'hash', '{}'],
  });
  await client.execute({
    sql: 'INSERT INTO agentic_messages(id,conversation_id,execution_id,sequence,payload_json,created_at) VALUES(?,?,?,1,?,?)',
    args: [`${id}-msg`, id, run, '{"text":"privado"}', now],
  });
  await client.execute({
    sql: 'INSERT INTO agentic_events(id,execution_id,sequence,type,payload_json,created_at) VALUES(?,?,1,?,?,?)',
    args: [`${id}-evt`, run, 'INTERNAL', '{}', now],
  });
  await client.execute({
    sql: 'INSERT INTO agentic_task_deliveries(id,execution_id,conversation_id,tenant_id,user_id,context_revision,payload_json,content_hash) VALUES(?,?,?,?,?,1,?,?)',
    args: [`${id}-dlv`, run, id, tenantId, userId, '{}', 'hash'],
  });
  await client.execute({
    sql: 'INSERT INTO agentic_execution_jobs(execution_id,tenant_id,user_id,state,payload_json,created_at) VALUES(?,?,?,?,?,?)',
    args: [run, tenantId, userId, options.job ?? 'COMPLETED', '{}', now],
  });
  return run;
}
