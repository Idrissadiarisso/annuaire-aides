import { createClient } from '@supabase/supabase-js';

export const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

export interface Aide {
  id: number;
  api_id: number;
  titre_seo: string;
  slug: string;
  meta_description: string;
  region: string;
  secteur: string;
  montant_resume: string;
  contenu_markdown: string;
  lien_officiel: string;
  financeurs: string;
  created_at: string;
  statut: 'ouverte' | 'cloturee' | 'a_venir' | 'introuvable' | null;
  date_ouverture: string | null;
  date_limite: string | null;
  date_verification: string | null;
}

/**
 * Une aide est affichable dans les listes si elle n'est ni clôturée ni
 * introuvable sur la source. Un statut null (fiche pas encore vérifiée)
 * reste visible : on ne masque que ce qu'on sait mort.
 */
export function estAideDisponible(aide: Pick<Aide, 'statut'>): boolean {
  return aide.statut !== 'introuvable' && aide.statut !== 'cloturee';
}
