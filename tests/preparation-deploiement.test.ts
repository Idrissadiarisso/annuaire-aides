import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

function source(path: string): string {
  return readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
}

test('footer artisans : liens uniquement vers les métiers qualifiés', () => {
  const layout = source('src/app/layout.tsx');
  assert.match(layout, /getQualifiedArtisanSelections/);
  assert.match(layout, /qualifiedMetiers\.map/);
  assert.doesNotMatch(layout, /href="\/artisans\/(couvreurs|chauffagistes)"/);
});

test('alertes : aucun formulaire soumettable quand le flag est fermé', () => {
  const panel = source('src/components/EmailAlertsPanel.tsx');
  assert.match(panel, /alertsEnabled\(\)/);
  assert.match(panel, /Alertes e-mail en préparation/);
  assert.match(panel, /disabled/);
  for (const page of [
    'src/app/page.tsx',
    'src/app/artisans/page.tsx',
    'src/app/artisans/[metier]/page.tsx',
  ]) {
    assert.match(source(page), /EmailAlertsPanel/);
    assert.doesNotMatch(source(page), /<EmailAlertsForm/);
  }
});

test('offre dossier : Word et PDF, aperçu adouci, prix et taxes cohérents', () => {
  const modal = source('src/components/DossierOfferModal.tsx');
  assert.match(modal, /Word et PDF/);
  assert.match(modal, /Exemple fictif, non contractuel/);
  assert.match(modal, /39 €/);
  assert.match(modal, /traitement des taxes sera confirmé/);
  assert.doesNotMatch(modal, /argumentaire complet|tableau de financement détaillé|checklist complète|déjà rédigée/);
  assert.match(source('src/lib/dossier/core.ts'), /DOSSIER_PRICE_CENTS = 3900/);
});

test('sitemap artisans : index seulement si un métier est qualifié', () => {
  const sitemap = source('src/app/sitemap.ts');
  assert.match(sitemap, /artisanSelections\.length === 0/);
  assert.match(sitemap, /selectQualifiedMetiers/);
  assert.match(source('src/app/artisans/page.tsx'), /robots: \{ index: false, follow: true \}/);
});

test('pages légales : finalisées hors champs première vente', () => {
  for (const page of [
    'src/app/mentions-legales/page.tsx',
    'src/app/confidentialite/page.tsx',
    'src/app/cgv/page.tsx',
  ]) {
    const content = source(page);
    assert.match(content, /À COMPLÉTER/);
    assert.match(content, /première vente/);
    assert.doesNotMatch(content, /brouillon/i);
    assert.match(content, /index: false/);
  }
  assert.match(source('src/app/cgv/page.tsx'), /39 €/);
  assert.match(source('src/app/cgv/page.tsx'), /traitement des taxes/);
});
