import { MetadataRoute } from 'next';
import { supabase, estAideDisponible } from '@/lib/supabase';
import { normalizeRegion, normalizeSector, toCategorySlug } from '@/lib/taxonomy';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = (
    process.env.NEXT_PUBLIC_SITE_URL || 'https://www.radaraides.fr'
  ).replace(/\/+$/, '');

  const { data: aides } = await supabase
    .from('aides')
    .select('slug, region, secteur, created_at, statut')
    .limit(5000);

  // Fiches clôturées ou introuvables sur la source : hors sitemap.
  const items = (aides || []).filter(estAideDisponible);

  const aideUrls: MetadataRoute.Sitemap = items
    .filter((aide) => Boolean(aide.slug))
    .map((aide) => ({
      url: `${baseUrl}/aide/${aide.slug}`,
      // Pas de champ updated_at dans les données : created_at est la
      // seule date réelle disponible. Aucune date fictive.
      ...(aide.created_at
        ? { lastModified: new Date(aide.created_at) }
        : {}),
      changeFrequency: 'weekly' as const,
      priority: 0.8,
    }));

  const uniqueRegions = Array.from(
    new Set(items.map((i) => normalizeRegion(i.region)).filter(Boolean))
  );
  const uniqueSecteurs = Array.from(
    new Set(items.map((i) => normalizeSector(i.secteur)).filter(Boolean))
  );

  // Pas de lastModified pour l'accueil, les régions et les secteurs :
  // aucune date de modification réelle n'est connue pour ces pages,
  // et un lastmod toujours « maintenant » finit ignoré par Google.
  // Les pages département sont volontairement absentes du sitemap
  // (noindex, follow) tant qu'elles n'ont pas de contenu local propre.
  const regionUrls: MetadataRoute.Sitemap = uniqueRegions.map((region) => ({
    url: `${baseUrl}/region/${toCategorySlug(region)}`,
    changeFrequency: 'weekly',
    priority: 0.7,
  }));

  const secteurUrls: MetadataRoute.Sitemap = uniqueSecteurs.map((secteur) => ({
    url: `${baseUrl}/secteur/${toCategorySlug(secteur)}`,
    changeFrequency: 'weekly',
    priority: 0.7,
  }));

  return [
    {
      url: baseUrl,
      changeFrequency: 'daily',
      priority: 1,
    },
    ...regionUrls,
    ...secteurUrls,
    ...aideUrls,
  ];
}