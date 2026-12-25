import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { getMetier, selectAidesForMetier } from '../src/lib/artisans.ts';
import { syntheseMetier } from '../src/lib/artisans-synthese.ts';
import {
  LIMITES_GUIDE,
  METHODE_GUIDE,
  anneeGuide,
  guideMetier,
  lignesGuide,
  titreGuide,
} from '../src/lib/guides-metier.ts';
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

function selectionCouvreurs() {
  nextId = 1;
  const aides = [
    aide({ date_limite: '2027-02-20', montant_resume: '  Jusqu’à   30 % ' }),
    aide({ date_limite: '2027-01-10' }), // ferme le plus tôt, sans montant
    aide({ date_limite: null }), // sans date limite publiée
    aide({ date_limite: '2026-12-20' }), // date dépassée
    aide({
      statut: 'a_venir',
      date_ouverture: '2027-03-01',
      date_limite: '2027-09-01',
    }),
    aide({
      titre_seo: 'Aide artisan investissement équipement formation',
      meta_description: 'Aide entreprise artisan investissement équipement.',
      date_limite: '2027-01-15',
    }), // générique
  ];
  const metier = getMetier('couvreurs');
  assert.ok(metier);
  return selectAidesForMetier(aides, metier);
}

test('année du guide : novembre-décembre vise l’année suivante', () => {
  assert.equal(anneeGuide(new Date('2026-12-25T12:00:00Z')), 2027);
  assert.equal(anneeGuide(new Date('2026-11-01T00:00:00Z')), 2027);
  assert.equal(anneeGuide(new Date('2027-01-15T00:00:00Z')), 2027);
  assert.equal(anneeGuide(new Date('2027-10-31T00:00:00Z')), 2027);
});

test('titre du guide : format daté montants et échéances', () => {
  const metier = getMetier('couvreurs');
  assert.ok(metier);
  assert.equal(titreGuide(metier, 2027), 'Aides couvreurs 2027 : montants et échéances');
});

test('lignes du guide : tri par échéance, montants tels quels, périmètres', () => {
  const lignes = lignesGuide(selectionCouvreurs(), maintenant);
  assert.equal(lignes.length, 6);

  // Ferme le plus tôt d'abord (10 janv., puis générique 15 janv., puis 20 févr.)
  assert.deepEqual(
    lignes.slice(0, 3).map((ligne) =>
      ligne.echeance.type === 'ferme' ? ligne.echeance.dateLimite : ligne.echeance.type,
    ),
    ['2027-01-10', '2027-01-15', '2027-02-20'],
  );
  assert.equal(lignes[1].perimetre, 'generique');
  assert.equal(lignes[0].perimetre, 'activite');

  // Montant repris tel quel (espaces normalisés), jamais inventé
  assert.equal(lignes[2].montant, 'Jusqu’à 30 %');
  assert.equal(lignes[0].montant, null);

  // Puis à venir, sans date limite, date dépassée en dernier
  assert.deepEqual(
    lignes.slice(3).map((ligne) => ligne.echeance.type),
    ['a_venir', 'sans_date_limite', 'date_depassee'],
  );
});

test('guide complet : phrase citable datée, citation non officielle, aucun prix', () => {
  const selection = selectionCouvreurs();
  const synthese = syntheseMetier(selection, maintenant);
  const guide = guideMetier(selection, synthese, maintenant);

  assert.equal(guide.annee, 2027);
  assert.equal(guide.titre, 'Aides couvreurs 2027 : montants et échéances');
  assert.equal(guide.dateMaj, '25 décembre 2026');
  assert.match(guide.phraseCitable, /Au 25 décembre 2026/);
  assert.match(guide.phraseCitable, /6 aides pour les couvreurs/);
  assert.match(guide.phraseCitable, /ferment sous 30 jours/);
  assert.match(
    guide.citation,
    /https:\/\/www\.radaraides\.fr\/artisans\/couvreurs#guide/,
  );
  assert.match(guide.citation, /non officiel/);
  assert.doesNotMatch(`${guide.phraseCitable} ${guide.citation}`, /€|éligible à coup sûr/);
});

test('méthode et limites du guide : source, lien gratuit, aucune promesse', () => {
  const methode = METHODE_GUIDE.join(' ');
  const limites = LIMITES_GUIDE.join(' ');
  assert.match(methode, /Aides-territoires/);
  assert.match(methode, /Lien officiel gratuit/);
  assert.match(methode, /ne calcule, n’additionne et ne garantit aucun montant/);
  assert.match(limites, /non officiel/);
  assert.match(limites, /Aucune éligibilité n’est garantie/);
  assert.match(limites, /date limite absente ne veut pas dire aide permanente/);
  assert.doesNotMatch(`${methode} ${limites}`, /€/);
});

test('pages : guide sur la page métier existante, aucune URL concurrente', () => {
  const page = source('src/app/artisans/[metier]/page.tsx');
  const hub = source('src/app/artisans/page.tsx');
  const lib = source('src/lib/guides-metier.ts');

  // Ancre #guide sur /artisans/<métier>, tableau montants/échéances,
  // méthode, limites, citation, lien officiel gratuit, ligne non-officiel
  assert.match(page, /id="guide"/);
  assert.match(page, /Guide \{guide\.annee\} : montants et échéances/);
  assert.match(page, /Montant publié par la source/);
  assert.match(page, /Site officiel \(gratuit\)/);
  assert.match(page, /Site privé d’information, non officiel/);
  assert.match(page, /METHODE_GUIDE/);
  assert.match(page, /LIMITES_GUIDE/);
  assert.match(page, /Citer ce guide/);
  assert.match(page, /aucune\s+éligibilité n’est promise/);
  // Données structurées Article datées, accès libre
  assert.match(page, /'@type': 'Article'/);
  assert.match(page, /isAccessibleForFree: true/);
  // Le hub renvoie vers l’ancre guide, pas vers une nouvelle route
  assert.match(hub, /#guide/);
  assert.match(hub, /montants et échéances/);
  // Aucun prix dans la logique du guide
  assert.doesNotMatch(lib, /€/);
});
