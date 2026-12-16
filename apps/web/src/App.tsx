import React, { Suspense, lazy } from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { Header } from './components/Header';
import { Sidebar } from './components/Sidebar';
import { IceHeader } from './components/ice/IceHeader';
import { IceFrame } from './components/ice/IceFrame';
import { IceSidebar } from './components/ice/IceSidebar';
import { DeskHistorySlotProvider } from './components/ice/desk-history-slot';
import { AccountAside } from './components/ice/AccountAside';
import { activeTheme } from './theme/active-theme';
import { ScreenLoadBoundary } from './components/ScreenLoadBoundary';
import AuthScreen from './screens/AuthScreen';
import { AuthProvider, useAuth } from './auth/AuthContext';
import { Scale } from 'lucide-react';
import { parseBillingReturn } from './billing-return';
import { PublicSite } from './public/PublicSite';
import { DataJudPage } from './public/pages/DataJudPage';
import { resolveSiteRoute, safeWorkspaceDestination, type SiteRoute } from './navigation/site-routes';

import { resolveVisibleTab, type AppTab } from './navigation/routes';
import { CASE_WORKSPACE_ENABLED, LEGAL_DESK_ENABLED } from './config/site-capabilities';

const LandingScreen = lazy(() => import('./screens/LandingScreen').then(({ LandingScreen: screen }) => ({ default: screen })));
const OverviewScreen = lazy(() => import('./screens/OverviewScreen').then(({ OverviewScreen: screen }) => ({ default: screen })));
const LegalDesk = lazy(() => import('./mesa/LegalDesk'));
const WritingDeskScreen = lazy(() => import('./screens/WritingDeskScreen').then(({ WritingDeskScreen: screen }) => ({ default: screen })));
const ResearchDeskScreen = lazy(() => import('./screens/ResearchDeskScreen').then(({ ResearchDeskScreen: screen }) => ({ default: screen })));
const MatterWorkspaceScreen = lazy(() => import('./screens/MatterWorkspaceScreen').then(({ MatterWorkspaceScreen: screen }) => ({ default: screen })));
const ConnectionsScreen = lazy(() => import('./screens/ConnectionsScreen').then(({ ConnectionsScreen: screen }) => ({ default: screen })));
const CreditsScreen = lazy(() => import('./screens/CreditsScreen').then(({ CreditsScreen: screen }) => ({ default: screen })));
const AccountActivityScreen = lazy(() => import('./screens/AccountActivityScreen').then(({ AccountActivityScreen: screen }) => ({ default: screen })));
const AccountSecurityScreen = lazy(() => import('./screens/AccountSecurityScreen').then(({ AccountSecurityScreen: screen }) => ({ default: screen })));
const AccountClosureStatusScreen = lazy(() => import('./screens/AccountClosureStatusScreen').then(({ AccountClosureStatusScreen: screen }) => ({ default: screen })));
const ApiKeysScreen = lazy(() => import('./screens/ApiKeysScreen').then(({ ApiKeysScreen: screen }) => ({ default: screen })));
const ForLawyersGuideScreen = lazy(() => import('./screens/ForLawyersGuideScreen').then(({ ForLawyersGuideScreen: screen }) => ({ default: screen })));
const ApiDocsScreen = lazy(() => import('./screens/ApiDocsScreen').then(({ ApiDocsScreen: screen }) => ({ default: screen })));
const OAuthConsentScreen = lazy(() => import('./screens/OAuthConsentScreen').then(({ OAuthConsentScreen: screen }) => ({ default: screen })));

const AppContent: React.FC = () => {
  const { activeTab, routeLocation, setActiveTab } = useApp();
  const resolvedTab = resolveVisibleTab(activeTab, CASE_WORKSPACE_ENABLED);
  // Rascunhos e Revisão são a Mesa: os links antigos continuam abrindo-a.
  const visibleTab = resolvedTab === 'draft_studio' || resolvedTab === 'dashboard' ? 'work' : resolvedTab;
  const { status, account, passwordRecovery, passwordRecoveryError } = useAuth();
  const [sidebarOpen, setSidebarOpen] = React.useState(false);
  // A casca nova (V2) existe só no tema gelo; o clássico mantém o cabeçalho e a lateral de sempre.
  const ice = React.useMemo(() => activeTheme() === 'gelo', []);
  // No gelo a Mesa fica montada desde a entrada: o histórico que ela desenha na lateral aparece em qualquer tela.
  const [workVisited, setWorkVisited] = React.useState(visibleTab === 'work' || ice);
  const selectTab = (tab: AppTab, mode?: 'push' | 'replace') => setActiveTab(tab, mode);
  React.useEffect(() => { if (visibleTab === 'work') setWorkVisited(true); }, [visibleTab]);
  const billingReturn = React.useMemo(() => parseBillingReturn(window.location.search), []);

  React.useEffect(() => {
    if (billingReturn) setActiveTab('credits', 'replace');
  }, [billingReturn, setActiveTab]);

  if (passwordRecoveryError) {
    return <AuthScreen initialView="recovery_error" status="signed_out" />;
  }
  if (passwordRecovery) {
    return <AuthScreen initialView="reset_password" status="signed_out" />;
  }
  if (status !== 'authenticated' && status !== 'legacy') {
    return <AuthScreen initialView="sign_in" status={status} />;
  }

  const legalDesk = ice && LEGAL_DESK_ENABLED && status === 'authenticated';
  if (legalDesk && visibleTab === 'work') {
    return <ScreenLoadBoundary><Suspense fallback={<div className="page-container py-16">Carregando Mesa…</div>}>
      <LegalDesk key={JSON.stringify([account?.workspace.id, account?.user.id])} location={routeLocation} />
    </Suspense></ScreenLoadBoundary>;
  }

  const footerElement = (visibleTab !== 'work' && <footer className="mt-12 border-t border-stone-200/80 bg-white/55">
        <div className="page-container flex flex-col gap-3 py-5 text-xs text-stone-500 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            <Scale className="h-4 w-4 text-cognac-700" aria-hidden="true" />
            <span className="font-editorial font-bold text-stone-800">ForgeLex</span>
            <span>{ice ? '· peças jurídicas com fonte' : '· pesquisa jurídica e integração'}</span>
          </div>
          <nav aria-label="Documentos legais" className="flex flex-wrap gap-x-4 gap-y-1">
            {ice && <a className="hover:text-cognac-700 hover:underline" href="/legal/termos-de-uso.html">Termos de uso</a>}
            {ice && <a className="hover:text-cognac-700 hover:underline" href="/legal/privacidade.html">Privacidade</a>}
            <a className="hover:text-cognac-700 hover:underline" href="/legal/encerramento-de-conta.html">Termos de encerramento</a>
            <a className="hover:text-cognac-700 hover:underline" href="/legal/retencao-pos-encerramento.html">Política de destinação</a>
          </nav>
          <span>© 2026 · informação institucional</span>
        </div>
      </footer>);

  const shell = (
    <div className="flex min-h-screen min-w-0 flex-col overflow-x-clip bg-canvas">
      {/* Header */}
      {ice
        ? <IceHeader menuOpen={sidebarOpen} onMenuToggle={() => setSidebarOpen((value) => !value)} />
        : <Header menuOpen={sidebarOpen} onMenuToggle={() => setSidebarOpen((value) => !value)} />}

      <div className="relative flex min-w-0 flex-1">
        {ice
          // A coluna leva o fundo da lateral até o fim da página; a lateral, fixa no alto, continua acompanhando a rolagem.
          ? <div className="contents lg:block lg:shrink-0 lg:bg-surface"><IceSidebar activeTab={visibleTab} mobileOpen={sidebarOpen} onCloseMobile={() => setSidebarOpen(false)} onSelect={selectTab} /></div>
          : <Sidebar mobileOnly={visibleTab === 'work'} activeTab={visibleTab} mobileOpen={sidebarOpen} onCloseMobile={() => setSidebarOpen(false)} onSelect={selectTab} />}
        <main className="min-w-0 flex-1">
          {ice && visibleTab !== 'work' && <IceFrame tab={visibleTab} />}
          {!legalDesk && (visibleTab === 'work' || workVisited) && <div key="retained-work" hidden={visibleTab !== 'work'}><ScreenLoadBoundary><Suspense fallback={<div className="page-container py-16">Carregando trabalho…</div>}><WritingDeskScreen active={visibleTab === 'work'} requestedLocation={routeLocation} /></Suspense></ScreenLoadBoundary></div>}
          <ScreenLoadBoundary key={`page-${visibleTab}`}>
            <Suspense fallback={<div className="page-container py-16 text-sm text-stone-500">Carregando espaço de trabalho…</div>}>
              {visibleTab === 'landing' && (ice ? <OverviewScreen /> : <LandingScreen />)}
              {visibleTab === 'research' && <ResearchDeskScreen />}
              {visibleTab === 'datajud' && <DataJudPage title={ice ? 'Andamento processual' : undefined} />}
              {visibleTab === 'matter' && <MatterWorkspaceScreen />}
              {visibleTab === 'connections' && <ConnectionsScreen />}
              {visibleTab === 'credits' && (ice
                ? <div className="mx-auto grid max-w-[1400px] gap-6 px-4 sm:px-6 lg:grid-cols-[minmax(0,1fr)_320px] lg:px-8"><div className="min-w-0"><CreditsScreen /></div><div className="pt-8 md:pt-12"><AccountAside /></div></div>
                : <CreditsScreen />)}
              {visibleTab === 'account_activity' && <AccountActivityScreen />}
              {visibleTab === 'account_security' && <AccountSecurityScreen />}
              {visibleTab === 'api_keys' && <ApiKeysScreen />}
              {visibleTab === 'for_lawyers_guide' && <ForLawyersGuideScreen />}
              {visibleTab === 'api_docs' && <ApiDocsScreen />}
            </Suspense>
          </ScreenLoadBoundary>
          {/* No gelo o rodapé fica na coluna do conteúdo: a lateral desce até o fim da página. */}
          {ice && footerElement}
        </main>
      </div>

      {!ice && footerElement}
    </div>
  );
  return ice ? <DeskHistorySlotProvider>{shell}</DeskHistorySlotProvider> : shell;
};

const AuthEntry: React.FC<{ route: SiteRoute }> = ({ route }) => {
  const { status, account, passwordRecovery, passwordRecoveryError } = useAuth();
  React.useEffect(() => {
    if (route.kind !== 'auth' || (status !== 'authenticated' && status !== 'legacy') || passwordRecovery || passwordRecoveryError) return;
    const next = safeWorkspaceDestination(new URLSearchParams(window.location.search).get('next'));
    window.location.replace(next);
  }, [route, status, passwordRecovery, passwordRecoveryError]);

  if (route.kind === 'auth') {
    if ((status === 'authenticated' || status === 'legacy') && !passwordRecovery && !passwordRecoveryError) {
      return <div className="page-container py-16 text-sm text-stone-500">Abrindo seu espaço de trabalho…</div>;
    }
    const view = passwordRecoveryError ? 'recovery_error' : passwordRecovery ? 'reset_password' : route.view;
    return <AuthScreen key={route.view} initialView={view} status={status} onBackToLanding={() => window.location.assign('/')} />;
  }
  return <AppProvider key={`${status}:${account?.workspace.id ?? ''}:${account?.user.id ?? ''}`}><AppContent /></AppProvider>;
};

export const App: React.FC = () => {
  if (typeof window !== 'undefined' && window.location.pathname === '/oauth/consent') {
    return <AuthProvider><ScreenLoadBoundary><Suspense fallback={<p className="page-container py-16">Carregando autorização…</p>}><OAuthConsentScreen /></Suspense></ScreenLoadBoundary></AuthProvider>;
  }
  if (typeof window !== 'undefined' && window.location.pathname === '/conta/encerramento') {
    return <ScreenLoadBoundary><Suspense fallback={<div className="page-container py-16 text-sm text-stone-500">Carregando acompanhamento…</div>}><AccountClosureStatusScreen /></Suspense></ScreenLoadBoundary>;
  }
  if (typeof window !== 'undefined' && window.location.pathname === '/' && parseBillingReturn(window.location.search)) {
    window.history.replaceState({}, document.title, `/app/conta${window.location.search}${window.location.hash}`);
  }
  const recoveryCallback = typeof window !== 'undefined' && window.location.pathname === '/' && (
    new URLSearchParams(window.location.search).get('type') === 'recovery'
    || new URLSearchParams(window.location.hash.replace(/^#/, '')).get('type') === 'recovery'
    || new URLSearchParams(window.location.search).has('error_code')
    || new URLSearchParams(window.location.hash.replace(/^#/, '')).has('error_code')
    || new URLSearchParams(window.location.search).get('error') === 'access_denied'
    || new URLSearchParams(window.location.hash.replace(/^#/, '')).get('error') === 'access_denied'
  );
  const route: SiteRoute = recoveryCallback ? { kind: 'auth', view: 'sign_in' } : resolveSiteRoute(window.location.pathname);
  if (route.kind === 'public') return <PublicSite page={route.page} />;
  return (
    <AuthProvider>
      <AuthEntry route={route} />
    </AuthProvider>
  );
};

export default App;
