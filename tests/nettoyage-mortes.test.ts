import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CANONICAL_REGIONS,
  CANONICAL_SECTORS,
  REGION_SLUG_ALIASES,
  SECTOR_SLUG_ALIASES,
  buildSitemapPaths,
  categorieVideADeindexer,
  exclureFichesMortes,
  resolveCanonicalRegion,
  resolveCanonicalSector,
  resolveRegionAlias,
  resolveSectorAlias,
  toCategorySlug,
} from '../src/lib/taxonomy.ts';

// Nettoyage fiches mortes et redirections (2026-12-25).
// État base vérifié en lecture seule : 864 fiches, 831 ouvertes,
// 28 à venir, 5 introuvables, 0 clôturée.

test('alias redirections : explicites, cibles canoniques, aucune collision', () => {
  const slugsRegions = new Set(CANONICAL_REGIONS.map(toCategorySlug));
  const slugsSecteurs = new Set(CANONICAL_SECTORS.map(toCategorySlug));

  for (const [alias, cible] of Object.entries(REGION_SLUG_ALIASES)) {
    assert.ok(CANONICAL_REGIONS.includes(cible), `cible région ${alias}`);
    assert.equal(slugsRegions.has(alias), false, `collision région ${alias}`);
    assert.equal(resolveRegionAlias(alias), cible);
  }
  for (const [alias, cible] of Object.entries(SECTOR_SLUG_ALIASES)) {
    assert.ok(CANONICAL_SECTORS.includes(cible), `cible secteur ${alias}`);
    assert.equal(slugsSecteurs.has(alias), false, `collision secteur ${alias}`);
    assert.equal(resolveSectorAlias(alias), cible);
  }
  // Slug inconnu : pas d'alias, pas de canonique, donc vrai 404 côté page.
  assert.equal(resolveRegionAlias('slug-invente-xyz'), null);
  assert.equal(resolveCanonicalRegion('slug-invente-xyz'), null);
  assert.equal(resolveSectorAlias('slug-invente-xyz'), null);
  assert.equal(resolveCanonicalSector('slug-invente-xyz'), null);
});

test('recherche : mortes exclues même sans colonne statut dans le résultat', () => {
  const catalogue = [
    { slug: 'aide-vivante', statut: 'ouverte' },
    { slug: 'aide-morte', statut: 'introuvable' },
    { slug: 'aide-cloturee', statut: 'cloturee' },
    { slug: 'aide-a-venir', statut: 'a_venir' },
  ];
  // Résultats RPC sans statut (filet catalogue) puis avec statut.
  const sansStatut = catalogue.map(({ slug }) => ({ slug }));
  assert.deepEqual(
    exclureFichesMortes(sansStatut, catalogue).map((r) => r.slug),
    ['aide-vivante', 'aide-a-venir'],
  );
  assert.deepEqual(
    exclureFichesMortes(catalogue, []).map((r) => r.slug),
    ['aide-vivante', 'aide-a-venir'],
  );
  // Catalogue vide (panne) + statut absent : rien n'est exclu à tort,
  // le comportement reste celui d'avant le filet.
  assert.equal(exclureFichesMortes(sansStatut, []).length, 4);
});

test('sitemap : une région alimentée seulement par des mortes est absente', () => {
  const paths = buildSitemapPaths([
    { slug: 'morte-corse', region: 'Corse', secteur: 'Culture', statut: 'introuvable' },
    { slug: 'vivante-bretagne', region: 'Bretagne', secteur: 'Culture', statut: 'ouverte' },
  ]);
  assert.equal(paths.regionPaths.includes('/region/corse'), false);
  assert.ok(paths.regionPaths.includes('/region/bretagne'));
  assert.deepEqual(
    paths.aidePaths.map((p) => p.path),
    ['/aide/vivante-bretagne'],
  );
});

test('catégorie vide : noindex seulement si catalogue chargé et zéro aide', () => {
  assert.equal(categorieVideADeindexer(0, 864), true); // Corse, Outre-mer
  assert.equal(categorieVideADeindexer(1, 864), false);
  assert.equal(categorieVideADeindexer(314, 864), false);
  // Panne de lecture du catalogue : ne jamais désindexer à tort.
  assert.equal(categorieVideADeindexer(0, 0), false);
});
