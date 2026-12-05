import { MetadataRoute } from 'next';
import { supabase } from '@/lib/supabase';
import { normalizeRegion, normalizeSector, toCategorySlug } from '@/lib/taxonomy';
import { DEPARTEMENTS } from '@/lib/departements';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = (
    process.env.NEXT_PUBLIC_SITE_URL || 'https://www.radaraides.fr'
  ).replace(/\/+$/, '');

  const { data: aides } = await supabase
    .from('aides')
    .select('slug, region, secteur, created_at')
    .limit(5000);

  const items = aides || [];

  const aideUrls: MetadataRoute.Sitemap = items
    .filter((aide) => Boolean(aide.slug))
    .map((aide) => ({
      url: `${baseUrl}/aide/${aide.slug}`,
      lastModified: aide.created_at ? new Date(aide.created_at) : new Date(),
      changeFrequency: 'weekly',
      priority: 0.8,
    }));

  const uniqueRegions = Array.from(
    new Set(items.map((i) => normalizeRegion(i.region)).filter(Boolean))
  );
  const uniqueSecteurs = Array.from(
    new Set(items.map((i) => normalizeSector(i.secteur)).filter(Boolean))
  );

  const regionUrls: MetadataRoute.Sitemap = uniqueRegions.map((region) => ({
    url: `${baseUrl}/region/${toCategorySlug(region)}`,
    lastModified: new Date(),
    changeFrequency: 'weekly',
    priority: 0.7,
  }));

  const departementUrls: MetadataRoute.Sitemap = DEPARTEMENTS.map((dept) => ({
    url: `${baseUrl}/departement/${dept.slug}`,
    lastModified: new Date(),
    changeFrequency: 'weekly',
    priority: 0.7,
  }));

  const secteurUrls: MetadataRoute.Sitemap = uniqueSecteurs.map((secteur) => ({
    url: `${baseUrl}/secteur/${toCategorySlug(secteur)}`,
    lastModified: new Date(),
    changeFrequency: 'weekly',
    priority: 0.7,
  }));

  return [
    {
      url: baseUrl,
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 1,
    },
    ...regionUrls,
    ...departementUrls,
    ...secteurUrls,
    ...aideUrls,
  ];
}