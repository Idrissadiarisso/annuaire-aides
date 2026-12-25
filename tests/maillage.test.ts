import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import {
  getMetier,
  METIERS,
  metiersPertinentsPourAide,
  syntheseMaillageListe,
  SEUIL_METIER_LISTE,
} from '../src/lib/artisans.ts';
import {
  echeanceProche,
  fraicheurCatalogue,
} from '../src/lib/echeances.ts';
import type { Aide } from '../src/lib/supabase.ts';

const MAINTENANT = new Date('2026-12-25T12:00:00.000Z');

let nextId = 1;
function aide(overrides: Partial<Aide>): Aide {
  const id = nextId++;
  return {
    id,
    api_id: id,
    titre_seo: 'Aide entreprise investissement équipement',
    slug: `aide-${id}`,
    meta_description: 'Aide pour entreprise artisan investissement équipement.',
    region: 'France entière',
    secteur: 'Artisanat et commerce',
    montant_resume: 'Jusqu’à 30 %',
    contenu_markdown: '',
    lien_officiel: 'https://example.gouv.fr/aide',
    financeurs: 'Région',
    created_at: '2026-12-01T00:00:00.000Z',
    statut: 'ouverte',
    date_ouverture: null,
    date_limite: null,
    date_verification: '2026-12-21T00:00:00.000Z',
    ...overrides,
  };
}

function metiers(...slugs: string[]) {
  return slugs.map((slug) => {
    const metier = getMetier(slug);
    assert.ok(metier, slug);
    return metier;
  });
}

test('maillage : lien échéances seulement si date limite réelle proche', () => {
  assert.equal(
    echeanceProche(aide({ date_limite: '2027-01-15' }), MAINTENANT),
    21,
  );
  assert.equal(
    echeanceProche(aide({ date_limite: '2026-12-25' }), MAINTENANT),
    0,
  );
  // Hors horizon, passée, absente, invalide ou non ouverte : aucun lien.
  assert.equal(echeanceProche(aide({ date_limite: '2027-06-30' }), MAINTENANT), null);
  assert.equal(echeanceProche(aide({ date_limite: '2026-12-01' }), MAINTENANT), null);
  assert.equal(echeanceProche(aide({ date_limite: null }), MAINTENANT), null);
  assert.equal(echeanceProche(aide({ date_limite: 'pas-une-date' }), MAINTENANT), null);
  assert.equal(
    echeanceProche(
      aide({ date_limite: '2027-01-15', statut: 'a_venir' }),
      MAINTENANT,
    ),
    null,
  );
  assert.equal(
    echeanceProche(
      aide({ date_limite: '2027-01-15', statut: 'cloturee' }),
      MAINTENANT,
    ),
    null,
  );
});

test('maillage : lien métier seulement sur signal activité réel', () => {
  const qualifies = metiers('couvreurs', 'chauffagistes', 'artisans-batiment');

  const toiture = aide({
    titre_seo: 'Aide toiture photovoltaïque pour entreprise',
    secteur: 'Bâtiment',
  });
  const pertinents = metiersPertinentsPourAide(toiture, qualifies);
  assert.ok(pertinents.some((p) => p.metier.slug === 'couvreurs'));
  assert.equal(
    pertinents.some((p) => p.metier.slug === 'chauffagistes'),
    false,
  );

  // Aide générique entreprise : utile en page métier, mais aucun lien
  // métier depuis la fiche (hors sujet pour les autres lecteurs).
  const generique = aide({});
  assert.deepEqual(metiersPertinentsPourAide(generique, qualifies), []);

  // Hors sujet malgré le mot « couverture » : exclusion existante.
  const couverture4g = aide({
    titre_seo: 'Améliorer la couverture 4G en Outre-mer pour entreprise',
    secteur: 'Numérique',
  });
  assert.deepEqual(metiersPertinentsPourAide(couverture4g, qualifies), []);

  // Collectivités : jamais de lien métier artisan.
  const collectivite = aide({
    titre_seo: 'Aide toiture pour collectivités',
    secteur: 'Collectivités',
  });
  assert.deepEqual(metiersPertinentsPourAide(collectivite, qualifies), []);

  // Métier non qualifié (page inexistante) : jamais lié, même pertinent.
  const plomberie = aide({
    titre_seo: 'Aide plomberie sanitaire pour entreprise',
    secteur: 'Bâtiment',
  });
  // (artisans-batiment écarté ici : le secteur Bâtiment le concerne
  // légitimement ; on isole le métier non qualifié plombiers.)
  assert.deepEqual(
    metiersPertinentsPourAide(plomberie, metiers('couvreurs', 'chauffagistes')),
    [],
  );
  assert.ok(
    metiersPertinentsPourAide(plomberie, metiers('plombiers')).length > 0,
  );
});

test('maillage : synthèse liste au seuil, rien sans signal', () => {
  const qualifies = metiers('couvreurs', 'chauffagistes');
  const toiture = () =>
    aide({
      titre_seo: 'Aide toiture rénovation pour entreprise',
      secteur: 'Bâtiment',
      date_limite: '2027-01-15',
    });

  const sousSeuil = syntheseMaillageListe(
    Array.from({ length: SEUIL_METIER_LISTE - 1 }, toiture),
    qualifies,
    MAINTENANT,
  );
  assert.equal(sousSeuil.echeancesProches, SEUIL_METIER_LISTE - 1);
  assert.deepEqual(sousSeuil.metiers, []);

  const auSeuil = syntheseMaillageListe(
    Array.from({ length: SEUIL_METIER_LISTE }, toiture),
    qualifies,
    MAINTENANT,
  );
  assert.equal(auSeuil.metiers[0]?.metier.slug, 'couvreurs');
  assert.equal(auSeuil.metiers[0]?.count, SEUIL_METIER_LISTE);

  // Liste culture/santé sans échéance : aucun lien proposé.
  const horsSujet = syntheseMaillageListe(
    [
      aide({
        titre_seo: 'Aide festival de cinéma pour associations',
        secteur: 'Culture',
      }),
      aide({
        titre_seo: 'Subvention hôpital et santé publique',
        secteur: 'Santé',
      }),
    ],
    qualifies,
    MAINTENANT,
  );
  assert.equal(horsSujet.echeancesProches, 0);
  assert.deepEqual(horsSujet.metiers, []);
});

test('maillage : fraîcheur catalogue calculée, dates futures ignorées', () => {
  const fraicheur = fraicheurCatalogue(
    [
      aide({ date_verification: '2026-12-24T00:00:00.000Z' }),
      aide({
        date_verification: '2026-11-01T00:00:00.000Z',
        date_limite: '2027-01-15',
      }),
      aide({ statut: 'a_venir', date_verification: null }),
      aide({ statut: 'introuvable', date_verification: '2027-06-01T00:00:00.000Z' }),
      aide({ statut: 'cloturee', date_verification: 'invalide' }),
    ],
    MAINTENANT,
  );
  assert.equal(fraicheur.total, 5);
  assert.equal(fraicheur.ouvertes, 2);
  assert.equal(fraicheur.aVenir, 1);
  assert.equal(fraicheur.retirees, 2);
  assert.equal(fraicheur.avecDateVerification, 2);
  assert.equal(fraicheur.derniereVerification, '2026-12-24T00:00:00.000Z');
  assert.equal(fraicheur.verifiees30Jours, 1);
  assert.equal(fraicheur.ouvertesSansDateLimite, 1);

  const vide = fraicheurCatalogue([], MAINTENANT);
  assert.equal(vide.total, 0);
  assert.equal(vide.derniereVerification, null);
});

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

test('maillage : liens branchés sur signaux, catalogue partagé, aucune requête en plus', () => {
  const fiche = source('src/app/aide/[slug]/page.tsx');
  assert.match(fiche, /echeanceProche\(currentAide/);
  assert.match(fiche, /metiersPertinentsPourAide\(/);
  assert.match(fiche, /getCatalogueAides\(\)/);
  // Plus de pool séparé ni de repli similaires hors sujet.
  assert.doesNotMatch(fiche, /getSimilarCandidates/);
  assert.doesNotMatch(fiche, /\.\.\.allCandidates/);

  for (const path of [
    'src/app/region/[slug]/page.tsx',
    'src/app/secteur/[slug]/page.tsx',
  ]) {
    const code = source(path);
    assert.match(code, /syntheseMaillageListe\(/, path);
    assert.match(code, /<MaillageListe/, path);
    assert.doesNotMatch(code, /\.from\('aides'\)/, path);
  }

  const methode = source('src/app/methode/page.tsx');
  assert.match(methode, /fraicheurCatalogue\(await getCatalogueAides\(\)/);
  assert.match(methode, /fraicheur\.total > 0/);
  assert.match(methode, /cacheLife\('weeks'\)/);

  // Actif échéances relié depuis header et footer.
  assert.match(source('src/components/SiteHeader.tsx'), /href="\/echeances"/);
  assert.match(source('src/app/layout.tsx'), /href="\/echeances"/);
});

test('confiance : données structurées limitées à breadcrumb, Organization, WebSite', () => {
  const types = new Set<string>();
  for (const path of walk('src').filter((p) => /\.(ts|tsx)$/.test(p))) {
    const code = source(path);
    assert.doesNotMatch(
      code,
      /aggregateRating|ratingValue|reviewCount|'Review'|"Review"/,
      path,
    );
    for (const match of code.matchAll(/'@type':\s*'([A-Za-z]+)'/g)) {
      types.add(match[1]);
    }
  }
  assert.deepEqual(
    [...types].sort(),
    ['BreadcrumbList', 'ListItem', 'Organization', 'WebSite'],
  );
});

test('maillage : tous les métiers définis restent liables seulement via qualification', () => {
  // Garde-fou : la logique de lien ne doit jamais recevoir METIERS en
  // bloc depuis une page (pages non qualifiées = 404).
  for (const path of walk('src/app').filter((p) => p.endsWith('.tsx'))) {
    assert.doesNotMatch(source(path), /metiersPertinentsPourAide\([^)]*METIERS/, path);
    assert.doesNotMatch(source(path), /syntheseMaillageListe\([^)]*METIERS/, path);
  }
  assert.ok(METIERS.length > 0);
});
