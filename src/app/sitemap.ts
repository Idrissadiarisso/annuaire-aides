import { MetadataRoute } from 'next';
import { supabase } from '@/lib/supabase';
import { getCatalogueAides } from '@/lib/catalogue';
import { buildSitemapPaths } from '@/lib/taxonomy';
import { selectQualifiedMetiers } from '@/lib/artisans';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = (
    process.env.NEXT_PUBLIC_SITE_URL || 'https://www.radaraides.fr'
  ).replace(/\/+$/, '');

  const { data: aides } = await supabase
    .from('aides')
    .select('slug, region, secteur, created_at, statut')
    .limit(5000);

  // URL routables uniquement, mêmes règles que les pages (voir
  // buildSitemapPaths) : fiches disponibles à slug valide dédoublonnées,
  // régions/secteurs canoniques alimentés par au moins une aide
  // disponible. Aucun slug composite des champs libres, aucune page
  // région sans aide réelle derrière (ex. /region/corse tant qu'aucune
  // aide corse n'est répertoriée), aucun doublon.
  const { aidePaths, regionPaths, secteurPaths } = buildSitemapPaths(aides || []);

  const aideUrls: MetadataRoute.Sitemap = aidePaths.map(({ path, lastModified }) => ({
    url: `${baseUrl}${path}`,
    // Pas de champ updated_at dans les données : created_at est la
    // seule date réelle disponible. Aucune date fictive.
    ...(lastModified ? { lastModified } : {}),
    changeFrequency: 'weekly' as const,
    priority: 0.8,
  }));

  // Pas de lastModified pour l'accueil, les régions et les secteurs :
  // aucune date de modification réelle n'est connue pour ces pages,
  // et un lastmod toujours « maintenant » finit ignoré par Google.
  // Les pages département sont volontairement absentes du sitemap
  // (noindex, follow) tant qu'elles n'ont pas de contenu local propre.
  const regionUrls: MetadataRoute.Sitemap = regionPaths.map((path) => ({
    url: `${baseUrl}${path}`,
    changeFrequency: 'weekly',
    priority: 0.7,
  }));

  const secteurUrls: MetadataRoute.Sitemap = secteurPaths.map((path) => ({
    url: `${baseUrl}${path}`,
    changeFrequency: 'weekly',
    priority: 0.7,
  }));

  // Pages métier artisans : uniquement celles qui passent le seuil anti-pages
  // fines défini dans src/lib/artisans.ts. Aucune page métier faible au sitemap.
  const aidesCompletes = await getCatalogueAides();
  const artisanSelections = selectQualifiedMetiers(aidesCompletes);
  const artisanUrls: MetadataRoute.Sitemap =
    artisanSelections.length === 0
      ? []
      : [
          {
            url: `${baseUrl}/artisans`,
            changeFrequency: 'weekly',
            priority: 0.8,
          },
          ...artisanSelections.map(({ metier }) => ({
            url: `${baseUrl}/artisans/${metier.slug}`,
            changeFrequency: 'weekly' as const,
            priority: 0.8,
          })),
        ];

  return [
    {
      url: baseUrl,
      changeFrequency: 'daily',
      priority: 1,
    },
    // Pages de confiance : contenu propre, indexables. Les pages légales
    // restent en noindex et hors sitemap.
    { url: `${baseUrl}/a-propos`, changeFrequency: 'monthly', priority: 0.6 },
    { url: `${baseUrl}/methode`, changeFrequency: 'monthly', priority: 0.6 },
    { url: `${baseUrl}/contact`, changeFrequency: 'monthly', priority: 0.5 },
    // Page échéances : actif citable, régénérée chaque semaine comme
    // le catalogue (anti-panne quota ISR), pas chaque jour.
    { url: `${baseUrl}/echeances`, changeFrequency: 'weekly', priority: 0.9 },
    // Baromètre mensuel daté : synthèse du catalogue, sans lastModified
    // (aucune date de modification réelle à déclarer).
    { url: `${baseUrl}/barometre`, changeFrequency: 'monthly', priority: 0.8 },
    ...artisanUrls,
    ...regionUrls,
    ...secteurUrls,
    ...aideUrls,
  ];
}