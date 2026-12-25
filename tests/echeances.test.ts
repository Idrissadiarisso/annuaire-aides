import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { syntheseEcheances, joursRestants } from '../src/lib/echeances.ts';
import type { Aide } from '../src/lib/supabase.ts';
import { normalizeRegion, normalizeSector } from '../src/lib/taxonomy.ts';

function aide(partiel: Partial<Aide>): Aide {
  return {
    id: 1,
    api_id: 1,
    titre_seo: 'Aide test',
    slug: 'aide-test',
    meta_description: '',
    region: 'France entière',
    secteur: 'BTP',
    montant_resume: '',
    contenu_markdown: '',
    lien_officiel: 'https://example.gouv.fr',
    financeurs: '',
    created_at: '2026-12-01T00:00:00Z',
    statut: 'ouverte',
    date_ouverture: null,
    date_limite: null,
    date_verification: null,
    ...partiel,
  };
}

const maintenant = new Date('2026-12-25T12:00:00Z');

test('échéances : horizons 7/30/90, tri par date, mortes et passées exclues', () => {
  const synthese = syntheseEcheances(
    [
      aide({ id: 1, slug: 'a', date_limite: '2026-12-28' }),
      aide({ id: 2, slug: 'b', date_limite: '2027-01-20' }),
      aide({ id: 3, slug: 'c', date_limite: '2027-03-01' }),
      aide({ id: 4, slug: 'd', date_limite: '2026-12-20' }),
      aide({ id: 5, slug: 'e', date_limite: '2026-12-27', statut: 'introuvable' }),
      aide({ id: 6, slug: 'f', date_limite: null }),
      aide({ id: 7, slug: 'g', date_limite: '2027-06-01' }),
    ],
    maintenant,
  );
  assert.equal(synthese.total7Jours, 1);
  assert.equal(synthese.total30Jours, 2);
  assert.equal(synthese.total90Jours, 3);
  assert.equal(synthese.horizons[0].aides[0].slug, 'a');
  assert.equal(synthese.ouvertesSansDateLimite, 1);
  assert.equal(joursRestants('2026-12-25', maintenant), 0);
  assert.equal(joursRestants(null, maintenant), null);
});

test('échéances : garde-fous page, quota et sitemap', () => {
  const page = readFileSync(new URL('../src/app/echeances/page.tsx', import.meta.url), 'utf8');
  assert.match(page, /cacheLife\('days'\)/);
  assert.match(page, /Plus que/);
  const catalogue = readFileSync(new URL('../src/lib/catalogue.ts', import.meta.url), 'utf8');
  assert.match(catalogue, /cacheLife\('days'\)/);
  const fiche = readFileSync(new URL('../src/app/aide/[slug]/page.tsx', import.meta.url), 'utf8');
  assert.match(fiche, /cacheLife\('weeks'\)/);
  assert.doesNotMatch(fiche, /cacheLife\('days'\)/);
  assert.doesNotMatch(page, /revalidate:\s*300|select\('\*'\)/);
  assert.match(page, /getCatalogueAides/);
  assert.match(page, /Site privé d’information, non officiel/);
  assert.match(page, /Site officiel \(gratuit\)/);
  assert.doesNotMatch(page, /39 €|Commander/);
  const sitemap = readFileSync(new URL('../src/app/sitemap.ts', import.meta.url), 'utf8');
  assert.match(sitemap, /\/echeances/);
});

test('échéances : répartition regroupée par libellé normalisé, sommes = total 90 jours', () => {
  const synthese = syntheseEcheances(
    [
      aide({ id: 1, slug: 'a', date_limite: '2027-01-10', secteur: 'Environnement', region: 'National' }),
      aide({ id: 2, slug: 'b', date_limite: '2027-01-12', secteur: 'Énergie', region: 'France entière' }),
      aide({ id: 3, slug: 'c', date_limite: '2027-02-01', secteur: 'Transition écologique', region: 'Rhône-Méditerranée et Corse' }),
      aide({ id: 4, slug: 'd', date_limite: '2027-02-05', secteur: 'Culture', region: 'Outre-Mer et Corse' }),
      aide({ id: 5, slug: 'e', date_limite: '2027-03-01', secteur: 'BTP', region: 'Bretagne' }),
    ],
    maintenant,
    { secteur: normalizeSector, region: normalizeRegion },
  );
  assert.equal(synthese.total90Jours, 5);
  // Un seul libellé par secteur/région normalisés, pas de doublon d'affichage.
  assert.equal(new Set(synthese.parSecteur.map((s) => s.secteur)).size, synthese.parSecteur.length);
  assert.equal(new Set(synthese.parRegion.map((r) => r.region)).size, synthese.parRegion.length);
  assert.deepEqual(synthese.parSecteur[0], { secteur: 'Transition écologique, eau & énergie', count: 3 });
  assert.deepEqual(synthese.parRegion[0], { region: 'France entière', count: 2 });
  assert.deepEqual(
    synthese.parRegion.find((r) => r.region === 'Multi-régions'),
    { region: 'Multi-régions', count: 2 },
  );
  // Sommes égales au total, tri décroissant.
  assert.equal(synthese.parSecteur.reduce((n, s) => n + s.count, 0), synthese.total90Jours);
  assert.equal(synthese.parRegion.reduce((n, r) => n + r.count, 0), synthese.total90Jours);
  for (const liste of [synthese.parSecteur, synthese.parRegion]) {
    const counts = liste.map((x) => x.count);
    assert.deepEqual(counts, [...counts].sort((a, b) => b - a));
  }
  // La page affiche la répartition complète, sans troncature qui fausse les sommes.
  const page = readFileSync(new URL('../src/app/echeances/page.tsx', import.meta.url), 'utf8');
  assert.doesNotMatch(page, /parSecteur\.slice|parRegion\.slice/);
});
