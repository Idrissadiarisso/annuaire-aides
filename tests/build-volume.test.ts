import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

function source(path: string): string {
  return readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
}

// Échec de build Vercel du 2026-12-22 : génération statique 977/1017
// puis « RangeError: Invalid string length at stringify ». Cause : le
// catalogue était rechargé et sérialisé par chaque page liste, et les
// 101 pages département noindex (~340 cartes chacune) étaient toutes
// pré-générées. Ces garde-fous empêchent de réintroduire ce volume.

test('build : les départements noindex ne sont pas pré-générés', () => {
  const dept = source('src/app/departement/[slug]/page.tsx');
  assert.match(dept, /return \[\{ slug: DEPARTEMENTS\[0\]\.slug \}\];/);
  assert.doesNotMatch(dept, /DEPARTEMENTS\.map\(\(dept\) => \(\{\s*slug: dept\.slug/);
});

test('build : les pages listes passent par le catalogue partagé', () => {
  for (const path of [
    'src/app/region/[slug]/page.tsx',
    'src/app/secteur/[slug]/page.tsx',
    'src/app/departement/[slug]/page.tsx',
    'src/lib/artisans-server.ts',
    'src/app/sitemap.ts',
  ]) {
    const code = source(path);
    assert.match(code, /getCatalogueAides/, path);
    assert.doesNotMatch(code, /\.select\(AIDE_LIST_COLUMNS\)/, path);
  }
  const catalogue = source('src/lib/catalogue.ts');
  assert.match(catalogue, /'use cache'/);
  assert.match(catalogue, /\.select\(AIDE_LIST_COLUMNS\)/);
});

test('build : les cartes des pages listes sont plafonnées', () => {
  for (const path of [
    'src/app/region/[slug]/page.tsx',
    'src/app/secteur/[slug]/page.tsx',
    'src/app/departement/[slug]/page.tsx',
  ]) {
    const code = source(path);
    assert.match(code, /aides\.slice\(0, MAX_CARTES_LISTE\)\.map/, path);
    assert.doesNotMatch(code, /\{aides\.map\(\(aide\)/, path);
  }
});

test('build : les similaires des fiches passent par le catalogue partagé', () => {
  const fiche = source('src/app/aide/[slug]/page.tsx');
  // Catalogue déjà chargé par le layout : aucune requête pool séparée,
  // et similaires restreints au même secteur (pas de repli hors sujet).
  assert.match(fiche, /const catalogue = await getCatalogueAides\(\)/);
  assert.doesNotMatch(fiche, /getSimilarCandidates/);
  assert.doesNotMatch(fiche, /\.\.\.allCandidates/);
});
