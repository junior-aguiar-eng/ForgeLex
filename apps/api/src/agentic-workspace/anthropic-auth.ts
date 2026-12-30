export const GCP_METADATA_IDENTITY_BASE =
  'http://metadata.google.internal/computeMetadata/v1/instance/service-accounts/default/identity';
export const ANTHROPIC_OAUTH_TOKEN_URL = 'https://api.anthropic.com/v1/oauth/token';
export const ANTHROPIC_WIF_DEFAULT_AUDIENCE = 'https://api.anthropic.com';
const WIF_GRANT_TYPE = 'urn:ietf:params:oauth:grant-type:jwt-bearer';
const REFRESH_MARGIN_MS = 60_000;

export interface AnthropicWifConfig {
  federationRuleId: string;
  organizationId: string;
  serviceAccountId: string;
  workspaceId: string;
  audience?: string;
}

export type AnthropicAuthHeaderProvider = () => Promise<Record<string, string>>;

export class AnthropicWifAuthError extends Error {
  public readonly status?: number;
  public constructor(message: string, status?: number) {
    super(message);
    this.name = 'AnthropicWifAuthError';
    this.status = status;
  }
}

const RULE_ID_RE = /^fdrl_[A-Za-z0-9_-]{8,120}$/;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SERVICE_ACCOUNT_ID_RE = /^svac_[A-Za-z0-9_-]{8,120}$/;
const WORKSPACE_ID_RE = /^wrkspc_[A-Za-z0-9_-]{8,120}$/;

export function resolveAnthropicWifConfig(
  environment: Record<string, string | undefined>,
): AnthropicWifConfig | undefined {
  const federationRuleId = environment.ANTHROPIC_WIF_FEDERATION_RULE_ID?.trim() ?? '';
  const organizationId = environment.ANTHROPIC_WIF_ORGANIZATION_ID?.trim() ?? '';
  const serviceAccountId = environment.ANTHROPIC_WIF_SERVICE_ACCOUNT_ID?.trim() ?? '';
  const workspaceId = environment.ANTHROPIC_WIF_WORKSPACE_ID?.trim() ?? '';
  const audience = environment.ANTHROPIC_WIF_AUDIENCE?.trim() || ANTHROPIC_WIF_DEFAULT_AUDIENCE;

  const anySet = Boolean(federationRuleId || organizationId || serviceAccountId || workspaceId);
  if (!anySet) return undefined;

  if (
    !RULE_ID_RE.test(federationRuleId) ||
    !UUID_RE.test(organizationId) ||
    !SERVICE_ACCOUNT_ID_RE.test(serviceAccountId) ||
    !WORKSPACE_ID_RE.test(workspaceId) ||
    !/^https:\/\/[^\s]+$/.test(audience)
  ) {
    throw new Error('COMMERCIAL_WIF_CONFIG_INVALID');
  }

  return { federationRuleId, organizationId, serviceAccountId, workspaceId, audience };
}

export function createAnthropicAuthProvider(options: {
  apiKey?: string;
  wif?: AnthropicWifConfig;
  fetchImpl?: typeof globalThis.fetch;
  now?: () => number;
}): AnthropicAuthHeaderProvider {
  if (options.wif) {
    const wif = options.wif;
    const audience = wif.audience ?? ANTHROPIC_WIF_DEFAULT_AUDIENCE;
    const fetchImpl = options.fetchImpl ?? globalThis.fetch;
    const now = options.now ?? Date.now;

    let cached: { token: string; expiresAt: number } | undefined;
    let inFlight: Promise<string> | undefined;

    const exchange = async (): Promise<string> => {
      const metadataUrl = `${GCP_METADATA_IDENTITY_BASE}?audience=${encodeURIComponent(audience)}&format=full`;
      let metadataResponse: Response;
      try {
        metadataResponse = await fetchImpl(metadataUrl, {
          method: 'GET',
          headers: { 'Metadata-Flavor': 'Google' },
          redirect: 'error',
          signal: AbortSignal.timeout(5_000),
        });
      } catch {
        throw new AnthropicWifAuthError('COMMERCIAL_WIF_METADATA_UNAVAILABLE');
      }
      if (!metadataResponse.ok) {
        await metadataResponse.body?.cancel().catch(() => undefined);
        throw new AnthropicWifAuthError('COMMERCIAL_WIF_METADATA_FAILED', metadataResponse.status);
      }
      const assertion = (await metadataResponse.text()).trim();
      if (!assertion || assertion.split('.').length !== 3) {
        throw new AnthropicWifAuthError('COMMERCIAL_WIF_METADATA_INVALID');
      }

      let tokenResponse: Response;
      try {
        tokenResponse = await fetchImpl(ANTHROPIC_OAUTH_TOKEN_URL, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            grant_type: WIF_GRANT_TYPE,
            assertion,
            federation_rule_id: wif.federationRuleId,
            organization_id: wif.organizationId,
            service_account_id: wif.serviceAccountId,
            workspace_id: wif.workspaceId,
          }),
          redirect: 'error',
          signal: AbortSignal.timeout(10_000),
        });
      } catch {
        throw new AnthropicWifAuthError('COMMERCIAL_WIF_EXCHANGE_UNAVAILABLE');
      }
      if (!tokenResponse.ok) {
        await tokenResponse.body?.cancel().catch(() => undefined);
        throw new AnthropicWifAuthError('COMMERCIAL_WIF_EXCHANGE_FAILED', tokenResponse.status);
      }
      const payload = (await tokenResponse.json().catch(() => null)) as {
        access_token?: unknown;
        expires_in?: unknown;
      } | null;
      const accessToken = typeof payload?.access_token === 'string' ? payload.access_token.trim() : '';
      if (!accessToken) {
        throw new AnthropicWifAuthError('COMMERCIAL_WIF_TOKEN_INVALID');
      }
      const expiresInSec =
        typeof payload?.expires_in === 'number' && Number.isFinite(payload.expires_in) && payload.expires_in > 0
          ? payload.expires_in
          : 300;
      const ttlMs = Math.max(expiresInSec * 1000 - REFRESH_MARGIN_MS, 10_000);
      cached = { token: accessToken, expiresAt: now() + ttlMs };
      return accessToken;
    };

    return async () => {
      if (cached && now() < cached.expiresAt) {
        return { authorization: `Bearer ${cached.token}` };
      }
      if (!inFlight) {
        inFlight = exchange().finally(() => {
          inFlight = undefined;
        });
      }
      const token = await inFlight;
      return { authorization: `Bearer ${token}` };
    };
  }

  const key = options.apiKey?.trim();
  if (!key) throw new Error('COMMERCIAL_KEY_REQUIRED');
  return async () => ({ 'x-api-key': key });
}
