import type { Metadata } from 'next';
import Link from 'next/link';
import { cacheLife } from 'next/cache';
import SiteHeader from '@/components/SiteHeader';
import { selectQualifiedMetiers } from '@/lib/artisans';
import { syntheseBarometre, type SyntheseBarometre } from '@/lib/barometre';
import { getCatalogueAides } from '@/lib/catalogue';
import { normalizeRegion, normalizeSector } from '@/lib/taxonomy';

/**
 * Baromètre mensuel : synthèse datée du catalogue, calculée depuis les
 * données réelles du catalogue partagé (colonnes listes uniquement).
 * Le calcul est mis en cache une semaine, comme le reste
 * du site : le mois affiché est celui du calcul, et title, H1 et
 * chiffres viennent du même instantané. Aucune date de modification
 * fictive n'est émise, ni ici ni au sitemap.
 */
async function getBarometre(): Promise<SyntheseBarometre> {
  'use cache';
  cacheLife('weeks'); // 1 régénération/semaine, comme le catalogue : le baromètre est un instantané daté, pas un compteur temps réel.

  const aides = await getCatalogueAides();
  return syntheseBarometre(aides, new Date(), {
    secteur: normalizeSector,
    region: normalizeRegion,
    metiers: selectQualifiedMetiers(aides).map(
      ({ metier, displayed, activityCount }) => ({
        slug: metier.slug,
        label: metier.label,
        displayedCount: displayed.length,
        activityCount,
      }),
    ),
  });
}

export async function generateMetadata(): Promise<Metadata> {
  const barometre = await getBarometre();
  const titre = `Baromètre des aides publiques — ${barometre.moisLabel}`;
  return {
    title: titre,
    description:
      barometre.totalFiches > 0
        ? `Synthèse datée du catalogue Radar Aides en ${barometre.moisLabel} : ${barometre.ouvertes} aides ouvertes, ${barometre.aVenir} à venir, ${barometre.ferment30Jours} ferment sous 30 jours, répartitions par secteur et par région. Source Aides-territoires, méthode et limites affichées.`
        : 'Synthèse datée du catalogue Radar Aides : aides ouvertes, échéances, répartitions par secteur et par région. Source Aides-territoires, méthode et limites affichées.',
    alternates: { canonical: '/barometre' },
    // Catalogue vide ou illisible : aucun chiffre à indexer.
    ...(barometre.totalFiches === 0
      ? { robots: { index: false, follow: true } }
      : {}),
  };
}

const nombreFr = new Intl.NumberFormat('fr-FR');
const pourcentFr = new Intl.NumberFormat('fr-FR', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

function formatDateFr(iso: string): string {
  return new Intl.DateTimeFormat('fr-FR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(iso));
}

function Kpi({ valeur, label }: { valeur: number; label: string }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5">
      <p className="ra-display text-4xl font-bold text-slate-900">
        {nombreFr.format(valeur)}
      </p>
      <p className="mt-1 text-sm font-semibold text-slate-600">{label}</p>
    </div>
  );
}

function Repartition({
  titre,
  lignes,
  total,
}: {
  titre: string;
  lignes: SyntheseBarometre['parSecteur'];
  total: number;
}) {
  return (
    <div>
      <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-blue-700">
        {titre}
      </h3>
      <ul className="space-y-1 text-sm text-slate-700">
        {lignes.map(({ label, count, part }) => (
          <li key={label} className="flex justify-between gap-4">
            <span>{label}</span>
            <span className="shrink-0">
              <strong>{nombreFr.format(count)}</strong>{' '}
              <span className="text-slate-500">({pourcentFr.format(part)} %)</span>
            </span>
          </li>
        ))}
        <li className="flex justify-between gap-4 border-t border-slate-200 pt-1.5 font-bold text-slate-900">
          <span>Total des aides ouvertes</span>
          <span>{nombreFr.format(total)}</span>
        </li>
      </ul>
    </div>
  );
}

export default async function BarometrePage() {
  'use cache';
  cacheLife('weeks'); // Même rythme que le calcul : page et chiffres régénérés ensemble, une fois par semaine.

  const barometre = await getBarometre();
  const dateCalcul = formatDateFr(barometre.dateCalcul);
  const catalogueVide = barometre.totalFiches === 0;

  return (
    <div className="min-h-screen bg-[#f6f1e7] text-slate-900">
      <SiteHeader action={{ href: '/', label: '← Toutes les aides' }} />

      <main className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <nav className="mb-6 text-xs font-medium text-slate-500">
          <Link href="/" className="hover:text-blue-700">Accueil</Link>
          <span className="mx-1.5">/</span>
          <span className="text-slate-800">Baromètre</span>
        </nav>

        <section className="ra-radar ra-card mb-10 rounded-2xl bg-[#fffdf8] p-6 text-slate-900 sm:p-10">
          <span className="mb-4 inline-flex rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
            Baromètre mensuel
          </span>
          <h1 className="ra-display mb-3 max-w-3xl text-4xl font-bold leading-tight text-slate-900 sm:text-5xl">
            Baromètre des aides publiques — {barometre.moisLabel}
          </h1>
          {catalogueVide ? (
            <p className="max-w-3xl text-sm leading-relaxed text-slate-600 sm:text-base">
              Le catalogue est temporairement illisible : nous préférons ne publier
              aucun chiffre plutôt qu’une synthèse fausse. Réessayez plus tard, ou
              consultez notre{' '}
              <Link href="/methode" className="font-semibold text-blue-700 hover:underline">
                méthode
              </Link>
              .
            </p>
          ) : (
            <>
              <p className="max-w-3xl text-sm leading-relaxed text-slate-600 sm:text-base">
                Au {dateCalcul}, le catalogue Radar Aides compte{' '}
                <strong>{nombreFr.format(barometre.totalFiches)} fiches</strong>, dont{' '}
                <strong>{nombreFr.format(barometre.ouvertes)} aides ouvertes</strong> et{' '}
                {nombreFr.format(barometre.aVenir)} à venir.{' '}
                {nombreFr.format(barometre.ferment30Jours)} aides ouvertes ferment sous
                30 jours. Ces chiffres sont calculés depuis notre catalogue, construit à
                partir des données publiques{' '}
                <a
                  href="https://aides-territoires.anct.gouv.fr/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-blue-700 hover:underline"
                >
                  Aides-territoires
                </a>{' '}
                et régénérés chaque semaine : le mois affiché est celui du calcul, pas
                une date de publication inventée.
              </p>
              <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <Kpi valeur={barometre.totalFiches} label="Fiches au catalogue" />
                <Kpi valeur={barometre.ouvertes} label="Aides ouvertes" />
                <Kpi valeur={barometre.aVenir} label="Aides à venir" />
                <Kpi valeur={barometre.ferment30Jours} label="Ferment sous 30 jours" />
              </div>
            </>
          )}
          <div className="mt-6 flex flex-wrap gap-3 text-sm font-bold">
            <Link
              href="/echeances"
              className="rounded-xl bg-slate-900 px-4 py-2.5 text-white hover:bg-blue-700"
            >
              Aides qui ferment bientôt →
            </Link>
            <Link
              href="/artisans"
              className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-blue-700 hover:border-blue-300"
            >
              Aides par métier →
            </Link>
            <Link
              href="/methode"
              className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-blue-700 hover:border-blue-300"
            >
              Méthode et limites →
            </Link>
          </div>
          <p className="mt-4 text-xs text-slate-500">
            Site privé d’information, non officiel. Dépôt gratuit auprès de l’organisme.
            Aucune garantie d’éligibilité : l’organisme décide.
          </p>
        </section>

        {!catalogueVide ? (
          <>
            <section className="ra-card mb-10 rounded-2xl p-6 sm:p-8">
              <h2 className="ra-display mb-4 text-2xl font-bold">
                Échéances des aides ouvertes
              </h2>
              <div className="grid gap-4 sm:grid-cols-3">
                <Kpi valeur={barometre.ferment30Jours} label="Ferment sous 30 jours" />
                <Kpi valeur={barometre.ferment60Jours} label="Ferment sous 60 jours" />
                <Kpi valeur={barometre.ferment90Jours} label="Ferment sous 90 jours" />
              </div>
              <p className="mt-4 max-w-3xl text-sm leading-relaxed text-slate-600">
                Compteurs cumulatifs : les aides qui ferment sous 30 jours sont incluses
                dans celles sous 60 et 90 jours. Honnêteté des chiffres : sur{' '}
                {nombreFr.format(barometre.ouvertes)} aides ouvertes,{' '}
                {nombreFr.format(barometre.ouvertesSansDateLimite)} (
                {pourcentFr.format(barometre.partSansDateLimite)} %) n’ont pas de date
                limite publiée par la source. Elles ne sont comptées dans aucun horizon,
                et une date absente ne veut pas dire aide permanente. La liste datée,
                aide par aide, est sur la page{' '}
                <Link href="/echeances" className="font-semibold text-blue-700 hover:underline">
                  échéances
                </Link>
                .
              </p>
            </section>

            <section className="ra-card mb-10 rounded-2xl p-6 sm:p-8">
              <h2 className="ra-display mb-2 text-2xl font-bold">
                Répartition des aides ouvertes
              </h2>
              <p className="mb-6 max-w-3xl text-sm leading-relaxed text-slate-600">
                Base : les {nombreFr.format(barometre.ouvertes)} aides ouvertes au{' '}
                {dateCalcul}. Les libellés libres de la source sont regroupés en
                catégories normalisées ; chaque aide compte une seule fois par
                répartition, donc chaque colonne totalise exactement le nombre d’aides
                ouvertes. Pourcentages arrondis au dixième de point.
              </p>
              <div className="grid gap-8 md:grid-cols-2">
                <Repartition
                  titre="Par secteur"
                  lignes={barometre.parSecteur}
                  total={barometre.ouvertes}
                />
                <Repartition
                  titre="Par région"
                  lignes={barometre.parRegion}
                  total={barometre.ouvertes}
                />
              </div>
            </section>

            <section className="ra-card mb-10 rounded-2xl p-6 sm:p-8">
              <h2 className="ra-display mb-2 text-2xl font-bold">
                Métiers artisans couverts
              </h2>
              <p className="mb-6 max-w-3xl text-sm leading-relaxed text-slate-600">
                Seuls les métiers qui passent notre seuil de qualité (assez d’aides
                réellement liées à l’activité) ont une page publique. Les compteurs
                peuvent se chevaucher : une même aide peut concerner plusieurs métiers,
                leur somme n’est donc pas un total.
              </p>
              {barometre.metiers.length > 0 ? (
                <div className="grid gap-4 sm:grid-cols-2">
                  {barometre.metiers.map((metier) => (
                    <Link
                      key={metier.slug}
                      href={`/artisans/${metier.slug}`}
                      className="rounded-2xl border border-slate-200 bg-white p-5 transition hover:border-blue-300"
                    >
                      <p className="ra-display text-xl font-bold text-slate-900">
                        {metier.label}
                      </p>
                      <p className="mt-1 text-sm text-slate-600">
                        {nombreFr.format(metier.displayedCount)} aides affichées ·{' '}
                        {nombreFr.format(metier.activityCount)} liées à l’activité
                      </p>
                    </Link>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-slate-600">
                  Aucun métier n’atteint le seuil de qualité au {dateCalcul}.
                </p>
              )}
              <p className="mt-4 text-sm">
                <Link href="/artisans" className="font-bold text-blue-700 hover:underline">
                  Toutes les aides par métier →
                </Link>
              </p>
            </section>

            <section className="ra-card rounded-2xl p-6 text-sm leading-relaxed text-slate-600 sm:p-8">
              <h2 className="ra-display mb-2 text-2xl font-bold text-slate-900">
                Méthode et limites de ce baromètre
              </h2>
              <ul className="list-disc space-y-2 pl-5">
                <li>
                  Source : les données publiques{' '}
                  <a
                    href="https://aides-territoires.anct.gouv.fr/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold text-blue-700 hover:underline"
                  >
                    Aides-territoires
                  </a>{' '}
                  (Agence nationale de la cohésion des territoires), importées puis
                  revérifiées périodiquement. Le catalogue ne prétend pas être
                  exhaustif : il couvre les dispositifs présents dans cette source,
                  filtrés comme décrit sur la page{' '}
                  <Link href="/methode" className="font-semibold text-blue-700 hover:underline">
                    méthode
                  </Link>
                  .
                </li>
                <li>
                  Le total de {nombreFr.format(barometre.totalFiches)} fiches se décompose
                  exactement ainsi : {nombreFr.format(barometre.ouvertes)} ouvertes,{' '}
                  {nombreFr.format(barometre.aVenir)} à venir,{' '}
                  {nombreFr.format(barometre.introuvables)} introuvables et{' '}
                  {nombreFr.format(barometre.cloturees)} clôturées
                  {barometre.statutInconnu > 0
                    ? `, ${nombreFr.format(barometre.statutInconnu)} au statut non encore vérifié`
                    : ''}
                  . Les fiches introuvables et clôturées sont retirées des listes
                  publiques, mais comptées ici pour que le total soit honnête.
                </li>
                <li>
                  Instantané, pas temps réel : les chiffres sont calculés au{' '}
                  {dateCalcul} puis régénérés chaque semaine. Entre deux calculs, un
                  organisme peut ouvrir, prolonger ou fermer un dispositif.
                </li>
                <li>
                  Dates limites : {pourcentFr.format(barometre.partSansDateLimite)} % des
                  aides ouvertes n’ont pas de date limite publiée par la source
                  {barometre.ouvertesDateLimitePassee > 0
                    ? `, et ${nombreFr.format(barometre.ouvertesDateLimitePassee)} aide${barometre.ouvertesDateLimitePassee > 1 ? 's ont' : ' a'} une date limite déjà passée au calcul, signe d’une revérification en attente`
                    : ''}
                  . Vérifiez toujours la date sur le site officiel de l’organisme avant
                  de déposer, gratuitement.
                </li>
                <li>
                  Radar Aides est un site privé d’information, non officiel : il ne
                  reçoit pas les demandes et ne garantit ni l’éligibilité ni
                  l’obtention d’une aide. Seul l’organisme compétent décide.
                </li>
              </ul>
            </section>
          </>
        ) : null}
      </main>
    </div>
  );
}
