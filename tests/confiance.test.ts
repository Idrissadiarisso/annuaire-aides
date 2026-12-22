import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

function source(path: string): string {
  return readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
}

test('confiance : pages à propos, méthode et contact présentes et honnêtes', () => {
  const apropos = source('src/app/a-propos/page.tsx');
  assert.match(apropos, /site privé d’information, indépendant et non officiel/);
  assert.match(apropos, /ne garantit ni l’éligibilité/);
  assert.match(apropos, /Aides-territoires/);

  const methode = source('src/app/methode/page.tsx');
  assert.match(methode, /Aides-territoires/);
  assert.match(methode, /dernière vérification/);
  assert.match(methode, /n’est pas l’organisme instructeur/);
  assert.match(methode, /Aucune fiche ne garantit l’éligibilité/);

  const contact = source('src/app/contact/page.tsx');
  assert.match(contact, /Signaler une fiche fausse ou périmée/);
  // Aucune adresse publique inventée : le champ reste à compléter.
  assert.match(contact, /À COMPLÉTER — adresse publique de contact/);
  assert.doesNotMatch(contact, /[\w.+-]+@[\w-]+\.[\w.]+/);
});

test('confiance : liens footer/header et sitemap', () => {
  const layout = source('src/app/layout.tsx');
  for (const href of ['/a-propos', '/methode', '/contact', '/mentions-legales', '/confidentialite', '/cgv']) {
    assert.match(layout, new RegExp(`href="${href}"`));
  }
  const header = source('src/components/SiteHeader.tsx');
  assert.match(header, /href="\/a-propos"/);
  assert.match(header, /href="\/methode"/);
  const sitemap = source('src/app/sitemap.ts');
  for (const path of ['/a-propos', '/methode', '/contact']) {
    assert.match(sitemap, new RegExp(path.replace('/', '\\/')));
  }
});

test('confiance : données structurées sans faux signaux', () => {
  const layout = source('src/app/layout.tsx');
  assert.match(layout, /'Organization'/);
  assert.match(layout, /'WebSite'/);
  assert.doesNotMatch(layout, /aggregateRating|review|ratingValue/);
});

test('contraste : thème clair verrouillé, hero lisible même en mode sombre forcé', () => {
  // Sans color-scheme, Chrome en mode sombre forcé inverse le fond clair
  // du hero en noir sans inverser le texte bleu nuit : titre illisible
  // constaté en preview le 2026-12-22.
  const css = source('src/app/globals.css');
  assert.match(css, /color-scheme:\s*light only/);
  const layout = source('src/app/layout.tsx');
  assert.match(layout, /colorScheme:\s*"light"/);
  const home = source('src/app/page.tsx');
  // Fond clair explicite + texte foncé explicite sur le hero.
  assert.match(home, /bg-\[#fffdf8\] text-slate-900/);
  assert.match(home, /<h1 className="ra-display[^"]*text-slate-900/);
});

test('confiance : fiche avec source nommée et signalement', () => {
  const fiche = source('src/app/aide/[slug]/page.tsx');
  assert.match(fiche, /Source des données : Aides-territoires/);
  assert.match(fiche, /Signaler une erreur/);
  assert.match(fiche, /site privé\n?\s*d’information, non officiel/);
});
