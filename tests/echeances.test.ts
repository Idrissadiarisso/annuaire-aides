import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { syntheseEcheances, joursRestants } from '../src/lib/echeances.ts';
import type { Aide } from '../src/lib/supabase.ts';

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
  assert.doesNotMatch(page, /revalidate:\s*300|select\('\*'\)/);
  assert.match(page, /getCatalogueAides/);
  assert.match(page, /Site privé d’information, non officiel/);
  assert.match(page, /Site officiel \(gratuit\)/);
  assert.doesNotMatch(page, /39 €|Commander/);
  const sitemap = readFileSync(new URL('../src/app/sitemap.ts', import.meta.url), 'utf8');
  assert.match(sitemap, /\/echeances/);
});
