import { useCallback, useEffect, useState } from 'react';

export type Panel = 'Agente' | 'Conferência' | 'Versões';
export type Page = 'Trabalho' | 'Peça' | 'Agente';

function breakpoint() {
  return window.innerWidth < 800 ? 'mobile' : window.innerWidth < 1150 ? 'tablet' : 'desktop';
}

export function useDeskLayout(hasPiece: boolean) {
  const [width, setWidth] = useState(breakpoint);
  const [page, setPage] = useState<Page>(hasPiece ? 'Peça' : 'Agente');
  const [tab, setTab] = useState<Panel>('Agente');
  const [focus, setFocus] = useState(false);
  const [narrow, setNarrow] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const [large, setLarge] = useState(false);
  const [contrast, setContrast] = useState(false);
  const [zoom, setZoom] = useState(100);
  const mobile = width === 'mobile';
  const requestOnly = !mobile && !hasPiece && page === 'Agente' && !focus;
  const mainSupport = requestOnly || (mobile && page === 'Agente');

  const showPage = useCallback((target: Page) => {
    setFocus(false);
    setDrawer(false);
    setPage(target);
  }, []);
  const showPanel = useCallback(
    (target: Panel) => {
      showPage('Agente');
      setTab(target);
    },
    [showPage],
  );
  const showNav = () => {
    setFocus(false);
    setNarrow(false);
    if (mobile) setPage('Trabalho');
    if (width === 'tablet') setDrawer(true);
    requestAnimationFrame(() => document.querySelector<HTMLElement>('.mesa .new')?.focus());
  };
  const collapse = () => {
    if (mobile) showPage(hasPiece ? 'Peça' : 'Agente');
    if (width === 'desktop') setNarrow(true);
    setDrawer(false);
    requestAnimationFrame(() => document.querySelector<HTMLElement>('.mesa header button')?.focus());
  };
  const toggleFocus = () => {
    setDrawer(false);
    setPage('Peça');
    setFocus((old) => !old);
  };
  useEffect(() => {
    const resize = () => setWidth(breakpoint());
    window.addEventListener('resize', resize);
    return () => window.removeEventListener('resize', resize);
  }, []);
  useEffect(() => {
    if (width !== 'tablet') setDrawer(false);
    if (width === 'mobile') setFocus(false);
  }, [width]);
  useEffect(() => {
    if (!drawer && !focus) return;
    const keyboard = (event: KeyboardEvent) => {
      if (document.querySelector('dialog[open]')) return;
      if (event.key === 'Escape') {
        setDrawer(false);
        setFocus(false);
        if (drawer) document.querySelector<HTMLElement>('.mesa header button')?.focus();
      }
      if (drawer && event.key === 'Tab') {
        const controls = document.querySelectorAll<HTMLElement>('.mesa .navigation button:not(:disabled)');
        const first = controls[0],
          last = controls[controls.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last?.focus();
        }
        if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first?.focus();
        }
      }
    };
    window.addEventListener('keydown', keyboard);
    return () => window.removeEventListener('keydown', keyboard);
  }, [drawer, focus]);
  const className = [
    'mesa app',
    requestOnly && 'requestOnly',
    focus && 'focus',
    narrow && 'narrow',
    drawer && 'drawer',
    contrast && 'contrast',
    large && 'large',
    mobile && 'mobile',
  ]
    .filter(Boolean)
    .join(' ');
  return {
    className,
    page,
    tab,
    focus,
    narrow,
    drawer,
    mainSupport,
    mobile,
    zoom,
    setZoom,
    large,
    setLarge,
    contrast,
    setContrast,
    showNav,
    collapse,
    showPage,
    showPanel,
    toggleFocus,
  };
}
