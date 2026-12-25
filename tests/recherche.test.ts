import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  searchAidesInCatalogue,
  normalizeSearchText,
  stemFrench,
} from '../src/lib/recherche.ts';
import type { Aide } from '../src/lib/supabase.ts';

function source(path: string): string {
  return readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
}

// Titres réels relevés sur l'accueil de production le 2026-12-25,
// complétés par des fiches rénovation / pièges pour les cas limites.
function aide(partial: Partial<Aide> & Pick<Aide, 'id' | 'slug' | 'titre_seo'>): Aide {
  return {
    api_id: partial.id,
    meta_description: '',
    region: 'France entière',
    secteur: 'Transition écologique, eau & énergie',
    montant_resume: '',
    contenu_markdown: 'Texte complet de la fiche.',
    lien_officiel: 'https://example.gouv.fr',
    financeurs: 'ADEME',
    created_at: '2026-12-01T00:00:00Z',
    statut: 'ouverte',
    date_ouverture: null,
    date_limite: null,
    date_verification: null,
    ...partial,
  };
}

const catalogue: Aide[] = [
  aide({
    id: 1,
    slug: 'solaire-thermique-paca',
    titre_seo: "Subvention pour étude de faisabilité solaire thermique en Provence-Alpes-Côte d'Azur",
    meta_description: 'Financez votre étude de faisabilité pour un projet de solaire thermique.',
    region: "Provence-Alpes-Côte d'Azur",
  }),
  aide({
    id: 2,
    slug: 'geothermie-paca',
    titre_seo: "Aide régionale pour les études de géothermie et thalassothermie en Provence-Alpes-Côte d'Azur",
    meta_description: 'Financez vos études de faisabilité en géothermie et thalassothermie.',
    region: "Provence-Alpes-Côte d'Azur",
  }),
  aide({
    id: 3,
    slug: 'solaire-collectif',
    titre_seo: 'Aide solaire thermique collectif : conditions et dossier',
    meta_description: 'Vos projets solaires thermiques collectifs.',
  }),
  aide({
    id: 4,
    slug: 'renovation-energetique',
    titre_seo: 'Aide à la rénovation énergétique des bâtiments tertiaires',
    meta_description: 'Rénover vos locaux : travaux éligibles et taux de prise en charge.',
    secteur: 'BTP, bâtiment & urbanisme',
  }),
  aide({
    id: 5,
    slug: 'renover-logement',
    titre_seo: 'Prime pour rénover un logement locatif',
    meta_description: 'Travaux de rénovation dans le parc privé.',
    secteur: 'BTP, bâtiment & urbanisme',
  }),
  aide({
    id: 6,
    slug: 'dechets-outre-mer',
    titre_seo: "Aide ADEME gestion des déchets en Outre-mer et Corse",
    meta_description: 'Financer vos études et projets de gestion des déchets.',
    // Piège : le mot ne doit matcher que via les six champs cherchés,
    // jamais via contenu_markdown (la RPC ne le cherche pas non plus).
    contenu_markdown: 'La géothermie et le solaire sont cités ici seulement.',
  }),
  aide({
    id: 7,
    slug: 'meta-geothermie',
    titre_seo: 'Aide aux études de faisabilité énergétique',
    meta_description: 'Études préalables, dont géothermie de surface.',
  }),
];

const slugs = (query: string) =>
  searchAidesInCatalogue(catalogue, query).map((a) => a.slug);

test('recherche : géothermie, avec ou sans accent, même résultat', () => {
  assert.deepEqual(slugs('géothermie'), ['geothermie-paca', 'meta-geothermie']);
  assert.deepEqual(slugs('geothermie'), slugs('géothermie'));
  assert.deepEqual(slugs('GÉOTHERMIE'), slugs('géothermie'));
});

test('recherche : solaire matche solaire et solaires, pas le contenu seul', () => {
  assert.deepEqual(slugs('solaire'), ['solaire-thermique-paca', 'solaire-collectif']);
  assert.deepEqual(new Set(slugs('solaires')), new Set(slugs('solaire')));
});

test('recherche : rénovation matche rénovation et rénover (racine)', () => {
  assert.deepEqual(slugs('rénovation'), ['renovation-energetique', 'renover-logement']);
  assert.deepEqual(slugs('renovation'), slugs('rénovation'));
  // Même ensemble ; l'ordre peut suivre la forme exacte cherchée
  // (phrase dans le titre d'abord), comme les ILIKE + ts_rank.
  assert.deepEqual(new Set(slugs('rénover')), new Set(slugs('rénovation')));
});

test('recherche : requête vide ou mots vides = tout le catalogue, ordre intact', () => {
  const all = catalogue.map((a) => a.slug);
  assert.deepEqual(slugs(''), all);
  assert.deepEqual(slugs('   '), all);
  assert.deepEqual(slugs('de la'), all);
});

test('recherche : plusieurs mots = ET, phrase exacte classée devant', () => {
  assert.deepEqual(slugs('solaire thermique'), [
    'solaire-thermique-paca',
    'solaire-collectif',
  ]);
  assert.deepEqual(slugs('solaire géothermie'), []);
  assert.deepEqual(slugs('"solaire thermique"'), [
    'solaire-thermique-paca',
    'solaire-collectif',
  ]);
});

test('recherche : OR et exclusion, comme websearch_to_tsquery', () => {
  assert.deepEqual(
    new Set(slugs('géothermie OR rénovation')),
    new Set(['geothermie-paca', 'meta-geothermie', 'renovation-energetique', 'renover-logement'])
  );
  assert.deepEqual(slugs('solaire -collectif'), ['solaire-thermique-paca']);
});

test('recherche : titre classé devant description seule (ts_rank titre/secteur)', () => {
  const results = slugs('géothermie');
  assert.equal(results[0], 'geothermie-paca');
  assert.equal(results[1], 'meta-geothermie');
});

test('recherche : normalisation et racinisation', () => {
  assert.equal(normalizeSearchText('Géothermie Œuvre'), 'geothermie oeuvre');
  assert.equal(stemFrench('renovation'), stemFrench('renover'));
  assert.equal(stemFrench('solaires'), stemFrench('solaire'));
  assert.equal(stemFrench('aides'), stemFrench('aide'));
});

test('recherche : la page n’appelle plus la RPC lourde', () => {
  const page = source('src/app/page.tsx');
  assert.doesNotMatch(page, /rpc\('search_aides'/);
  assert.match(page, /searchAides\(q\)/);
  const server = source('src/lib/recherche-server.ts');
  assert.match(server, /rpc\('search_aides_light'/);
  assert.match(server, /searchAidesInCatalogue/);
  assert.doesNotMatch(server, /rpc\('search_aides'/);
});

test('recherche : migration légère = colonnes listes, même périmètre, rien de cassé', () => {
  const migration = source('supabase/migrations/20261225_search_aides_light.sql');
  const supabase = source('src/lib/supabase.ts');
  const listColumns = (supabase.match(/AIDE_LIST_COLUMNS =\s*'([^']+)'/)?.[1] ?? '')
    .split(',')
    .map((c) => c.trim());

  const returnsTable = migration.match(/returns table \(([\s\S]*?)\)\s*language/)?.[1] ?? '';
  const returnedColumns = returnsTable
    .split(',')
    .map((line) => line.trim().split(/\s+/)[0])
    .filter(Boolean);
  assert.deepEqual(returnedColumns, listColumns);
  assert.doesNotMatch(returnsTable, /contenu_markdown|api_id/);

  // Même périmètre cherché que l'ancienne RPC : les six champs, pas le contenu.
  for (const field of ['titre_seo', 'meta_description', 'secteur', 'region', 'montant_resume', 'financeurs']) {
    assert.match(migration, new RegExp(`a\\.${field}`), field);
  }
  assert.doesNotMatch(migration, /a\.contenu_markdown/);
  assert.match(migration, /websearch_to_tsquery\('french', clean_query\)/);
  assert.match(migration, /ts_rank\(/);
  assert.match(migration, /grant execute on function public\.search_aides_light\(text\) to anon/);
  // L'ancienne fonction reste intacte : rollback possible.
  assert.doesNotMatch(migration, /drop function/i);
  assert.doesNotMatch(migration, /create or replace function public\.search_aides\(/);
});
