import { describe, expect, it, vi } from 'vitest';
import { ANTHROPIC_API_VERSION, AnthropicMessagesAgentProvider } from '@forgelex/agent-provider-anthropic';
import {
  ANTHROPIC_OAUTH_TOKEN_URL,
  GCP_METADATA_IDENTITY_BASE,
  AnthropicWifAuthError,
  createAnthropicAuthProvider,
  resolveAnthropicWifConfig,
} from './anthropic-auth.js';
import {
  PROVIDER_KEY_CHECK_ANTHROPIC_VERSION,
  PROVIDER_KEY_CHECK_URL,
  ProviderKeyMonitor,
} from '../provider-key-monitor.js';

const validEnv = {
  ANTHROPIC_WIF_FEDERATION_RULE_ID: 'fdrl_01SB6vrrT7H5JHTXqsN7Xzce',
  ANTHROPIC_WIF_ORGANIZATION_ID: '3a80d59c-1d5c-4dca-aadb-fa20dcccabb8',
  ANTHROPIC_WIF_SERVICE_ACCOUNT_ID: 'svac_013GQ9VZeV2ngbL4qv78Tdih',
  ANTHROPIC_WIF_WORKSPACE_ID: 'wrkspc_017qAVnLnRN8sBJBaW6SZtqL',
};

describe('Anthropic Workload Identity Federation', () => {
  it('resolves valid WIF config, returns undefined when unset and rejects partial/invalid config', () => {
    expect(resolveAnthropicWifConfig({})).toBeUndefined();
    expect(resolveAnthropicWifConfig(validEnv)).toEqual({
      federationRuleId: validEnv.ANTHROPIC_WIF_FEDERATION_RULE_ID,
      organizationId: validEnv.ANTHROPIC_WIF_ORGANIZATION_ID,
      serviceAccountId: validEnv.ANTHROPIC_WIF_SERVICE_ACCOUNT_ID,
      workspaceId: validEnv.ANTHROPIC_WIF_WORKSPACE_ID,
      audience: 'https://api.anthropic.com',
    });
    expect(() =>
      resolveAnthropicWifConfig({ ANTHROPIC_WIF_FEDERATION_RULE_ID: validEnv.ANTHROPIC_WIF_FEDERATION_RULE_ID }),
    ).toThrow('COMMERCIAL_WIF_CONFIG_INVALID');
    expect(() => resolveAnthropicWifConfig({ ...validEnv, ANTHROPIC_WIF_ORGANIZATION_ID: 'not-a-uuid' })).toThrow(
      'COMMERCIAL_WIF_CONFIG_INVALID',
    );
  });

  it('exchanges GCP OIDC JWT for short-lived Anthropic Bearer token, caches and refreshes before expiry', async () => {
    let clock = 1_000_000;
    let minted = 0;
    const requests: Array<{ url: string; method: string; headers: Record<string, string>; body?: any }> = [];
    const fetchImpl = vi.fn(async (url: RequestInfo | URL, init?: RequestInit) => {
      const urlStr = String(url);
      requests.push({
        url: urlStr,
        method: init?.method ?? 'GET',
        headers: Object.fromEntries(new Headers(init?.headers).entries()),
        ...(init?.body ? { body: JSON.parse(String(init.body)) } : {}),
      });
      if (urlStr.startsWith(GCP_METADATA_IDENTITY_BASE)) {
        return new Response('header.payload.signature', { status: 200 });
      }
      if (urlStr === ANTHROPIC_OAUTH_TOKEN_URL) {
        minted += 1;
        return new Response(
          JSON.stringify({ access_token: `sk-ant-oat01-token-${minted}`, token_type: 'Bearer', expires_in: 300 }),
          { status: 200, headers: { 'content-type': 'application/json' } },
        );
      }
      throw new Error(`unexpected url ${urlStr}`);
    });

    const getAuthHeaders = createAnthropicAuthProvider({
      wif: resolveAnthropicWifConfig(validEnv)!,
      fetchImpl: fetchImpl as typeof globalThis.fetch,
      now: () => clock,
    });

    const [a, b] = await Promise.all([getAuthHeaders(), getAuthHeaders()]);
    expect(a).toEqual({ authorization: 'Bearer sk-ant-oat01-token-1' });
    expect(b).toEqual({ authorization: 'Bearer sk-ant-oat01-token-1' });
    expect(minted).toBe(1);
    expect(requests[0]).toMatchObject({
      url: `${GCP_METADATA_IDENTITY_BASE}?audience=https%3A%2F%2Fapi.anthropic.com&format=full`,
      headers: { 'metadata-flavor': 'Google' },
    });
    expect(requests[1]).toMatchObject({
      url: ANTHROPIC_OAUTH_TOKEN_URL,
      method: 'POST',
      body: {
        grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
        assertion: 'header.payload.signature',
        federation_rule_id: validEnv.ANTHROPIC_WIF_FEDERATION_RULE_ID,
        organization_id: validEnv.ANTHROPIC_WIF_ORGANIZATION_ID,
        service_account_id: validEnv.ANTHROPIC_WIF_SERVICE_ACCOUNT_ID,
        workspace_id: validEnv.ANTHROPIC_WIF_WORKSPACE_ID,
      },
    });

    clock += 200_000;
    expect(await getAuthHeaders()).toEqual({ authorization: 'Bearer sk-ant-oat01-token-1' });
    expect(minted).toBe(1);

    clock += 50_000;
    expect(await getAuthHeaders()).toEqual({ authorization: 'Bearer sk-ant-oat01-token-2' });
    expect(minted).toBe(2);
  });

  it('uses Bearer auth with anthropic-version 2026-10-21 in Messages API and ProviderKeyMonitor, redacting token on failure', async () => {
    expect(ANTHROPIC_API_VERSION).toBe('2026-10-21');
    expect(PROVIDER_KEY_CHECK_ANTHROPIC_VERSION).toBe('2026-10-21');

    const token = 'sk-ant-oat01-segredo-curto';
    const seenHeaders: Record<string, string>[] = [];
    const provider = new AnthropicMessagesAgentProvider({
      getAuthHeaders: async () => ({ authorization: `Bearer ${token}` }),
      fetch: vi.fn(async (_url: RequestInfo | URL, init?: RequestInit) => {
        seenHeaders.push(Object.fromEntries(new Headers(init?.headers).entries()));
        return new Response(`auth error for ${token}`, { status: 401 });
      }) as typeof globalThis.fetch,
    });

    const events = [];
    for await (const e of provider.run({
      sessionId: '11111111-1111-4111-8111-111111111111',
      tenantId: 't',
      userId: 'u',
      prompt: 'oi',
      tools: [],
      abortSignal: new AbortController().signal,
    })) {
      events.push(e);
    }
    expect(seenHeaders[0]).toMatchObject({
      authorization: `Bearer ${token}`,
      'anthropic-version': '2026-10-21',
    });
    expect(seenHeaders[0]?.['x-api-key']).toBeUndefined();
    const err = events.find((e) => e.type === 'error');
    expect(err?.type).toBe('error');
    if (err?.type === 'error') {
      expect(err.message).not.toContain(token);
      expect(err.message).toContain('[REDACTED]');
    }

    const monitorUrls: Array<{ url: string; auth: string | null }> = [];
    const monitorOk = new ProviderKeyMonitor({
      getAuthHeaders: async () => ({ authorization: `Bearer ${token}` }),
      fetchImpl: (async (url: RequestInfo | URL, init?: RequestInit) => {
        monitorUrls.push({ url: String(url), auth: new Headers(init?.headers).get('authorization') });
        return new Response('{}', { status: 200 });
      }) as typeof fetch,
    });
    expect(await monitorOk.check()).toBe('valid');
    expect(monitorUrls).toEqual([{ url: PROVIDER_KEY_CHECK_URL, auth: `Bearer ${token}` }]);

    const monitorBadWif = new ProviderKeyMonitor({
      getAuthHeaders: async () => {
        throw new AnthropicWifAuthError('COMMERCIAL_WIF_EXCHANGE_FAILED', 401);
      },
      fetchImpl: vi.fn() as unknown as typeof fetch,
    });
    expect(await monitorBadWif.check()).toBe('invalid');
  });
});
