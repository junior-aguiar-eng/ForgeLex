import { expect, it } from 'vitest';
import { caseAccessFixture } from '../../../../packages/persistence/src/repositories/matter-lifecycle-fixture.js';
import { seedConversation } from '../../../../packages/persistence/src/testing/conversation-fixture.js';
import { buildApp } from '../app.js';
import { AuthAdapter } from '../auth/fastify-auth.js';
import { LedgerService } from '@forgelex/billing-ledger';
import { journalFixture } from '../matters/matter-purge-journal.test.js';
import type { AuthenticatedPrincipal } from '@forgelex/domain';

async function fixture(withJournal = true) {
  const f = await caseAccessFixture();
  const j = journalFixture();
  await j.journal.provisionAnchor();
  const principal: AuthenticatedPrincipal = {
    subjectId: 's',
    ...f.owner,
    roles: ['member'],
    scopes: ['research:read', 'matter:read', 'matter:write'],
    authMethod: 'session',
  };
  const ledger = new LedgerService(f.db, f.client);
  await ledger.runMigrations();
  const app = await buildApp({
    database: f.db,
    databaseClient: f.client,
    ledgerService: ledger,
    environment: { NODE_ENV: 'test', ...(withJournal ? { FORGELEX_MATTER_PURGE_KEY_SECRET: 's'.repeat(32) } : {}) },
    ...(withJournal ? { matterPurgeJournal: j.journal } : {}),
    authAdapter: new AuthAdapter({
      verify: async (token) =>
        token === 'session'
          ? principal
          : token === 'other'
            ? { ...principal, userId: 'someone-else' }
            : token === 'oauth'
              ? {
                  ...principal,
                  authMethod: 'oauth_access_token',
                  oauthClientId: 'app',
                  oauthGrantedAt: '2026-10-06T12:00:00.000Z',
                }
              : token === 'api'
                ? { ...principal, authMethod: 'api_key' }
                : null,
    }),
  });
  const seed = (id: string, options: Parameters<typeof seedConversation>[2] = {}) =>
    seedConversation(f.client, id, { tenantId: f.owner.tenantId, userId: f.owner.userId, ...options });
  const purge = (run: string, token = 'session', payload: unknown = { confirm: true }) =>
    app.inject({
      method: 'POST',
      url: `/api/agentic/executions/${run}/purge`,
      headers: { authorization: `Bearer ${token}` },
      payload: payload as object,
    });
  return { ...f, app, journal: j.journal, seed, purge };
}

it('só a sessão do dono, com confirmação no corpo e a conversa na lixeira, apaga de vez', async () => {
  const f = await fixture();
  try {
    const run = await f.seed('alvo');
    for (const token of ['oauth', 'api']) expect((await f.purge(run, token)).statusCode).toBe(403);
    expect((await f.purge(run, 'session', {})).statusCode).toBe(400);
    expect((await f.purge(run, 'session', { confirm: 'sim' })).statusCode).toBe(400);
    expect((await f.purge(run, 'other')).statusCode).toBe(404);
    expect(await f.journal.list()).toEqual([]);

    const response = await f.purge(run);
    expect(response.statusCode).toBe(200);
    expect(response.headers['cache-control']).toBe('no-store');
    expect(
      (await f.client.execute({ sql: 'SELECT id FROM agentic_conversations WHERE id=?', args: ['alvo'] })).rows,
    ).toEqual([]);
    expect((await f.purge(run)).statusCode).toBe(404);
  } finally {
    await f.app.close();
    f.client.close();
  }
});

it('fora da lixeira ou com caso responde 409 sem apagar', async () => {
  const f = await fixture();
  try {
    const visible = await f.seed('visivel', { hidden: false });
    const ofCase = await f.seed('do-caso', { matterId: f.matter.id });
    for (const run of [visible, ofCase]) {
      const response = await f.purge(run);
      expect(response.statusCode).toBe(409);
      expect(response.json().error).toMatch(/NOT_IN_TRASH|HAS_CASE/);
    }
    expect(
      Number((await f.client.execute('SELECT COUNT(*) AS n FROM agentic_conversations')).rows[0]?.n),
    ).toBeGreaterThanOrEqual(2);
  } finally {
    await f.app.close();
    f.client.close();
  }
});

it('falha interna não expõe o código interno na resposta', async () => {
  const f = await fixture();
  try {
    const run = await f.seed('alvo');
    f.journal.prepare = async () => {
      throw new Error('MATTER_PURGE_JOURNAL_INTEGRITY');
    };
    const response = await f.purge(run);
    expect(response.statusCode).toBe(503);
    expect(response.json()).toEqual({
      error: 'PURGE_UNAVAILABLE',
      message: 'Não foi possível excluir de vez agora. A conversa continua na lixeira.',
    });
    expect(response.body).not.toContain('JOURNAL');
  } finally {
    await f.app.close();
    f.client.close();
  }
});

it('sem diário configurado, responde indisponível e não apaga', async () => {
  const f = await fixture(false);
  try {
    const run = await f.seed('alvo');
    const response = await f.purge(run);
    expect(response.statusCode).toBe(503);
    expect(response.json().error).toBe('MATTER_PURGE_JOURNAL_UNAVAILABLE');
  } finally {
    await f.app.close();
    f.client.close();
  }
});
