import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ARTISAN_PAGE_THRESHOLDS,
  getMetier,
  selectAidesForMetier,
  selectQualifiedMetiers,
} from '../src/lib/artisans.ts';
import type { Aide } from '../src/lib/supabase.ts';

let nextId = 1;
function aide(overrides: Partial<Aide>): Aide {
  const id = nextId++;
  return {
    id,
    api_id: id,
    titre_seo: 'Aide entreprise investissement équipement',
    slug: `aide-${id}`,
    meta_description: 'Aide pour entreprise artisan investissement équipement formation.',
    region: 'France entière',
    secteur: 'Artisanat et commerce',
    montant_resume: 'Jusqu’à 30 %',
    contenu_markdown: 'Conditions à vérifier auprès de l’organisme.',
    lien_officiel: 'https://example.gouv.fr/aide',
    financeurs: 'Région',
    created_at: '2026-12-01T00:00:00.000Z',
    statut: 'ouverte',
    date_ouverture: null,
    date_limite: '2027-06-30',
    date_verification: '2026-12-21T00:00:00.000Z',
    ...overrides,
  };
}

function couvreurDataset(): Aide[] {
  nextId = 1;
  return [
    aide({ titre_seo: 'Aide toiture photovoltaïque pour entreprise', secteur: 'Bâtiment' }),
    aide({ titre_seo: 'Subvention toiture solaire TPE PME', secteur: 'Transition énergétique' }),
    aide({ titre_seo: 'Aide BTP déchets pour professionnels', secteur: 'BTP et Construction' }),
    aide({ titre_seo: 'Formation déchets du BTP pour professionnels', secteur: 'Bâtiment, Construction' }),
    aide({ titre_seo: 'Aide construction rénovation entreprise', secteur: 'Bâtiment' }),
    aide({ titre_seo: 'Subvention photovoltaïque panneaux solaires entreprise', secteur: 'Énergie' }),
    aide({ titre_seo: 'Aide isolation rénovation bâtiment professionnel', secteur: 'Bâtiment' }),
    aide({ titre_seo: 'Aide artisan investissement équipement' }),
    aide({ titre_seo: 'Aide artisan formation apprentissage' }),
    aide({ titre_seo: 'Aide entreprise véhicule utilitaire' }),
    aide({ titre_seo: 'Aide artisan modernisation atelier' }),
    aide({ titre_seo: 'Aide entreprise numérique développement' }),
    aide({ titre_seo: 'Améliorer la couverture 4G en Outre-mer', secteur: 'Numérique' }),
    aide({ titre_seo: 'Aide toiture pour collectivités', secteur: 'Collectivités' }),
    aide({ titre_seo: 'Aide toiture clôturée entreprise', statut: 'cloturee' }),
  ];
}

test('une page couvreurs qualifiée exige activité, signaux métier et volume', () => {
  const metier = getMetier('couvreurs');
  assert.ok(metier);
  const selection = selectAidesForMetier(couvreurDataset(), metier);

  assert.equal(selection.qualified, true);
  assert.ok(selection.displayed.length >= ARTISAN_PAGE_THRESHOLDS.minDisplayed);
  assert.ok(selection.activityCount >= ARTISAN_PAGE_THRESHOLDS.minActivity);
  assert.ok(selection.specificCount >= ARTISAN_PAGE_THRESHOLDS.minSpecific);
  assert.equal(
    selection.displayed.some((item) => item.aide.titre_seo.includes('couverture 4G')),
    false,
  );
  assert.equal(
    selection.displayed.some((item) => item.aide.titre_seo.includes('collectivités')),
    false,
  );
  assert.equal(
    selection.displayed.some((item) => item.aide.statut === 'cloturee'),
    false,
  );
});

test('les aides génériques seules ne créent pas de page métier', () => {
  nextId = 100;
  const aides = Array.from({ length: 20 }, () =>
    aide({ titre_seo: 'Aide artisan entreprise investissement équipement formation' }),
  );
  const metier = getMetier('plombiers');
  assert.ok(metier);
  const selection = selectAidesForMetier(aides, metier);

  assert.equal(selection.qualified, false);
  assert.ok(selection.qualificationReasons.length > 0);
  assert.equal(selectQualifiedMetiers(aides).length, 0);
});

test('une extension sans signal métier explicite reste non publiée', () => {
  nextId = 200;
  const aides = [
    ...Array.from({ length: 12 }, () =>
      aide({
        titre_seo: 'Aide photovoltaïque panneaux solaires entreprise',
        secteur: 'Bâtiment',
      }),
    ),
    ...Array.from({ length: 6 }, () =>
      aide({ titre_seo: 'Aide artisan investissement équipement formation' }),
    ),
  ];
  const metier = getMetier('electriciens');
  assert.ok(metier);
  const selection = selectAidesForMetier(aides, metier);

  assert.ok(selection.activityCount >= ARTISAN_PAGE_THRESHOLDS.minExtensionActivity);
  assert.equal(selection.specificCount, 0);
  assert.equal(selection.qualified, false);
});
