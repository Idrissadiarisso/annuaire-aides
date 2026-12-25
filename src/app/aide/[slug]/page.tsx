import { Suspense } from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import ReactMarkdown from 'react-markdown';
import { Metadata } from 'next';
import { cacheLife } from 'next/cache';
import { supabase, Aide, estAideDisponible } from '@/lib/supabase';
import {
  buildAideHref,
  isValidAideSlug,
  normalizeRegion,
  normalizeSector,
  sanitizeExternalHref,
  sanitizeHref,
  toCategorySlug,
} from '@/lib/taxonomy';
import { DEPARTEMENTS } from '@/lib/departements';
import { getCatalogueAides } from '@/lib/catalogue';
import { titreDifferencie, titresDifferencies } from '@/lib/titres';
import DossierOfferModal from '@/components/DossierOfferModal';
import SiteHeader from '@/components/SiteHeader';

type PageParams = Promise<{ slug: string }>;

function formatDateFr(value?: string | null): string | null {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat('fr-FR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}

const STATUT_LABELS: Record<string, string> = {
  ouverte: 'Ouverte',
  a_venir: 'À venir',
  cloturee: 'Clôturée',
  introuvable: 'Plus disponible',
};

function cleanText(value?: string | null): string {
  return value ? value.replace(/\s+/g, ' ').trim() : '';
}

function formatAideMarkdown(raw?: string | null): string {
  if (!raw) return '';

  const sectionHeadings = new Set([
    "présentation de l'aide",
    'qui peut en bénéficier',
    'montant et dépenses couvertes',
    "3 cas d'usage concrets",
    'comment déposer son dossier',
    'questions fréquentes (faq)',
  ]);

  return raw
    .split('\n')
    .map((line) => {
      const trimmed = line.trim();
      if (!trimmed) return '';
      if (trimmed.startsWith('#')) return trimmed;

      const normalized = trimmed.replace(/[?:]+$/, '').toLowerCase();

      // Transformer les titres de sections en H2 (avec ou sans "?" ou ":")
      if (sectionHeadings.has(normalized)) {
        return `\n## ${trimmed}\n`;
      }

      // Transformer les questions de la FAQ en H3
      if (trimmed.endsWith('?') && trimmed.length < 160) {
        return `\n### ${trimmed}\n`;
      }

      // Mettre en gras le début des items numérotés ("1. Titre : texte")
      const numberedMatch = trimmed.match(/^(\d+\.\s+[^:]+:)(.*)$/);
      if (numberedMatch) {
        return `${numberedMatch[1].replace(/^(\d+\.\s+)([^:]+:)/, '$1**$2**')}${numberedMatch[2]}`;
      }

      return trimmed;
    })
    .join('\n');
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
          className="font-bold text-emerald-950 bg-emerald-100 px-1.5 py-0.5 rounded"
        >
          {part}
        </strong>
      );
    }
    regex.lastIndex = 0;
    return <span key={index}>{part}</span>;
  });
}

export async function generateStaticParams() {
  const { data: aides } = await supabase
    .from('aides')
    .select('slug, statut')
    .limit(2000);

  // Fiches mortes hors pré-génération : pas de régénération ISR
  // hebdomadaire pour des pages noindex. Elles restent accessibles
  // par lien direct, générées à la demande (dynamicParams par
  // défaut, même pattern que les départements).
  const slugs = Array.from(
    new Set(
      (aides || [])
        .filter((aide) => estAideDisponible(aide))
        .map((aide) => aide.slug)
        .filter(isValidAideSlug)
    )
  );

  if (slugs.length === 0) {
    return [{ slug: 'exemple' }];
  }

  return slugs.map((slug) => ({ slug }));
}

async function getAideBySlug(slug: string): Promise<Aide | null> {
  'use cache';
  cacheLife('weeks'); // 1 régénération/semaine : à 5 min, les 854 fiches crawlées brûlaient le quota ISR gratuit Vercel (75 % le 23/12).

  if (!isValidAideSlug(slug)) return null;

  // limit(1) plutôt que single() : un slug en double ou une erreur
  // PostgREST ne doit pas transformer une fiche existante en 404.
  const { data, error } = await supabase
    .from('aides')
    .select('*')
    .eq('slug', slug)
    .order('id', { ascending: true })
    .limit(1);

  if (error) {
    console.error('Erreur lecture fiche aide:', slug, error.message);
    return null;
  }

  return ((data as Aide[] | null) || [])[0] ?? null;
}

type SimilarCandidate = Pick<
  Aide,
  'id' | 'titre_seo' | 'slug' | 'region' | 'secteur' | 'montant_resume' | 'statut'
>;

// Pool de candidates partagé par toutes les fiches, une seule requête
// mise en cache. Avant : chaque fiche pré-générée (854) relançait la
// même requête limit(120) au build.
async function getSimilarCandidates(): Promise<SimilarCandidate[]> {
  'use cache';
  cacheLife('weeks'); // 1 régénération/semaine : à 5 min, les 854 fiches crawlées brûlaient le quota ISR gratuit Vercel (75 % le 23/12).

  const { data } = await supabase
    .from('aides')
    .select('id, titre_seo, slug, region, secteur, montant_resume, statut')
    .limit(120);

  return (data as SimilarCandidate[] | null) || [];
}

// Titre différencié (title SEO + H1) : règle déterministe dans
// src/lib/titres.ts. Le départage des collisions exactes exige de voir
// tout le catalogue (déjà chargé et mis en cache, aucune requête en
// plus) ; la map est mémoïsée par référence du catalogue pour ne pas
// la recalculer à chaque fiche pré-générée. Si le catalogue est vide
// (erreur Supabase), repli sur la règle par fiche seule.
const titresParCatalogue = new WeakMap<Aide[], Map<number, string>>();

async function getTitreAffiche(aide: Aide): Promise<string> {
  const catalogue = await getCatalogueAides();
  if (catalogue.length === 0) return titreDifferencie(aide);
  let titres = titresParCatalogue.get(catalogue);
  if (!titres) {
    titres = titresDifferencies(catalogue);
    titresParCatalogue.set(catalogue, titres);
  }
  return titres.get(aide.id) ?? titreDifferencie(aide);
}

export async function generateMetadata({
  params,
}: {
  params: PageParams;
}): Promise<Metadata> {
  const { slug } = await params;
  const aide = await getAideBySlug(slug);

  if (!aide) return { title: 'Aide introuvable' };

  const regionLabel = normalizeRegion(aide.region);
  // Titre différencié (queue générique retirée, région/organisme/montant
  // réel ajouté quand il tient) : voir src/lib/titres.ts. L'ancien
  // suffixe générique n'était en pratique jamais
  // ajouté (titres de 62 caractères minimum) et ne ferait que rediluer
  // ces titres ; sa suppression vaut aussi pour les fiches mortes, qui
  // ne doivent pas se présenter comme un dossier ouvert pendant leur
  // sortie d'index (nettoyage PR n°11, noindex ci-dessous conservé).
  const seoTitle = await getTitreAffiche(aide);

  return {
    title: seoTitle,
    description:
      cleanText(aide.meta_description) ||
      `Tout savoir sur le dispositif ${seoTitle} (${regionLabel}) : montant de la subvention, critères d'éligibilité et préparation du dossier en 2026.`,
    alternates: {
      canonical: `/aide/${slug}`,
    },
    // Fiche clôturée ou introuvable sur la source : accessible par lien
    // direct avec bandeau, mais hors index.
    ...(estAideDisponible(aide)
      ? {}
      : { robots: { index: false, follow: true } }),
    openGraph: {
      title: `${seoTitle} | Radar Aides`,
      description: cleanText(aide.meta_description),
      url: `https://www.radaraides.fr/aide/${slug}`,
      type: 'article',
    },
  };
}

function FicheSkeleton() {
  return (
    <div className="max-w-5xl mx-auto py-10 px-4 sm:px-6">
      <div className="h-4 w-48 bg-slate-200 rounded mb-6 animate-pulse" />
      <div className="bg-white rounded-2xl border border-slate-200/80 p-6 sm:p-10 space-y-6 animate-pulse">
        <div className="h-6 w-40 bg-slate-100 rounded-full" />
        <div className="h-10 w-3/4 bg-slate-200 rounded-xl" />
        <div className="h-32 bg-slate-100 rounded-2xl" />
        <div className="space-y-3">
          <div className="h-4 bg-slate-100 rounded" />
          <div className="h-4 bg-slate-100 rounded" />
          <div className="h-4 w-5/6 bg-slate-100 rounded" />
        </div>
      </div>
    </div>
  );
}

async function AideDetailContent({ currentAide }: { currentAide: Aide }) {
  const regionLabel = normalizeRegion(currentAide.region);
  const secteurLabel = normalizeSector(currentAide.secteur);
  const regionSlug = toCategorySlug(regionLabel);
  const secteurSlug = toCategorySlug(secteurLabel);
  // Même titre différencié que le title SEO : H1, fil d'Ariane et
  // données structurées restent cohérents avec le titre affiché en SERP.
  const titreClean = await getTitreAffiche(currentAide);
  const montantText =
    cleanText(currentAide.montant_resume) ||
    'Selon projet et barème en vigueur';
  const financeursText =
    cleanText(currentAide.financeurs) || 'Organisme public';
  const disponible = estAideDisponible(currentAide);
  const lienOfficiel = sanitizeExternalHref(currentAide.lien_officiel);
  const statutLabel = currentAide.statut
    ? STATUT_LABELS[currentAide.statut]
    : null;
  const dateLimiteLabel = formatDateFr(currentAide.date_limite);
  const dateOuvertureLabel = formatDateFr(currentAide.date_ouverture);
  const dateVerificationLabel = formatDateFr(currentAide.date_verification);

  const candidates = await getSimilarCandidates();

  const allCandidates = candidates.filter(
    (item) => item.id !== currentAide.id && estAideDisponible(item)
  );
  const sameRegionAndSector = allCandidates.filter(
    (item) =>
      normalizeRegion(item.region) === regionLabel &&
      normalizeSector(item.secteur) === secteurLabel
  );
  const sameSector = allCandidates.filter(
    (item) => normalizeSector(item.secteur) === secteurLabel
  );
  const sameRegion = allCandidates.filter(
    (item) => normalizeRegion(item.region) === regionLabel
  );

  const similaires = [
    ...sameRegionAndSector,
    ...sameSector,
    ...sameRegion,
    ...allCandidates,
  ]
    .filter(
      (item, index, self) =>
        index === self.findIndex((t) => t.id === item.id)
    )
    .slice(0, 4);

  const relatedDepts = DEPARTEMENTS.filter((d) =>
    regionLabel === 'France entière'
      ? ['75', '69', '13', '33', '31', '59'].includes(d.code)
      : d.region === regionLabel
  ).slice(0, 6);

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
          name: regionLabel,
          item: `https://www.radaraides.fr/region/${regionSlug}`,
        },
        {
          '@type': 'ListItem',
          position: 3,
          name: secteurLabel,
          item: `https://www.radaraides.fr/secteur/${secteurSlug}`,
        },
        {
          '@type': 'ListItem',
          position: 4,
          name: titreClean,
          item: `https://www.radaraides.fr/aide/${currentAide.slug}`,
        },
      ],
    },
    // GovernmentService seulement si l'aide est disponible : une
    // fiche morte ne doit pas se déclarer service public actif
    // dans les données structurées. Le fil d'Ariane reste.
    ...(disponible
      ? [
          {
            '@context': 'https://schema.org',
            '@type': 'GovernmentService',
            name: titreClean,
            description: cleanText(currentAide.meta_description),
            url: `https://www.radaraides.fr/aide/${currentAide.slug}`,
            areaServed: {
              '@type': 'AdministrativeArea',
              name: regionLabel,
            },
            provider: {
              '@type': 'GovernmentOrganization',
              name: financeursText,
            },
          },
        ]
      : []),
  ];

  return (
    <main className="max-w-5xl mx-auto py-10 px-4 sm:px-6">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <nav className="text-xs font-medium text-slate-500 mb-6 flex flex-wrap items-center gap-1.5">
        <Link href="/" className="hover:text-blue-600">
          Accueil
        </Link>
        <span>/</span>
        <Link href={`/region/${regionSlug}`} className="hover:text-blue-600">
          {regionLabel}
        </Link>
        <span>/</span>
        <Link
          href={`/secteur/${secteurSlug}`}
          className="hover:text-blue-600 text-slate-800"
        >
          {secteurLabel}
        </Link>
      </nav>

      <article className="ra-card rounded-2xl p-6 sm:p-10">
        <div className="flex flex-wrap gap-2 mb-4">
          <Link
            href={`/region/${regionSlug}`}
            className="text-xs font-semibold bg-slate-100 hover:bg-slate-200/80 text-slate-700 px-3 py-1 rounded-full transition"
          >
            {regionLabel}
          </Link>
          <Link
            href={`/secteur/${secteurSlug}`}
            className="text-xs font-semibold bg-blue-50 hover:bg-blue-100/80 text-blue-700 px-3 py-1 rounded-full transition"
          >
            {secteurLabel}
          </Link>
        </div>

        <h1 className="ra-display mb-4 text-3xl font-bold leading-tight text-slate-900 sm:text-[2.6rem]">
          {titreClean}
        </h1>

        {currentAide.meta_description && (
          <p className="text-slate-600 text-base sm:text-lg leading-relaxed mb-8">
            {cleanText(currentAide.meta_description)}
          </p>
        )}

        {!disponible && (
          <div className="mb-8 bg-amber-50 border border-amber-200 rounded-2xl p-5">
            <p className="font-semibold text-amber-900 text-sm">
              {currentAide.statut === 'cloturee'
                ? 'Cette aide est clôturée.'
                : "Cette aide n'est plus disponible."}
            </p>
            <p className="text-sm text-amber-800 mt-1">
              Elle ne figure plus parmi les dispositifs ouverts sur la source
              officielle
              {dateVerificationLabel
                ? ` (dernière vérification : ${dateVerificationLabel})`
                : ''}
              . Consultez les aides similaires ci-dessous ou la liste des
              dispositifs ouverts.
            </p>
          </div>
        )}

        {lienOfficiel && disponible && (
          <div className="mb-8">
            <a
              href={lienOfficiel}
              target="_blank"
              rel="noopener noreferrer nofollow"
              className="inline-flex items-center justify-center bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm px-5 py-3 rounded-xl shadow-sm transition"
            >
              Site officiel ↗
            </a>
            <p className="mt-2 text-xs text-slate-500">
              Dépôt gratuit auprès de l’organisme. Radar Aides est un site privé
              d’information, non officiel.
            </p>
          </div>
        )}

        {/* Encadré En bref */}
        <div className="mb-8 rounded-2xl border border-[#ddd3bf] bg-[#faf7ef] p-5 sm:p-6">
          <p className="ra-kicker mb-4 text-blue-700">
            En bref
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="bg-emerald-50/70 border border-emerald-200/70 rounded-xl p-4">
              <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 mb-1">
                Montant &amp; prise en charge
              </p>
              <p className="text-sm text-emerald-950 leading-relaxed">
                {renderHighlightedMontant(montantText)}
              </p>
            </div>

            <div className="bg-white border border-slate-200/70 rounded-xl p-4">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                Organisme(s) financeur(s)
              </p>
              <p className="text-sm font-medium text-slate-800 leading-relaxed">
                {financeursText}
              </p>
            </div>

            <div className="bg-white border border-slate-200/70 rounded-xl p-4">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                Territoire concerné
              </p>
              <Link
                href={`/region/${regionSlug}`}
                className="text-sm font-semibold text-blue-600 hover:underline"
              >
                {regionLabel}
              </Link>
            </div>

            <div className="bg-white border border-slate-200/70 rounded-xl p-4">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                Thématique / Secteur
              </p>
              <Link
                href={`/secteur/${secteurSlug}`}
                className="text-sm font-semibold text-blue-600 hover:underline"
              >
                {secteurLabel}
              </Link>
            </div>

            {(
              <div className="bg-white border border-slate-200/70 rounded-xl p-4 md:col-span-2">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                  Statut, dates et source
                </p>
                <p className="text-sm font-medium text-slate-800 leading-relaxed">
                  {statutLabel ? `Statut : ${statutLabel}` : 'Statut : à vérifier sur le site officiel'}
                  {currentAide.statut === 'a_venir' && dateOuvertureLabel
                    ? ` · Ouverture : ${dateOuvertureLabel}`
                    : ''}
                  {dateLimiteLabel
                    ? ` · Date limite : ${dateLimiteLabel}`
                    : ''}
                  {dateVerificationLabel
                    ? ` · Dernière vérification : ${dateVerificationLabel}`
                    : ''}
                </p>
                <p className="mt-2 text-xs leading-relaxed text-slate-500">
                  Source des données : Aides-territoires (données publiques).
                  Conditions et dépôt sur le site officiel de l’organisme,
                  gratuitement.{' '}
                  <Link href="/methode" className="font-medium text-blue-700 hover:underline">
                    Notre méthode
                  </Link>
                  {' · '}
                  <Link href="/contact" className="font-medium text-blue-700 hover:underline">
                    Signaler une erreur
                  </Link>
                </p>
              </div>
            )}
          </div>
        </div>

        <div className="text-slate-700 text-[15px] leading-relaxed space-y-4">
          <ReactMarkdown
            components={{
              h2: ({ children }) => (
                <h2 className="ra-display mt-10 mb-3 border-t border-[#e3dac6] pt-6 text-2xl font-bold text-slate-900 first:mt-0 first:border-none first:pt-0">
                  {children}
                </h2>
              ),
              h3: ({ children }) => (
                <h3 className="text-base font-bold text-slate-900 mt-5 mb-1.5">
                  {children}
                </h3>
              ),
              ul: ({ children }) => (
                <ul className="list-disc pl-5 space-y-1.5 text-slate-700">
                  {children}
                </ul>
              ),
              ol: ({ children }) => (
                <ol className="list-decimal pl-5 space-y-2 text-slate-700">
                  {children}
                </ol>
              ),
              a: ({ href, children }) => {
                // Aucun lien parasite issu des données (/&, /$, slug vide,
                // javascript:) ne doit être rendu comme lien interne.
                const cleanHref = sanitizeHref(href);
                if (!cleanHref) return <span>{children}</span>;
                const external = /^https?:\/\//i.test(cleanHref);
                return (
                  <a
                    href={cleanHref}
                    {...(external
                      ? { target: '_blank', rel: 'noopener noreferrer nofollow' }
                      : {})}
                    className="font-medium text-blue-700 hover:underline"
                  >
                    {children}
                  </a>
                );
              },
              strong: ({ children }) => (
                <strong className="font-semibold text-slate-900">
                  {children}
                </strong>
              ),
            }}
          >
            {formatAideMarkdown(currentAide.contenu_markdown)}
          </ReactMarkdown>
        </div>

        {disponible && (
          <DossierOfferModal
            aideTitre={titreClean}
            aideSlug={currentAide.slug}
            regionLabel={regionLabel}
            secteurLabel={secteurLabel}
            lienOfficiel={lienOfficiel ?? undefined}
          />
        )}

        {lienOfficiel && disponible && (
          <div className="mt-8 pt-6 border-t border-slate-200/80 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-blue-50/60 p-5 rounded-2xl">
            <div>
              <p className="font-semibold text-slate-900 text-sm">
                Déposer ou consulter le dossier officiel
              </p>
              <p className="text-xs text-slate-500 mt-0.5">
                Accès gratuit et direct sur le portail de l&apos;organisme
                gestionnaire
              </p>
            </div>
            <a
              href={lienOfficiel}
              target="_blank"
              rel="noopener noreferrer nofollow"
              className="inline-flex items-center justify-center bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm px-5 py-3 rounded-xl shadow-sm transition w-full sm:w-auto"
            >
              Accéder au dossier officiel ↗
            </a>
          </div>
        )}

      </article>

      {similaires && similaires.length > 0 && (
        <section className="mt-12">
          <div className="flex items-center justify-between gap-4 mb-4">
            <h2 className="text-lg sm:text-xl font-bold text-slate-900">
              Aides similaires ({secteurLabel})
            </h2>
            <Link
              href={`/secteur/${secteurSlug}`}
              className="text-xs font-semibold text-blue-600 hover:underline shrink-0"
            >
              Voir tout le secteur →
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {similaires.map((item) => {
              const simMontant = cleanText(item.montant_resume);
              return (
                <Link
                  key={item.id}
                  href={buildAideHref(item.slug)}
                  className="ra-card group flex flex-col justify-between rounded-2xl p-5 transition hover:-translate-y-0.5 hover:border-blue-300"
                >
                  <div>
                    <span className="text-[11px] font-semibold text-blue-600">
                      {normalizeRegion(item.region)} •{' '}
                      {normalizeSector(item.secteur)}
                    </span>
                    <h3 className="font-bold text-slate-900 group-hover:text-blue-600 transition mt-1 text-sm sm:text-base line-clamp-2">
                      {item.titre_seo}
                    </h3>
                  </div>

                  {simMontant && (
                    <p className="mt-3 pt-3 border-t border-slate-100 text-xs text-emerald-900 line-clamp-1">
                      {renderHighlightedMontant(simMontant)}
                    </p>
                  )}
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {relatedDepts.length > 0 && (
        <section className="ra-card mt-8 rounded-2xl p-5 sm:p-6">
          <h2 className="text-sm font-bold text-slate-900 mb-3">
            Consulter les aides par département ({regionLabel})
          </h2>
          <div className="flex flex-wrap gap-2">
            {relatedDepts.map((d) => (
              <Link
                key={d.code}
                href={`/departement/${d.slug}`}
                className="text-xs font-medium bg-slate-100 hover:bg-blue-50 text-slate-700 hover:text-blue-700 px-3 py-1.5 rounded-lg transition"
              >
                {d.name} ({d.code})
              </Link>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}

export default async function AideDetailPage({ params }: { params: PageParams }) {
  const { slug } = await params;
  const currentAide = await getAideBySlug(slug);

  if (!currentAide) {
    notFound();
  }

  return (
    <div className="min-h-screen bg-[#f6f1e7] text-slate-900">
      <SiteHeader widthClassName="max-w-5xl" action={{ href: '/', label: '← Tous les dispositifs' }} />

      <Suspense fallback={<FicheSkeleton />}>
        <AideDetailContent currentAide={currentAide} />
      </Suspense>
    </div>
  );
}