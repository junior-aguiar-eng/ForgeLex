/**
 * Tema único do ForgeLex (V7): o tema clássico e a flag VITE_FORGELEX_THEME foram removidos.
 */

export type Theme = 'gelo';

export function themeFromAttribute(_value?: string | null): Theme {
  return 'gelo';
}

export function activeTheme(): Theme {
  return 'gelo';
}
