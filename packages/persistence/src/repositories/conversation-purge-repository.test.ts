import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { Client } from '@libsql/client';
import type { ConversationPurgeIntent } from '@forgelex/domain';
import { createDatabase } from '../db.js';
import { runPersistenceMigrations } from '../migrations/migration-runner.js';
import { MatterRepository } from './matter-repository.js';
import { ConversationPurgeRepository } from './conversation-purge-repository.js';
import { seedConversation } from '../testing/conversation-fixture.js';

const now = new Date().toISOString();
const tenant = 'tenant-a';
const user = 'user-a';

const intentFor = (conversationId: string, operation = 'a'): ConversationPurgeIntent => ({
  operationId: operation.repeat(64),
  target: { tenantId: tenant, conversationId },
  expectedLifecycleRevision: 0,
  fingerprint: 'f'.repeat(64),
  preparedAt: now,
});
const count = async (client: Client, table: string, column: string, value: string) =>
  Number(
    (await client.execute({ sql: `SELECT COUNT(*) AS n FROM ${table} WHERE ${column}=?`, args: [value] })).rows[0]?.n,
  );

describe('exclusão definitiva de conversa sem caso', () => {
  let client: Client;
  let repo: ConversationPurgeRepository;
  beforeEach(async () => {
    client = (await createDatabase({ url: ':memory:' })).client;
    await runPersistenceMigrations(client);
    repo = new ConversationPurgeRepository(client);
  });
  afterEach(() => client.close());

  it('apaga a conversa inteira, só ela, e deixa prova e auditoria sem o conteúdo', async () => {
    const run = await seedConversation(client, 'alvo');
    await seedConversation(client, 'vizinha');
    await expect(repo.findByExecution(tenant, user, run)).resolves.toEqual({
      conversationId: 'alvo',
      matterId: null,
      hidden: true,
    });
    await repo.purge({ tenantId: tenant, conversationId: 'alvo' }, user, intentFor('alvo'));
    for (const [table, column, value] of [
      ['agentic_conversations', 'id', 'alvo'],
      ['agentic_contexts', 'conversation_id', 'alvo'],
      ['agentic_executions', 'conversation_id', 'alvo'],
      ['agentic_messages', 'conversation_id', 'alvo'],
      ['agentic_events', 'execution_id', run],
      ['agentic_task_deliveries', 'conversation_id', 'alvo'],
      ['agentic_execution_jobs', 'execution_id', run],
    ])
      expect(await count(client, table, column, value), table).toBe(0);
    expect(await count(client, 'agentic_conversations', 'id', 'vizinha')).toBe(1);
    expect(await count(client, 'agentic_messages', 'conversation_id', 'vizinha')).toBe(1);
    await repo.verifyResiduals({ tenantId: tenant, conversationId: 'alvo' });
    expect(await repo.localOutcome('a'.repeat(64))).toBe('committed');
    const audit = await client.execute(
      "SELECT cost_metadata FROM audit_logs WHERE tool_name='agentic.conversation.purge'",
    );
    expect(audit.rows).toHaveLength(1);
    expect(String(audit.rows[0]?.cost_metadata)).not.toContain('privado');
  });

  it('não acha conversa de outra pessoa nem de outro tenant', async () => {
    const run = await seedConversation(client, 'alheia', { userId: 'outra-pessoa' });
    const foreign = await seedConversation(client, 'outro-tenant', { tenantId: 'tenant-b' });
    await expect(repo.findByExecution(tenant, user, run)).rejects.toThrow('CONVERSATION_NOT_FOUND');
    await expect(repo.findByExecution(tenant, user, foreign)).rejects.toThrow('CONVERSATION_NOT_FOUND');
    await expect(repo.purge({ tenantId: tenant, conversationId: 'alheia' }, user, intentFor('alheia'))).rejects.toThrow(
      'CONVERSATION_NOT_FOUND',
    );
    expect(await count(client, 'agentic_conversations', 'id', 'alheia')).toBe(1);
  });

  it('recusa conversa fora da lixeira e conversa de caso, sem apagar nada', async () => {
    await seedConversation(client, 'visivel', { hidden: false });
    const matter = await new MatterRepository((await createDatabaseFor(client)).db).createMatter({
      tenantId: tenant,
      createdBy: user,
      title: 'Caso',
    });
    await seedConversation(client, 'do-caso', { matterId: matter.id });
    await expect(
      repo.purge({ tenantId: tenant, conversationId: 'visivel' }, user, intentFor('visivel')),
    ).rejects.toThrow('CONVERSATION_NOT_IN_TRASH');
    await expect(
      repo.purge({ tenantId: tenant, conversationId: 'do-caso' }, user, intentFor('do-caso', 'b')),
    ).rejects.toMatchObject({ message: 'CONVERSATION_HAS_CASE', rollbackVerified: true });
    expect(await count(client, 'agentic_conversations', 'id', 'visivel')).toBe(1);
    expect(await count(client, 'agentic_conversations', 'id', 'do-caso')).toBe(1);
    expect(await repo.localOutcome('b'.repeat(64))).toBe('rolled_back');
  });

  it('recusa com trabalho em andamento e com retenção de sessões ativa', async () => {
    await seedConversation(client, 'rodando', { job: 'LEASED' });
    await expect(
      repo.purge({ tenantId: tenant, conversationId: 'rodando' }, user, intentFor('rodando')),
    ).rejects.toThrow('PURGE_AGENTIC_PENDING');
    await seedConversation(client, 'retida');
    await client.execute({
      sql: "INSERT INTO account_closures(id,tenant_id,subject_hash,user_hash,tenant_hash,status_token_hash,idempotency_key_hash,request_fingerprint,policy_version,status,requested_at,updated_at) VALUES('acl',?,'s','u','t','st','ik','rf','v1','REQUESTED',?,?)",
      args: [tenant, now, now],
    });
    await client.execute({
      sql: "INSERT INTO retention_exceptions(id,closure_id,category,legal_basis_reference,authority_reference,responsible,starts_at,review_at,status) VALUES('hold','acl','SESSIONS','LEGAL_HOLD','caso','Boni',?,?,'ACTIVE')",
      args: [now, now],
    });
    await expect(
      repo.purge({ tenantId: tenant, conversationId: 'retida' }, user, intentFor('retida', 'c')),
    ).rejects.toThrow('PURGE_RETENTION_HOLD');
    await expect(repo.reapply(intentFor('retida', 'd'))).rejects.toThrow('PURGE_RETENTION_HOLD');
    expect(await count(client, 'agentic_conversations', 'id', 'rodando')).toBe(1);
    expect(await count(client, 'agentic_conversations', 'id', 'retida')).toBe(1);
  });

  it('depois de restaurar um backup, a reaplicação apaga de novo e a verificação passa', async () => {
    await seedConversation(client, 'voltou');
    await repo.reapply(intentFor('voltou', 'd'));
    expect(await count(client, 'agentic_conversations', 'id', 'voltou')).toBe(0);
    await repo.verifyResiduals({ tenantId: tenant, conversationId: 'voltou' });
    expect(await repo.localOutcome('d'.repeat(64))).toBe('committed');
  });

  it('reaplicação sem a conversa no banco não regrava a prova (conta encerrada minimizou o tenant)', async () => {
    await client.execute({
      sql: "INSERT INTO agentic_conversation_purge_operations(operation_id,tenant_id,conversation_id,fingerprint,local_state,prepared_at,completed_at) VALUES(?,'tenant_closed_x','ausente',?,'COMMITTED',?,?)",
      args: ['e'.repeat(64), 'f'.repeat(64), now, now],
    });
    await repo.reapply({ ...intentFor('ausente', 'e') });
    const rows = await client.execute('SELECT tenant_id FROM agentic_conversation_purge_operations');
    expect(rows.rows.map((row) => row.tenant_id)).toEqual(['tenant_closed_x']);
    await repo.reapply({ ...intentFor('nunca-existiu', '9') });
    expect(await repo.localOutcome('9'.repeat(64))).toBe('unknown');
  });

  it('desfaz a exclusão se surgir um comando órfão depois de remover a execução', async () => {
    const run = await seedConversation(client, 'orfao');
    await client.execute(`CREATE TRIGGER simular_residuo AFTER DELETE ON agentic_executions BEGIN
      INSERT INTO agentic_commands(id,tenant_id,user_id,idempotency_key,input_hash,execution_id,created_at)
      VALUES('residuo',OLD.tenant_id,OLD.user_id,'k','h',OLD.id,'2026-12-16');
    END`);
    const intent = intentFor('orfao');
    await expect(repo.purge(intent.target, user, intent)).rejects.toThrow('PURGE_RESIDUAL_DATA');
    expect(await repo.localOutcome(intent.operationId)).toBe('rolled_back');
    expect(await count(client, 'agentic_executions', 'id', run)).toBe(1);
    expect(await count(client, 'agentic_commands', 'execution_id', run)).toBe(0);
    await client.execute('DROP TRIGGER simular_residuo');
    await repo.purge(intent.target, user, intentFor('orfao', 'b'));
    await repo.verifyResiduals(intent.target);
  });

  it('a verificação acusa resto da conversa', async () => {
    await seedConversation(client, 'sobrou');
    await expect(repo.verifyResiduals({ tenantId: tenant, conversationId: 'sobrou' })).rejects.toThrow(
      'PURGE_RESIDUAL_DATA',
    );
  });
});

/** O repositório de casos usa o Drizzle; reaproveita a mesma conexão em memória. */
async function createDatabaseFor(client: Client) {
  const { drizzle } = await import('drizzle-orm/libsql');
  return { db: drizzle(client) as unknown as ConstructorParameters<typeof MatterRepository>[0] };
}
