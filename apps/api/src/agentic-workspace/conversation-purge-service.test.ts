import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  ConversationPurgeRepository,
  MatterPurgeRepository,
  createDatabase,
  runPersistenceMigrations,
  type Client,
} from '@forgelex/persistence';
import { seedConversation } from '../../../../packages/persistence/src/testing/conversation-fixture.js';
import { journalFixture } from '../matters/matter-purge-journal.test.js';
import { MatterPurgeRestoreGate } from '../matters/matter-purge-restore.js';
import { PurgeRecovery } from '../matters/purge-recovery.js';
import { ConversationPurgeService } from './conversation-purge-service.js';

const tenant = 'tenant-a';
const user = 'user-a';
const conversations = async (client: Client, id: string) =>
  Number(
    (await client.execute({ sql: 'SELECT COUNT(*) AS n FROM agentic_conversations WHERE id=?', args: [id] })).rows[0]
      ?.n,
  );

describe('serviço de exclusão definitiva de conversa sem caso', () => {
  let client: Client;
  let journal: ReturnType<typeof journalFixture>['journal'];
  let repository: ConversationPurgeRepository;
  let recovery: PurgeRecovery;
  let service: ConversationPurgeService;
  beforeEach(async () => {
    client = (await createDatabase({ url: ':memory:' })).client;
    await runPersistenceMigrations(client);
    journal = journalFixture().journal;
    await journal.provisionAnchor();
    repository = new ConversationPurgeRepository(client);
    recovery = new PurgeRecovery(new MatterPurgeRepository(client), repository);
    service = new ConversationPurgeService(repository, recovery, journal, 's'.repeat(32));
  });
  afterEach(() => client.close());

  it('registra a intenção, apaga, verifica e fecha no diário', async () => {
    const run = await seedConversation(client, 'alvo');
    await service.execute(tenant, user, run);
    expect(await conversations(client, 'alvo')).toBe(0);
    const events = await journal.list();
    expect(events.map((event) => event.kind)).toEqual(['PREPARED', 'COMPLETED']);
    const prepared = events[0];
    if (prepared?.kind === 'PREPARED')
      expect(prepared.intent.target).toEqual({ tenantId: tenant, conversationId: 'alvo' });
    // Já apagada, a conversa não existe mais para o dono.
    await expect(service.execute(tenant, user, run)).rejects.toThrow('CONVERSATION_NOT_FOUND');
  });

  it('um backup restaurado não traz a conversa de volta: a reaplicação apaga de novo', async () => {
    const run = await seedConversation(client, 'alvo');
    await service.execute(tenant, user, run);
    // Simula o banco voltando a um backup anterior à exclusão.
    await client.execute('DELETE FROM agentic_conversation_purge_operations');
    await seedConversation(client, 'alvo');
    expect(await conversations(client, 'alvo')).toBe(1);
    expect(await new MatterPurgeRestoreGate(journal, recovery).check()).toBe(true);
    expect(await conversations(client, 'alvo')).toBe(0);
  });

  it('recusa antes de escrever no diário: fora da lixeira, com caso ou de outra pessoa', async () => {
    const visible = await seedConversation(client, 'visivel', { hidden: false });
    const foreign = await seedConversation(client, 'alheia', { userId: 'outra' });
    await expect(service.execute(tenant, user, visible)).rejects.toThrow('CONVERSATION_NOT_IN_TRASH');
    await expect(service.execute(tenant, user, foreign)).rejects.toThrow('CONVERSATION_NOT_FOUND');
    await expect(service.execute('tenant-b', user, visible)).rejects.toThrow('CONVERSATION_NOT_FOUND');
    expect(await journal.list()).toEqual([]);
  });

  it('trabalho em andamento é recusado antes do diário: clique repetido não acumula intenções', async () => {
    const run = await seedConversation(client, 'rodando', { job: 'LEASED' });
    for (let attempt = 0; attempt < 3; attempt++)
      await expect(service.execute(tenant, user, run)).rejects.toThrow('PURGE_AGENTIC_PENDING');
    expect(await journal.list()).toEqual([]);
    expect(await conversations(client, 'rodando')).toBe(1);
  });

  it('bloqueio que só a transação vê fecha a intenção como abortada e nada sai', async () => {
    const run = await seedConversation(client, 'corrida');
    // Simula o job começar entre a pré-checagem e a transação.
    const original = repository.assertPurgeable.bind(repository);
    repository.assertPurgeable = async (target) => {
      await original(target);
      await client.execute({
        sql: "UPDATE agentic_execution_jobs SET state='LEASED' WHERE execution_id=?",
        args: [run],
      });
    };
    await expect(service.execute(tenant, user, run)).rejects.toThrow('PURGE_AGENTIC_PENDING');
    expect((await journal.list()).map((event) => event.kind)).toEqual(['PREPARED', 'ABORTED']);
    expect(await conversations(client, 'corrida')).toBe(1);
  });

  it('o diário recusa intenção de conversa com revisão diferente de zero', async () => {
    await expect(
      journal.prepare({
        operationId: 'c'.repeat(64),
        target: { tenantId: tenant, conversationId: 'x' },
        expectedLifecycleRevision: 1 as 0,
        fingerprint: 'd'.repeat(64),
        preparedAt: new Date().toISOString(),
      }),
    ).rejects.toThrow();
  });
});
