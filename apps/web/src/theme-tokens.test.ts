import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * V7: tema único (gelo) em :root; o tema clássico e a flag VITE_FORGELEX_THEME foram removidos.
 * Este arquivo trava os tokens em :root, as fontes auto-hospedadas, o index.html e impede literais de cor.
 */

const webRoot = resolve(import.meta.dirname, '..');
const sourceRoot = join(webRoot, 'src');
const css = readFileSync(join(sourceRoot, 'index.css'), 'utf8');
const html = readFileSync(join(webRoot, 'index.html'), 'utf8');

const config = (await import(pathToFileURL(join(webRoot, 'tailwind.config.js')).href)).default as {
  theme: {
    extend: {
      colors: Record<string, unknown>;
      boxShadow: Record<string, string>;
      fontFamily: Record<string, string[]>;
    };
  };
};
const colors = config.theme.extend.colors;

function rootBlock(): string {
  const match = /:root\s*\{([^}]*)\}/.exec(css);
  expect(match, 'bloco :root não encontrado').not.toBeNull();
  return match![1]!;
}

function declared(block: string): Map<string, string> {
  const found = new Map<string, string>();
  for (const [, name, value] of block.matchAll(/--fl-([a-z0-9-]+):\s*([^;]+);/g)) found.set(name!, value!.trim());
  return found;
}

const variables = () => declared(rootBlock());

const toHex = (triple: string) =>
  `#${triple
    .split(' ')
    .map((part) => Number(part).toString(16).padStart(2, '0'))
    .join('')}`;

function resolveColor(value: unknown): string {
  expect(typeof value).toBe('string');
  const match = /^rgb\(var\(--fl-([a-z0-9-]+)\) \/ (<alpha-value>|[\d.]+)\)$/.exec(value as string);
  expect(match, `valor fora do padrão: ${String(value)}`).not.toBeNull();
  const triple = variables().get(match![1]!);
  expect(triple, `variável --fl-${match![1]} sem definição em index.css`).toBeDefined();
  expect(triple, `--fl-${match![1]} não é "R G B"`).toMatch(/^\d+ \d+ \d+$/);
  return match![2] === '<alpha-value>' ? toHex(triple!) : `${toHex(triple!)}/${match![2]}`;
}

const resolveGroup = (group: unknown) =>
  Object.fromEntries(
    Object.entries(group as Record<string, unknown>).map(([tone, value]) => [tone, resolveColor(value)]),
  );

const SEMANTIC = [
  'canvas',
  'canvas-deep',
  'surface',
  'surface-muted',
  'line',
  'line-faint',
  'line-subtle',
  'line-muted',
  'line-control',
  'ink',
  'ink-soft',
  'muted',
  'subtle',
  'accent',
  'accent-strong',
  'accent-soft',
  'accent-tint',
  'accent-line',
  'ok',
  'ok-tint',
  'warn',
  'danger',
];

describe('tema único gelo (V7)', () => {
  it('index.css não tem mais bloco [data-theme="gelo"] separado nem tema clássico', () => {
    expect(css).not.toContain('[data-theme="gelo"]');
    expect(css).not.toContain('Merriweather');
    expect(css).not.toContain('Playfair Display');
  });

  it('index.html fixa data-theme="gelo", pré-carrega Inter 400, define theme-color e não carrega Google Fonts', () => {
    expect(html).toContain('<html lang="pt-BR" data-theme="gelo">');
    expect(html).not.toContain('VITE_FORGELEX_THEME');
    expect(html).not.toContain('data-theme-script');
    expect(html).not.toContain('fonts.googleapis.com');
    expect(html).toContain('href="/fonts/inter-latin-400-normal.woff2"');
    expect(html).toContain('<meta name="theme-color" content="#F4F7F8" />');
    expect(html).toContain('href="/brand/forgelex-favicon.svg"');
  });

  it('nomes semânticos têm os valores da tabela 7.1', () => {
    const semantic = Object.fromEntries(SEMANTIC.map((name) => [name, resolveColor(colors[name])]));
    expect(semantic).toEqual({
      canvas: '#f4f7f8',
      'canvas-deep': '#ecf1f3',
      surface: '#ffffff',
      'surface-muted': '#f7fafb',
      line: '#7b96a4/0.22',
      'line-faint': '#7b96a4/0.12',
      'line-subtle': '#e2e8eb',
      'line-muted': '#c9d2d7',
      'line-control': '#7e8b92',
      ink: '#101619',
      'ink-soft': '#2a363c',
      muted: '#4c585f',
      subtle: '#67727a',
      accent: '#0f5c6e',
      'accent-strong': '#0b4552',
      'accent-soft': '#f0f6f7',
      'accent-tint': '#e8f1f3',
      'accent-line': '#d2e3e7',
      ok: '#1f6b4c',
      'ok-tint': '#eaf4ee',
      warn: '#b45309',
      danger: '#b91c1c',
    });
  });

  it('a borda decorativa composta sobre branco dá E2E8EB', () => {
    const [r, g, b] = variables().get('line')!.split(' ').map(Number) as [number, number, number];
    const over = (channel: number) => Math.round(channel * 0.22 + 255 * 0.78);
    const hex = `#${[r, g, b].map((c) => over(c).toString(16).padStart(2, '0')).join('')}`;
    expect(hex).toBe('#e2e8eb');
  });

  it('amber e emerald seguem a paleta do gelo', () => {
    expect(resolveGroup(colors.amber)).toEqual({
      50: '#fffbeb',
      100: '#fef3c7',
      200: '#fde68a',
      300: '#fcd34d',
      600: '#d97706',
      700: '#b45309',
      800: '#92400e',
      900: '#78350f',
    });
    expect(resolveGroup(colors.emerald)).toEqual({
      50: '#eef7f2',
      200: '#bde0cd',
      300: '#8fcaac',
      600: '#287759',
      700: '#1f6b4c',
      800: '#175439',
    });
  });

  it('fontes, raios e foco são os do tema único', () => {
    const vars = variables();
    expect(vars.get('font-body')).toBe("'ForgeLex Inter', system-ui, -apple-system, sans-serif");
    expect(vars.get('font-heading')).toBe("'ForgeLex Spectral', Georgia, serif");
    expect(vars.get('font-sans')).toBe(
      '\'ForgeLex Inter\', -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
    );
    expect(vars.get('font-serif')).toBe('\'ForgeLex Spectral\', Georgia, Cambria, "Times New Roman", serif');
    expect(vars.get('radius-control')).toBe('10px');
    expect(vars.get('radius-card')).toBe('1.125rem');
    expect(vars.get('radius-card-subtle')).toBe('1rem');
    expect(vars.get('focus-width')).toBe('2px');
    expect(vars.get('focus-offset')).toBe('2px');
  });
});

describe('fontes hospedadas no próprio site (DEC-3)', () => {
  const faces = [...css.matchAll(/@font-face\s*\{([^}]*)\}/g)].map(([, body]) => body!);
  const FILES = [
    'inter-latin-400-normal.woff2',
    'inter-latin-500-normal.woff2',
    'inter-latin-600-normal.woff2',
    'spectral-latin-400-normal.woff2',
    'spectral-latin-500-normal.woff2',
    'spectral-latin-600-normal.woff2',
  ];

  it('há uma face por arquivo', () => {
    expect(faces).toHaveLength(FILES.length);
    const families = new Set(faces.map((face) => /font-family:\s*'([^']+)'/.exec(face)?.[1]));
    expect(families).toEqual(new Set(['ForgeLex Inter', 'ForgeLex Spectral']));
  });

  it('cada face usa swap, subconjunto latino e um arquivo que existe em public/fonts', () => {
    for (const face of faces) {
      expect(face).toMatch(/font-display:\s*swap/);
      expect(face).toMatch(/unicode-range:\s*U\+0000-00FF/);
      const file = /url\(\/fonts\/([^)]+)\)\s*format\('woff2'\)/.exec(face)?.[1];
      expect(file, 'src com /fonts/*.woff2').toBeDefined();
      expect(existsSync(join(webRoot, 'public/fonts', file!)), `${file} em public/fonts`).toBe(true);
    }
    expect(faces.map((face) => /url\(\/fonts\/([^)]+)\)/.exec(face)![1]).sort()).toEqual([...FILES].sort());
  });

  it('as três espessuras de cada família estão declaradas', () => {
    for (const family of ['ForgeLex Inter', 'ForgeLex Spectral']) {
      const weights = faces
        .filter((face) => face.includes(`'${family}'`))
        .map((face) => /font-weight:\s*(\d+)/.exec(face)?.[1])
        .sort();
      expect(weights).toEqual(['400', '500', '600']);
    }
  });

  it('as licenças das duas famílias acompanham os arquivos', () => {
    for (const file of ['LICENSE-inter.txt', 'LICENSE-spectral.txt']) {
      const text = readFileSync(join(webRoot, 'public/fonts', file), 'utf8');
      expect(text).toContain('SIL OPEN FONT LICENSE Version 1.1');
    }
  });

  it('nenhuma fonte vem de fora', () => {
    expect(css).not.toMatch(/https?:\/\//);
  });

  it('os arquivos não passam de 40 KB cada', () => {
    for (const file of FILES) expect(statSync(join(webRoot, 'public/fonts', file)).size).toBeLessThan(40 * 1024);
  });
});

describe('primitivos só usam tokens semânticos', () => {
  const ALLOWED = new Set([
    'canvas',
    'surface',
    'surface-muted',
    'ink',
    'muted',
    'line',
    'accent',
    'accent-strong',
    'accent-soft',
    'ok',
    'warn',
    'placeholder',
    'field-border',
    'btn-border',
    'btn-border-hover',
    'shadow-ink',
    'shadow-cta',
    'scrollbar-track',
    'scrollbar-thumb',
    'scrollbar-thumb-hover',
    'font-body',
    'font-heading',
    'radius-control',
    'radius-card',
    'radius-card-subtle',
    'focus-width',
    'focus-offset',
  ]);
  const outsideThemes = css
    .replace(/:root\s*\{[^}]*\}/g, '')
    .replace(/@font-face\s*\{[^}]*\}/g, '')
    .replace(/\/\*[\s\S]*?\*\//g, '');

  it('index.css fora de :root não cita tom legado', () => {
    const used = [...outsideThemes.matchAll(/var\(--fl-([a-z0-9-]+)\)/g)].map(([, name]) => name!);
    expect(used.filter((name) => !ALLOWED.has(name))).toEqual([]);
    expect(used.length).toBeGreaterThan(20);
  });

  it('existem o selo de verificação e o de lacuna, com as cores semânticas', () => {
    expect(outsideThemes).toMatch(/\.seal\s*\{[^}]*var\(--fl-ok\)/);
    expect(outsideThemes).toMatch(/\.seal-gap\s*\{[^}]*var\(--fl-warn\)/);
  });
});

function sourceFiles(directory: string): string[] {
  return readdirSync(directory).flatMap((entry) => {
    const path = join(directory, entry);
    if (statSync(path).isDirectory()) return sourceFiles(path);
    return /\.(tsx?|css)$/.test(entry) ? [path] : [];
  });
}

describe('sem literais de cor no código', () => {
  const HEX = /#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3})\b/;
  const EXCEPTIONS = new Set(['components/decision-reader.css', 'mcp/mcp-reader.css', 'documents/draft-print.ts']);

  it('nenhum arquivo de interface usa hexadecimal literal', () => {
    const offenders = sourceFiles(sourceRoot)
      .map((path) => relative(sourceRoot, path).replaceAll('\\', '/'))
      .filter((path) => !EXCEPTIONS.has(path) && !/\.test\.tsx?$/.test(path))
      .filter((path) => HEX.test(readFileSync(join(sourceRoot, path), 'utf8')));
    expect(offenders).toEqual([]);
  });

  it('index.css só escreve cor como variável ou palavra-chave, fora de :root', () => {
    expect(css).not.toMatch(HEX);
    const outsideThemes = css.replace(/:root\s*\{[^}]*\}/g, '');
    expect(outsideThemes).not.toMatch(/rgba?\(\s*\d/);
  });

  it('index.html não escreve cor literal nem token legado', () => {
    expect(html).not.toMatch(/bg-\[#|text-\[#|rgb\(/);
    expect(html).not.toMatch(/\b(?:ivory|cognac|champagne|stone)-/);
  });

  it('tailwind.config.js e index.css não declaram mais tons legados (ivory, cognac, champagne, stone)', () => {
    for (const legacy of ['ivory', 'cognac', 'champagne', 'stone']) {
      expect(colors[legacy], `paleta legada ${legacy} no tailwind.config.js`).toBeUndefined();
    }
    expect(css).not.toMatch(/--fl-(?:ivory|cognac|champagne|stone)-/);
    expect(css).not.toContain('.champagne-card');
  });

  it('nenhum componente de interface usa token legado (ivory, cognac, champagne, stone) ou rgb()/hsl() literal', () => {
    const LEGACY_TOKEN = /\b(?:ivory|cognac|champagne|stone)-[a-z0-9-]+|\bchampagne-card(?:-subtle)?\b/;
    const LITERAL_FUNC = /(?:rgba?|hsla?)\(\s*\d/;
    const files = sourceFiles(sourceRoot)
      .map((p) => relative(sourceRoot, p).replaceAll('\\', '/'))
      .filter((p) => !EXCEPTIONS.has(p) && !/\.test\.tsx?$/.test(p));

    const legacyOffenders = files.filter((p) => LEGACY_TOKEN.test(readFileSync(join(sourceRoot, p), 'utf8')));
    expect(legacyOffenders).toEqual([]);

    const funcOffenders = files
      .filter((p) => p.endsWith('.tsx'))
      .filter((p) => LITERAL_FUNC.test(readFileSync(join(sourceRoot, p), 'utf8')));
    expect(funcOffenders).toEqual([]);
  });
});

describe('tailwind: fontes por variável', () => {
  it('font-sans e font-serif leem as variáveis do tema', () => {
    expect(config.theme.extend.fontFamily.sans).toEqual(['var(--fl-font-sans)']);
    expect(config.theme.extend.fontFamily.serif).toEqual(['var(--fl-font-serif)']);
  });
});
