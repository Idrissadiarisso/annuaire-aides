-- Radar Aides — recherche mot-clé allégée (chantier du 2026-12-25).
--
-- À APPLIQUER APRÈS VALIDATION d'Idrissa, sur le projet en production
-- (annuaire-aides, ref nadbtgexgbezeetkwluz). Non appliquée par le code :
-- tant que cette fonction n'existe pas, le site retombe sur la
-- recherche en mémoire du catalogue en cache (src/lib/recherche.ts),
-- donc aucun déploiement n'est bloqué par cette migration.
--
-- Problème : public.search_aides renvoie `setof aides`, donc les
-- fiches complètes, contenu_markdown inclus, sans limite de lignes.
-- Une requête large renvoie ~860 fiches complètes (plusieurs Mo
-- d'egress par recherche) alors que la recherche ne porte que sur
-- six colonnes listes et que les cartes n'affichent que celles-ci.
--
-- Solution : même fonction, même WHERE, même ORDER BY, même branche
-- requête vide ; seule la projection change, limitée exactement aux
-- colonnes de AIDE_LIST_COLUMNS (src/lib/supabase.ts). Résultats et
-- ordre identiques par construction. L'ancienne fonction n'est ni
-- modifiée ni supprimée : rollback = revert du code, puis drop de
-- search_aides_light si on veut nettoyer.

create or replace function public.search_aides_light(query_text text)
 returns table (
   id bigint,
   titre_seo text,
   slug text,
   meta_description text,
   region text,
   secteur text,
   montant_resume text,
   financeurs text,
   lien_officiel text,
   statut text,
   date_ouverture date,
   date_limite date,
   date_verification timestamptz,
   created_at timestamptz
 )
 language plpgsql
 stable
as $function$
DECLARE
  clean_query text := trim(unaccent(coalesce(query_text, '')));
BEGIN
  IF clean_query = '' THEN
    RETURN QUERY
    SELECT a.id, a.titre_seo, a.slug, a.meta_description, a.region,
           a.secteur, a.montant_resume, a.financeurs, a.lien_officiel,
           a.statut, a.date_ouverture, a.date_limite,
           a.date_verification, a.created_at
    FROM public.aides a
    ORDER BY a.created_at DESC NULLS LAST, a.id DESC;
    RETURN;
  END IF;

  RETURN QUERY
  SELECT a.id, a.titre_seo, a.slug, a.meta_description, a.region,
         a.secteur, a.montant_resume, a.financeurs, a.lien_officiel,
         a.statut, a.date_ouverture, a.date_limite,
         a.date_verification, a.created_at
  FROM public.aides a
  WHERE
    to_tsvector(
      'french',
      unaccent(
        coalesce(a.titre_seo, '') || ' ' ||
        coalesce(a.meta_description, '') || ' ' ||
        coalesce(a.secteur, '') || ' ' ||
        coalesce(a.region, '') || ' ' ||
        coalesce(a.montant_resume, '') || ' ' ||
        coalesce(a.financeurs, '')
      )
    ) @@ websearch_to_tsquery('french', clean_query)
    OR unaccent(coalesce(a.titre_seo, '')) ILIKE '%' || clean_query || '%'
    OR unaccent(coalesce(a.meta_description, '')) ILIKE '%' || clean_query || '%'
    OR unaccent(coalesce(a.secteur, '')) ILIKE '%' || clean_query || '%'
    OR unaccent(coalesce(a.region, '')) ILIKE '%' || clean_query || '%'
    OR unaccent(coalesce(a.montant_resume, '')) ILIKE '%' || clean_query || '%'
    OR unaccent(coalesce(a.financeurs, '')) ILIKE '%' || clean_query || '%'
  ORDER BY
    ts_rank(
      to_tsvector(
        'french',
        unaccent(coalesce(a.titre_seo, '') || ' ' || coalesce(a.secteur, ''))
      ),
      websearch_to_tsquery('french', clean_query)
    ) DESC,
    a.created_at DESC NULLS LAST,
    a.id DESC;
END;
$function$;

revoke all on function public.search_aides_light(text) from public, authenticated;
grant execute on function public.search_aides_light(text) to anon, service_role;

-- Vérification après application (lecture seule, à lancer à la main) :
-- équivalence stricte ancienne/nouvelle, ordre compris, sur requêtes
-- réelles, et taille moyenne qui quantifie l'egress économisé.
--
-- select q,
--   (select array_agg(slug) from public.search_aides(q)) as avant,
--   (select array_agg(slug) from public.search_aides_light(q)) as apres
-- from (values ('géothermie'), ('geothermie'), ('solaire'),
--              ('rénovation'), ('aide'), ('')) as t(q);
-- -- attendu : avant = apres sur chaque ligne.
--
-- select count(*) as fiches,
--        round(avg(octet_length(coalesce(contenu_markdown, '')))) as octets_contenu_moy,
--        round(avg(octet_length(coalesce(titre_seo, '') || coalesce(meta_description, '')
--              || coalesce(region, '') || coalesce(secteur, '')
--              || coalesce(montant_resume, '') || coalesce(financeurs, '')
--              || coalesce(lien_officiel, '') || coalesce(slug, '')))) as octets_liste_moy
-- from public.aides;
