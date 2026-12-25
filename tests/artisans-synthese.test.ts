import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { getMetier, selectAidesForMetier } from '../src/lib/artisans.ts';
import { syntheseArtisans, syntheseMetier } from '../src/lib/artisans-synthese.ts';
import { normalizeRegion, normalizeSector } from '../src/lib/taxonomy.ts';
import type { Aide } from '../src/lib/supabase.ts';

function source(path: string): string {
  return readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
}

let nextId = 1;
function aide(overrides: Partial<Aide>): Aide {
  const id = nextId++;
  return {
    id,
    api_id: id,
    titre_seo: 'Aide toiture entreprise',
    slug: `aide-${id}`,
    meta_description: 'Aide entreprise artisan toiture investissement.',
    region: 'France entière',
    secteur: 'Bâtiment',
    montant_resume: '',
    contenu_markdown: '',
    lien_officiel: 'https://example.gouv.fr/aide',
    financeurs: 'Région',
    created_at: '2026-12-01T00:00:00.000Z',
    statut: 'ouverte',
    date_ouverture: null,
    date_limite: null,
    date_verification: null,
    ...overrides,
  };
}

const maintenant = new Date('2026-12-25T12:00:00Z');
const normaliseurs = { secteur: normalizeSector, region: normalizeRegion };

function selectionCouvreurs() {
  nextId = 1;
  const aides = [
    aide({ date_limite: '2027-01-10', montant_resume: 'Jusqu’à 30 %' }), // 16 j
    aide({ date_limite: '2027-02-20', region: 'Bretagne' }), // 57 j
    aide({ date_limite: '2027-06-30', secteur: 'Énergie' }), // > 90 j
    aide({ date_limite: '2026-12-20' }), // passée : exclue des échéances
    aide({ date_limite: '2027-01-05', statut: 'a_venir' }), // pas ouverte
    aide({ date_limite: null }),
    aide({
      titre_seo: 'Aide artisan investissement équipement formation',
      meta_description: 'Aide entreprise artisan investissement équipement.',
      date_limite: '2027-01-15',
    }), // générique, échéance proche
  ];
  const metier = getMetier('couvreurs');
  assert.ok(metier);
  return selectAidesForMetier(aides, metier);
}

test('synthèse métier : échéances 30/90 triées, périmètres et exclusions exacts', () => {
  const selection = selectionCouvreurs();
  const synthese = syntheseMetier(selection, maintenant, normaliseurs);

  assert.equal(synthese.affichees, selection.displayed.length);
  assert.equal(synthese.activite, selection.activityCount);
  // 10/01 activité + 15/01 générique sous 30 j ; + 20/02 sous 90 j.
  assert.equal(synthese.echeances30Jours, 2);
  assert.equal(synthese.echeances90Jours, 3);
  // Périmètres séparés : activité 1/2, génériques 1/1, sommes exactes.
  assert.equal(synthese.echeancesActivite30Jours, 1);
  assert.equal(synthese.echeancesActivite90Jours, 2);
  assert.equal(synthese.echeancesGeneriques30Jours, 1);
  assert.equal(synthese.echeancesGeneriques90Jours, 1);
  assert.equal(
    synthese.echeancesActivite90Jours + synthese.echeancesGeneriques90Jours,
    synthese.echeances90Jours,
  );
  assert.deepEqual(
    synthese.prochainesEcheances.map((e) => e.aide.date_limite),
    ['2027-01-10', '2027-01-15', '2027-02-20'],
  );
  assert.deepEqual(
    synthese.prochainesEcheances.map((e) => e.perimetre),
    ['activite', 'generique', 'activite'],
  );
  // Aucune échéance passée, à venir ou sans date dans la liste.
  assert.ok(synthese.prochainesEcheances.every((e) => e.aide.statut === 'ouverte'));
  assert.ok(synthese.prochainesEcheances.every((e) => e.joursRestants >= 0));
});

test('synthèse métier : montants comptés sans invention, sans-date honnête', () => {
  const synthese = syntheseMetier(selectionCouvreurs(), maintenant, normaliseurs);
  assert.equal(synthese.avecMontantAffichees, 1);
  assert.equal(synthese.aVenirAffichees, 1);
  // Ouvertes affichées sans date limite publiée : 1 (celle à null).
  assert.equal(synthese.ouvertesSansDateLimiteAffichees, 1);
});

test('synthèse métier : répartitions activité regroupées, sommes = activité', () => {
  const synthese = syntheseMetier(selectionCouvreurs(), maintenant, normaliseurs);
  assert.equal(
    synthese.parRegionActivite.reduce((n, r) => n + r.count, 0),
    synthese.activite,
  );
  assert.equal(
    synthese.parSecteurActivite.reduce((n, r) => n + r.count, 0),
    synthese.activite,
  );
  assert.equal(
    new Set(synthese.parRegionActivite.map((r) => r.region)).size,
    synthese.parRegionActivite.length,
  );
  assert.equal(
    new Set(synthese.parSecteurActivite.map((r) => r.secteur)).size,
    synthese.parSecteurActivite.length,
  );
});

test('synthèse hub : totaux dédoublonnés entre métiers, pas de somme brute', () => {
  const selection = selectionCouvreurs();
  // Même sélection deux fois : les totaux distincts ne doublent pas.
  const hub = syntheseArtisans([selection, selection], maintenant, normaliseurs);
  assert.equal(hub.metiersQualifies, 2);
  assert.equal(hub.aidesDistinctesAffichees, selection.displayed.length);
  assert.equal(hub.echeances30JoursDistinctes, 2);
  assert.equal(hub.echeances90JoursDistinctes, 3);
  assert.equal(hub.parMetier.length, 2);
});

test('garde-fous pages artisans : hebdomadaire honnête, liens, aucun select liste', () => {
  const hub = source('src/app/artisans/page.tsx');
  const metier = source('src/app/artisans/[metier]/page.tsx');
  const serveur = source('src/lib/artisans-server.ts');

  for (const page of [hub, metier]) {
    assert.doesNotMatch(page, /chaque jour|quotidien/);
    assert.match(page, /régénérée chaque semaine/);
    assert.match(page, /href="\/echeances"/);
    assert.match(page, /href="\/methode"/);
    assert.doesNotMatch(page, /\.select\(/);
  }
  // Échéances métier : fiche + officiel gratuit, montant seulement si publié.
  assert.match(metier, /Site officiel \(gratuit\)/);
  assert.match(metier, /Montant non résumé dans la fiche/);
  assert.match(metier, /aucune éligibilité n’est garantie/);
  assert.match(metier, /autresMetiers/);
  // Périmètres séparés et libellés honnêtes, aucun mélange.
  assert.match(metier, /Échéances liées à l’activité/);
  assert.match(metier, /Échéances des aides entreprise génériques/);
  assert.match(metier, /ce ne sont pas des/);
  assert.doesNotMatch(metier, /Échéances proches du métier/);
  // Aucun prix ni bouton commande dossier sur les pages métier.
  assert.doesNotMatch(metier, /DossierOfferModal|Commander|39 €|Préparer un dossier/);
  // Synthèses gelées au rythme du catalogue, date de génération affichée.
  assert.match(serveur, /getCatalogueAides/);
  assert.equal((serveur.match(/cacheLife\('weeks'\)/g) ?? []).length, 2);
  assert.doesNotMatch(serveur, /\.select\(/);
  // Sitemap cohérent avec la régénération hebdomadaire.
  const sitemap = source('src/app/sitemap.ts');
  assert.doesNotMatch(sitemap, /échéances : actif citable, régénérée chaque jour/);
});
