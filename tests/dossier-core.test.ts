import test from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import {
  buildDossierSections,
  generateDocx,
  generatePdf,
  hashDownloadToken,
  makeDownloadToken,
  validateProjectAnswers,
  verifyStripeSignature,
  type AideSnapshot,
  type ProjectAnswers,
} from '../src/lib/dossier/core.ts';

const answers: ProjectAnswers = {
  email: 'client@example.fr', contactName: 'Marie Martin', organizationName: 'Atelier Martin',
  organizationType: 'Artisan', siret: '12345678901234', territory: 'Lyon',
  projectTitle: 'Modernisation de l’atelier',
  projectSummary: 'Le projet consiste à moderniser les équipements de production afin de réduire les délais, améliorer la qualité et sécuriser les emplois locaux durablement.',
  objectives: 'Réduire les délais et augmenter la capacité de production.',
  timeline: 'Dépôt en janvier, travaux de mars à juin.',
  budgetEuros: 30000, requestedAmountEuros: 9000,
  expenses: 'Machine : 22 000 €\nInstallation : 8 000 €',
  existingDocuments: 'Devis fournisseur et Kbis.',
  consentTerms: true, consentImmediateDelivery: true,
};
const aide: AideSnapshot = {
  id: 1, slug: 'aide-test', titre_seo: 'Aide test', region: 'Auvergne-Rhône-Alpes',
  secteur: 'Artisanat', montant_resume: '30 %', contenu_markdown: 'Conditions de référence.',
  lien_officiel: 'https://example.gouv.fr/aide', financeurs: 'Région', statut: 'ouverte',
  date_ouverture: null, date_limite: '2027-01-31', date_verification: '2026-12-21',
};

test('validation accepte un questionnaire complet et rejette les incohérences', () => {
  assert.equal(validateProjectAnswers(answers).ok, true);
  assert.equal(validateProjectAnswers({ ...answers, requestedAmountEuros: 40000 }).ok, false);
  assert.equal(validateProjectAnswers({ ...answers, website: 'spam' }).ok, false);
  assert.equal(validateProjectAnswers({ ...answers, consentTerms: false }).ok, false);
});

test('signature Stripe valide, expirée et falsifiée', () => {
  const payload = JSON.stringify({ id: 'evt_test' });
  const secret = 'whsec_test_simulation';
  const timestamp = 1_800_000_000;
  const signature = createHmac('sha256', secret).update(`${timestamp}.${payload}`).digest('hex');
  assert.equal(verifyStripeSignature(payload, `t=${timestamp},v1=${signature}`, secret, timestamp), true);
  assert.equal(verifyStripeSignature(payload, `t=${timestamp},v1=${signature}`, secret, timestamp + 301), false);
  assert.equal(verifyStripeSignature(payload, `t=${timestamp},v1=${'0'.repeat(64)}`, secret, timestamp), false);
});

test('document sans garantie et avec lien officiel', () => {
  const text = buildDossierSections(aide, answers).flatMap((s) => [s.title, ...s.lines]).join('\n');
  assert.match(text, /ne garantit ni l'éligibilité/);
  assert.match(text, /https:\/\/example\.gouv\.fr\/aide/);
  assert.match(text, /Atelier Martin/);
});

test('génération DOCX et PDF', () => {
  const docx = generateDocx(aide, answers);
  assert.equal(docx.subarray(0, 2).toString(), 'PK');
  assert.ok(docx.includes(Buffer.from('word/document.xml')));
  const pdf = generatePdf(aide, answers);
  assert.equal(pdf.subarray(0, 8).toString(), '%PDF-1.4');
  assert.ok(pdf.length > 1000);
});

test('jeton de téléchargement haché', () => {
  const { token, tokenHash } = makeDownloadToken();
  assert.ok(token.length >= 40);
  assert.equal(tokenHash, hashDownloadToken(token));
  assert.notEqual(tokenHash, token);
});
