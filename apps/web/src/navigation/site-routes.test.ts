import { describe, expect, it } from 'vitest';
import { resolveSiteRoute, safeWorkspaceDestination } from './site-routes';

describe('rotas públicas e protegidas', () => {
  it.each(['/app/rascunhos', '/app/revisao', '/rascunhos', '/revisao'])(
    'oculta %s e seu next inclusive com barra final quando casos estão desligados',
    (path) => {
      for (const suffix of ['', '/']) {
        expect(resolveSiteRoute(path + suffix, false)).toEqual({ kind: 'workspace', tab: 'connections' });
        expect(safeWorkspaceDestination(path + suffix + '?matterId=private#document', false)).toBe('/app/conectar');
        expect(safeWorkspaceDestination(path + suffix + '?matterId=private#document', true, true)).toBe(
          path + suffix + '?matterId=private#document',
        );
      }
    },
  );

  it.each(['/app/casos', '/casos'])(
    'redireciona %s para a Mesa ou Conectar IA (V7: sem tela avulsa de casos)',
    (path) => {
      for (const suffix of ['', '/']) {
        expect(resolveSiteRoute(path + suffix, false)).toEqual({ kind: 'workspace', tab: 'connections' });
        expect(resolveSiteRoute(path + suffix, true, true)).toEqual({ kind: 'workspace', tab: 'work' });
        expect(safeWorkspaceDestination(path + suffix + '?matterId=private#document', false)).toBe('/app/conectar');
        expect(safeWorkspaceDestination(path + suffix + '?matterId=private#document', true, true)).toBe(
          '/app/trabalho',
        );
      }
    },
  );

  it('preserva parâmetros e hash de conta no next', () => {
    expect(safeWorkspaceDestination('/app/conta?billing_purchase=p1&status=approved#receipt', false)).toBe(
      '/app/conta?billing_purchase=p1&status=approved#receipt',
    );
  });

  it.each([
    ['/', { kind: 'public', page: 'home' }],
    ['/produto', { kind: 'public', page: 'product' }],
    ['/guia', { kind: 'public', page: 'guide' }],
    ['/consulta-processual', { kind: 'public', page: 'datajud' }],
    ['/app/consulta-processual', { kind: 'workspace', tab: 'datajud' }],
    ['/desenvolvedores/api', { kind: 'public', page: 'api_docs' }],
    ['/entrar', { kind: 'auth', view: 'sign_in' }],
    ['/cadastro', { kind: 'auth', view: 'sign_up' }],
    ['/app/pesquisa', { kind: 'workspace', tab: 'research' }],
    ['/pesquisa', { kind: 'workspace', tab: 'research' }],
    ['/rota-inexistente', { kind: 'public', page: 'not_found' }],
  ] as const)('resolve %s', (path, expected) => {
    expect(resolveSiteRoute(path)).toEqual(expected);
  });

  it('aceita apenas destinos internos conhecidos após o login', () => {
    expect(safeWorkspaceDestination('/app/trabalho?matterId=1', true, true)).toBe('/app/trabalho?matterId=1');
    expect(safeWorkspaceDestination('/pesquisa')).toBe('/pesquisa');
    expect(safeWorkspaceDestination('/app/consulta-processual')).toBe('/app/consulta-processual');
    expect(safeWorkspaceDestination('https://example.com')).toBe('/app');
    expect(safeWorkspaceDestination('//example.com')).toBe('/app');
    expect(safeWorkspaceDestination('/app/desconhecido')).toBe('/app');
  });
});

describe('site no modelo novo (27/11): só Início, Como funciona, Preços e entrada', () => {
  it.each(['/produto', '/integracoes', '/guia', '/desenvolvedores/api', '/consulta-processual'])(
    '%s leva ao Início, sem 404; sem o modelo, continua como está',
    (path) => {
      expect(resolveSiteRoute(path, true, true, true)).toEqual({ kind: 'public', page: 'home' });
      expect(resolveSiteRoute(path, true, true, false)).not.toEqual({ kind: 'public', page: 'home' });
    },
  );
  it('Como funciona e Preços continuam', () => {
    expect(resolveSiteRoute('/como-funciona', true, true, true)).toEqual({ kind: 'public', page: 'how' });
    expect(resolveSiteRoute('/creditos', true, true, true)).toEqual({ kind: 'public', page: 'credits' });
  });
});
