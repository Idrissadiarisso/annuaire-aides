import { supabase, type Aide } from './supabase';
import { getCatalogueAides } from './catalogue';
import { searchAidesInCatalogue } from './recherche';

/**
 * Recherche mot-clé de l'accueil, version allégée.
 *
 * 1. RPC `search_aides_light` (même pertinence Postgres que
 *    l'ancienne `search_aides`, projection limitée aux colonnes
 *    listes, jamais contenu_markdown). Migration à appliquer après
 *    validation : supabase/migrations/20261225_search_aides_light.sql.
 * 2. Tant que la migration n'est pas appliquée — ou si la base est
 *    injoignable — repli sur le catalogue partagé en cache quotidien
 *    filtré en mémoire : aucun egress marginal par recherche, et
 *    l'accueil continue de répondre même base en panne.
 *
 * L'ancienne RPC lourde n'est plus appelée nulle part ; elle reste en
 * base, intacte, le temps de valider la légère (rollback = revert).
 */

// Évite de retenter une RPC absente à chaque recherche : après un
// échec « fonction introuvable », on sert le repli pendant une heure,
// puis on réessaie (la migration a pu être appliquée entre-temps).
let lightRpcRetryAt = 0;
const LIGHT_RPC_RETRY_MS = 60 * 60 * 1000;

function isMissingFunctionError(error: { code?: string; message?: string }) {
  return (
    error.code === 'PGRST202' || // PostgREST : fonction introuvable
    error.code === '42883' || // Postgres : undefined_function
    /search_aides_light/.test(error.message ?? '')
  );
}

export async function searchAides(query: string): Promise<Aide[]> {
  const q = query.trim();
  if (!q) return getCatalogueAides();

  if (Date.now() >= lightRpcRetryAt) {
    const { data, error } = await supabase.rpc('search_aides_light', {
      query_text: q,
    });
    if (!error && data) return data as Aide[];
    if (error && isMissingFunctionError(error)) {
      lightRpcRetryAt = Date.now() + LIGHT_RPC_RETRY_MS;
    } else if (error) {
      console.error('Erreur recherche aides (RPC légère), repli catalogue :', error.message);
    }
  }

  const catalogue = await getCatalogueAides();
  return searchAidesInCatalogue(catalogue, q);
}
