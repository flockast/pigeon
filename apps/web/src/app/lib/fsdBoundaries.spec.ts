import { readdirSync, readFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const srcRoot = resolve(process.cwd(), 'src');
const layers = ['app', 'processes', 'pages', 'widgets', 'features', 'entities', 'shared'] as const;
type Layer = (typeof layers)[number];
const rank = new Map<Layer, number>(layers.map((layer, index) => [layer, index]));

const aliasLayer = new Map<string, Layer>(layers.map((layer) => [`@${layer}`, layer]));
const importPattern = /(?:from|import|vi\.mock)\s*\(?\s*['"]([^'"]+)['"]/g;

function walk(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) return walk(path);
    return /\.(?:ts|vue)$/.test(entry.name) && !/\.spec\.ts$/.test(entry.name) ? [path] : [];
  });
}

function layerOf(path: string): Layer {
  const part = relative(srcRoot, path).split('/')[0];
  if (!layers.includes(part as Layer)) throw new Error(`Файл вне слоёв FSD: ${path}`);
  return part as Layer;
}

/** Слой импорта берётся из первого сегмента: @features/auth/login → features. */
function layerOfImport(specifier: string): Layer | null {
  const first = specifier.split('/')[0];
  return first ? aliasLayer.get(first) ?? null : null;
}

describe('FSD import boundaries', () => {
  it('импортируют только слои ниже текущего', () => {
    const violations: string[] = [];

    for (const file of walk(srcRoot)) {
      const from = layerOf(file);
      const source = readFileSync(file, 'utf8');
      const imports = [...source.matchAll(importPattern)]
        .map((match) => match[1])
        .filter((specifier): specifier is string => Boolean(specifier));

      for (const specifier of imports) {
        const to = layerOfImport(specifier);
        if (!to) continue;
        const fromRank = rank.get(from)!;
        const toRank = rank.get(to)!;
        if (toRank < fromRank) {
          violations.push(`${relative(srcRoot, file)} → ${specifier}`);
        }
      }
    }

    expect(violations).toEqual([]);
  });
});
