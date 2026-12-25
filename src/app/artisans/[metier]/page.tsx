import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import ArtisanAideCard from '@/components/ArtisanAideCard';
import EmailAlertsPanel from '@/components/EmailAlertsPanel';
import {
  getArtisanSelection,
  getQualifiedArtisanSelections,
  getSyntheseArtisans,
  getSyntheseMetier,
} from '@/lib/artisans-server';
import {
  LIMITES_GUIDE,
  METHODE_GUIDE,
  anneeGuide,
  guideMetier,
  titreGuide,
} from '@/lib/guides-metier';
import { normalizeRegion, normalizeSector } from '@/lib/taxonomy';
import SiteHeader from '@/components/SiteHeader';

type PageParams = Promise<{ metier: string }>;

function formatDateFr(value?: string | null): string | null {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat('fr-FR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date);
}

function cleanText(value?: string | null): string {
  return value ? value.replace(/\s+/g, ' ').trim() : '';
}

// Une page métier n'est pré-générée que si elle passe le seuil de qualité,
// puis revérifie ce seuil à chaque revalidation (sinon 404).
export async function generateStaticParams() {
  const selections = await getQualifiedArtisanSelections();
  if (selections.length === 0) {
    // Cache Components exige au moins un paramètre d'exemple au build.
    // La page reste en 404 tant que le seuil qualité n'est pas atteint.
    return [{ metier: 'couvreurs' }];
  }
  return selections.map(({ metier }) => ({ metier: metier.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: PageParams;
}): Promise<Metadata> {
  const { metier: slug } = await params;
  const selection = await getArtisanSelection(slug);

  if (!selection || !selection.qualified) {
    return {
      title: 'Page métier introuvable',
      robots: { index: false, follow: false },
    };
  }

  const syntheseDatee = await getSyntheseMetier(slug);
  const dateGeneration = syntheseDatee
    ? new Date(syntheseDatee.dateGeneration)
    : new Date();
  const titre = titreGuide(selection.metier, anneeGuide(dateGeneration));
  const dateMaj = formatDateFr(dateGeneration.toISOString());
  const description =
    `${titre} : aides affichées avec montants publiés par la source, ` +
    `dates limites et liens officiels gratuits. Synthèse datée du ${dateMaj}, ` +
    `site privé d’information, non officiel, aucune éligibilité garantie.`;

  return {
    title: titre,
    description,
    alternates: { canonical: `/artisans/${selection.metier.slug}` },
    openGraph: {
      title: `${titre} | Radar Aides`,
      description,
      url: `https://www.radaraides.fr/artisans/${selection.metier.slug}`,
      type: 'website',
      locale: 'fr_FR',
      siteName: 'Radar Aides',
    },
  };
}

export default async function ArtisanMetierPage({ params }: { params: PageParams }) {
  const { metier: slug } = await params;
  const selection = await getArtisanSelection(slug);

  if (!selection || !selection.qualified) {
    notFound();
  }

  const { metier, activity, generic, displayed, activityCount } = selection;
  const syntheseDatee = await getSyntheseMetier(slug);
  const synthese = syntheseDatee?.synthese;
  const dateMaj = syntheseDatee ? formatDateFr(syntheseDatee.dateGeneration) : null;
  const echeancesActivite = (synthese?.prochainesEcheances ?? [])
    .filter((e) => e.perimetre === 'activite')
    .slice(0, 8);
  const echeancesGeneriques = (synthese?.prochainesEcheances ?? [])
    .filter((e) => e.perimetre === 'generique')
    .slice(0, 8);
  const guide =
    synthese && syntheseDatee
      ? guideMetier(selection, synthese, new Date(syntheseDatee.dateGeneration))
      : null;
  const { synthese: syntheseHub } = await getSyntheseArtisans();
  const autresMetiers = syntheseHub.parMetier.filter((entree) => entree.slug !== slug);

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
        name: 'Artisans',
        item: 'https://www.radaraides.fr/artisans',
      },
      {
        '@type': 'ListItem',
        position: 3,
        name: metier.label,
        item: `https://www.radaraides.fr/artisans/${metier.slug}`,
      },
    ],
  };

  const guideJsonLd = guide
    ? {
        '@context': 'https://schema.org',
        '@type': 'Article',
        headline: guide.titre,
        description: guide.phraseCitable,
        inLanguage: 'fr-FR',
        isAccessibleForFree: true,
        dateModified: syntheseDatee?.dateGeneration,
        author: { '@type': 'Organization', name: 'Radar Aides' },
        publisher: { '@type': 'Organization', name: 'Radar Aides' },
        mainEntityOfPage: `https://www.radaraides.fr/artisans/${metier.slug}#guide`,
      }
    : null;
  const jsonLd = guideJsonLd ? [breadcrumbJsonLd, guideJsonLd] : breadcrumbJsonLd;

  return (
    <div className="min-h-screen bg-[#f6f1e7] text-slate-900">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <SiteHeader action={{ href: '/artisans', label: '← Tous les métiers' }} />

      <main className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <nav className="mb-6 flex flex-wrap items-center gap-1.5 text-xs font-medium text-slate-500">
          <Link href="/" className="hover:text-blue-700">Accueil</Link>
          <span>/</span>
          <Link href="/artisans" className="hover:text-blue-700">Artisans</Link>
          <span>/</span>
          <span className="text-slate-800">{metier.label}</span>
        </nav>

        <section className="ra-radar ra-card mb-10 rounded-2xl p-6 sm:p-10">
          <span className="mb-4 inline-flex rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
            Guide {guide?.annee ?? ''} · {displayed.length} aides affichées ·{' '}
            {activityCount} liées à l’activité
            {dateMaj ? ` · synthèse du ${dateMaj}` : ''}
          </span>
          <h1 className="ra-display mb-3 max-w-3xl text-4xl font-bold leading-tight sm:text-5xl">
            {guide ? guide.titre : metier.title}
          </h1>
          <p className="max-w-3xl text-sm leading-relaxed text-slate-600 sm:text-base">
            {metier.intro}
          </p>
          <p className="mt-4 text-xs leading-relaxed text-slate-500">
            Site privé d’information, non officiel. Dépôt gratuit auprès de l’organisme.
          </p>
        </section>


        {synthese && dateMaj && (
          <section aria-labelledby="synthese-metier" className="ra-card mb-12 rounded-2xl p-6 sm:p-8">
            <h2 id="synthese-metier" className="ra-display mb-3 text-3xl font-bold">
              Synthèse au {dateMaj} : {metier.shortLabel}
            </h2>
            <p className="max-w-3xl text-sm leading-relaxed text-slate-600 sm:text-base">
              Au {dateMaj}, cette page affiche {synthese.affichees} aides (
              {synthese.ouvertesAffichees} ouverte{synthese.ouvertesAffichees > 1 ? 's' : ''}
              {synthese.aVenirAffichees > 0
                ? `, ${synthese.aVenirAffichees} à venir`
                : ''}
              ), dont {synthese.generiquesAffichees} aide
              {synthese.generiquesAffichees > 1 ? 's' : ''} entreprise générique
              {synthese.generiquesAffichees > 1 ? 's' : ''} non spécifique
              {synthese.generiquesAffichees > 1 ? 's' : ''} au métier. La sélection
              complète liée à l’activité compte {synthese.activite} aide
              {synthese.activite > 1 ? 's' : ''} : parmi elles,{' '}
              {synthese.echeancesActivite30Jours} ouverte
              {synthese.echeancesActivite30Jours > 1 ? 's' : ''} ferme
              {synthese.echeancesActivite30Jours > 1 ? 'nt' : ''} sous 30 jours et{' '}
              {synthese.echeancesActivite90Jours} sous 90 jours. Séparément, les aides
              entreprise génériques de la sélection comptent{' '}
              {synthese.echeancesGeneriques30Jours} échéance
              {synthese.echeancesGeneriques30Jours > 1 ? 's' : ''} sous 30 jours et{' '}
              {synthese.echeancesGeneriques90Jours} sous 90 jours : ce ne sont pas des
              aides propres au métier. Parmi les aides affichées,{' '}
              {synthese.avecMontantAffichees} publie
              {synthese.avecMontantAffichees > 1 ? 'nt' : ''} un résumé de montant et{' '}
              {synthese.ouvertesSansDateLimiteAffichees} aide
              {synthese.ouvertesSansDateLimiteAffichees > 1 ? 's' : ''} ouverte
              {synthese.ouvertesSansDateLimiteAffichees > 1 ? 's' : ''} n’
              {synthese.ouvertesSansDateLimiteAffichees > 1 ? 'ont' : 'a'} pas de date
              limite publiée : une date absente ne veut pas dire aide permanente.
              Synthèse calculée depuis le catalogue Radar Aides, régénérée chaque semaine ; aucune éligibilité n’est garantie, l’organisme décide.
            </p>

            <h3 className="mb-3 mt-8 text-lg font-extrabold">
              Échéances liées à l’activité (sous 90 jours) : {synthese.echeancesActivite90Jours}
            </h3>
            {echeancesActivite.length > 0 ? (
              <ul className="divide-y divide-slate-100">
                {echeancesActivite.map(({ aide, joursRestants }) => (
                    <li key={aide.id} className="py-4">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className={`inline-flex rounded-md px-2.5 py-1 text-[11px] font-bold ${joursRestants <= 30 ? 'bg-red-50 text-red-700' : 'bg-amber-50 text-amber-800'}`}>
                          Ferme le {formatDateFr(aide.date_limite)}
                        </span>
                        <span className="text-[11px] font-semibold text-slate-500">
                          {normalizeRegion(aide.region)} · {normalizeSector(aide.secteur)}
                        </span>
                      </div>
                      <p className="mt-2 font-bold leading-snug text-slate-900">
                        <Link href={`/aide/${aide.slug}`} className="hover:text-blue-700">{cleanText(aide.titre_seo)}</Link>
                      </p>
                      {cleanText(aide.montant_resume) ? (
                        <p className="mt-1 line-clamp-2 text-sm font-semibold text-emerald-700">{cleanText(aide.montant_resume)}</p>
                      ) : (
                        <p className="mt-1 text-sm text-slate-500">Montant non résumé dans la fiche : à vérifier sur le site officiel.</p>
                      )}
                      <p className="mt-2 flex flex-wrap gap-3 text-sm font-bold">
                        <Link href={`/aide/${aide.slug}`} className="text-blue-700 hover:underline">Voir la fiche →</Link>
                        {aide.lien_officiel ? (
                          <a href={aide.lien_officiel} target="_blank" rel="noopener noreferrer" className="text-emerald-700 hover:underline">Site officiel (gratuit) ↗</a>
                        ) : null}
                      </p>
                    </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm leading-relaxed text-slate-600">
                Aucune aide ouverte liée à l’activité de ce métier ne ferme sous 90 jours
                au {dateMaj}.
              </p>
            )}
            <h3 className="mb-3 mt-8 text-lg font-extrabold">
              Échéances des aides entreprise génériques (sous 90 jours) : {synthese.echeancesGeneriques90Jours}
            </h3>
            <p className="mb-2 text-sm leading-relaxed text-slate-600">
              Ces aides ne sont pas spécifiques au métier : elles sont listées séparément
              pour ne pas les confondre avec les échéances liées à l’activité ci-dessus.
            </p>
            {echeancesGeneriques.length > 0 ? (
              <ul className="divide-y divide-slate-100">
                {echeancesGeneriques.map(({ aide, joursRestants }) => (
                    <li key={aide.id} className="py-4">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className={`inline-flex rounded-md px-2.5 py-1 text-[11px] font-bold ${joursRestants <= 30 ? 'bg-red-50 text-red-700' : 'bg-amber-50 text-amber-800'}`}>
                          Ferme le {formatDateFr(aide.date_limite)}
                        </span>
                        <span className="text-[11px] font-semibold text-slate-500">
                          {normalizeRegion(aide.region)} · {normalizeSector(aide.secteur)}
                        </span>
                      </div>
                      <p className="mt-2 font-bold leading-snug text-slate-900">
                        <Link href={`/aide/${aide.slug}`} className="hover:text-blue-700">{cleanText(aide.titre_seo)}</Link>
                      </p>
                      {cleanText(aide.montant_resume) ? (
                        <p className="mt-1 line-clamp-2 text-sm font-semibold text-emerald-700">{cleanText(aide.montant_resume)}</p>
                      ) : (
                        <p className="mt-1 text-sm text-slate-500">Montant non résumé dans la fiche : à vérifier sur le site officiel.</p>
                      )}
                      <p className="mt-2 flex flex-wrap gap-3 text-sm font-bold">
                        <Link href={`/aide/${aide.slug}`} className="text-blue-700 hover:underline">Voir la fiche →</Link>
                        {aide.lien_officiel ? (
                          <a href={aide.lien_officiel} target="_blank" rel="noopener noreferrer" className="text-emerald-700 hover:underline">Site officiel (gratuit) ↗</a>
                        ) : null}
                      </p>
                    </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm leading-relaxed text-slate-600">
                Aucune aide entreprise générique ouverte de la sélection ne ferme sous
                90 jours au {dateMaj}.
              </p>
            )}
            <p className="mt-4 text-sm leading-relaxed text-slate-600">
              Toutes les échéances du catalogue :{' '}
              <Link href="/echeances" className="font-semibold text-blue-700 hover:underline">
                aides qui ferment bientôt
              </Link>
              . Comment ces chiffres sont produits :{' '}
              <Link href="/methode" className="font-semibold text-blue-700 hover:underline">
                notre méthode de vérification
              </Link>
              .
            </p>

            <div className="mt-8 grid gap-8 md:grid-cols-2">
              <div>
                <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-blue-700">
                  Aides liées à l’activité par région ({synthese.activite})
                </h3>
                <ul className="space-y-1 text-sm text-slate-700">
                  {synthese.parRegionActivite.map(({ region, count }) => (
                    <li key={region} className="flex justify-between gap-4">
                      <span>{region}</span>
                      <strong>{count}</strong>
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-blue-700">
                  Aides liées à l’activité par secteur ({synthese.activite})
                </h3>
                <ul className="space-y-1 text-sm text-slate-700">
                  {synthese.parSecteurActivite.map(({ secteur, count }) => (
                    <li key={secteur} className="flex justify-between gap-4">
                      <span>{secteur}</span>
                      <strong>{count}</strong>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </section>
        )}

        {guide && synthese && (
          <section
            id="guide"
            aria-labelledby="guide-metier"
            className="ra-card mb-12 scroll-mt-24 rounded-2xl p-6 sm:p-8"
          >
            <h2 id="guide-metier" className="ra-display mb-3 text-3xl font-bold">
              Guide {guide.annee} : montants et échéances, aide par aide
            </h2>
            <p className="max-w-3xl text-sm leading-relaxed text-slate-600 sm:text-base">
              {guide.phraseCitable} Le tableau ci-dessous reprend les{' '}
              {synthese.affichees} aides affichées de cette page, triées par
              échéance : montant tel que publié par la source, date limite
              quand elle existe, lien officiel gratuit pour déposer. Aucun
              montant n’est calculé ni garanti par Radar Aides, et aucune
              éligibilité n’est promise : l’organisme décide.
            </p>
            <p className="mt-3 text-xs leading-relaxed text-slate-500">
              Site privé d’information, non officiel. Dépôt gratuit auprès de
              l’organisme.
            </p>

            <div className="mt-6 overflow-x-auto">
              <table className="w-full min-w-[720px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs uppercase tracking-wider text-blue-700">
                    <th scope="col" className="py-2 pr-4 font-bold">Aide</th>
                    <th scope="col" className="py-2 pr-4 font-bold">
                      Montant publié par la source
                    </th>
                    <th scope="col" className="py-2 pr-4 font-bold">Échéance</th>
                    <th scope="col" className="py-2 pr-4 font-bold">Région</th>
                    <th scope="col" className="py-2 font-bold">Dépôt</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {guide.lignes.map(({ aide, perimetre, montant, echeance }) => (
                    <tr key={aide.id} className="align-top">
                      <td className="py-3 pr-4">
                        <Link
                          href={`/aide/${aide.slug}`}
                          className="font-bold leading-snug text-slate-900 hover:text-blue-700"
                        >
                          {cleanText(aide.titre_seo)}
                        </Link>
                        <span className="mt-1 block text-[11px] font-semibold text-slate-500">
                          {perimetre === 'activite'
                            ? 'Liée à l’activité'
                            : 'Aide entreprise générique'}
                          {' · '}
                          {normalizeSector(aide.secteur)}
                        </span>
                      </td>
                      <td className="py-3 pr-4">
                        {montant ? (
                          <span className="font-semibold text-emerald-700">
                            {montant}
                          </span>
                        ) : (
                          <span className="text-slate-500">
                            Non résumé dans la fiche : à vérifier sur le site
                            officiel
                          </span>
                        )}
                      </td>
                      <td className="py-3 pr-4">
                        {echeance.type === 'ferme' && (
                          <span
                            className={`inline-flex rounded-md px-2.5 py-1 text-[11px] font-bold ${
                              echeance.joursRestants <= 30
                                ? 'bg-red-50 text-red-700'
                                : echeance.joursRestants <= 90
                                  ? 'bg-amber-50 text-amber-800'
                                  : 'bg-slate-100 text-slate-700'
                            }`}
                          >
                            Ferme le {formatDateFr(echeance.dateLimite)} (J-
                            {echeance.joursRestants})
                          </span>
                        )}
                        {echeance.type === 'a_venir' && (
                          <span className="inline-flex rounded-md bg-blue-50 px-2.5 py-1 text-[11px] font-bold text-blue-700">
                            À venir
                            {echeance.dateOuverture
                              ? ` · ouvre le ${formatDateFr(echeance.dateOuverture)}`
                              : ''}
                            {echeance.dateLimite
                              ? ` · ferme le ${formatDateFr(echeance.dateLimite)}`
                              : ''}
                          </span>
                        )}
                        {echeance.type === 'sans_date_limite' && (
                          <span className="text-slate-500">
                            Pas de date limite publiée (ne veut pas dire aide
                            permanente)
                          </span>
                        )}
                        {echeance.type === 'date_depassee' && (
                          <span className="inline-flex rounded-md bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-600">
                            Date limite du {formatDateFr(echeance.dateLimite)}{' '}
                            dépassée : à revérifier sur le site officiel
                          </span>
                        )}
                      </td>
                      <td className="py-3 pr-4 text-slate-600">
                        {normalizeRegion(aide.region)}
                      </td>
                      <td className="py-3">
                        {aide.lien_officiel ? (
                          <a
                            href={aide.lien_officiel}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="font-bold text-emerald-700 hover:underline"
                          >
                            Site officiel (gratuit) ↗
                          </a>
                        ) : (
                          <span className="text-slate-500">
                            Lien officiel sur la fiche
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-slate-600">
              Périmètre du tableau : les {synthese.affichees} aides affichées
              de cette page (sélection plafonnée). La sélection complète du
              métier compte {synthese.activite} aides liées à l’activité ;
              les compteurs d’échéances de la synthèse ci-dessus portent sur
              cette sélection complète. Toutes les dates du catalogue :{' '}
              <Link
                href="/echeances"
                className="font-semibold text-blue-700 hover:underline"
              >
                aides qui ferment bientôt
              </Link>
              .
            </p>

            <div className="mt-8 grid gap-8 md:grid-cols-2">
              <div>
                <h3 className="mb-3 text-lg font-extrabold">
                  Méthode : d’où viennent ces chiffres
                </h3>
                <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed text-slate-600">
                  {METHODE_GUIDE.map((ligne) => (
                    <li key={ligne}>{ligne}</li>
                  ))}
                </ul>
                <p className="mt-3 text-sm leading-relaxed text-slate-600">
                  Détail complet :{' '}
                  <Link
                    href="/methode"
                    className="font-semibold text-blue-700 hover:underline"
                  >
                    notre méthode de vérification
                  </Link>
                  .
                </p>
              </div>
              <div>
                <h3 className="mb-3 text-lg font-extrabold">
                  Limites à connaître avant de déposer
                </h3>
                <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed text-slate-600">
                  {LIMITES_GUIDE.map((ligne) => (
                    <li key={ligne}>{ligne}</li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="mt-8 rounded-xl bg-slate-50 p-4">
              <h3 className="mb-2 text-sm font-extrabold">
                Citer ce guide (blog, article, ressource)
              </h3>
              <p className="text-sm leading-relaxed text-slate-600">
                {guide.citation}
              </p>
            </div>
          </section>
        )}

        <section aria-labelledby="aides-activite" className="mb-12">
          <div className="mb-5">
            <h2 id="aides-activite" className="ra-display text-3xl font-bold">
              {metier.activityHeading}
            </h2>
            <p className="mt-1 max-w-3xl text-sm leading-relaxed text-slate-600">
              {metier.activityNote}
            </p>
          </div>
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {activity.map((item) => (
              <ArtisanAideCard key={item.aide.id} item={item} />
            ))}
          </div>
        </section>

        {generic.length > 0 && (
          <section aria-labelledby="aides-entreprise" className="mb-12">
            <div className="mb-5">
              <h2 id="aides-entreprise" className="ra-display text-3xl font-bold">
                {metier.genericHeading}
              </h2>
              <p className="mt-1 max-w-3xl text-sm leading-relaxed text-slate-600">
                Ces dispositifs ne sont pas spécifiques au métier : ce sont des aides entreprise
                susceptibles de concerner investissement, équipement, formation, embauche,
                numérique ou développement, sous réserve des critères officiels.
              </p>
            </div>
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {generic.map((item) => (
                <ArtisanAideCard key={item.aide.id} item={item} />
              ))}
            </div>
          </section>
        )}

        <section className="mb-12 grid gap-6 lg:grid-cols-2">
          <div className="ra-radar rounded-2xl bg-slate-900 p-6 text-white sm:p-8">
            <h2 className="text-xl font-extrabold">
              Alertes gratuites pour {metier.shortLabel}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-blue-100">
              Recevez les nouvelles aides correspondant à votre profil, avec confirmation par
              e-mail et désinscription en un clic. Le secteur est prérempli, vous pouvez l’ajuster.
            </p>
          </div>
          <div className="ra-card rounded-2xl p-6 sm:p-8">
            <EmailAlertsPanel
              defaultProfile={metier.profile}
              defaultSecteur={metier.alertSecteur}
            />
          </div>
        </section>

        {autresMetiers.length > 0 && (
          <nav aria-label="Autres métiers" className="ra-card mb-12 rounded-2xl p-6 sm:p-8">
            <h2 className="mb-3 text-lg font-extrabold">Aides pour les autres métiers</h2>
            <ul className="flex flex-wrap gap-3 text-sm font-bold">
              {autresMetiers.map((entree) => (
                <li key={entree.slug}>
                  <Link
                    href={`/artisans/${entree.slug}`}
                    className="inline-flex rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-blue-700 hover:border-blue-300"
                  >
                    {entree.label} ({entree.synthese.affichees} aides affichées) →
                  </Link>
                </li>
              ))}
              <li>
                <Link
                  href="/echeances"
                  className="inline-flex rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-blue-700 hover:border-blue-300"
                >
                  Aides qui ferment bientôt →
                </Link>
              </li>
            </ul>
          </nav>
        )}

        <aside className="ra-card rounded-2xl p-6 sm:p-8">
          <h2 className="mb-2 text-lg font-extrabold">Et côté demandes clients ?</h2>
          <p className="max-w-3xl text-sm leading-relaxed text-slate-600">
            {metier.automationNote}
          </p>
        </aside>
      </main>
    </div>
  );
}
