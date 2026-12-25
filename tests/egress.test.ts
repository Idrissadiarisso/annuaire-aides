import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

function source(path: string): string {
  return readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
}

function walk(dir: string): string[] {
  return readdirSync(new URL(`../${dir}`, import.meta.url), {
    withFileTypes: true,
  }).flatMap((entry) => {
    const path = join(dir, entry.name);
    return entry.isDirectory() ? walk(path) : [path];
  });
}

test('egress : les colonnes listes excluent contenu_markdown', () => {
  const supabase = source('src/lib/supabase.ts');
  const columns = supabase.match(/AIDE_LIST_COLUMNS =\s*'([^']+)'/)?.[1] ?? '';
  assert.ok(columns.length > 0, 'AIDE_LIST_COLUMNS introuvable');
  assert.doesNotMatch(columns, /contenu_markdown/);
  assert.doesNotMatch(columns, /api_id/);
  // Colonnes indispensables aux cartes, au compteur et aux filtres.
  for (const col of ['slug', 'titre_seo', 'region', 'secteur', 'statut']) {
    assert.match(columns, new RegExp(`\\b${col}\\b`));
  }
});

test('egress : la RPC lourde search_aides (fiches complètes) n’est plus appelée', () => {
  const offenders = walk('src')
    .filter((path) => /\.(ts|tsx)$/.test(path))
    .filter((path) => /\.rpc\('search_aides'/.test(source(path)));
  assert.deepEqual(offenders, []);
});

test("egress : aucun select('*') hors fiche détail (une seule ligne)", () => {
  const offenders = walk('src')
    .filter((path) => /\.(ts|tsx)$/.test(path))
    .filter((path) => path !== join('src', 'app', 'aide', '[slug]', 'page.tsx'))
    .filter((path) => source(path).includes(".select('*')"));
  assert.deepEqual(offenders, []);
});
