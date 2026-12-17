import { Suspense } from 'react';
import Link from 'next/link';
import { notFound, permanentRedirect } from 'next/navigation';
import { Metadata } from 'next';
import { cacheLife } from 'next/cache';
import { supabase, Aide, estAideDisponible } from '@/lib/supabase';
import {
  getSectorEditorial,
  normalizeRegion,
  normalizeSector,
  resolveCategoryFromSlug,
  resolveSectorAlias,
  toCategorySlug,
} from '@/lib/taxonomy';

type PageParams = Promise<{ slug: string }>;

function cleanText(value?: string | null): string {
  return value ? value.replace(/\s+/g, ' ').trim() : '';
}

function cleanDescription(value?: string | null): string {
  const text = cleanText(value);
  if (!text) return '';

  const cleaned = text.replace(
    /^(?:Découvrez|Explorez|Profitez d[eu]|Boostez|Accélérez)\s+(?:le dispositif|l'aide|la subvention|le programme|l'entrepreneuriat)[^.:]*?(?:pour|afin de|en)\s+/i,
    ''
  );

  return cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
}

function formatFinanceur(value?: string | null): string {
  const text = cleanText(value);
  if (!text) return 'Financeur public';

  return text
    .replace(/^Conseil régional de la région\s+/i, 'Région ')
    .replace(/^Conseil régional de\s+/i, 'Région ')
    .replace(/^Conseil régional d'\s*/i, 'Région ')
    .replace(/^Conseil départemental de la\s+/i, 'Département ')
    .replace(/^Conseil départemental de\s+/i, 'Département ')
    .replace(/^Conseil départemental du\s+/i, 'Département ')
    .replace(/^Conseil départemental d'\s*/i, 'Département ');
}

function renderHighlightedMontant(text: string) {
  const regex = /((?:jusqu'à\s+)?\d[\d\s.,]*\s?(?:%|€|euros?|M€|k€))/gi;
  const parts = text.split(regex);

  return parts.map((part, index) => {
    if (regex.test(part)) {
      regex.lastIndex = 0;
      return (
        <strong
          key={index}
          className="font-bold text-emerald-950 bg-emerald-100/90 px-1.5 py-0.5 rounded"
        >
          {part}
        </strong>
      );
    }
    regex.lastIndex = 0;
    return <span key={index}>{part}</span>;
  });
}

async function getAllSecteurs(): Promise<string[]> {
  'use cache';
  cacheLife({ revalidate: 300 });

  const { data } = await supabase.from('aides').select('secteur').limit(2000);
  return Array.from(
    new Set(
      (data || [])
        .map((row) => normalizeSector(row.secteur))
        .filter(Boolean)
    )
  ).sort();
}

async function getAidesBySecteur(secteur: string): Promise<Aide[]> {
  'use cache';
  cacheLife({ revalidate: 300 });

  const { data } = await supabase
    .from('aides')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(2000);

  return ((data as Aide[] | null) || []).filter(
    (aide) =>
      estAideDisponible(aide) && normalizeSector(aide.secteur) === secteur
  );
}

export async function generateStaticParams() {
  const secteurs = await getAllSecteurs();
  if (secteurs.length === 0) {
    return [{ slug: 'environnement' }];
  }
  return secteurs.map((secteur) => ({
    slug: toCategorySlug(secteur),
  }));
}

export async function generateMetadata({
  params,
}: {
  params: PageParams;
}): Promise<Metadata> {
  const { slug } = await params;
  const secteurs = await getAllSecteurs();
  const alias = resolveSectorAlias(slug);
  const secteur =
    resolveCategoryFromSlug(secteurs, slug) ??
    (alias && secteurs.includes(alias) ? alias : null);

  if (!secteur) {
    return { title: 'Secteur introuvable' };
  }

  return {
    title: `Aides financières — ${secteur}`,
    description: `Consultez les subventions, prêts et aides publiques dédiés au secteur ${secteur} sur Radar Aides.`,
    alternates: {
      canonical: `/secteur/${toCategorySlug(secteur)}`,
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

async function SecteurContent({
  secteur,
  slug,
}: {
  secteur: string;
  slug: string;
}) {
  const aides = await getAidesBySecteur(secteur);
  const editorial = getSectorEditorial(secteur);

  const jsonLd = [
    {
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
          name: secteur,
          item: `https://www.radaraides.fr/secteur/${slug}`,
        },
      ],
    },
    {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: editorial.faq.map((item) => ({
        '@type': 'Question',
        name: item.question,
        acceptedAnswer: {
          '@type': 'Answer',
          text: item.answer,
        },
      })),
    },
  ];

  return (
    <main className="flex-1 max-w-6xl w-full mx-auto py-12 px-4 sm:px-6">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <nav className="text-xs font-medium text-slate-500 mb-6 flex flex-wrap items-center gap-1.5">
        <Link href="/" className="hover:text-blue-600">
          Accueil
        </Link>
        <span>/</span>
        <span className="text-slate-800">{secteur}</span>
      </nav>

      <div className="bg-white border border-slate-200/80 rounded-2xl p-6 sm:p-10 mb-10">
        <span className="inline-flex items-center text-xs font-semibold bg-blue-50 text-blue-700 px-3 py-1 rounded-full mb-4">
          Secteur • {secteur}
        </span>
        <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-slate-900 mb-3">
          Aides et subventions — {secteur}
        </h1>
        <p className="text-slate-600 text-sm sm:text-base max-w-2xl">
          {aides.length}{' '}
          {aides.length > 1
            ? 'dispositifs de financement public répertoriés'
            : 'dispositif de financement public répertorié'}{' '}
          dans le secteur {secteur}.
        </p>
      </div>

      {aides.length === 0 ? (
        <div className="bg-white border border-slate-200/80 rounded-2xl p-10 text-center">
          <p className="text-slate-700 font-semibold mb-4">
            Aucune aide disponible pour ce secteur pour le moment.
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
            const titreLabel = cleanText(aide.titre_seo);
            const descLabel = cleanDescription(aide.meta_description);
            const montantLabel = cleanText(aide.montant_resume);
            const financeursLabel = formatFinanceur(aide.financeurs);

            return (
              <Link
                key={aide.id}
                href={`/aide/${aide.slug}`}
                className="group bg-white rounded-2xl border border-slate-200/80 hover:border-blue-300 p-6 shadow-xs hover:shadow-md hover:-translate-y-0.5 transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2 mb-4">
                    <span
                      title={regionLabel}
                      className="inline-flex items-center max-w-[150px] truncate text-[11px] font-semibold bg-slate-100 text-slate-700 px-2.5 py-1 rounded-md"
                    >
                      {regionLabel}
                    </span>
                    <span
                      title={secteurLabel}
                      className="inline-flex items-center max-w-[180px] truncate text-[11px] font-semibold bg-blue-50 text-blue-700 px-2.5 py-1 rounded-md"
                    >
                      {secteurLabel}
                    </span>
                  </div>

                  <h2 className="text-lg font-bold text-slate-900 group-hover:text-blue-600 transition-colors leading-snug line-clamp-2 mb-2.5">
                    {titreLabel}
                  </h2>

                  <p className="text-slate-600 text-sm leading-relaxed line-clamp-2 mb-4">
                    {descLabel}
                  </p>

                  {montantLabel && (
                    <div className="bg-emerald-50/80 border border-emerald-200/70 rounded-xl px-3 py-2.5 mb-4">
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-emerald-700 mb-1">
                        Montant &amp; prise en charge
                      </p>
                      <p className="text-xs font-medium text-emerald-950 leading-relaxed line-clamp-2">
                        {renderHighlightedMontant(montantLabel)}
                      </p>
                    </div>
                  )}
                </div>

                <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-3 text-xs">
                  <span
                    title={cleanText(aide.financeurs) || 'Financeur public'}
                    className="text-slate-500 font-medium truncate"
                  >
                    {financeursLabel}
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

      <section className="mt-12 bg-white border border-slate-200/80 rounded-2xl p-6 sm:p-8">
        <h2 className="text-lg sm:text-xl font-bold text-slate-900 mb-3">
          Comprendre les financements — {secteur}
        </h2>
        <p className="text-slate-600 text-sm leading-relaxed mb-5">
          {editorial.intro}
        </p>
        <ul className="space-y-2 mb-8">
          {editorial.keyPoints.map((point) => (
            <li
              key={point}
              className="flex items-start gap-2.5 text-sm text-slate-700"
            >
              <span className="mt-1.5 h-2 w-2 rounded-full bg-blue-600 shrink-0" />
              <span>{point}</span>
            </li>
          ))}
        </ul>

        <h3 className="text-base font-bold text-slate-900 mb-4">
          Questions fréquentes
        </h3>
        <div className="space-y-4">
          {editorial.faq.map((item) => (
            <div
              key={item.question}
              className="border border-slate-200/70 rounded-xl p-4 bg-slate-50/60"
            >
              <h4 className="font-semibold text-slate-900 text-sm mb-1.5">
                {item.question}
              </h4>
              <p className="text-slate-600 text-sm leading-relaxed">
                {item.answer}
              </p>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}

export default async function SecteurPage({ params }: { params: PageParams }) {
  const { slug } = await params;
  const secteurs = await getAllSecteurs();
  const secteur = resolveCategoryFromSlug(secteurs, slug);

  if (!secteur) {
    // Redirection uniquement pour les alias explicitement connus.
    // Tout autre slug inconnu = vrai 404 (aucun repli générique).
    const alias = resolveSectorAlias(slug);
    if (alias && secteurs.includes(alias)) {
      permanentRedirect(`/secteur/${toCategorySlug(alias)}`);
    }

    notFound();
  }

  const canonicalSlug = toCategorySlug(secteur);
  if (slug !== canonicalSlug) {
    permanentRedirect(`/secteur/${canonicalSlug}`);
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
        <SecteurContent secteur={secteur} slug={canonicalSlug} />
      </Suspense>
    </div>
  );
}