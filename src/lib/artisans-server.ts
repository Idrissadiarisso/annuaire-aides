import { cache } from 'react';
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

/**
 * Métiers qualifiés, mémoïsés par requête : le layout (footer), les
 * fiches (liens métier pertinents) et les pages listes les demandent
 * pendant le même rendu. Le catalogue partagé évite déjà la requête
 * base répétée ; ce cache évite de rescorer les 8 métiers à chaque
 * appel dans la même page.
 */
export const getQualifiedArtisanSelections = cache(
  async (): Promise<MetierSelection[]> => {
    const aides = await getAllAidesForArtisans();
    return selectQualifiedMetiers(aides);
  },
);

export async function getArtisanSelection(
  slug: string,
): Promise<MetierSelection | null> {
  const metier = getMetier(slug);
  if (!metier) return null;
  const aides = await getAllAidesForArtisans();
  return selectAidesForMetier(aides, metier);
}
