import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { libelleMois, syntheseBarometre } from '../src/lib/barometre.ts';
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
const options = {
  secteur: normalizeSector,
  region: normalizeRegion,
  metiers: [
    { slug: 'couvreurs', label: 'Couvreurs', displayedCount: 16, activityCount: 20 },
    { slug: 'chauffagistes', label: 'Chauffagistes', displayedCount: 22, activityCount: 25 },
  ],
};

test('baromètre : totaux exacts, introuvables/clôturées comptées, échéances cumulatives', () => {
  const synthese = syntheseBarometre(
    [
      aide({ id: 1, slug: 'a', secteur: 'BTP', region: 'Bretagne', date_limite: '2027-01-10' }),
      aide({ id: 2, slug: 'b', secteur: 'Environnement', region: 'National', date_limite: '2027-02-15' }),
      aide({ id: 3, slug: 'c', secteur: 'Énergie', region: 'France entière', date_limite: '2027-03-20' }),
      aide({ id: 4, slug: 'd', secteur: 'Culture', region: 'Bretagne', date_limite: null }),
      aide({ id: 5, slug: 'e', secteur: 'BTP', region: 'Bretagne', date_limite: '2026-12-01' }),
      aide({ id: 6, slug: 'f', statut: 'a_venir', date_limite: '2027-01-05' }),
      aide({ id: 7, slug: 'g', statut: 'introuvable', date_limite: '2027-01-05' }),
      aide({ id: 8, slug: 'h', statut: 'cloturee' }),
      aide({ id: 9, slug: 'i', statut: null }),
    ],
    maintenant,
    options,
  );

  assert.equal(synthese.moisLabel, 'décembre 2026');
  assert.equal(synthese.totalFiches, 9);
  assert.equal(synthese.ouvertes, 5);
  assert.equal(synthese.aVenir, 1);
  assert.equal(synthese.introuvables, 1);
  assert.equal(synthese.cloturees, 1);
  assert.equal(synthese.statutInconnu, 1);
  // Décomposition exacte du total, aucun statut perdu.
  assert.equal(
    synthese.ouvertes +
      synthese.aVenir +
      synthese.introuvables +
      synthese.cloturees +
      synthese.statutInconnu,
    synthese.totalFiches,
  );
  // Échéances cumulatives, ouvertes uniquement : à venir et
  // introuvables avec date proche ne gonflent pas les compteurs.
  assert.equal(synthese.ferment30Jours, 1);
  assert.equal(synthese.ferment60Jours, 2);
  assert.equal(synthese.ferment90Jours, 3);
  assert.equal(synthese.ouvertesSansDateLimite, 1);
  assert.equal(synthese.partSansDateLimite, 20);
  assert.equal(synthese.ouvertesDateLimitePassee, 1);
  assert.deepEqual(synthese.metiers, options.metiers);
});

test('baromètre : répartitions regroupées par libellé normalisé, sommes = ouvertes', () => {
  const synthese = syntheseBarometre(
    [
      aide({ id: 1, slug: 'a', secteur: 'BTP', region: 'Bretagne' }),
      aide({ id: 2, slug: 'b', secteur: 'Environnement', region: 'National' }),
      aide({ id: 3, slug: 'c', secteur: 'Énergie', region: 'France entière' }),
      aide({ id: 4, slug: 'd', secteur: 'Culture', region: 'Bretagne' }),
      aide({ id: 5, slug: 'e', secteur: 'BTP', region: 'Bretagne' }),
      // Hors base de répartition : ne doivent pas entrer dans les sommes.
      aide({ id: 6, slug: 'f', statut: 'a_venir', secteur: 'BTP', region: 'Bretagne' }),
      aide({ id: 7, slug: 'g', statut: 'introuvable', secteur: 'Culture', region: 'Corse' }),
    ],
    maintenant,
    options,
  );

  assert.equal(synthese.ouvertes, 5);
  // Un seul libellé par secteur/région normalisés, pas de doublon.
  assert.equal(
    new Set(synthese.parSecteur.map((s) => s.label)).size,
    synthese.parSecteur.length,
  );
  assert.equal(
    new Set(synthese.parRegion.map((r) => r.label)).size,
    synthese.parRegion.length,
  );
  assert.deepEqual(synthese.parRegion[0], { label: 'Bretagne', count: 3, part: 60 });
  assert.deepEqual(
    synthese.parSecteur.find((s) => s.label === 'Transition écologique, eau & énergie'),
    { label: 'Transition écologique, eau & énergie', count: 2, part: 40 },
  );
  // Sommes égales au nombre d'ouvertes, tri décroissant.
  assert.equal(synthese.parSecteur.reduce((n, s) => n + s.count, 0), synthese.ouvertes);
  assert.equal(synthese.parRegion.reduce((n, r) => n + r.count, 0), synthese.ouvertes);
  for (const liste of [synthese.parSecteur, synthese.parRegion]) {
    const counts = liste.map((x) => x.count);
    assert.deepEqual(counts, [...counts].sort((a, b) => b - a));
  }
});

test('baromètre : catalogue vide = zéros honnêtes, mois du calcul', () => {
  const synthese = syntheseBarometre([], maintenant, { ...options, metiers: [] });
  assert.equal(synthese.totalFiches, 0);
  assert.equal(synthese.ouvertes, 0);
  assert.equal(synthese.partSansDateLimite, 0);
  assert.deepEqual(synthese.parSecteur, []);
  assert.deepEqual(synthese.parRegion, []);
  assert.equal(libelleMois(new Date('2027-01-15T00:00:00Z')), 'janvier 2027');
});

test('baromètre : garde-fous page, sitemap et liens internes', () => {
  const page = readFileSync(new URL('../src/app/barometre/page.tsx', import.meta.url), 'utf8');
  // Catalogue partagé, colonnes listes, régénération hebdomadaire.
  assert.match(page, /getCatalogueAides/);
  assert.match(page, /cacheLife\('weeks'\)/);
  assert.doesNotMatch(page, /select\('\*'\)|revalidate:\s*300/);
  // Title/H1 datés dynamiquement au mois du calcul, aucune date fictive.
  assert.match(page, /generateMetadata/);
  assert.match(page, /moisLabel/);
  assert.doesNotMatch(page, /lastModified|2026-12|décembre 2026/);
  // Source nommée et liée, ligne non-officiel, liens internes requis.
  assert.match(page, /Aides-territoires/);
  assert.match(page, /aides-territoires\.anct\.gouv\.fr/);
  assert.match(page, /Site privé d’information, non officiel/);
  assert.match(page, /href="\/echeances"/);
  assert.match(page, /href="\/artisans"/);
  assert.match(page, /href="\/methode"/);
  // Aucune offre payante sur la page de synthèse.
  assert.doesNotMatch(page, /39 €|Commander|checkout/i);
  // Répartitions affichées en entier, sans troncature qui fausse les sommes.
  assert.doesNotMatch(page, /parSecteur\.slice|parRegion\.slice/);

  const sitemap = readFileSync(new URL('../src/app/sitemap.ts', import.meta.url), 'utf8');
  assert.match(
    sitemap,
    /\{ url: `\$\{baseUrl\}\/barometre`, changeFrequency: 'monthly', priority: 0\.8 \}/,
  );
  // Échéances régénérée chaque semaine : le sitemap ne dit plus daily.
  assert.match(
    sitemap,
    /\{ url: `\$\{baseUrl\}\/echeances`, changeFrequency: 'weekly', priority: 0\.9 \}/,
  );
  assert.doesNotMatch(sitemap, /\/echeances`, changeFrequency: 'daily'/);

  // Liens internes entrants : footer, méthode, échéances.
  const layout = readFileSync(new URL('../src/app/layout.tsx', import.meta.url), 'utf8');
  assert.match(layout, /href="\/barometre"/);
  const methode = readFileSync(new URL('../src/app/methode/page.tsx', import.meta.url), 'utf8');
  assert.match(methode, /href="\/barometre"/);
  const echeances = readFileSync(
    new URL('../src/app/echeances/page.tsx', import.meta.url),
    'utf8',
  );
  assert.match(echeances, /href="\/barometre"/);
});
