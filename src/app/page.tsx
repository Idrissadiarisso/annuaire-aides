import { Suspense } from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { Aide, estAideDisponible } from '@/lib/supabase';
import { getCatalogueAides } from '@/lib/catalogue';
import { searchAides } from '@/lib/recherche-server';
import {
  exclureFichesMortes,
  normalizeRegion,
  normalizeSector,
  toCategorySlug,
} from '@/lib/taxonomy';
import { DEPARTEMENTS } from '@/lib/departements';
import EmailAlertsPanel from '@/components/EmailAlertsPanel';
import SiteHeader from '@/components/SiteHeader';

export const metadata: Metadata = {
  alternates: {
    canonical: '/',
  },
};

type SearchParams = Promise<{
  q?: string;
  region?: string;
  secteur?: string;
  page?: string;
}>;

const ITEMS_PER_PAGE = 12;

function cleanText(value?: string | null): string {
  return value ? value.replace(/\s+/g, ' ').trim() : '';
}

function cleanDescription(value?: string | null): string {
  const text = cleanText(value);
  if (!text) return '';

  // Supprime les formules d'introduction génériques type "Découvrez le dispositif de ... pour "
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
  const regex =
    /((?:jusqu'à\s+)?\d[\d\s.,]*\s?(?:%|€|euros?|M€|k€))/gi;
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

function buildPageHref(
  params: { q?: string; region?: string; secteur?: string },
  page: number
): string {
  const search = new URLSearchParams();
  if (params.q) search.set('q', params.q);
  if (params.region) search.set('region', params.region);
  if (params.secteur) search.set('secteur', params.secteur);
  if (page > 1) search.set('page', String(page));
  const queryString = search.toString();
  return queryString ? `/?${queryString}` : '/';
}

function CatalogueSkeleton() {
  return (
    <>
      <section className="ra-radar relative overflow-hidden border-b border-[#ddd3bf] bg-[#fffdf8] text-slate-900 py-12 sm:py-16 px-4 sm:px-6">
        <div className="max-w-4xl mx-auto text-center">
          <div className="h-7 w-64 bg-blue-50 rounded-full mx-auto mb-6 animate-pulse" />
          <div className="h-12 max-w-xl bg-slate-200/70 rounded-xl mx-auto mb-4 animate-pulse" />
          <div className="h-6 max-w-md bg-slate-100 rounded-lg mx-auto mb-10 animate-pulse" />
          <div className="h-16 bg-slate-100 rounded-2xl animate-pulse" />
        </div>
      </section>
      <section className="max-w-6xl mx-auto py-12 px-4 sm:px-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div
              key={n}
              className="h-64 bg-white rounded-2xl border border-slate-200/80 p-6 animate-pulse"
            />
          ))}
        </div>
      </section>
    </>
  );
}

async function AidesExplorer({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const q = cleanText(params.q);
  const region = cleanText(params.region);
  const secteur = cleanText(params.secteur);
  const parsedPage = Number.parseInt(params.page || '1', 10);
  const currentPage =
    Number.isNaN(parsedPage) || parsedPage < 1 ? 1 : parsedPage;

  let allMatchingAides: Aide[] | null = null;

  if (q) {
    // Recherche allégée : RPC search_aides_light (colonnes listes
    // uniquement) si la migration est appliquée, sinon repli en
    // mémoire sur le catalogue en cache. L'ancienne RPC renvoyait
    // les fiches complètes, contenu_markdown inclus (egress).
    allMatchingAides = await searchAides(q);
  } else {
    // Catalogue partagé en cache quotidien : avant, chaque visite de
    // l'accueil rechargeait les ~860 fiches depuis Supabase (egress).
    allMatchingAides = await getCatalogueAides();
  }

  // Fiches clôturées ou introuvables sur la source : exclues des listes
  // et du compteur. La recherche légère ne filtre pas sur le statut
  // mais renvoie la colonne statut. Filet supplémentaire : les slugs
  // morts du catalogue en cache sont exclus même si la RPC cesse un
  // jour de renvoyer le statut.
  allMatchingAides = q
    ? exclureFichesMortes(allMatchingAides, await getCatalogueAides())
    : allMatchingAides.filter(estAideDisponible);

  const filteredAides = allMatchingAides.filter((aide) => {
    if (region && normalizeRegion(aide.region) !== region) return false;
    if (secteur && normalizeSector(aide.secteur) !== secteur) return false;
    return true;
  });

  const from = (currentPage - 1) * ITEMS_PER_PAGE;
  const to = from + ITEMS_PER_PAGE;
  const list = filteredAides.slice(from, to);

  // Sélection variée de fiches d'aides pour renforcer le maillage interne
  const featuredAides = allMatchingAides.slice(0, 6);

  const filtersData = allMatchingAides;

  const regions = Array.from(
    new Set(
      filtersData.map((i) => normalizeRegion(i.region)).filter(Boolean)
    )
  ).sort();
  const secteurs = Array.from(
    new Set(
      filtersData
        ?.map((i) => normalizeSector(i.secteur))
        .filter(Boolean)
    )
  ).sort();

  const hasFilters = Boolean(q || region || secteur);
  const totalCount = filteredAides.length;
  const totalPages = Math.max(1, Math.ceil(totalCount / ITEMS_PER_PAGE));

  return (
    <>
      {/* Hero & Barre de recherche */}
      <section className="ra-radar relative overflow-hidden border-b border-[#ddd3bf] bg-[#fffdf8] text-slate-900 px-4 py-12 sm:px-6 sm:py-16">

        <div className="relative max-w-5xl mx-auto">
          <div className="ra-kicker mb-5 inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-3.5 py-1.5 text-blue-700">
            <span className="h-2 w-2 rounded-full bg-blue-600" />
            Subventions, prêts &amp; financements publics
          </div>

          <h1 className="ra-display max-w-3xl text-4xl font-bold leading-[1.08] text-slate-900 sm:text-6xl mb-5">
            Trouvez les aides financières adaptées à votre projet
          </h1>

          <p className="mb-8 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">
            Filtrez instantanément les dispositifs publics par mot-clé,
            territoire et secteur d&apos;activité.
          </p>

          <form
            method="GET"
            className="ra-card grid grid-cols-1 gap-2.5 rounded-2xl p-2.5 text-left sm:p-3 md:grid-cols-12"
          >
            <div className="md:col-span-4">
              <label className="sr-only" htmlFor="q">
                Mot-clé
              </label>
              <input
                id="q"
                type="text"
                name="q"
                defaultValue={q}
                placeholder="Mot-clé (eau, culture, mobilité...)"
                className="w-full h-11 bg-slate-50 hover:bg-slate-100/70 focus:bg-white border border-slate-200 focus:border-blue-500 rounded-xl px-3.5 text-sm text-slate-900 placeholder:text-slate-400 outline-none transition"
              />
            </div>

            <div className="md:col-span-3 relative">
              <label className="sr-only" htmlFor="region">
                Région ou territoire
              </label>
              <select
                id="region"
                name="region"
                defaultValue={region}
                className="w-full h-11 appearance-none bg-slate-50 hover:bg-slate-100/70 focus:bg-white border border-slate-200 focus:border-blue-500 rounded-xl pl-3.5 pr-9 text-sm text-slate-800 outline-none transition cursor-pointer"
              >
                <option value="">Tous les territoires</option>
                {regions.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
              <svg
                className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M19 9l-7 7-7-7"
                />
              </svg>
            </div>

            <div className="md:col-span-3 relative">
              <label className="sr-only" htmlFor="secteur">
                Secteur
              </label>
              <select
                id="secteur"
                name="secteur"
                defaultValue={secteur}
                className="w-full h-11 appearance-none bg-slate-50 hover:bg-slate-100/70 focus:bg-white border border-slate-200 focus:border-blue-500 rounded-xl pl-3.5 pr-9 text-sm text-slate-800 outline-none transition cursor-pointer"
              >
                <option value="">Tous les secteurs</option>
                {secteurs.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
              <svg
                className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M19 9l-7 7-7-7"
                />
              </svg>
            </div>

            <div className="md:col-span-2 flex gap-2">
              <button
                type="submit"
                className="flex-1 h-11 bg-blue-600 hover:bg-blue-700 active:scale-[0.99] text-white font-semibold rounded-xl px-4 text-sm shadow-sm shadow-blue-600/20 transition cursor-pointer"
              >
                Filtrer
              </button>
              {hasFilters && (
                <Link
                  href="/"
                  title="Réinitialiser les filtres"
                  className="inline-flex h-11 items-center justify-center px-3 rounded-xl border border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-50 text-sm transition"
                >
                  ✕
                </Link>
              )}
            </div>
          </form>
          <ul className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-xs font-semibold text-slate-600">
            <li>✓ Lien officiel gratuit sur chaque fiche</li>
            <li>✓ Montant, statut et dates quand ils sont connus</li>
            <li>✓ Aucune garantie d’éligibilité : l’organisme décide</li>
          </ul>
          <p className="mt-3 text-xs leading-relaxed text-slate-500">
            Site privé d’information, non officiel. Dépôt gratuit auprès de l’organisme.
          </p>
        </div>
      </section>

      {/* Liste des résultats */}
      <section className="max-w-6xl mx-auto py-12 px-4 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-7">
          <div>
            <h2 className="ra-display text-2xl font-bold text-slate-900 sm:text-3xl">
              {totalCount}{' '}
              {totalCount > 1
                ? 'dispositifs disponibles'
                : 'dispositif disponible'}
            </h2>
            {hasFilters && (
              <p className="text-sm text-slate-500 mt-0.5">
                Résultats filtrés selon vos critères
              </p>
            )}
          </div>

          {hasFilters && (
            <Link
              href="/"
              className="text-sm font-medium text-blue-600 hover:text-blue-700 hover:underline"
            >
              Tout afficher
            </Link>
          )}
        </div>

        {list.length === 0 ? (
          <div className="bg-white border border-slate-200/80 rounded-2xl p-12 text-center">
            <p className="text-slate-700 font-semibold mb-2">
              Aucune aide ne correspond à ces critères
            </p>
            <p className="text-slate-500 text-sm mb-6">
              Essayez d&apos;élargir votre recherche ou de réinitialiser les
              filtres.
            </p>
            <Link
              href="/"
              className="inline-flex items-center bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold px-5 py-2.5 rounded-xl transition"
            >
              Réinitialiser la recherche
            </Link>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {list.map((aide) => {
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
                    className="ra-card group flex flex-col justify-between rounded-2xl border-t-4 border-t-blue-600 p-6 transition hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-md"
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

                      <h3 className="ra-display mb-2.5 text-xl font-bold leading-snug text-slate-900 transition-colors line-clamp-2 group-hover:text-blue-700">
                        {titreLabel}
                      </h3>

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

            {totalPages > 1 && (
              <nav
                aria-label="Pagination des aides"
                className="mt-10 flex items-center justify-center gap-4"
              >
                {currentPage > 1 ? (
                  <Link
                    href={buildPageHref(
                      { q, region, secteur },
                      currentPage - 1
                    )}
                    className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition"
                  >
                    ← Précédent
                  </Link>
                ) : (
                  <span className="rounded-xl border border-slate-200/60 bg-slate-50 px-4 py-2 text-sm font-medium text-slate-400 cursor-not-allowed">
                    ← Précédent
                  </span>
                )}

                <span className="text-sm text-slate-600">
                  Page{' '}
                  <strong className="font-semibold text-slate-900">
                    {currentPage}
                  </strong>{' '}
                  sur{' '}
                  <strong className="font-semibold text-slate-900">
                    {totalPages}
                  </strong>
                </span>

                {currentPage < totalPages ? (
                  <Link
                    href={buildPageHref(
                      { q, region, secteur },
                      currentPage + 1
                    )}
                    className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition"
                  >
                    Suivant →
                  </Link>
                ) : (
                  <span className="rounded-xl border border-slate-200/60 bg-slate-50 px-4 py-2 text-sm font-medium text-slate-400 cursor-not-allowed">
                    Suivant →
                  </span>
                )}
              </nav>
            )}
          </>
        )}
      </section>

      <section className="max-w-6xl mx-auto pb-10 px-4 sm:px-6">
        <div className="grid lg:grid-cols-2 gap-6">
          <div className="ra-radar rounded-2xl bg-slate-900 p-6 text-white sm:p-8">
            <h2 className="text-xl font-extrabold">Ne ratez plus une aide pour votre activité</h2>
            <p className="mt-2 text-sm text-blue-100 leading-relaxed">Alertes gratuites pour artisans, commerçants, créateurs et repreneurs. Confirmation par e-mail, désinscription en un clic.</p>
            <Link href="/artisans" className="mt-4 inline-flex rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-blue-700 hover:bg-blue-50">Voir les aides par métier →</Link>
            <Link href="/echeances" className="ml-3 mt-4 inline-flex rounded-xl border border-white/40 px-4 py-2.5 text-sm font-bold text-white hover:bg-white/10">Aides qui ferment bientôt →</Link>
          </div>
          <div className="ra-card rounded-2xl p-6 sm:p-8"><EmailAlertsPanel /></div>
        </div>
      </section>

      {/* Accès rapide SEO par territoire, département et secteur */}
      {(regions.length > 0 || secteurs.length > 0 || featuredAides.length > 0) && (
        <section className="max-w-6xl mx-auto pb-16 px-4 sm:px-6">
          <div className="ra-card rounded-2xl p-6 sm:p-8 space-y-8">
            {!hasFilters && featuredAides.length > 0 && (
              <div>
                <h3 className="text-sm font-bold uppercase tracking-wider text-slate-500 mb-3">
                  Fiches d&apos;aides à consulter
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {featuredAides.map((aide) => (
                    <Link
                      key={aide.id}
                      href={`/aide/${aide.slug}`}
                      className="text-xs font-medium bg-slate-50 hover:bg-blue-50 text-slate-700 hover:text-blue-700 border border-slate-200/70 px-3 py-2 rounded-lg transition truncate"
                    >
                      {cleanText(aide.titre_seo)}
                    </Link>
                  ))}
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 pt-2">
              <div>
                <h3 className="text-sm font-bold uppercase tracking-wider text-slate-500 mb-3">
                  Explorer par territoire
                </h3>
                <div className="flex flex-wrap gap-2">
                  {regions.map((r) => (
                    <Link
                      key={r}
                      href={`/region/${toCategorySlug(r)}`}
                      className="text-xs font-medium bg-slate-100 hover:bg-blue-50 text-slate-700 hover:text-blue-700 px-3 py-1.5 rounded-lg transition"
                    >
                      {r}
                    </Link>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="text-sm font-bold uppercase tracking-wider text-slate-500 mb-3">
                  Explorer par secteur
                </h3>
                <div className="flex flex-wrap gap-2">
                  {secteurs.map((s) => (
                    <Link
                      key={s}
                      href={`/secteur/${toCategorySlug(s)}`}
                      className="text-xs font-medium bg-slate-100 hover:bg-blue-50 text-slate-700 hover:text-blue-700 px-3 py-1.5 rounded-lg transition"
                    >
                      {s}
                    </Link>
                  ))}
                </div>
              </div>
            </div>

            <div className="pt-6 border-t border-slate-100">
              <h3 className="text-sm font-bold uppercase tracking-wider text-slate-500 mb-3">
                Explorer par département
              </h3>
              <div className="flex flex-wrap gap-2 mb-3">
                {DEPARTEMENTS.filter((d) =>
                  [
                    '75',
                    '69',
                    '13',
                    '33',
                    '31',
                    '59',
                    '44',
                    '06',
                    '67',
                    '34',
                    '35',
                    '38',
                    '92',
                    '93',
                  ].includes(d.code)
                ).map((dept) => (
                  <Link
                    key={dept.code}
                    href={`/departement/${dept.slug}`}
                    className="text-xs font-medium bg-slate-100 hover:bg-blue-50 text-slate-700 hover:text-blue-700 px-3 py-1.5 rounded-lg transition"
                  >
                    {dept.name} ({dept.code})
                  </Link>
                ))}
              </div>

              <details className="group">
                <summary className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:text-blue-700 cursor-pointer select-none">
                  <span>Afficher les 101 départements français</span>
                  <span className="transition-transform group-open:rotate-180">
                    ▾
                  </span>
                </summary>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {DEPARTEMENTS.map((dept) => (
                    <Link
                      key={dept.code}
                      href={`/departement/${dept.slug}`}
                      className="text-[11px] font-medium bg-slate-50 hover:bg-blue-50 text-slate-600 hover:text-blue-700 border border-slate-200/70 px-2.5 py-1 rounded-md transition"
                    >
                      {dept.name} ({dept.code})
                    </Link>
                  ))}
                </div>
              </details>
            </div>
          </div>
        </section>
      )}
    </>
  );
}

export default function HomePage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  return (
    <div className="min-h-screen flex flex-col bg-[#f6f1e7] text-slate-900 selection:bg-blue-600 selection:text-white">
      <SiteHeader />

      <main className="flex-1">
        <Suspense fallback={<CatalogueSkeleton />}>
          <AidesExplorer searchParams={searchParams} />
        </Suspense>
      </main>

    </div>
  );
}