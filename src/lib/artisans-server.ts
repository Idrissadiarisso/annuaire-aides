import { cacheLife } from 'next/cache';
import { supabase, AIDE_LIST_COLUMNS, type Aide } from './supabase';
import {
  getMetier,
  selectAidesForMetier,
  selectQualifiedMetiers,
  type MetierSelection,
} from './artisans';

export async function getAllAidesForArtisans(): Promise<Aide[]> {
  'use cache';
  cacheLife({ revalidate: 300 });

  const { data } = await supabase
    .from('aides')
    .select(AIDE_LIST_COLUMNS)
    .order('created_at', { ascending: false })
    .limit(2000);

  return (data as Aide[] | null) ?? [];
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
