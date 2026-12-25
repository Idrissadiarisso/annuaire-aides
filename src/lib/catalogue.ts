import { cacheLife } from 'next/cache';
import { supabase, AIDE_LIST_COLUMNS, type Aide } from './supabase';

/**
 * Catalogue partagé, chargé une seule fois puis mis en cache.
 *
 * Avant : chaque page région / secteur / département / artisans et le
 * sitemap rechargeaient les 854 fiches (colonnes listes) et chaque page
 * département, mise en cache par argument, stockait sa propre copie
 * filtrée (~340 fiches, aides nationales incluses). Au build, 1017
 * pages statiques sérialisaient donc le catalogue des centaines de
 * fois : le déploiement Vercel du 2026-12-22 a échoué en génération
 * statique (977/1017) sur « RangeError: Invalid string length at
 * stringify », en plus de l'egress Supabase répété.
 *
 * Maintenant : une seule requête, une seule entrée de cache, les pages
 * filtrent en mémoire. Même ordre (created_at desc), mêmes colonnes,
 * mêmes résultats.
 */
export async function getCatalogueAides(): Promise<Aide[]> {
  'use cache';
  cacheLife('days'); // Hybride : catalogue quotidien (1 requête légère/jour, ~350 Ko) pour accueil et échéances frais ; les fiches détail restent hebdomadaires. À 5 min, le quota ISR gratuit Vercel brûlait (75 % le 23/12).

  const { data, error } = await supabase
    .from('aides')
    .select(AIDE_LIST_COLUMNS)
    .order('created_at', { ascending: false })
    .limit(2000);

  if (error) {
    console.error('Erreur chargement catalogue aides:', error.message);
    return [];
  }

  return (data as Aide[] | null) ?? [];
}

/**
 * Plafond de cartes rendues par page liste (région, secteur,
 * département). La page « France entière » et chaque département
 * affichaient 300+ cartes : HTML et payload RSC énormes, répétés sur
 * 101 pages département. Le compteur affiché reste le total réel ;
 * toutes les fiches restent accessibles via la recherche filtrée de
 * l'accueil et le sitemap.
 */
export const MAX_CARTES_LISTE = 48;
