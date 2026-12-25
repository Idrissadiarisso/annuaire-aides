import { Suspense } from 'react';
import Link from 'next/link';
import { notFound, permanentRedirect } from 'next/navigation';
import { Metadata } from 'next';
import { Aide, estAideDisponible } from '@/lib/supabase';
import { getCatalogueAides, MAX_CARTES_LISTE } from '@/lib/catalogue';
import {
  CANONICAL_SECTORS,
  categorieVideADeindexer,
  getSectorEditorial,
  normalizeRegion,
  normalizeSector,
  resolveCanonicalSector,
  resolveSectorAlias,
  toCategorySlug,
} from '@/lib/taxonomy';
import SiteHeader from '@/components/SiteHeader';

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

// Secteurs canoniques fermés : la résolution d'une page secteur ne
// dépend plus des données. Seuls les slugs composites non canoniques
// restent en vrai 404 et ne sont jamais émis au sitemap.
function getAllSecteurs(): string[] {
  return [...CANONICAL_SECTORS].sort();
}

async function getAidesBySecteur(secteur: string): Promise<Aide[]> {
  const aides = await getCatalogueAides();
  return aides.filter(
    (aide) =>
      estAideDisponible(aide) && normalizeSector(aide.secteur) === secteur
  );
}

export async function generateStaticParams() {
  const secteurs = getAllSecteurs();
  if (secteurs.length === 0) {
    return [{ slug: 'transition-ecologique-eau-energie' }];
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
  const alias = resolveSectorAlias(slug);
  const secteur = resolveCanonicalSector(slug) ?? alias;

  if (!secteur) {
    return { title: 'Secteur introuvable' };
  }

  // Même règle que les régions : secteur canonique sans aide
  // disponible = page accessible mais noindex, hors sitemap.
  // Aucun secteur vide au 2026-12-25, la règle protège la suite.
  const catalogue = await getCatalogueAides();
  const nbDisponibles = catalogue.filter(
    (aide) =>
      estAideDisponible(aide) && normalizeSector(aide.secteur) === secteur
  ).length;

  return {
    title: `Aides financières — ${secteur}`,
    description: `Consultez les subventions, prêts et aides publiques dédiés au secteur ${secteur} sur Radar Aides.`,
    alternates: {
      canonical: `/secteur/${toCategorySlug(secteur)}`,
    },
    ...(categorieVideADeindexer(nbDisponibles, catalogue.length)
      ? { robots: { index: false, follow: true } }
      : {}),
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

      <div className="ra-radar ra-card mb-10 rounded-2xl p-6 sm:p-10">
        <span className="inline-flex items-center text-xs font-semibold bg-blue-50 text-blue-700 px-3 py-1 rounded-full mb-4">
          Secteur • {secteur}
        </span>
        <h1 className="ra-display mb-3 text-4xl font-bold leading-tight text-slate-900 sm:text-5xl">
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
        <div className="ra-card rounded-2xl p-10 text-center">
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
        <>
          {aides.length > MAX_CARTES_LISTE && (
            <p className="mb-6 text-sm text-slate-500">
              Affichage des {MAX_CARTES_LISTE} premiers dispositifs sur{' '}
              {aides.length}. Affinez par mot-clé, territoire ou secteur
              depuis la recherche de l’accueil pour voir les autres.
            </p>
          )}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {aides.slice(0, MAX_CARTES_LISTE).map((aide) => {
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
                className="ra-card group flex flex-col justify-between rounded-2xl border-t-4 border-t-blue-600 p-6 transition hover:-translate-y-0.5 hover:border-blue-300"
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

                  <h2 className="ra-display mb-2.5 text-xl font-bold leading-snug text-slate-900 transition-colors line-clamp-2 group-hover:text-blue-700">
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
        </>
      )}

      <section className="mt-12 ra-card rounded-2xl p-6 sm:p-8">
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
  const secteur = resolveCanonicalSector(slug);

  if (!secteur) {
    // Redirection uniquement pour les alias explicitement connus.
    // Tout autre slug inconnu = vrai 404 (aucun repli générique).
    const alias = resolveSectorAlias(slug);
    if (alias) {
      permanentRedirect(`/secteur/${toCategorySlug(alias)}`);
    }

    notFound();
  }

  const canonicalSlug = toCategorySlug(secteur);
  if (slug !== canonicalSlug) {
    permanentRedirect(`/secteur/${canonicalSlug}`);
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#f6f1e7] text-slate-900">
      <SiteHeader />

      <Suspense fallback={<CategorySkeleton />}>
        <SecteurContent secteur={secteur} slug={canonicalSlug} />
      </Suspense>
    </div>
  );
}