export type AppTab =
  | 'work'
  | 'landing'
  | 'research'
  | 'datajud'
  | 'matter'
  | 'draft_studio'
  | 'dashboard'
  | 'connections'
  | 'credits'
  | 'account_activity'
  | 'account_security'
  | 'account_closure_status'
  | 'api_keys'
  | 'for_lawyers_guide'
  | 'api_docs';

import { AGENTIC_WORKSPACE_ENABLED, CASE_WORKSPACE_ENABLED, isDeskEnabled } from '../config/site-capabilities';
import type { DeskSelection } from '../agentic-workspace/desk-selection';
import { deskLocation } from './desk-location';
import type { Theme } from '../theme/active-theme';

export function resolveVisibleTab(
  tab: AppTab,
  casesEnabled: boolean,
  workEnabled = AGENTIC_WORKSPACE_ENABLED,
): AppTab {
  const desk = isDeskEnabled(casesEnabled, workEnabled);
  if (tab === 'work') return desk ? 'work' : 'landing';
  if (tab === 'draft_studio' || tab === 'dashboard') return desk ? tab : 'connections';
  if (tab === 'matter') return desk ? 'work' : 'connections';
  return tab;
}

export type AppRoute = {
  tab: AppTab;
  path: string;
  title: string;
};

const routes: readonly AppRoute[] = [
  { tab: 'work', path: '/app/trabalho', title: 'Trabalho' },
  { tab: 'landing', path: '/app', title: 'Visão geral' },
  { tab: 'research', path: '/app/pesquisa', title: 'Jurisprudência' },
  { tab: 'datajud', path: '/app/andamento-processual', title: 'Andamento processual' },
  { tab: 'matter', path: '/app/casos', title: 'Casos' },
  { tab: 'draft_studio', path: '/app/rascunhos', title: 'Rascunhos' },
  { tab: 'dashboard', path: '/app/revisao', title: 'Revisão' },
  { tab: 'connections', path: '/app/conectar', title: 'Conectar IA' },
  { tab: 'credits', path: '/app/conta', title: 'Conta' },
  { tab: 'account_activity', path: '/app/conta/atividade', title: 'Atividade da conta' },
  { tab: 'account_security', path: '/app/conta/seguranca', title: 'Segurança da conta' },
  { tab: 'account_closure_status', path: '/conta/encerramento', title: 'Acompanhamento do encerramento' },
  { tab: 'api_keys', path: '/app/conta/chaves', title: 'Chaves de API' },
  { tab: 'for_lawyers_guide', path: '/app/guia/mcp', title: 'Guia de conexão' },
  { tab: 'api_docs', path: '/app/desenvolvedores/api', title: 'API para desenvolvedores' },
];

const routeByTab = new Map(routes.map((route) => [route.tab, route]));
const tabByPath = new Map<string, AppTab>([
  ...routes.map((route) => [route.path, route.tab] as const),
  ['/app/consulta-processual', 'datajud'],
  ['/pesquisa', 'research'],
  ['/casos', 'matter'],
  ['/rascunhos', 'draft_studio'],
  ['/revisao', 'dashboard'],
  ['/conectar', 'connections'],
  ['/conta', 'credits'],
  ['/conta/atividade', 'account_activity'],
  ['/conta/seguranca', 'account_security'],
  ['/conta/chaves', 'api_keys'],
  ['/guia/mcp', 'for_lawyers_guide'],
]);

function normalizePath(pathname: string): string {
  const path = pathname.replace(/\/+$/, '');
  return path || '/';
}

export function routeForTab(tab: AppTab, _theme?: Theme): AppRoute {
  const route = routeByTab.get(tab);
  if (!route) throw new Error(`Rota não registrada para a aba ${tab}`);
  return route;
}

/** O caminho que a página deve mostrar: rotas legadas de andamento apontam para o caminho canônico. */
export function canonicalPathname(pathname: string, _theme?: Theme): string {
  const normalized = normalizePath(pathname);
  if (normalized === '/app/consulta-processual') return '/app/andamento-processual';
  return pathname;
}

/**
 * Telas que, com a Mesa ligada, deixaram de existir, e para onde cada uma leva (regra do mínimo, AGENTS.md, 26/11/2026).
 * Em 27/11 saíram também Chaves de API (vai à Conta) e o guia e a API (vão a Conectar IA).
 */
const deskRemovedTabs: ReadonlyMap<AppTab, AppTab> = new Map<AppTab, AppTab>([
  ['matter', 'work'],
  ['landing', 'work'],
  ['research', 'work'],
  ['datajud', 'work'],
  ['draft_studio', 'work'],
  ['dashboard', 'work'],
  ['api_keys', 'credits'],
  ['for_lawyers_guide', 'connections'],
  ['api_docs', 'connections'],
]);

/**
 * Para onde a navegação vai de fato. Com a Mesa ligada, tudo vive na Mesa: Casos, Visão geral, Jurisprudência,
 * Andamento, Rascunhos e Revisão (inclusive links antigos) abrem a Mesa. Sem a Mesa não há para onde mandar.
 */
export function iceCaseDestination(tab: AppTab, _hasCase: boolean, deskEnabled: boolean, _theme?: Theme): AppTab {
  return deskEnabled ? (deskRemovedTabs.get(tab) ?? tab) : tab;
}

export function isKnownPath(pathname: string): boolean {
  return tabByPath.has(normalizePath(pathname));
}

export function tabForPath(pathname: string): AppTab {
  return tabByPath.get(normalizePath(pathname)) ?? 'landing';
}

export function updateDocumentTitle(tab: AppTab): void {
  if (typeof document !== 'undefined') document.title = `ForgeLex · ${routeForTab(tab).title}`;
}

export interface CaseRouteContext extends DeskSelection {
  analysisId?: string;
}

export function navigateToTab(
  tab: AppTab,
  mode: 'push' | 'replace' = 'push',
  contextOrEnabled?: CaseRouteContext | boolean,
  enabled = CASE_WORKSPACE_ENABLED,
  workEnabled = AGENTIC_WORKSPACE_ENABLED,
): void {
  if (typeof window === 'undefined') return;
  const context = typeof contextOrEnabled === 'boolean' ? undefined : contextOrEnabled;
  const casesEnabled = typeof contextOrEnabled === 'boolean' ? contextOrEnabled : enabled;
  const visibleTab = resolveVisibleTab(tab, casesEnabled, workEnabled);
  const redirected = visibleTab !== tab;
  if (redirected) mode = 'replace';
  const route = routeForTab(visibleTab);
  const params = new URLSearchParams();
  if (!redirected && context?.matterId) params.set('matterId', context.matterId);
  if (!redirected) {
    for (const key of ['draftId', 'analysisId', 'versionId'] as const) {
      if (context?.[key]) params.set(key, context[key]!);
    }
  }
  const serializedParams = params.toString(); // `params.size` não existe em Safari/iOS < 17 nem Chrome < 113
  const preserveReturnParameters = redirected
    ? ''
    : context
      ? serializedParams
        ? `?${serializedParams}`
        : ''
      : mode === 'replace'
        ? `${window.location.search}${window.location.hash}`
        : '';
  const destination =
    visibleTab === 'work' && context ? deskLocation(context) : `${route.path}${preserveReturnParameters}`;
  const current = `${window.location.pathname}${window.location.search}${window.location.hash}`;

  updateDocumentTitle(visibleTab);
  if (current === destination) return;
  window.history[mode === 'replace' ? 'replaceState' : 'pushState']({}, document.title, destination);
}
