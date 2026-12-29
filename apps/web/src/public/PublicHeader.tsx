import { useEffect, useRef, useState } from 'react';
import { Menu, X } from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';

const navigation = [
  { label: 'Produto', href: '/produto' },
  { label: 'Como funciona', href: '/como-funciona' },
  { label: 'Pesquisa jurídica', href: '/produto#pesquisa' },
  { label: 'Consulta processual', href: '/consulta-processual' },
  { label: 'Integrações', href: '/integracoes' },
  { label: 'Desenvolvedores', href: '/desenvolvedores/api' },
] as const;

/** Modelo novo (27/11): só Como funciona e Preços; o Início é a marca. */
const modelNavigation = [
  { label: 'Como funciona', href: '/como-funciona' },
  { label: 'Preços', href: '/creditos' },
] as const;

export function PublicHeader({ model = false }: { model?: boolean }) {
  const links = model ? modelNavigation : navigation;
  const [open, setOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    menu.current?.querySelector<HTMLElement>('a')?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
        toggle.current?.focus();
      }
      if (event.key !== 'Tab' || !menu.current) return;
      const items = [...menu.current.querySelectorAll<HTMLElement>('a,button:not([disabled])')].filter(
        (item) => item.getClientRects().length > 0,
      );
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last?.focus();
      }
      if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-canvas/95 backdrop-blur-md">
      <div className="page-container flex min-h-16 items-center gap-4">
        <a
          href="/"
          className="inline-flex shrink-0 items-center gap-2.5 rounded-lg text-ink"
          aria-label="ForgeLex, página inicial"
        >
          <BrandLogo height={34} />
        </a>
        <nav className="ml-auto hidden items-center gap-1 xl:flex" aria-label="Navegação pública">
          {links.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="rounded-lg px-3 py-2 text-sm font-medium text-muted hover:bg-white hover:text-ink"
            >
              {item.label}
            </a>
          ))}
        </nav>
        <div className="ml-auto hidden items-center gap-2 sm:flex xl:ml-3">
          <a href="/entrar" className="btn-quiet">
            Entrar
          </a>
          <a href="/cadastro" className="btn-primary">
            Criar acesso
          </a>
        </div>
        <button
          ref={toggle}
          type="button"
          onClick={() => setOpen((value) => !value)}
          aria-label={open ? 'Fechar menu' : 'Abrir menu'}
          aria-expanded={open}
          aria-controls="public-menu"
          className="ml-auto inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-line xl:hidden sm:ml-0"
        >
          {open ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
        </button>
      </div>
      {open && (
        <div id="public-menu" ref={menu} className="page-container border-t border-line py-3 xl:hidden">
          <nav aria-label="Navegação pública mobile" className="flex flex-col">
            {links.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="rounded-lg px-3 py-3 text-sm font-medium text-ink-soft hover:bg-white"
              >
                {item.label}
              </a>
            ))}
            <a href="/entrar" className="rounded-lg px-3 py-3 text-sm font-medium text-ink-soft sm:hidden">
              Entrar
            </a>
            <a href="/cadastro" className="rounded-lg px-3 py-3 text-sm font-semibold text-accent-strong sm:hidden">
              Criar acesso
            </a>
          </nav>
        </div>
      )}
    </header>
  );
}
