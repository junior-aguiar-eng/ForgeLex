import { describe, expect, it } from 'vitest';
import { createDatabase, runPersistenceMigrations } from '@forgelex/persistence';
import { buildApp } from '../app.js';
import { AuthAdapter } from '../auth/fastify-auth.js';
import type { AuthenticatedPrincipal } from '@forgelex/domain';
import { LedgerService } from '@forgelex/billing-ledger';

async function fixture() {
  const c = await createDatabase();
  await runPersistenceMigrations(c.client);
  const ledger = new LedgerService(c.db, c.client);
  await ledger.runMigrations();
  const principal: AuthenticatedPrincipal = {
    subjectId: 's',
    tenantId: 'review-route',
    userId: 'author',
    roles: ['lawyer'],
    scopes: ['matter:read', 'matter:write', 'draft:write'],
    authMethod: 'api_key',
  };
  const app = await buildApp({
    database: c.db,
    databaseClient: c.client,
    ledgerService: ledger,
    environment: { NODE_ENV: 'test' },
    authAdapter: new AuthAdapter({
      verify: async (token) =>
        token === 'session-other'
          ? { ...principal, tenantId: 'other', authMethod: 'session' }
          : token === 'session-read'
            ? { ...principal, scopes: ['matter:read'], authMethod: 'session' }
            : token === 'oauth'
              ? { ...principal, authMethod: 'oauth_access_token' }
              : token === 'session'
                ? { ...principal, authMethod: 'session' }
                : token === 'full'
                  ? principal
                  : token === 'read'
                    ? { ...principal, scopes: ['matter:read'] }
                    : token === 'other'
                      ? { ...principal, tenantId: 'other' }
                      : null,
    }),
  });
  const headers = { authorization: 'Bearer full' };
  const matterResponse = await app.inject({
    method: 'POST',
    url: '/api/v2/matters',
    headers,
    payload: { title: 'Caso de conferência' },
  });
  expect(matterResponse.statusCode, matterResponse.body).toBe(200);
  const matter = matterResponse.json();
  const root = `/api/v2/matters/${matter.id}`;
  const draft = (
    await app.inject({
      method: 'POST',
      url: `${root}/drafts`,
      headers,
      payload: {
        title: 'Minuta de teste',
        sections: [
          { ordinal: 0, title: 'Fatos', content: 'Texto' },
          { ordinal: 1, title: 'Pedidos', content: 'Texto' },
        ],
      },
    })
  ).json();
  return { ...c, app, headers, root, draft, url: `${root}/drafts/${draft.draft.id}` };
}
describe('Revisão REST', () => {
  it('abre a versão exata sem trocar a atual e mantém o histórico no caso, peça e workspace de origem', async () => {
    const f = await fixture();
    try {
      const first = f.draft.version.id;
      const second = await f.app.inject({
        method: 'POST',
        url: `${f.url}/versions`,
        headers: f.headers,
        payload: { title: 'Minuta de teste', sections: [{ ordinal: 0, title: 'Fatos', content: 'Nova versão' }] },
      });
      expect(second.statusCode, second.body).toBe(200);
      const url = `${f.url}/versions/${first}`;
      const get = (url: string, token = 'session-read') =>
        f.app.inject({ method: 'GET', url, headers: { authorization: 'Bearer ' + token } });
      const old = await get(url);
      expect(old.statusCode, old.body).toBe(200);
      expect(old.headers['cache-control']).toBe('no-store');
      expect(old.json()).toEqual({
        version: f.draft.version,
        sections: f.draft.sections,
        citations: f.draft.citations,
      });
      expect((await get(f.url)).json().currentVersion.version.id).toBe(second.json().version.id);
      expect((await get(url, 'session-other')).statusCode).toBe(404);
      expect((await get(url, 'unknown')).statusCode).toBe(401);
      expect((await get(url.replace(f.draft.draft.id, first))).statusCode).toBe(404);
      expect((await get(url.replace(f.draft.draft.matterId, first))).statusCode).toBe(404);
      expect((await get(`${f.url}/versions/${f.draft.draft.id}`)).statusCode).toBe(404);
      expect((await get(`${f.url}/versions/invalida`)).statusCode).toBe(400);
      const restore = (expectedCurrentVersionId: string) =>
        f.app.inject({
          method: 'POST',
          url: `${f.url}/versions`,
          headers: f.headers,
          payload: { title: f.draft.draft.title, sections: old.json().sections, expectedCurrentVersionId },
        });
      expect((await restore(first)).statusCode).toBe(409);
      const restored = await restore(second.json().version.id);
      expect(restored.statusCode, restored.body).toBe(200);
      expect(restored.json().version.versionNumber).toBe(3);
      expect(restored.json().sections[0].content).toBe(f.draft.sections[0].content);
      expect((await get(`${f.url}/versions/${second.json().version.id}`)).json().sections[0].content).toBe(
        'Nova versão',
      );
    } finally {
      await f.app.close();
      f.client.close();
    }
  });
  it('recuperação exige sessão, isola tenant e conserva a versão revisada', async () => {
    const f = await fixture();
    try {
      await f.app.inject({ method: 'POST', url: `${f.url}/review`, headers: f.headers, payload: {} });
      const approval = (
        await f.app.inject({ method: 'POST', url: `${f.url}/approval`, headers: f.headers, payload: {} })
      ).json();
      const url = `${f.url}/approval/${approval.request.id}/reissue`;
      const payload = { versionId: f.draft.version.id };
      expect((await f.app.inject({ method: 'POST', url, headers: f.headers, payload })).statusCode).toBe(403);
      for (const token of ['oauth', 'session-read'])
        expect(
          (await f.app.inject({ method: 'POST', url, headers: { authorization: 'Bearer ' + token }, payload }))
            .statusCode,
        ).toBe(403);
      expect(
        (await f.app.inject({ method: 'POST', url, headers: { authorization: 'Bearer session-other' }, payload }))
          .statusCode,
      ).toBe(404);
      const recovered = await f.app.inject({
        method: 'POST',
        url,
        headers: { authorization: 'Bearer session' },
        payload,
      });
      expect(recovered.statusCode, recovered.body).toBe(200);
      expect(recovered.json().request.id).toBe(approval.request.id);
      expect(
        (
          await f.app.inject({
            method: 'POST',
            url: '/api/v2/draft-approvals/resolve',
            headers: f.headers,
            payload: { token: approval.token, decision: 'APPROVED' },
          })
        ).statusCode,
      ).toBe(400);
    } finally {
      await f.app.close();
      f.client.close();
    }
  });
  it('exige escrita e revisão completa para aprovar; histórico é isolado', async () => {
    const f = await fixture();
    try {
      expect(
        (
          await f.app.inject({
            method: 'POST',
            url: `${f.url}/review`,
            headers: { authorization: 'Bearer read' },
            payload: {},
          })
        ).statusCode,
      ).toBe(403);
      expect(
        (await f.app.inject({ method: 'POST', url: `${f.url}/approval`, headers: f.headers, payload: {} })).statusCode,
      ).toBe(409);
      const result = (
        await f.app.inject({ method: 'POST', url: `${f.url}/review`, headers: f.headers, payload: { type: 'all' } })
      ).json();
      expect(result.run).toMatchObject({ state: 'COMPLETE', draftVersionId: f.draft.version.id });
      expect(
        (await f.app.inject({ method: 'GET', url: `${f.url}/review-runs`, headers: f.headers })).json().items,
      ).toHaveLength(1);
      expect(
        (await f.app.inject({ method: 'GET', url: `${f.url}/review-runs`, headers: { authorization: 'Bearer other' } }))
          .statusCode,
      ).toBe(404);
      expect(
        (await f.app.inject({ method: 'POST', url: `${f.url}/review`, headers: f.headers, payload: { type: 'bogus' } }))
          .statusCode,
      ).toBe(400);
      expect(
        (await f.app.inject({ method: 'POST', url: `${f.url}/approval`, headers: f.headers, payload: {} })).statusCode,
      ).toBe(200);
    } finally {
      await f.app.close();
      f.client.close();
    }
  });
  it('nova versão fica sem resultados antigos e exige sua própria conferência', async () => {
    const f = await fixture();
    try {
      await f.app.inject({ method: 'POST', url: `${f.url}/review`, headers: f.headers, payload: {} });
      const v2 = (
        await f.app.inject({
          method: 'POST',
          url: `${f.url}/versions`,
          headers: f.headers,
          payload: { title: 'Minuta de teste', sections: [{ ordinal: 0, title: 'Fatos', content: 'Nova versão' }] },
        })
      ).json();
      const details = (await f.app.inject({ method: 'GET', url: f.url, headers: f.headers })).json();
      expect(details.reviewFindings).toEqual([]);
      expect(details.currentReviewRun).toBeUndefined();
      expect(
        (
          await f.app.inject({
            method: 'POST',
            url: `${f.url}/approval`,
            headers: f.headers,
            payload: { versionId: v2.version.id },
          })
        ).statusCode,
      ).toBe(409);
    } finally {
      await f.app.close();
      f.client.close();
    }
  });
});
