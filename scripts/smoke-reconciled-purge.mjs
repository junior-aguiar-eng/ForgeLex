import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import {
  createDatabase,
  runPersistenceMigrations,
  MatterRepository,
  MatterLifecycleRepository,
  ConversationPurgeRepository,
  MatterPurgeRepository,
  AgenticWorkspaceRepository,
} from '../packages/persistence/dist/index.js';
import {
  LedgerService,
  CommercialInferenceService,
  COMMERCIAL_POLICY_VERSION,
} from '../packages/billing-ledger/dist/index.js';
import { createCommercialRuntime } from '../apps/api/dist/agentic-workspace/commercial-runtime.js';
import { DurableMatterPurgeJournal } from '../apps/api/dist/matters/matter-purge-journal.js';
import { MatterPurgeRestoreGate } from '../apps/api/dist/matters/matter-purge-restore.js';
import { PurgeRecovery } from '../apps/api/dist/matters/purge-recovery.js';
import {
  adminConnectionUrl,
  disposableName,
  createDisposableDatabase,
  databaseUrl,
  dropDisposableDatabase,
  withAdmin,
} from './account-closure-test-db.mjs';

const recovery = (client) =>
  new PurgeRecovery(new MatterPurgeRepository(client), new ConversationPurgeRepository(client));

// Two interrupted jobs in separate accounts. The journal survives both the restart and the snapshot restore.
export async function smokeReconciledPurge(dialect) {
  const pg = dialect === 'postgres';
  const dir = await mkdtemp(join(tmpdir(), 'forgelex-purge-'));
  const admin = pg && adminConnectionUrl();
  const source = disposableName('forgelex_closure_smoke_');
  const backup = disposableName('forgelex_closure_restore_');
  const url = (name) => (pg ? databaseUrl(admin, name) : pathToFileURL(join(dir, name)).href);
  const objects = new Map();
  const journal = new DurableMatterPurgeJournal(
    {
      read: async (key) => objects.get(key),
      writeOnce: async (key, value) => {
        if (objects.has(key)) return false;
        objects.set(key, value);
        return true;
      },
      list: async () => [...objects.keys()],
    },
    { key: Buffer.alloc(32, 7), macSecret: 'm'.repeat(32), anchorId: 'synthetic-restore-anchor' },
  );
  await journal.provisionAnchor();
  let connection;
  const created = [];
  try {
    if (pg) {
      await createDisposableDatabase(admin, source);
      created.push(source);
    }
    connection = await createDatabase({ url: url(source) });
    const { db, client } = connection;
    await runPersistenceMigrations(client);
    const ledger = new LedgerService(db, client);
    await ledger.runMigrations();
    const runtime = await createCommercialRuntime(
      db,
      client,
      {
        FORGELEX_COMMERCIAL_EXECUTION_ENABLED: 'true',
        FORGELEX_AGENTIC_WORKSPACE_ENABLED: 'true',
        DATABASE_URL: url(source),
      },
      {
        apiKey: 'synthetic-key',
        authorizeOwner: async () => {},
        transport: async () => assert.fail('unexpected provider call'),
      },
    );
    const targets = [];
    for (const withCase of [false, true]) {
      const owner = { tenantId: 'synthetic-' + withCase, userId: 'author' };
      await ledger.provisionAccount(owner.tenantId, { paidBalanceCents: 2000, promotionalBalanceCents: 0 });
      const matter = withCase
        ? await new MatterRepository(db).createMatter({ ...owner, createdBy: owner.userId, title: 'Caso sintético' })
        : undefined;
      const run = await runtime.start(owner, 'start-' + withCase, {
        objective: 'Pedido sintético',
        confirmed: true,
        policyVersion: COMMERCIAL_POLICY_VERSION,
        matterId: matter?.id,
      });
      const lease = await runtime.service.claimNext('worker');
      assert.equal(lease.executionId, run.id);
      await runtime.service.beginStep(lease, 'step');
      await runtime.finance.authorizeCall(owner, run.id, {
        callId: 'http',
        inputTokens: 100,
        maxOutputTokens: 20,
        upperBoundMicroUsd: 400,
      });
      await runtime.service.failLease(lease);
      const actor = { userId: owner.userId, authType: 'web_session', role: 'member', scopes: ['matter:write'] };
      const target = {
        tenantId: owner.tenantId,
        ...(matter ? { matterId: matter.id } : { conversationId: run.conversationId }),
      };
      if (matter)
        await new MatterLifecycleRepository(db).transition(target, actor, 'trash', { expectedLifecycleRevision: 0 });
      else await new AgenticWorkspaceRepository(db).setConversationHidden(owner, run.id, true);
      const intent = {
        target,
        operationId: (matter ? 'a' : 'b').repeat(64),
        fingerprint: 'f'.repeat(64),
        expectedLifecycleRevision: matter ? 1 : 0,
        preparedAt: new Date().toISOString(),
      };
      await assert.rejects(recovery(client).reapply(intent), /PURGE_AGENTIC_PENDING/);
      await runtime.finance.reconcileCall(owner, run.id, 'http', {
        evidenceRef: 'synthetic-usage',
        resolution: { kind: 'USAGE', usage: { inputTokens: 100, outputTokens: 20 } },
      });
      const receipt = await runtime.finance.getReceipt(owner, run.id);
      assert.equal(receipt.uncertainMicroUsd, 0);
      assert.equal(receipt.releasedCents, 1150);
      targets.push({ intent, actor, owner, matter, run, receipt });
    }
    // Snapshot before purge. Reopening the database also proves no in-memory reconciliation state is needed.
    if (!pg) await client.execute({ sql: 'VACUUM INTO ?', args: [join(dir, backup)] });
    await client.close();
    if (pg) {
      await withAdmin(admin, (sql) => sql.unsafe(`CREATE DATABASE "${backup}" TEMPLATE "${source}"`));
      created.push(backup);
    }
    connection = await createDatabase({ url: url(source) });
    for (const { intent, owner } of targets) {
      const id = owner.tenantId;
      const now = new Date().toISOString();
      await connection.client.execute({
        sql: "INSERT INTO account_closures(id,tenant_id,subject_hash,user_hash,tenant_hash,status_token_hash,idempotency_key_hash,request_fingerprint,policy_version,status,requested_at,updated_at) VALUES(?,?,?,?,?,?,?,?,'v1','REQUESTED',?,?)",
        args: [id, id, id, id, id, id, id, id, now, now],
      });
      await connection.client.execute({
        sql: "INSERT INTO retention_exceptions(id,closure_id,category,legal_basis_reference,authority_reference,responsible,starts_at,review_at,status) VALUES(?,?,'SESSIONS','LEGAL_HOLD','synthetic','synthetic',?,?,'ACTIVE')",
        args: [id, id, now, now],
      });
      await assert.rejects(recovery(connection.client).reapply(intent), /PURGE_RETENTION_HOLD/);
      await connection.client.execute({
        sql: "UPDATE retention_exceptions SET status='RELEASED' WHERE id=?",
        args: [id],
      });
    }
    // Simulate a silent failure deleting a child row. The parent and proof must roll back together.
    await connection.client.execute(
      pg
        ? 'CREATE RULE keep_command AS ON DELETE TO agentic_commands DO INSTEAD NOTHING'
        : 'CREATE TRIGGER keep_command BEFORE DELETE ON agentic_commands BEGIN SELECT RAISE(IGNORE); END',
    );
    for (const { intent } of targets) {
      const port = recovery(connection.client);
      await assert.rejects(port.reapply(intent), /PURGE_RESIDUAL_DATA/);
      assert.equal(await port.localOutcome(intent.operationId), 'unknown');
    }
    await connection.client.execute(pg ? 'DROP RULE keep_command ON agentic_commands' : 'DROP TRIGGER keep_command');
    for (const { intent, actor, matter } of targets) {
      await journal.prepare(intent);
      if (matter)
        await new MatterPurgeRepository(connection.client).purge(
          intent.target,
          actor,
          { expectedLifecycleRevision: 1, confirmation: matter.title },
          intent,
        );
      else await new ConversationPurgeRepository(connection.client).purge(intent.target, actor.userId, intent);
      // Stop before journal.complete. A new gate has to resolve the durable local outcome.
    }
    for (const name of [source, backup]) {
      await connection.client.close();
      connection = await createDatabase({ url: url(name) });
      const port = recovery(connection.client);
      for (let attempt = 0; attempt < 2; attempt++) await new MatterPurgeRestoreGate(journal, port).reapply();
      assert.equal((await journal.list()).filter((e) => e.kind === 'COMPLETED').length, 2);
      const finance = new CommercialInferenceService(connection.db, connection.client);
      for (const { intent, owner, run, receipt } of targets) {
        assert.equal(await port.localOutcome(intent.operationId), 'committed');
        await port.verifyResiduals(intent.target);
        assert.deepEqual(await finance.getReceipt(owner, run.id), receipt);
        for (const table of [
          'agentic_commands',
          'agentic_execution_jobs',
          'agentic_execution_calls',
          'agentic_events',
          'agentic_task_deliveries',
        ]) {
          const rows = await connection.client.execute({
            sql: `SELECT execution_id FROM ${table} WHERE execution_id=?`,
            args: [run.id],
          });
          assert.equal(rows.rows.length, 0);
        }
      }
    }
  } finally {
    await connection?.client.close();
    for (const name of created.reverse()) await dropDisposableDatabase(admin, name);
    await rm(dir, { recursive: true, force: true });
  }
}
