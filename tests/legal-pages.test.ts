import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const root = resolve(process.cwd(), 'apps/web/public');
const pages = ['termos-de-uso', 'privacidade', 'encerramento-de-conta', 'retencao-pos-encerramento'];
const placeholders =
  /\b(?:a validar|a qualificar|a designar|provis[oó]ri\w*)\b|\[(?:nome|contato|endereço|CPF|CNPJ)\]/i;

describe('páginas legais públicas', () => {
  it.each(pages)('%s oferece identificação, versão e navegação sem campos internos', (name) => {
    const path = resolve(root, 'legal', `${name}.html`);
    expect(existsSync(path), `Página ausente: ${name}`).toBe(true);
    const html = readFileSync(path, 'utf8');
    expect(html).toContain('lang="pt-BR"');
    expect(html.match(/<h1\b/g)).toHaveLength(1);
    expect(html).toMatch(/<main>[\s\S]*<h2>/);
    expect(html).toMatch(/Versão.*\d{4}-\d{2}-\d{2}\.v\d+/);
    expect(html).toContain('José Bonifácio de Aguiar Santos Júnior');
    expect(html).toContain('mailto:junior-aguiar@hotmail.com.br');
    expect(html).not.toMatch(placeholders);
    expect(html).not.toMatch(/\b(?:TODO|TBD)\b/);
    // Os recursos de identidade visual não são links de navegação.
    for (const asset of ['forgelex-logo.svg', 'forgelex-favicon.svg']) {
      expect(existsSync(resolve(root, 'brand', asset)), asset).toBe(true);
    }
    expect(html).toMatch(/<link\b[^>]*rel="icon"[^>]*href="\/brand\/forgelex-favicon\.svg"/);
    expect(html).toMatch(/<img\b[^>]*src="\/brand\/forgelex-logo\.svg"[^>]*alt="ForgeLex"/);
    for (const [, href] of html.matchAll(/<a\b[^>]*?\bhref="([^"]+)"/gi)) {
      if (href.startsWith('/legal/')) expect(existsSync(resolve(root, href.slice(1))), href).toBe(true);
      else expect(href === '/' || href.startsWith('mailto:') || href.startsWith('https://'), href).toBe(true);
    }
  });

  it('explica cobrança sem resultado e preserva direitos do consumidor', () => {
    const path = resolve(root, 'legal/termos-de-uso.html');
    expect(existsSync(path)).toBe(true);
    const html = readFileSync(path, 'utf8');
    expect(html).toContain('R$ 0,20');
    expect(html).toMatch(/sem resultados/i);
    expect(html).toMatch(/arrependimento/i);
    expect(html).toMatch(/sete dias/i);
    expect(html).toContain('/legal/privacidade.html');
  });

  it.each(['termos-de-uso', 'privacidade'])('%s identifica o endereço autorizado sem publicar CPF', (name) => {
    const html = readFileSync(resolve(root, 'legal', `${name}.html`), 'utf8');
    expect(html.replace(/\s+/g, ' ')).toContain('Avenida Jorge Montenegro Barros, nº 1200, Maceió/AL, CEP 57063-000');
    expect(html).not.toMatch(/\b\d{3}\.\d{3}\.\d{3}-\d{2}\b|\bCPF\b/);
  });

  it('informa categorias, fornecedores, direitos e retenção na privacidade', () => {
    const path = resolve(root, 'legal/privacidade.html');
    expect(existsSync(path)).toBe(true);
    const html = readFileSync(path, 'utf8');
    for (const value of ['Supabase', 'Google Cloud', 'Mercado Pago', 'STJ', '35 dias', 'statusToken']) {
      expect(html).toContain(value);
    }
    expect(html).toMatch(/transferências internacionais/i);
    expect(html).toMatch(/quinze dias/i);
    expect(html).toContain('/legal/termos-de-uso.html');
  });

  it('27/11: Mesa de trabalho com a reserva vigente, anexos só como texto e a IA conectada lendo os casos ativos', () => {
    const terms = readFileSync(resolve(root, 'legal/termos-de-uso.html'), 'utf8').replace(/\s+/g, ' ');
    const privacy = readFileSync(resolve(root, 'legal/privacidade.html'), 'utf8').replace(/\s+/g, ' ');
    for (const html of [terms, privacy]) {
      expect(html).toContain('Versão 2026-11-27.v1 · atualizada em 27 de novembro de 2026');
      expect(html).toContain('Mesa de trabalho');
      expect(html).toContain('só o texto extraído acompanha o pedido');
      expect(html).toMatch(/lê o conteúdo dos seus casos ativos/);
    }
    expect(terms).toContain('A reserva inicial é de R$ 11,50');
    expect(terms).not.toContain('R$ 5,00');
    expect(terms).toContain('R$ 20,00 por dia e R$ 100,00 por mês');
    expect(privacy).toContain('Não ativamos compartilhamento voluntário de dados para treinamento');
  });
});
