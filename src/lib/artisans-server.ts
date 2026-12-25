import { cacheLife } from 'next/cache';
import type { Aide } from './supabase';
import { getCatalogueAides } from './catalogue';
import {
  getMetier,
  selectAidesForMetier,
  selectQualifiedMetiers,
  type MetierSelection,
} from './artisans';
import {
  syntheseArtisans,
  syntheseMetier,
  type SyntheseArtisans,
  type SyntheseMetier,
} from './artisans-synthese';
import { normalizeRegion, normalizeSector } from './taxonomy';

export async function getAllAidesForArtisans(): Promise<Aide[]> {
  return getCatalogueAides();
}

export async function getQualifiedArtisanSelections(): Promise<MetierSelection[]> {
  const aides = await getAllAidesForArtisans();
  return selectQualifiedMetiers(aides);
}

export async function getArtisanSelection(
  slug: string,
): Promise<MetierSelection | null> {
  const metier = getMetier(slug);
  if (!metier) return null;
  const aides = await getAllAidesForArtisans();
  return selectAidesForMetier(aides, metier);
}

/**
 * Synthèses datées des pages artisans, gelées avec le catalogue :
 * la date de génération affichée est celle du calcul, régénérée
 * chaque semaine (même rythme que getCatalogueAides), jamais la
 * date de visite d'un lecteur sur des données plus anciennes.
 */
export interface SyntheseArtisansDatee {
  dateGeneration: string;
  synthese: SyntheseArtisans;
}

export async function getSyntheseArtisans(): Promise<SyntheseArtisansDatee> {
  'use cache';
  cacheLife('weeks');

  const maintenant = new Date();
  const aides = await getCatalogueAides();
  return {
    dateGeneration: maintenant.toISOString(),
    synthese: syntheseArtisans(selectQualifiedMetiers(aides), maintenant, {
      secteur: normalizeSector,
      region: normalizeRegion,
    }),
  };
}

export interface SyntheseMetierDatee {
  dateGeneration: string;
  synthese: SyntheseMetier;
}

export async function getSyntheseMetier(
  slug: string,
): Promise<SyntheseMetierDatee | null> {
  'use cache';
  cacheLife('weeks');

  const metier = getMetier(slug);
  if (!metier) return null;
  const maintenant = new Date();
  const aides = await getCatalogueAides();
  return {
    dateGeneration: maintenant.toISOString(),
    synthese: syntheseMetier(selectAidesForMetier(aides, metier), maintenant, {
      secteur: normalizeSector,
      region: normalizeRegion,
    }),
  };
}
