import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { ApiRequestError, getBillingAccount, requestApi } from '../api-client';
import { SearchCoordinator } from '../operations/search-coordinator';
import { OperationsClient } from '../operations/operations-client';
import type { OperationalResource, ResearchHistoryItem, ReviewQueueItem, SearchExecution, SearchIntent, SearchResultItem, TribunalCapability } from '../operations/contracts';
import { consumeDeskEntry } from '../navigation/desk-entry';
import { canonicalPathname, iceCaseDestination, isKnownPath, navigateToTab, resolveVisibleTab, routeForTab, tabForPath, updateDocumentTitle, type AppTab, type CaseRouteContext } from '../navigation/routes';

import { AGENTIC_WORKSPACE_ENABLED, CASE_WORKSPACE_ENABLED, isDeskEnabled } from '../config/site-capabilities';
import { hasDeskPiece, type DeskSelection } from '../agentic-workspace/desk-selection';
import { deskLocation, readDeskLocation, writeDeskLocation } from '../navigation/desk-location';
import { useAuth } from '../auth/AuthContext';
import { browserStorage, writeVerifiedCitation } from '../screens/first-steps-storage';

export type { ResearchHistoryItem, ReviewQueueItem, SearchExecution, SearchIntent, SearchResultItem, TribunalCapability } from '../operations/contracts';
export type { AppTab } from '../navigation/routes';

export interface AuthorityVerification {
  status: SearchResultItem['verificationStatus'];
  checkedAt: string;
  authority?: SearchResultItem;
  reason?: string;
}

interface AppContextType {
  activeTab: AppTab;
  routeLocation: string;
  getDeskSelection: () => DeskSelection;
  setDeskSelection: (selection: DeskSelection, mode?: 'push' | 'replace') => void;
  setActiveTab: (tab: AppTab, mode?: 'push' | 'replace', context?: CaseRouteContext) => void;
  tribunals: OperationalResource<TribunalCapability[]>;
  recentSearches: OperationalResource<ResearchHistoryItem[]>;
  reviewQueue: OperationalResource<ReviewQueueItem[]>;
  refreshOperationalState: () => Promise<void>;
  performSearch: (intent: SearchIntent) => Promise<SearchExecution>;
  retrySearch: (intent: SearchIntent) => Promise<SearchExecution>;
  searchBusy: boolean;
  searchCostCents: number | null;
  searchIntent: SearchIntent | null;
  searchExecution: SearchExecution | null;
  searchFailure: { message: string; code: string; intent: SearchIntent; retryable: boolean } | null;
  resolveReview: (item: ReviewQueueItem, decision: 'APPROVED' | 'REJECTED', reason?: string) => Promise<void>;
  verifyAuthority: (court: string, processNumber: string, judgmentDate?: string) => Promise<AuthorityVerification>;
}

const AppContext = createContext<AppContextType | null>(null);

function isDeskRoute(path: string): boolean {
  const tab = tabForPath(path);
  return tab === 'work' || (AGENTIC_WORKSPACE_ENABLED && CASE_WORKSPACE_ENABLED && tab === 'draft_studio');
}

function mapAuthority(item: any): SearchResultItem {
  return {
    id: item.id, court: item.court, processNumber: item.processNumber, relator: item.rapporteur,
    judgmentDate: item.judgmentDate, publicationDate: item.publicationDate, chamber: item.chamber,
    ementa: item.syllabus, sourceUrl: item.fullTextUrl ?? item.provenance?.source?.sourceUrl ?? '',
    sourceProvider: item.provenance?.source?.provider ?? 'API', dedupeKey: item.dedupeKey,
    isBinding: false,
    verificationStatus: item.provenance?.verified
      ? item.provenance?.verificationMethod === 'OFFICIAL_SOURCE_HASH' ? 'VERIFIED_OFFICIAL' : 'VERIFIED_PROVIDER'
      : 'UNVERIFIED',
  };
}

export function createOperationalActions(
  client: OperationsClient,
  applyQueue: (resource: OperationalResource<ReviewQueueItem[]>) => void,
) {
  return {
    async resolveReview(item: ReviewQueueItem, decision: 'APPROVED' | 'REJECTED', reason?: string): Promise<void> {
      try {
        await client.resolveReview(item, decision, reason);
        applyQueue(await client.loadReviewQueue());
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Falha ao resolver revisão.';
        applyQueue({ state: 'error', data: [item], error: message });
        throw error;
      }
    },
  };
}

export async function loadVisibleOperationalState(client: OperationsClient, casesEnabled: boolean) {
  const [tribunals, history, reviewQueue] = await Promise.all([
    client.loadTribunals(), client.loadHistory(),
    casesEnabled ? client.loadReviewQueue() : Promise.resolve<OperationalResource<ReviewQueueItem[]>>({ state: 'unavailable', data: [] }),
  ]);
  return { tribunals, history, reviewQueue };
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { account } = useAuth();
  const userId = account?.user.id ?? '';
  const [activeTab, setCurrentTab] = useState<AppTab>(() => typeof window === 'undefined' ? 'landing' : resolveVisibleTab(tabForPath(window.location.pathname), CASE_WORKSPACE_ENABLED));
  const [routeLocation, setRouteLocation] = useState(() => typeof window === 'undefined' ? '' : window.location.href);
  const lastDesk = useRef<DeskSelection>();
  const getDeskSelection = useCallback(() => (
    isDeskRoute(window.location.pathname) ? readDeskLocation(window.location.href) : lastDesk.current ?? {}
  ), []);
  const setDeskSelection = useCallback((selection: DeskSelection, mode?: 'push' | 'replace') => {
    if (isDeskRoute(window.location.pathname)) writeDeskLocation(selection, mode);
    else if (consumeDeskEntry()) {
      // Escolha feita no histórico da lateral, fora da Mesa: vai à Mesa já com ela, numa entrada só do histórico.
      navigateToTab('work', 'push', selection);
      window.dispatchEvent(new Event('forgelex:route-updated'));
      setCurrentTab('work');
    } else lastDesk.current = selection;
  }, []);
  const client = useMemo(() => new OperationsClient(), []);
  const [tribunals, setTribunals] = useState<OperationalResource<TribunalCapability[]>>(OperationsClient.loading([]));
  const [recentSearches, setRecentSearches] = useState<OperationalResource<ResearchHistoryItem[]>>(OperationsClient.loading([]));
  const [reviewQueue, setReviewQueue] = useState<OperationalResource<ReviewQueueItem[]>>(OperationsClient.loading([]));
  const [searchBusy, setSearchBusy] = useState(false);
  const [searchCostCents, setSearchCostCents] = useState<number | null>(null);
  const [searchIntent, setSearchIntent] = useState<SearchIntent | null>(null);
  const [searchExecution, setSearchExecution] = useState<SearchExecution | null>(null);
  const [searchFailure, setSearchFailure] = useState<AppContextType['searchFailure']>(null);
  const searchCoordinator = useMemo(() => new SearchCoordinator(async (intent) => {
    setSearchIntent(intent);
    setSearchFailure(null);
    try {
      const execution = await client.searchCaseLaw(intent);
      setSearchExecution(execution);
      setRecentSearches(await client.loadHistory());
      return execution;
    } catch (failure) {
      setSearchFailure({ intent,
        code: failure instanceof ApiRequestError ? failure.code : 'OPERATION_FAILED',
        message: failure instanceof Error ? failure.message : 'Não foi possível concluir a pesquisa.',
        retryable: failure instanceof ApiRequestError && (failure.code === 'API_UNAVAILABLE' || failure.status === 408 || failure.status >= 500),
      });
      throw failure;
    }
  }, setSearchBusy), [client]);

  const refreshOperationalState = useCallback(async (): Promise<void> => {
    const { tribunals: nextTribunals, history: nextHistory, reviewQueue: nextQueue } = await loadVisibleOperationalState(client, CASE_WORKSPACE_ENABLED);
    setTribunals(nextTribunals);
    setRecentSearches(nextHistory);
    setReviewQueue(nextQueue);
  }, [client]);

  useEffect(() => { void refreshOperationalState(); }, [refreshOperationalState]);

  useEffect(() => {
    if (activeTab !== 'landing' && activeTab !== 'research') return;
    let cancelled = false;
    void getBillingAccount().catch(() => null).then((account) => {
      if (!cancelled) setSearchCostCents(account && Number.isInteger(account.searchCostCents) && account.searchCostCents >= 0 ? account.searchCostCents : null);
    });
    return () => { cancelled = true; };
  }, [activeTab]);

  useEffect(() => {
    let acceptedUrl = window.location.href;
    let acceptedIndex = Number(window.history.state?.forgelexIndex ?? 0);
    let restoring = false;
    window.history.replaceState({...window.history.state,forgelexIndex:acceptedIndex},document.title,acceptedUrl);
    const rememberLocation = () => {
      acceptedUrl = window.location.href;
      acceptedIndex = Number(window.history.state?.forgelexIndex ?? acceptedIndex);
      if (isDeskRoute(window.location.pathname)) lastDesk.current = readDeskLocation(acceptedUrl);
      setRouteLocation(acceptedUrl);
    };
    const syncFromLocation = (event?: Event) => {
      if(restoring){restoring=false;return;}
      if (event?.type === 'popstate' && !window.dispatchEvent(new Event('forgelex:before-navigate', {cancelable:true}))) {
        const targetIndex = window.history.state?.forgelexIndex;
        if(typeof targetIndex==='number' && targetIndex!==acceptedIndex){restoring=true;window.history.go(acceptedIndex-targetIndex);}
        else window.history.replaceState({...window.history.state,forgelexIndex:acceptedIndex},document.title,acceptedUrl);
        return;
      }
      // No tema gelo, o caminho antigo de uma tela renomeada (Consulta processual) redireciona para o novo.
      const canonical = canonicalPathname(window.location.pathname);
      if (canonical !== window.location.pathname) {
        window.history.replaceState({ ...window.history.state }, document.title, `${canonical}${window.location.search}${window.location.hash}`);
      }
      // No tema gelo, "/app/casos" sem caso (um link antigo, o histórico do navegador) abre a Mesa, onde se escolhe e gerencia o
      // caso; com `?caso=`, o link continua em Dados do caso.
      const hasCase = Boolean(new URLSearchParams(window.location.search).get('caso'));
      const known = tabForPath(window.location.pathname);
      const destination = isKnownPath(window.location.pathname)
        ? iceCaseDestination(known, hasCase, isDeskEnabled(CASE_WORKSPACE_ENABLED, AGENTIC_WORKSPACE_ENABLED))
        : known;
      if (destination !== known) {
        const piece = known === 'draft_studio' && destination === 'work' ? readDeskLocation(window.location.href) : null;
        const nextPath = piece && hasDeskPiece(piece) ? deskLocation(piece) : routeForTab(destination).path;
        window.history.replaceState({ ...window.history.state }, document.title, nextPath);
      }
      const requestedTab = destination;
      const tab = resolveVisibleTab(requestedTab, CASE_WORKSPACE_ENABLED);
      if (!isKnownPath(window.location.pathname))
        navigateToTab(iceCaseDestination('landing', false, isDeskEnabled(CASE_WORKSPACE_ENABLED, AGENTIC_WORKSPACE_ENABLED)), 'replace');
      else if (tab !== requestedTab) navigateToTab(requestedTab, 'replace');
      else updateDocumentTitle(tab);
      setCurrentTab(tab);
      rememberLocation();
    };

    syncFromLocation();
    window.addEventListener('popstate', syncFromLocation);
    window.addEventListener('forgelex:route-updated', rememberLocation);
    return () => {window.removeEventListener('popstate', syncFromLocation);window.removeEventListener('forgelex:route-updated', rememberLocation);};
  }, []);

  const setActiveTab = useCallback((tab: AppTab, mode: 'push' | 'replace' = 'push', context?: CaseRouteContext) => {
    if (!window.dispatchEvent(new Event('forgelex:before-navigate',{cancelable:true}))) return;
    const index=Number(window.history.state?.forgelexIndex??0);
    const previousUrl=window.location.href;
    // No gelo, abrir "Casos" sem dizer o caso é abrir a Mesa (ver `iceCaseDestination`).
    const target = iceCaseDestination(tab, Boolean(context?.matterId), isDeskEnabled(CASE_WORKSPACE_ENABLED, AGENTIC_WORKSPACE_ENABLED));
    navigateToTab(target, mode, context ?? (target === 'work' ? lastDesk.current : undefined));
    window.history.replaceState({...window.history.state,forgelexIndex:index+(mode==='push'&&window.location.href!==previousUrl?1:0)},document.title,window.location.href);
    window.dispatchEvent(new Event('forgelex:route-updated'));
    setCurrentTab(resolveVisibleTab(target, CASE_WORKSPACE_ENABLED));
  }, []);

  const performSearch = async (intent: SearchIntent): Promise<SearchExecution> => {
    return searchCoordinator.search(intent);
  };

  const verifyAuthority = async (court: string, processNumber: string, judgmentDate?: string): Promise<AuthorityVerification> => {
    return requestApi<AuthorityVerification>('/api/v2/research/verify-authority', {
      method: 'POST',
      headers: { 'Idempotency-Key': `web_verify_${crypto.randomUUID()}` },
      body: JSON.stringify({ court, processNumber, judgmentDate }),
    }).then((response) => {
      // O passo "Verificar uma citação" da Visão (tema gelo): a verificação é gratuita e não deixa lançamento.
      writeVerifiedCitation(browserStorage(), userId);
      return { ...response, authority: response.authority ? mapAuthority(response.authority) : undefined };
    });
  };

  const actions = createOperationalActions(client, setReviewQueue);
  return <AppContext.Provider value={{
    activeTab, routeLocation, getDeskSelection, setDeskSelection, setActiveTab, tribunals, recentSearches, reviewQueue,
    refreshOperationalState, performSearch, retrySearch: performSearch, searchBusy, searchCostCents, searchIntent, searchExecution, searchFailure,
    resolveReview: actions.resolveReview, verifyAuthority,
  }}>{children}</AppContext.Provider>;
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) throw new Error('useApp must be used within an AppProvider');
  return context;
};
