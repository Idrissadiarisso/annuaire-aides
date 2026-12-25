import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  titreDifferencie,
  titresDifferencies,
  type AideTitre,
} from '../src/lib/titres.ts';

function aide(partiel: Partial<AideTitre>): AideTitre {
  return {
    id: 1,
    titre_seo: 'Aide test',
    region: 'France entière',
    financeurs: '',
    montant_resume: '',
    date_limite: null,
    statut: 'ouverte',
    ...partiel,
  };
}

test('titres : queue générique retirée, région réelle ajoutée (exemple réel id 61)', () => {
  // Fiche réelle : région Provence-Alpes-Côte d'Azur, absente du titre (« PACA »).
  const titre = titreDifferencie(
    aide({
      titre_seo: 'Aide SNSM et clubs nautiques en PACA : subvention et conditions',
      region: "Provence-Alpes-Côte d'Azur",
      financeurs: "Conseil régional de Provence-Alpes-Côte d'Azur",
    }),
  );
  assert.equal(
    titre,
    "Aide SNSM et clubs nautiques en PACA — Provence-Alpes-Côte d'Azur",
  );
});

test('titres : queue informative conservée, rien ajouté si déjà différencié', () => {
  const titre = titreDifferencie(
    aide({
      titre_seo:
        "Aide ADEME pour l'écoconception : financez vos études et produits durables",
      financeurs: 'ADEME',
      montant_resume: "Prise en charge pouvant aller jusqu'à 80 % des dépenses.",
    }),
  );
  assert.equal(
    titre,
    "Aide ADEME pour l'écoconception : financez vos études et produits durables",
  );
});

test('titres : organisme ajouté quand la région est nationale (exemple réel EnRezo)', () => {
  const titre = titreDifferencie(
    aide({
      titre_seo:
        'Projet EnRezo : Étudier le potentiel des réseaux de chaleur et de froid',
      financeurs: 'Cerema',
    }),
  );
  assert.equal(
    titre,
    'Projet EnRezo : Étudier le potentiel des réseaux de chaleur et de froid — Cerema',
  );
});

test('titres : montant seulement en euros et ≥ 1 000, jamais un montant unitaire', () => {
  const avecMontant = titreDifferencie(
    aide({
      titre_seo: "Aide à la création et résidences littéraires en Grand Est : montants et conditions",
      region: 'Grand Est',
      // Fiche réelle id 524 : l'organisme (« Ministère de la Culture »)
      // ferait dépasser 82 caractères, le montant prend le relais.
      financeurs: 'Ministère de la Culture',
      montant_resume: "Jusqu'à 5 000 € pour les bourses de création.",
    }),
  );
  assert.equal(
    avecMontant,
    "Aide à la création et résidences littéraires en Grand Est — jusqu'à 5 000 €",
  );

  // « jusqu'à 45 € » (montant unitaire probable) ne doit pas finir en titre.
  const sansMontant = titreDifferencie(
    aide({
      titre_seo: 'Aide ADEME pour les installations de méthanisation : montant et conditions',
      financeurs: 'ADEME',
      montant_resume: "Prime jusqu'à 45 € par MWh produit.",
    }),
  );
  assert.equal(sansMontant, 'Aide ADEME pour les installations de méthanisation');
});

test("titres : jamais d'allongement au-delà de 82 caractères par le différenciateur", () => {
  const long =
    'Aide transition énergétique en Nouvelle-Aquitaine : subvention technologies et vecteurs innovants';
  const titre = titreDifferencie(
    aide({
      titre_seo: long,
      region: 'Nouvelle-Aquitaine',
      financeurs: 'Conseil régional de Nouvelle-Aquitaine',
      montant_resume: "Jusqu'à 100 000 € d'aide.",
    }),
  );
  assert.equal(titre, long);
});

test('titres : départage catalogue sur champ réel qui diffère (exemple réel id 225/258)', () => {
  const titres = titresDifferencies([
    aide({
      id: 225,
      titre_seo:
        'Subvention Île-de-France pour structures itinérantes culturelles : conditions et dossier',
      region: 'Île-de-France',
      financeurs: "Conseil régional d'Ile de France",
      montant_resume: "Aide régionale à l'investissement pour les projets culturels itinérants.",
    }),
    aide({
      id: 258,
      titre_seo:
        'Subvention Île-de-France pour structures itinérantes culturelles : montant et conditions',
      region: 'Île-de-France',
      financeurs: "Conseil régional d'Ile de France",
      montant_resume:
        "Subvention couvrant jusqu'à 30 % des dépenses éligibles, dans la limite d'un million d'euros.",
    }),
  ]);
  assert.equal(
    titres.get(225),
    'Subvention Île-de-France pour structures itinérantes culturelles',
  );
  assert.equal(
    titres.get(258),
    "Subvention Île-de-France pour structures itinérantes culturelles — jusqu'à 30 %",
  );
  assert.notEqual(titres.get(225), titres.get(258));
});

test('titres : doublon probable sans champ distinctif laissé tel quel (id 149/851)', () => {
  const base = {
    titre_seo:
      'Aide au développement des campings indépendants en Nouvelle-Aquitaine : conditions et dossier',
    region: 'Nouvelle-Aquitaine',
    financeurs: 'Conseil régional de Nouvelle-Aquitaine',
  };
  const titres = titresDifferencies([
    aide({ id: 149, ...base, montant_resume: 'Soutien financier sur mesure.' }),
    aide({ id: 851, ...base, montant_resume: 'Subvention sur projet global.' }),
  ]);
  // Aucun maquillage : les deux titres restent identiques, le doublon
  // relève d'une fusion/redirection, pas d'un différenciateur inventé.
  assert.equal(titres.get(149), titres.get(851));
});

test('titres : une fiche introuvable ne déclenche pas de départage', () => {
  const titres = titresDifferencies([
    aide({
      id: 1,
      titre_seo: 'Aide aux entreprises du territoire : conditions et dossier',
      montant_resume: "Jusqu'à 5 000 €.",
    }),
    aide({
      id: 2,
      titre_seo: 'Aide aux entreprises du territoire : montant et conditions',
      statut: 'introuvable',
      montant_resume: "Jusqu'à 9 000 €.",
    }),
  ]);
  // Le montant vient de l'étape 2 (différenciateur), pas d'un départage
  // contre la fiche introuvable en noindex.
  assert.equal(
    titres.get(1),
    "Aide aux entreprises du territoire — jusqu'à 5 000 €",
  );
});

test('titres : garde-fous fiche (title/H1 différenciés, URL inchangée)', () => {
  const fiche = readFileSync(
    new URL('../src/app/aide/[slug]/page.tsx', import.meta.url),
    'utf8',
  );
  assert.match(fiche, /titresDifferencies/);
  assert.match(fiche, /canonical: `\/aide\/\$\{slug\}`/);
  // L'ancien suffixe générique, jamais appliqué en pratique (titres ≥ 62
  // caractères), ne doit pas revenir diluer les titres différenciés.
  assert.doesNotMatch(fiche, /Montant, Conditions & Dossier/);
});
