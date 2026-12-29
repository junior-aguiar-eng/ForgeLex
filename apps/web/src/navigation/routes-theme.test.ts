import { afterEach, describe, expect, it, vi } from 'vitest';
import { canonicalPathname, navigateToTab, routeForTab, tabForPath } from './routes';
import { resolveSiteRoute, safeWorkspaceDestination } from './site-routes';

describe('rotas canônicas no tema único (V7)', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('usa "Andamento processual" e "Jurisprudência" como títulos canônicos', () => {
    expect(routeForTab('datajud')).toEqual({
      tab: 'datajud',
      path: '/app/andamento-processual',
      title: 'Andamento processual',
    });
    expect(routeForTab('research')).toEqual({
      tab: 'research',
      path: '/app/pesquisa',
      title: 'Jurisprudência',
    });
  });

  it('o caminho novo e o antigo de andamento abrem a mesma tela', () => {
    expect(tabForPath('/app/andamento-processual')).toBe('datajud');
    expect(tabForPath('/app/consulta-processual')).toBe('datajud');
    expect(resolveSiteRoute('/app/andamento-processual')).toEqual({ kind: 'workspace', tab: 'datajud' });
    expect(resolveSiteRoute('/app/andamento-processual/')).toEqual({ kind: 'workspace', tab: 'datajud' });
    expect(safeWorkspaceDestination('/app/andamento-processual?x=1#a')).toBe('/app/andamento-processual?x=1#a');
  });

  it('canonicalPathname reescreve o caminho legado de andamento para o canônico', () => {
    expect(canonicalPathname('/app/consulta-processual')).toBe('/app/andamento-processual');
    expect(canonicalPathname('/app/consulta-processual/')).toBe('/app/andamento-processual');
    expect(canonicalPathname('/app/andamento-processual')).toBe('/app/andamento-processual');
    expect(canonicalPathname('/app/pesquisa')).toBe('/app/pesquisa');
    expect(canonicalPathname('/rota-inexistente')).toBe('/rota-inexistente');
  });

  it('navegar para andamento e jurisprudência usa caminho e título canônicos', () => {
    const pushState = vi.fn();
    vi.stubGlobal('window', {
      location: { pathname: '/app', search: '', hash: '' },
      history: { pushState, replaceState: vi.fn() },
    });
    vi.stubGlobal('document', { title: '' });
    navigateToTab('datajud', 'push', true, true);
    expect(pushState).toHaveBeenCalledWith({}, 'ForgeLex · Andamento processual', '/app/andamento-processual');
    navigateToTab('research', 'push', true, true);
    expect(pushState).toHaveBeenCalledWith({}, 'ForgeLex · Jurisprudência', '/app/pesquisa');
  });
});
