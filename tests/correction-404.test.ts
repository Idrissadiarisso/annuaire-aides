import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildAideHref,
  buildSitemapPaths,
  isValidAideSlug,
  normalizeRegion,
  normalizeSector,
  resolveCanonicalRegion,
  resolveCanonicalSector,
  sanitizeExternalHref,
  sanitizeHref,
} from '../src/lib/taxonomy.ts';

test('sitemap : fiche méthanisation disponible incluse une seule fois, slug invalide exclu', () => {
  const paths = buildSitemapPaths([
    {
      slug: 'aide-soutien-methanisation-nouvelle-aquitaine',
      region: 'Nouvelle-Aquitaine',
      secteur: 'Transition énergétique et économie circulaire',
      statut: 'ouverte',
      created_at: '2026-11-30T18:19:38.000Z',
    },
    {
      slug: 'aide-soutien-methanisation-nouvelle-aquitaine',
      region: 'Nouvelle-Aquitaine',
      secteur: 'Transition énergétique',
      statut: 'ouverte',
    },
    { slug: '', region: 'Corse', secteur: 'Culture', statut: 'ouverte' },
    { slug: '&', region: 'Corse', secteur: 'Culture', statut: 'ouverte' },
    { slug: 'aide-morte', region: 'Corse', secteur: 'Culture', statut: 'introuvable' },
    { slug: 'aide-cloturee', region: 'Bretagne', secteur: 'Culture', statut: 'cloturee' },
  ]);

  assert.deepEqual(
    paths.aidePaths.map((item) => item.path),
    ['/aide/aide-soutien-methanisation-nouvelle-aquitaine'],
  );
  assert.ok(paths.regionPaths.includes('/region/nouvelle-aquitaine'));
  // Aucune aide corse disponible : /region/corse n'est pas émis au sitemap.
  assert.equal(paths.regionPaths.includes('/region/corse'), false);
  assert.equal(paths.regionPaths.includes('/region/bretagne'), false);
});

test('régions composites : pas de fausse page Corse au sitemap, page canonique routable', () => {
  assert.equal(normalizeRegion('Rhône-Méditerranée et Corse'), 'Multi-régions');
  assert.equal(normalizeRegion('Outre-Mer et Corse'), 'Multi-régions');
  assert.equal(normalizeRegion('Bassin Adour-Garonne'), 'Multi-régions');
  assert.equal(normalizeRegion('Corse'), 'Corse');

  const paths = buildSitemapPaths([
    {
      slug: 'programme-seize-economies-energie-outre-mer-corse',
      region: 'Outre-Mer et Corse',
      secteur: "Transition énergétique et économies d'énergie",
      statut: 'ouverte',
    },
    {
      slug: 'aide-solidarite-internationale-eau-rhone-mediterranee',
      region: 'Rhône-Méditerranée et Corse',
      secteur: 'International',
      statut: 'ouverte',
    },
  ]);
  assert.equal(paths.regionPaths.includes('/region/corse'), false);
  assert.ok(paths.regionPaths.includes('/region/multi-regions'));

  // La page territoire canonique existe même sans aide corse.
  assert.equal(resolveCanonicalRegion('corse'), 'Corse');
  assert.equal(resolveCanonicalRegion('massif-central'), null);
  assert.equal(resolveCanonicalRegion('bassin-adour-garonne'), null);
});

test('secteurs composites : sitemap canonique uniquement, anciens slugs en 404', () => {
  const paths = buildSitemapPaths([
    {
      slug: 'aide-peche',
      region: 'Bretagne',
      secteur: 'Pêche, aquaculture et circuits courts',
      statut: 'ouverte',
    },
    {
      slug: 'aide-support',
      region: 'Bretagne',
      secteur: 'Fonctions support, appui méthodologique',
      statut: 'ouverte',
    },
  ]);

  assert.ok(paths.secteurPaths.length > 0);
  for (const path of paths.secteurPaths) {
    assert.match(path, /^\/secteur\/[a-z0-9]+(?:-[a-z0-9]+)*$/);
    assert.equal(path.includes('peche-aquaculture'), false);
    assert.equal(path.includes('fonctions-support'), false);
  }
  assert.equal(
    resolveCanonicalSector('peche-aquaculture-et-circuits-courts'),
    null,
  );
  assert.equal(
    resolveCanonicalSector('transition-ecologique-eau-energie'),
    'Transition écologique, eau & énergie',
  );
  assert.equal(
    normalizeSector('Transition écologique, économie sociale et développement'),
    'Transition écologique, eau & énergie',
  );
});

test('liens parasites : /& et /$ ne sont jamais générés', () => {
  assert.equal(sanitizeHref('/&'), null);
  assert.equal(sanitizeHref('/$'), null);
  assert.equal(sanitizeHref('&'), null);
  assert.equal(sanitizeHref('$'), null);
  assert.equal(sanitizeHref(''), null);
  assert.equal(sanitizeHref(null), null);
  assert.equal(sanitizeHref('javascript:alert(1)'), null);
  assert.equal(sanitizeHref('//evil.example/path'), null);
  assert.equal(sanitizeHref('/aide/'), null);
  assert.equal(sanitizeHref('/region/corse'), '/region/corse');
  assert.equal(
    sanitizeHref('/aide/aide-soutien-methanisation-nouvelle-aquitaine'),
    '/aide/aide-soutien-methanisation-nouvelle-aquitaine',
  );
  assert.equal(
    sanitizeExternalHref('https://example.gouv.fr/aide'),
    'https://example.gouv.fr/aide',
  );
  assert.equal(sanitizeExternalHref('/&'), null);
  assert.equal(buildAideHref(''), '/');
  assert.equal(buildAideHref('&'), '/');
  assert.equal(buildAideHref('aide-valide'), '/aide/aide-valide');
  assert.equal(isValidAideSlug('aide-valide-2026'), true);
  assert.equal(isValidAideSlug('Aide Valide'), false);
});
