import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('../auth/AuthContext', () => ({ useAuth: () => ({ status: 'authenticated', account: null }) }));
vi.mock('../context/AppContext', () => ({
  useApp: () => ({
    tribunals: { state: 'ready', data: [{ code: 'STJ', searchable: true, name: 'STJ' }] },
    recentSearches: { state: 'empty', data: [] },
    searchIntent: null,
    searchCostCents: 20,
    searchBusy: false,
    searchFailure: null,
    searchExecution: {
      intent: { query: 'teste', court: 'STJ' },
      resultCount: 1,
      chargedCents: 20,
      results: [
        {
          id: 'synthetic',
          court: 'STJ',
          processNumber: 'REsp 123',
          ementa: 'Decisão sintética',
          sourceAuthority: { id: 'synthetic' },
          sourceUrl: 'https://stj.jus.br',
          verificationStatus: 'UNVERIFIED',
        },
      ],
    },
  }),
}));

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

await Promise.all([
  import('./ResearchDeskScreen'),
  import('./ConnectionsScreen'),
  import('../components/ice/IceSidebar'),
]);

describe('navegação lateral enxuta (V7)', () => {
  it('nunca exibe Rascunhos, Revisão nem Casos avulsos na lateral', async () => {
    for (const [cases, agentic] of [
      ['true', 'true'],
      ['true', 'false'],
      ['false', 'true'],
    ] as const) {
      vi.stubEnv('VITE_FORGELEX_CASE_WORKSPACE_ENABLED', cases);
      vi.stubEnv('VITE_FORGELEX_AGENTIC_WORKSPACE_ENABLED', agentic);
      vi.resetModules();
      const { IceSidebar } = await import('../components/ice/IceSidebar');
      const sidebar = renderToStaticMarkup(
        React.createElement(IceSidebar, {
          activeTab: 'connections',
          mobileOpen: true,
          onCloseMobile: () => {},
          onSelect: () => {},
        }),
      );
      for (const label of ['>Rascunhos<', '>Revisão<', '>Casos<']) expect(sidebar.includes(label)).toBe(false);
    }
  });
});

describe('atalhos nas telas preservadas', () => {
  it.each([false, true])('respeita flag casesEnabled=%s em pesquisa e conexão', async (enabled) => {
    vi.stubEnv('VITE_FORGELEX_CASE_WORKSPACE_ENABLED', String(enabled));
    vi.resetModules();
    const { ResearchDeskScreen } = await import('./ResearchDeskScreen');
    const { ConnectionsScreen } = await import('./ConnectionsScreen');
    const research = renderToStaticMarkup(React.createElement(ResearchDeskScreen));
    expect(research.includes('Salvar no caso')).toBe(enabled);
    expect(research).toContain('Decisão sintética');
    expect(research).toContain('Copiar');
    const connection = renderToStaticMarkup(React.createElement(ConnectionsScreen));
    expect(connection).toContain('Aplicativos autorizados');
  });
});
