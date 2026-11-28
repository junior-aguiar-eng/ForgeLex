import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

// Fronteira do módulo de agentes jurídicos comerciais (AGENTS.md, regra inviolável 1). Complementa
// packages/analise-juridica/src/independencia.test.ts, que confere os imports estáticos e os símbolos: aqui ficam as
// dependências declaradas, os imports dinâmicos e reexportações e quem, no produto, depende do módulo.

const raiz = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const modulo = join(raiz, 'packages', 'analise-juridica');

/** Só a infraestrutura compartilhada. Ampliar exige decisão expressa de Boni registrada em docs/PLANO.md. */
const INFRA_PERMITIDA = [
  '@forgelex/agent-core',
  '@forgelex/billing-ledger',
  '@forgelex/domain',
  '@forgelex/persistence',
];
/** Quem pode montar o módulo: a API, que hospeda o site, a autenticação, o billing e o endpoint MCP. */
const CONSUMIDORES_PERMITIDOS = ['apps/api'];

function arquivosTs(dir: string): string[] {
  return readdirSync(dir).flatMap((nome) => {
    if (nome === 'node_modules' || nome === 'dist') return [];
    const caminho = join(dir, nome);
    if (statSync(caminho).isDirectory()) return arquivosTs(caminho);
    return /\.(ts|tsx|mts)$/.test(nome) && !nome.endsWith('.d.ts') ? [caminho] : [];
  });
}

function especificadores(codigo: string): string[] {
  const semComentarios = codigo.replace(/\/\*[\s\S]*?\*\/|^\s*\/\/.*$/gm, '');
  const padroes = [
    /\b(?:import|export)\s[^'"]*?\sfrom\s+['"]([^'"]+)['"]/g,
    /\bimport\s+['"]([^'"]+)['"]/g,
    /\bimport\s*\(\s*['"]([^'"]+)['"]\s*\)/g,
    /\brequire\s*\(\s*['"]([^'"]+)['"]\s*\)/g,
  ];
  return padroes.flatMap((padrao) => [...semComentarios.matchAll(padrao)].map((m) => m[1]!));
}

describe('fronteira do módulo analise-juridica', () => {
  it('declara só a infraestrutura compartilhada como dependência de workspace', () => {
    const pacote = JSON.parse(readFileSync(join(modulo, 'package.json'), 'utf8'));
    const todas = { ...pacote.dependencies, ...pacote.devDependencies, ...pacote.peerDependencies };
    const workspace = Object.keys(todas).filter((nome) => nome.startsWith('@forgelex/'));
    for (const nome of workspace) expect(INFRA_PERMITIDA, `package.json depende de ${nome}`).toContain(nome);
  });

  it('não alcança o produto por import dinâmico, require, reexportação ou caminho relativo', () => {
    // Os testes do módulo podem montar o produto ao lado para provar a convivência; a fronteira vale para o código.
    const fontes = arquivosTs(join(modulo, 'src')).filter((arquivo) => !arquivo.endsWith('.test.ts'));
    expect(fontes.length).toBeGreaterThan(5);
    for (const arquivo of fontes) {
      for (const origem of especificadores(readFileSync(arquivo, 'utf8'))) {
        const local = relative(raiz, arquivo);
        if (origem.startsWith('@forgelex/')) {
          expect(INFRA_PERMITIDA, `${local} → ${origem}`).toContain(origem.split('/').slice(0, 2).join('/'));
        }
        if (origem.startsWith('.')) {
          const alvo = relative(modulo, resolve(dirname(arquivo), origem));
          expect(alvo.startsWith('..'), `${local} sai do módulo por ${origem}`).toBe(false);
        }
      }
    }
  });

  it('não é importado por nenhum pacote do produto, só pela API que o hospeda', () => {
    const areas = ['apps', 'packages'].flatMap((base) =>
      readdirSync(join(raiz, base)).map((nome) => `${base}/${nome}`),
    );
    for (const area of areas) {
      if (area === 'packages/analise-juridica' || CONSUMIDORES_PERMITIDOS.includes(area)) continue;
      const pacote = JSON.parse(readFileSync(join(raiz, area, 'package.json'), 'utf8'));
      const deps = Object.keys({ ...pacote.dependencies, ...pacote.devDependencies });
      expect(deps, `${area}/package.json depende do módulo`).not.toContain('@forgelex/analise-juridica');
      for (const arquivo of arquivosTs(join(raiz, area, 'src'))) {
        const usa = especificadores(readFileSync(arquivo, 'utf8')).some((o) =>
          o.startsWith('@forgelex/analise-juridica'),
        );
        expect(usa, `${relative(raiz, arquivo)} importa o módulo`).toBe(false);
      }
    }
  });
});
