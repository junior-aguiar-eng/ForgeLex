#!/usr/bin/env node
// PreToolUse: bloqueia escrita em caminhos que agente nunca edita e comandos que leem segredos ou empurram para o main.
// Complementa as regras de .claude/settings.json (regras de prefixo de Bash não são fronteira de segurança).
// Saída 2 bloqueia a chamada e o stderr vira o motivo para o Claude. Sem dependências: roda antes do `pnpm install`.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { isAbsolute, relative, resolve } from 'node:path';

const projeto = resolve(process.env.CLAUDE_PROJECT_DIR ?? process.cwd());

/** Caminhos (relativos à raiz, com /) que nenhum agente escreve. */
const PROTEGIDOS = [
  [/(^|\/)\.env(\.(?!example$)[^/]*)?$/, 'arquivo de ambiente com segredos (.env*); só .env.example é editável'],
  [/\.(pem|key|p12|pfx)$/i, 'chave ou certificado'],
  [/(^|\/)(credentials|service-account)[^/]*\.json$/i, 'credencial'],
  [/(^|\/)\.claude\/settings\.local\.json$/, 'configuração pessoal fora do git; edite à mão'],
  [/(^|\/)(node_modules|dist|build|coverage|playwright-report|test-results)\//, 'artefato de build ou dependência'],
  [/\.tsbuildinfo$/, 'artefato de build'],
  [/^pnpm-lock\.yaml$/, 'lockfile: altere só pelo pnpm'],
  [/^patches\//, 'patch com hash fixado pelo pnpm'],
  [/^docs\/architecture\/(evidence|fixtures)\//, 'evidência ou fixture original com bytes preservados'],
  [/^tests\/fixtures\/catalog-lot1\//, 'dados originais do catálogo capturado'],
  [/^\.git\//, 'repositório git'],
];

function bloquear(motivo) {
  process.stderr.write(`Bloqueado pelo hook do projeto (.claude/hooks/guard.mjs): ${motivo}\n`);
  process.exit(2);
}

function relativoAoProjeto(caminho) {
  const absoluto = isAbsolute(caminho) ? caminho : resolve(projeto, caminho);
  return relative(projeto, absoluto).split('\\').join('/');
}

function conferirEscrita(caminho) {
  if (!caminho) return;
  const rel = relativoAoProjeto(caminho);
  if (rel.startsWith('..')) return; // fora do projeto: as permissões do Claude Code decidem
  for (const [padrao, motivo] of PROTEGIDOS) if (padrao.test(rel)) bloquear(`${rel}: ${motivo}.`);
}

function branchAtual() {
  try {
    return execFileSync('git', ['rev-parse', '--abbrev-ref', 'HEAD'], { cwd: projeto, encoding: 'utf8' }).trim();
  } catch {
    return '';
  }
}

function conferirComando(comando) {
  if (!comando) return;
  const leitura =
    /\b(cat|type|more|less|head|tail|bat|sed|awk|grep|rg|findstr|strings|base64|xxd|od|cp|copy|scp|Get-Content|gc|Select-String|Copy-Item|Import-Csv)\b/i;
  const env = /(^|[\s'"=/\\])\.env(?!\.example\b)(\.[\w.-]+)?\b/;
  if (leitura.test(comando) && env.test(comando)) bloquear('leitura ou cópia de .env*; cite só o nome da variável.');
  if (/\bgcloud\s+secrets\s+versions\s+access\b/.test(comando)) bloquear('leitura de segredo do Secret Manager.');

  for (const parte of comando.split(/&&|\|\||;|\|/)) {
    const push = parte.trim().match(/^git\s+push\b(.*)$/);
    if (!push) continue;
    const args = push[1];
    if (/(^|\s)(--force\b|--force-with-lease\b|-f\b|\+)/.test(args)) bloquear('git push forçado.');
    if (/(^|[\s:/])(main|master)(\s|$)/.test(args)) bloquear('push para main/master; o main só recebe PR.');
    const refs = args.split(/\s+/).filter((a) => a && !a.startsWith('-'));
    if (refs.length <= 1 && ['main', 'master'].includes(branchAtual())) {
      bloquear('push estando no main/master; crie uma branch (git checkout -b) e abra PR.');
    }
  }
}

let entrada;
try {
  entrada = JSON.parse(readFileSync(0, 'utf8'));
} catch {
  process.exit(0);
}
const { tool_name: ferramenta, tool_input: dados = {} } = entrada;
if (['Edit', 'Write', 'MultiEdit', 'NotebookEdit'].includes(ferramenta))
  conferirEscrita(dados.file_path ?? dados.notebook_path);
if (['Bash', 'PowerShell'].includes(ferramenta)) conferirComando(dados.command);
process.exit(0);
