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
 * Colonnes des pages listes (accueil, région, secteur, département,
 * artisans, sitemap). Jamais contenu_markdown : charger le texte complet
 * des 854 fiches à chaque requête a épuisé le quota d'egress Supabase
 * (projet restreint, constat du 2026-12-22). Les cartes n'utilisent que
 * ces colonnes ; la fiche détail charge sa ligne complète séparément.
 */
export const AIDE_LIST_COLUMNS =
  'id, titre_seo, slug, meta_description, region, secteur, montant_resume, financeurs, lien_officiel, statut, date_ouverture, date_limite, date_verification, created_at';

/**
 * Une aide est affichable dans les listes si elle n'est ni clôturée ni
 * introuvable sur la source. Un statut null (fiche pas encore vérifiée)
 * reste visible : on ne masque que ce qu'on sait mort.
 */
export function estAideDisponible(aide: Pick<Aide, 'statut'>): boolean {
  return aide.statut !== 'introuvable' && aide.statut !== 'cloturee';
}
