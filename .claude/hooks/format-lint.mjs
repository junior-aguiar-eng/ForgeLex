#!/usr/bin/env node
// PostToolUse (Edit|Write): Prettier e ESLint do projeto no arquivo alterado, com as configurações da raiz.
// Prettier formata e o ESLint corrige o que for automático; erro restante sai com código 2 para o Claude corrigir.
// Sem node_modules (sessão na nuvem antes do `pnpm install`), não faz nada.
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { isAbsolute, join, relative, resolve } from 'node:path';

const projeto = resolve(process.env.CLAUDE_PROJECT_DIR ?? process.cwd());

let entrada;
try {
  entrada = JSON.parse(readFileSync(0, 'utf8'));
} catch {
  process.exit(0);
}
const caminho = entrada?.tool_input?.file_path;
if (!caminho) process.exit(0);
const absoluto = isAbsolute(caminho) ? caminho : resolve(projeto, caminho);
const rel = relative(projeto, absoluto).split('\\').join('/');
if (rel.startsWith('..') || !existsSync(absoluto)) process.exit(0);

// O mesmo recorte de `pnpm format:check:code` e `pnpm lint`.
const formatavel =
  /^(apps|packages|tests)\/.*\.(ts|tsx)$|^scripts\/.*\.mjs$|^playwright[^/]*\.ts$|^\.claude\/hooks\/.*\.mjs$/;
const lintavel = /^(apps|packages)\/.*\.(ts|tsx)$/;
if (!formatavel.test(rel)) process.exit(0);

const prettier = join(projeto, 'node_modules', 'prettier', 'bin', 'prettier.cjs');
const eslint = join(projeto, 'node_modules', 'eslint', 'bin', 'eslint.js');
if (!existsSync(prettier)) process.exit(0);

const rodar = (bin, args) => spawnSync(process.execPath, [bin, ...args], { cwd: projeto, encoding: 'utf8' });

const formato = rodar(prettier, ['--write', '--log-level', 'warn', rel]);
if (formato.status !== 0) {
  process.stderr.write(`Prettier falhou em ${rel}:\n${formato.stderr || formato.stdout}`);
  process.exit(2);
}

if (lintavel.test(rel) && existsSync(eslint)) {
  const lint = rodar(eslint, ['--fix', '--no-warn-ignored', rel]);
  if (lint.status !== 0) {
    process.stderr.write(`ESLint encontrou problemas em ${rel}:\n${lint.stdout || lint.stderr}`);
    process.exit(2);
  }
}
process.exit(0);
