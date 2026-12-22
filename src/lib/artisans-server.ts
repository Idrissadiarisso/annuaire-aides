import type { Aide } from './supabase';
import { getCatalogueAides } from './catalogue';
import {
  getMetier,
  selectAidesForMetier,
  selectQualifiedMetiers,
  type MetierSelection,
} from './artisans';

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
