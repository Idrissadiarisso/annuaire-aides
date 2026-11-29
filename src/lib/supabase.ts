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
}
