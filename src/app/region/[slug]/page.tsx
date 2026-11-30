import { Suspense } from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Metadata } from 'next';
import { cacheLife } from 'next/cache';
import { supabase, Aide } from '@/lib/supabase';
import {
  normalizeRegion,
  normalizeSector,
  resolveCategoryFromSlug,
  toCategorySlug,
} from '@/lib/taxonomy';

type PageParams = Promise<{ slug: string }>;

async function getAllRegions(): Promise<string[]> {
  'use cache';
  cacheLife({ revalidate: 300 });

  const { data } = await supabase.from('aides').select('region');
  return Array.from(
    new Set((data || []).map((row) => normalizeRegion(row.region)).filter(Boolean))
  ).sort();
}

async function getAidesByRegion(region: string): Promise<Aide[]> {
  'use cache';
  cacheLife({ revalidate: 300 });

  const { data } = await supabase
    .from('aides')
    .select('*')
    .order('created_at', { ascending: false });

  return ((data as Aide[] | null) || []).filter(
    (aide) => normalizeRegion(aide.region) === region
  );
}

export async function generateStaticParams() {
  const regions = await getAllRegions();
  if (regions.length === 0) {
    return [{ slug: 'france-entiere' }];
  }
  return regions.map((region) => ({
    slug: toCategorySlug(region),
  }));
}

export async function generateMetadata({
  params,
}: {
  params: PageParams;
}): Promise<Metadata> {
  const { slug } = await params;
  const regions = await getAllRegions();
  const region = resolveCategoryFromSlug(regions, slug);

  if (!region) {
    return { title: 'Territoire introuvable' };
  }

  return {
    title: `Aides et subventions en ${region}`,
    description: `Découvrez toutes les aides financières, subventions et dispositifs publics disponibles pour vos projets en ${region} sur Radar Aides.`,
    alternates: {
      canonical: `/region/${slug}`,
    },
  };
}

function CategorySkeleton() {
  return (
    <div className="max-w-6xl mx-auto py-12 px-4 sm:px-6 space-y-6">
      <div className="h-8 w-64 bg-slate-200 rounded-lg animate-pulse" />
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {[1, 2, 3].map((n) => (
          <div
            key={n}
            className="h-60 bg-white rounded-2xl border border-slate-200/80 p-6 animate-pulse"
          />
        ))}
      </div>
    </div>
  );
}

async function RegionContent({
  region,
  slug,
}: {
  region: string;
  slug: string;
}) {
  const aides = await getAidesByRegion(region);

  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: 'Radar Aides',
        item: 'https://www.radaraides.fr',
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: region,
        item: `https://www.radaraides.fr/region/${slug}`,
      },
    ],
  };

  return (
    <main className="flex-1 max-w-6xl w-full mx-auto py-12 px-4 sm:px-6">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />

      <nav className="text-xs font-medium text-slate-500 mb-6 flex flex-wrap items-center gap-1.5">
        <Link href="/" className="hover:text-blue-600">
          Accueil
        </Link>
        <span>/</span>
        <span className="text-slate-800">{region}</span>
      </nav>

      <div className="bg-white border border-slate-200/80 rounded-2xl p-6 sm:p-10 mb-10">
        <span className="inline-flex items-center text-xs font-semibold bg-blue-50 text-blue-700 px-3 py-1 rounded-full mb-4">
          Territoire • {region}
        </span>
        <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-slate-900 mb-3">
          Aides et subventions — {region}
        </h1>
        <p className="text-slate-600 text-sm sm:text-base max-w-2xl">
          {aides.length}{' '}
          {aides.length > 1
            ? 'dispositifs de financement public répertoriés'
            : 'dispositif de financement public répertorié'}{' '}
          pour le territoire {region}.
        </p>
      </div>

      {aides.length === 0 ? (
        <div className="bg-white border border-slate-200/80 rounded-2xl p-10 text-center">
          <p className="text-slate-700 font-semibold mb-4">
            Aucune aide disponible pour ce territoire pour le moment.
          </p>
          <Link
            href="/"
            className="inline-flex items-center bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold px-5 py-2.5 rounded-xl transition"
          >
            Voir toutes les aides
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {aides.map((aide) => {
            const regionLabel = normalizeRegion(aide.region);
            const secteurLabel = normalizeSector(aide.secteur);

            return (
              <Link
                key={aide.id}
                href={`/aide/${aide.slug}`}
                className="group bg-white rounded-2xl border border-slate-200/80 hover:border-blue-300 p-6 shadow-xs hover:shadow-md hover:-translate-y-0.5 transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2 mb-4">
                    <span className="inline-flex items-center text-[11px] font-semibold bg-slate-100 text-slate-700 px-2.5 py-1 rounded-md">
                      {regionLabel}
                    </span>
                    <span className="inline-flex items-center text-[11px] font-semibold bg-blue-50 text-blue-700 px-2.5 py-1 rounded-md">
                      {secteurLabel}
                    </span>
                  </div>

                  <h2 className="text-lg font-bold text-slate-900 group-hover:text-blue-600 transition-colors leading-snug mb-2.5">
                    {aide.titre_seo}
                  </h2>

                  <p className="text-slate-600 text-sm leading-relaxed line-clamp-2 mb-4">
                    {aide.meta_description}
                  </p>

                  {aide.montant_resume && (
                    <div className="bg-emerald-50/80 border border-emerald-200/70 rounded-xl px-3 py-2 mb-4">
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-emerald-700 mb-0.5">
                        Montant &amp; prise en charge
                      </p>
                      <p className="text-xs font-medium text-emerald-950 line-clamp-2">
                        {aide.montant_resume}
                      </p>
                    </div>
                  )}
                </div>

                <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-3 text-xs">
                  <span className="text-slate-500 font-medium truncate">
                    {aide.financeurs || 'Financeur public'}
                  </span>
                  <span className="text-blue-600 font-semibold shrink-0 group-hover:translate-x-0.5 transition-transform">
                    Consulter →
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </main>
  );
}

export default async function RegionPage({ params }: { params: PageParams }) {
  const { slug } = await params;
  const regions = await getAllRegions();
  const region = resolveCategoryFromSlug(regions, slug);

  if (!region) {
    notFound();
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-slate-900">
      <header className="sticky top-0 z-20 bg-white/85 backdrop-blur-md border-b border-slate-200/80">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5 group">
            <span className="h-8 w-8 rounded-lg bg-gradient-to-br from-blue-600 to-indigo-600 text-white font-bold flex items-center justify-center text-sm shadow-sm group-hover:scale-105 transition">
              RA
            </span>
            <span className="font-bold tracking-tight text-slate-900 text-base">
              Radar Aides
            </span>
          </Link>

          <Link
            href="/"
            className="text-xs font-semibold text-blue-600 hover:underline"
          >
            ← Tous les dispositifs
          </Link>
        </div>
      </header>

      <Suspense fallback={<CategorySkeleton />}>
        <RegionContent region={region} slug={slug} />
      </Suspense>
    </div>
  );
}