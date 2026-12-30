import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import ts from 'typescript';
import { describe, expect, it } from 'vitest';

const apiSrcDir = dirname(fileURLToPath(import.meta.url));
const apiRootDir = resolve(apiSrcDir, '..');

function collectProductionSourceFiles(dir: string): string[] {
  const files: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const fullPath = join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...collectProductionSourceFiles(fullPath));
    } else if (entry.name.endsWith('.ts') && !entry.name.endsWith('.test.ts') && !entry.name.endsWith('.d.ts')) {
      files.push(fullPath);
    }
  }
  return files;
}

function toPackageName(specifier: string): string | null {
  if (specifier.startsWith('.') || specifier.startsWith('/') || specifier.startsWith('node:')) {
    return null;
  }
  if (specifier.startsWith('@')) {
    const [scope, name] = specifier.split('/');
    return scope && name ? `${scope}/${name}` : specifier;
  }
  return specifier.split('/')[0] ?? null;
}

function extractRuntimePackageImports(filePath: string): string[] {
  const source = readFileSync(filePath, 'utf8');
  const sourceFile = ts.createSourceFile(filePath, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
  const packages = new Set<string>();

  const recordSpecifier = (specifier: string): void => {
    const pkgName = toPackageName(specifier);
    if (pkgName) packages.add(pkgName);
  };

  const visit = (node: ts.Node): void => {
    if (ts.isImportDeclaration(node) && ts.isStringLiteral(node.moduleSpecifier)) {
      const clause = node.importClause;
      const isTypeOnly =
        clause !== undefined &&
        (clause.isTypeOnly ||
          (clause.name === undefined &&
            clause.namedBindings !== undefined &&
            ts.isNamedImports(clause.namedBindings) &&
            clause.namedBindings.elements.length > 0 &&
            clause.namedBindings.elements.every((el) => el.isTypeOnly)));
      if (!isTypeOnly) {
        recordSpecifier(node.moduleSpecifier.text);
      }
    } else if (
      ts.isExportDeclaration(node) &&
      !node.isTypeOnly &&
      node.moduleSpecifier !== undefined &&
      ts.isStringLiteral(node.moduleSpecifier)
    ) {
      const isAllTypeOnly =
        node.exportClause !== undefined &&
        ts.isNamedExports(node.exportClause) &&
        node.exportClause.elements.length > 0 &&
        node.exportClause.elements.every((el) => el.isTypeOnly);
      if (!isAllTypeOnly) {
        recordSpecifier(node.moduleSpecifier.text);
      }
    } else if (
      ts.isCallExpression(node) &&
      node.expression.kind === ts.SyntaxKind.ImportKeyword &&
      node.arguments.length > 0 &&
      ts.isStringLiteral(node.arguments[0]!)
    ) {
      recordSpecifier(node.arguments[0]!.text);
    }

    ts.forEachChild(node, visit);
  };

  visit(sourceFile);
  return [...packages];
}

describe('apps/api runtime dependencies', () => {
  it('declares every external or workspace runtime import in package.json dependencies (so pnpm deploy --prod includes it)', () => {
    const pkg = JSON.parse(readFileSync(join(apiRootDir, 'package.json'), 'utf8')) as {
      dependencies?: Record<string, string>;
    };
    const declaredDependencies = new Set(Object.keys(pkg.dependencies ?? {}));

    const missing: Array<{ file: string; packageName: string }> = [];
    for (const filePath of collectProductionSourceFiles(apiSrcDir)) {
      for (const packageName of extractRuntimePackageImports(filePath)) {
        if (!declaredDependencies.has(packageName)) {
          missing.push({
            file: relative(apiRootDir, filePath).replaceAll('\\', '/'),
            packageName,
          });
        }
      }
    }

    expect(missing).toEqual([]);
  });
});
