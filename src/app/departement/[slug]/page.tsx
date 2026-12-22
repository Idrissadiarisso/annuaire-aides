import { Suspense } from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Metadata } from 'next';
import { Aide, estAideDisponible } from '@/lib/supabase';
import { getCatalogueAides, MAX_CARTES_LISTE } from '@/lib/catalogue';
import { normalizeRegion, normalizeSector, toCategorySlug } from '@/lib/taxonomy';
import {
  DEPARTEMENTS,
  DepartementInfo,
  resolveDepartementFromSlug,
} from '@/lib/departements';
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

async function getAidesForDepartement(dept: DepartementInfo): Promise<Aide[]> {
  const catalogue = await getCatalogueAides();

  const filtered = catalogue.filter((aide) => {
    if (!estAideDisponible(aide)) return false;
    const aideRegion = normalizeRegion(aide.region);
    return aideRegion === dept.region || aideRegion === 'France entière';
  });

  // Prioriser les dispositifs régionaux propres au département avant les aides nationales
  return filtered.sort((a, b) => {
    const aIsRegional = normalizeRegion(a.region) === dept.region ? 0 : 1;
    const bIsRegional = normalizeRegion(b.region) === dept.region ? 0 : 1;
    return aIsRegional - bIsRegional;
  });
}

export async function generateStaticParams() {
  // Aucun département pré-généré au build : ces 101 pages sont en
  // noindex (contenu quasi-dupliqué région + France entière) et
  // chacune rendait ~340 cartes. Elles sont générées à la demande
  // puis mises en cache (dynamicParams par défaut), URLs inchangées.
  // Les pré-générer a contribué à l'échec de build du 2026-12-22
  // (RangeError: Invalid string length en génération statique).
  // Cache Components exige au moins un paramètre pour valider la
  // route au build : un seul département est pré-généré.
  return [{ slug: DEPARTEMENTS[0].slug }];
}

export async function generateMetadata({
  params,
}: {
  params: PageParams;
}): Promise<Metadata> {
  const { slug } = await params;
  const dept = resolveDepartementFromSlug(slug);

  if (!dept) {
    return { title: 'Département introuvable' };
  }

  return {
    title: `Aides et subventions dans le ${dept.name} (${dept.code}) en 2026`,
    description: `Liste complète des aides financières, subventions publiques et dispositifs d'État ou régionaux accessibles dans le ${dept.name} (${dept.code}, ${dept.chefLieu}) en 2026.`,
    alternates: {
      canonical: `/departement/${dept.slug}`,
    },
    // Pages quasi-dupliquées (aides de la région + France entière) :
    // hors index et hors sitemap tant qu'elles n'ont pas de contenu
    // réellement local. URLs et liens internes conservés pour les
    // utilisateurs ; follow laisse passer le maillage vers les fiches.
    robots: {
      index: false,
      follow: true,
    },
  };
}

function DepartementSkeleton() {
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

async function DepartementContent({ dept }: { dept: DepartementInfo }) {
  const aides = await getAidesForDepartement(dept);

  const regionalCount = aides.filter(
    (a) => normalizeRegion(a.region) === dept.region && dept.region !== 'France entière'
  ).length;

  const topSectors = Array.from(
    aides.reduce((acc, aide) => {
      const s = normalizeSector(aide.secteur);
      if (s && s !== 'Autre') acc.set(s, (acc.get(s) || 0) + 1);
      return acc;
    }, new Map<string, number>())
  )
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([sector]) => sector);

  const faqItems = [
    {
      question: `Quelles aides publiques sont accessibles dans le ${dept.name} (${dept.code}) ?`,
      answer: `Les porteurs de projets situés dans le ${dept.name} (autour de ${dept.chefLieu}) peuvent cumuler ou mobiliser les dispositifs nationaux (France entière) ainsi que les aides rattachées à la région ${dept.region}, selon leur statut et la nature du projet.`,
    },
    {
      question: `Faut-il déposer sa demande avant de lancer un projet dans le ${dept.name} ?`,
      answer: `Oui, dans la majorité des subventions publiques (régionales, d'État, environnementales ou d'investissement), le dossier doit être déposé ou accusé réception avant le démarrage des travaux ou la signature des devis engageants.`,
    },
  ];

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
          name: dept.region,
          item: `https://www.radaraides.fr/region/${toCategorySlug(dept.region)}`,
        },
        {
          '@type': 'ListItem',
          position: 3,
          name: `${dept.name} (${dept.code})`,
          item: `https://www.radaraides.fr/departement/${dept.slug}`,
        },
      ],
    },
    {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: faqItems.map((item) => ({
        '@type': 'Question',
        name: item.question,
        acceptedAnswer: {
          '@type': 'Answer',
          text: item.answer,
        },
      })),
    },
  ];

  const nearbyDepts = DEPARTEMENTS.filter(
    (d) => d.region === dept.region && d.code !== dept.code
  ).slice(0, 8);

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
        <Link
          href={`/region/${toCategorySlug(dept.region)}`}
          className="hover:text-blue-600"
        >
          {dept.region}
        </Link>
        <span>/</span>
        <span className="text-slate-800">
          {dept.name} ({dept.code})
        </span>
      </nav>

      <div className="ra-radar ra-card mb-10 rounded-2xl p-6 sm:p-10">
        <span className="inline-flex items-center text-xs font-semibold bg-blue-50 text-blue-700 px-3 py-1 rounded-full mb-4">
          Département {dept.code} • {dept.region}
        </span>
        <h1 className="ra-display mb-3 text-4xl font-bold leading-tight text-slate-900 sm:text-5xl">
          Aides et subventions — {dept.name} ({dept.code})
        </h1>
        <p className="text-slate-600 text-sm sm:text-base max-w-2xl">
          {aides.length} dispositifs répertoriés pour le département{' '}
          <strong>{dept.name}</strong> ({dept.chefLieu}), dont{' '}
          <strong>{regionalCount}</strong> rattachés au périmètre {dept.region} et
          les aides nationales applicables sur le territoire.
        </p>
      </div>

      {aides.length === 0 ? (
        <div className="ra-card rounded-2xl p-10 text-center">
          <p className="text-slate-700 font-semibold mb-4">
            Aucune aide disponible pour ce département pour le moment.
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
          Financer un projet dans le {dept.name} ({dept.code})
        </h2>
        <p className="text-slate-600 text-sm leading-relaxed mb-6">
          Les acteurs économiques, associations, collectivités et particuliers du{' '}
          <strong>{dept.name}</strong> ({dept.chefLieu}) peuvent mobiliser{' '}
          <strong>{aides.length} dispositifs</strong> nationaux et régionaux (
          {dept.region})
          {topSectors.length > 0
            ? `, notamment dans les domaines suivants : ${topSectors.join(', ')}.`
            : '.'}
        </p>

        <h3 className="text-base font-bold text-slate-900 mb-4">
          Questions fréquentes — {dept.name}
        </h3>
        <div className="space-y-4 mb-8">
          {faqItems.map((item) => (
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

        {nearbyDepts.length > 0 && (
          <div>
            <h3 className="text-sm font-bold text-slate-900 mb-3">
              Autres départements en {dept.region}
            </h3>
            <div className="flex flex-wrap gap-2">
              {nearbyDepts.map((d) => (
                <Link
                  key={d.code}
                  href={`/departement/${d.slug}`}
                  className="text-xs font-medium bg-slate-100 hover:bg-blue-50 text-slate-700 hover:text-blue-700 px-3 py-1.5 rounded-lg transition"
                >
                  {d.name} ({d.code})
                </Link>
              ))}
            </div>
          </div>
        )}
      </section>
    </main>
  );
}

export default async function DepartementPage({
  params,
}: {
  params: PageParams;
}) {
  const { slug } = await params;
  const dept = resolveDepartementFromSlug(slug);

  if (!dept) {
    notFound();
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#f6f1e7] text-slate-900">
      <SiteHeader />

      <Suspense fallback={<DepartementSkeleton />}>
        <DepartementContent dept={dept} />
      </Suspense>
    </div>
  );
}