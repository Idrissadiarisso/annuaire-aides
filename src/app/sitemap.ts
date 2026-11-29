import { MetadataRoute } from 'next';
import { supabase } from '@/lib/supabase';
import { toCategorySlug } from '@/lib/taxonomy';

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = (
    process.env.NEXT_PUBLIC_SITE_URL || 'https://annuaire-aides.vercel.app'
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
    new Set(items.map((i) => i.region).filter(Boolean))
  );
  const uniqueSecteurs = Array.from(
    new Set(items.map((i) => i.secteur).filter(Boolean))
  );

  const regionUrls: MetadataRoute.Sitemap = uniqueRegions.map((region) => ({
    url: `${baseUrl}/region/${toCategorySlug(region)}`,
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
    ...secteurUrls,
    ...aideUrls,
  ];
}