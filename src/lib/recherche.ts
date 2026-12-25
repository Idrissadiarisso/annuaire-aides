import type { Aide } from './supabase';

/**
 * Recherche mot-clé allégée — logique pure, aucun accès base.
 *
 * Historique : l'accueil appelait la RPC Postgres `search_aides`, qui
 * renvoie `setof aides`, donc les fiches complètes, `contenu_markdown`
 * inclus, pour chaque résultat, sans limite. Or la RPC ne cherche que
 * dans six colonnes listes (titre_seo, meta_description, secteur,
 * region, montant_resume, financeurs) : le texte complet n'a jamais
 * servi à la recherche, il ne faisait que gonfler l'egress Supabase
 * (quota déjà épuisé une fois, projet restreint le 2026-12-22).
 * Une requête large (« aide ») pouvait renvoyer ~860 fiches complètes.
 *
 * Remplacement, en deux temps (voir recherche-server.ts) :
 * 1. RPC `search_aides_light` : même WHERE, même ORDER BY, mais
 *    projection limitée aux colonnes listes (AIDE_LIST_COLUMNS).
 *    Migration livrée dans supabase/migrations/, NON appliquée sans
 *    validation : tant qu'elle ne l'est pas, l'appel échoue proprement.
 * 2. Repli en mémoire sur le catalogue partagé déjà en cache quotidien
 *    (getCatalogueAides, ~350 Ko une fois par jour) : egress marginal
 *    nul par recherche, résultats équivalents dans l'esprit de la RPC :
 *    - mêmes six champs cherchés, jamais contenu_markdown ;
 *    - insensible aux accents et à la casse (unaccent côté Postgres) ;
 *    - phrase exacte en sous-chaîne (les ILIKE de la RPC) ;
 *    - sinon tous les mots significatifs doivent matcher, avec une
 *      racinisation française légère (pluriels, -ation/-er/-é…) qui
 *      approche le stemming `french` de Postgres ;
 *    - syntaxe websearch de base : "phrase entre guillemets", OR,
 *      -mot à exclure ;
 *    - classement : titre/secteur d'abord (ts_rank de la RPC ne porte
 *      que sur titre_seo + secteur), puis ordre du catalogue
 *      (created_at desc, comme la RPC).
 *    Écart assumé du repli : la racinisation n'est pas celle de
 *    Postgres, des cas limites peuvent différer à la marge. Dès la
 *    migration appliquée, la RPC légère reprend la main et la
 *    pertinence redevient exactement celle d'aujourd'hui.
 */

const CHAMPS_RECHERCHE = [
  'titre_seo',
  'meta_description',
  'secteur',
  'region',
  'montant_resume',
  'financeurs',
] as const;

/** Mots vides français (proches de la liste `french` de Postgres). */
const MOTS_VIDES = new Set([
  'a', 'au', 'aux', 'avec', 'ce', 'ces', 'cet', 'cette', 'chez', 'dans',
  'de', 'des', 'du', 'elle', 'elles', 'en', 'entre', 'est', 'et', 'etre',
  'il', 'ils', 'je', 'la', 'le', 'les', 'leur', 'leurs', 'lui', 'ma',
  'mais', 'me', 'mes', 'moi', 'mon', 'ne', 'nos', 'notre', 'nous', 'on',
  'ou', 'par', 'pas', 'pour', 'qui', 'que', 'quoi', 'sa', 'sans', 'se',
  'ses', 'son', 'sont', 'sur', 'ta', 'te', 'tes', 'ton', 'tu', 'un',
  'une', 'vers', 'vos', 'votre', 'vous', 'y',
]);

export function normalizeSearchText(value?: string | null): string {
  return (value ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/œ/g, 'oe')
    .replace(/æ/g, 'ae');
}

function tokenize(value: string): string[] {
  return normalizeSearchText(value).match(/[a-z0-9]+/g) ?? [];
}

/**
 * Racinisation française légère et prudente : pluriels et suffixes
 * courants seulement, jamais en dessous de 3 caractères. Objectif :
 * rénovation / rénover / rénové → renov ; solaire(s) → solair ;
 * géothermie → geothermi ; aides → aid.
 */
export function stemFrench(token: string): string {
  let stem = token;
  const strip = (suffix: string, min = 3) => {
    if (stem.length - suffix.length >= min && stem.endsWith(suffix)) {
      stem = stem.slice(0, -suffix.length);
      return true;
    }
    return false;
  };

  if (strip('eaux')) stem += 'eau';
  else if (strip('aux')) stem += 'al';
  if (!strip('ations')) strip('ation');
  if (!strip('ements')) strip('ement');
  if (!strip('ites')) strip('ite');
  if (!strip('ives') && !strip('ive') && !strip('ifs')) strip('if');
  if (!strip('ees') && !strip('ee') && !strip('es')) strip('e');
  if (!strip('er')) strip('ez');
  if (stem.length > 3 && (stem.endsWith('s') || stem.endsWith('x'))) {
    stem = stem.slice(0, -1);
  }
  return stem;
}

interface ParsedQuery {
  /** Groupes OR ; chaque groupe est un ET de termes/phrases. */
  groups: Array<{ terms: string[]; phrases: string[] }>;
  exclusions: string[];
}

function parseQuery(query: string): ParsedQuery {
  const exclusions: string[] = [];
  const groups: ParsedQuery['groups'] = [];

  for (const rawGroup of query.split(/\s+OR\s+/i)) {
    const phrases: string[] = [];
    const withoutPhrases = rawGroup.replace(/"([^"]+)"/g, (_m, phrase) => {
      const normalized = normalizeSearchText(phrase).replace(/\s+/g, ' ').trim();
      if (normalized) phrases.push(normalized);
      return ' ';
    });

    const terms: string[] = [];
    for (const rawTerm of withoutPhrases.split(/\s+/)) {
      if (!rawTerm) continue;
      const excluded = rawTerm.startsWith('-') && rawTerm.length > 1;
      for (const token of tokenize(excluded ? rawTerm.slice(1) : rawTerm)) {
        if (MOTS_VIDES.has(token)) continue;
        if (excluded) exclusions.push(stemFrench(token));
        else terms.push(stemFrench(token));
      }
    }
    if (terms.length > 0 || phrases.length > 0) groups.push({ terms, phrases });
  }

  return { groups, exclusions };
}

interface IndexedAide {
  aide: Aide;
  index: number;
  /** Texte normalisé des six champs, pour la phrase exacte (ILIKE). */
  fieldsText: string[];
  /** Racines des mots de titre + secteur (périmètre ts_rank). */
  titleSectorStems: Set<string>;
  /** Racines des mots des six champs (périmètre FTS). */
  allStems: Set<string>;
}

function indexAide(aide: Aide, index: number): IndexedAide {
  const fieldsText = CHAMPS_RECHERCHE.map((field) =>
    normalizeSearchText(aide[field]).replace(/\s+/g, ' ')
  );
  const stemsOf = (text: string) =>
    new Set(tokenize(text).map(stemFrench));
  return {
    aide,
    index,
    fieldsText,
    titleSectorStems: stemsOf(
      `${aide.titre_seo ?? ''} ${aide.secteur ?? ''}`
    ),
    allStems: stemsOf(fieldsText.join(' ')),
  };
}

function scoreGroup(
  entry: IndexedAide,
  group: ParsedQuery['groups'][number],
  phrase: string
): number | null {
  // Phrase exacte en sous-chaîne d'un champ : équivalent des ILIKE.
  const phraseInTitle = phrase !== '' && entry.fieldsText[0].includes(phrase);
  const phraseInField =
    phrase !== '' && entry.fieldsText.some((text) => text.includes(phrase));
  if (phraseInField) return phraseInTitle ? 100 : 60;

  for (const quoted of group.phrases) {
    if (!entry.fieldsText.some((text) => text.includes(quoted))) return null;
  }
  if (group.terms.length === 0) return group.phrases.length > 0 ? 60 : null;

  // Tous les mots significatifs doivent matcher (ET de websearch).
  let titleHits = 0;
  for (const term of group.terms) {
    if (!entry.allStems.has(term)) return null;
    if (entry.titleSectorStems.has(term)) titleHits += 1;
  }
  // ts_rank ne voit que titre + secteur : ces hits classent devant.
  return 10 + titleHits * 10;
}

/**
 * Recherche en mémoire sur le catalogue (déjà trié created_at desc).
 * Requête vide ou uniquement des mots vides : tout le catalogue,
 * dans l'ordre, comme la branche vide de la RPC.
 */
export function searchAidesInCatalogue(
  catalogue: Aide[],
  query: string
): Aide[] {
  const cleanQuery = normalizeSearchText(query).replace(/\s+/g, ' ').trim();
  if (!cleanQuery) return [...catalogue];

  const { groups, exclusions } = parseQuery(query);
  if (groups.length === 0) return [...catalogue];

  const phrase = groups.length === 1 ? cleanQuery : '';
  const scored: Array<{ entry: IndexedAide; score: number }> = [];

  catalogue.forEach((aide, index) => {
    const entry = indexAide(aide, index);
    if (exclusions.some((term) => entry.allStems.has(term))) return;
    let best: number | null = null;
    for (const group of groups) {
      const score = scoreGroup(entry, group, phrase);
      if (score !== null && (best === null || score > best)) best = score;
    }
    if (best !== null) scored.push({ entry, score: best });
  });

  return scored
    .sort((a, b) => b.score - a.score || a.entry.index - b.entry.index)
    .map(({ entry }) => entry.aide);
}
