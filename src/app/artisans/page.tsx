import type { Metadata } from 'next';
import Link from 'next/link';
import EmailAlertsPanel from '@/components/EmailAlertsPanel';
import {
  getQualifiedArtisanSelections,
  getSyntheseArtisans,
} from '@/lib/artisans-server';
import { anneeGuide } from '@/lib/guides-metier';
import SiteHeader from '@/components/SiteHeader';

export async function generateMetadata(): Promise<Metadata> {
  const selections = await getQualifiedArtisanSelections();
  return {
    title: 'Aides artisans par métier : guides montants et échéances',
    description:
      'Guides datés Radar Aides par métier (couvreurs, chauffagistes, artisans du bâtiment, créateurs et repreneurs) : montants publiés par la source, dates limites, synthèse et liens officiels gratuits. Site non officiel.',
    alternates: { canonical: '/artisans' },
    ...(selections.length === 0
      ? { robots: { index: false, follow: true } }
      : {}),
  };
}

function formatDateFr(value: string): string {
  return new Intl.DateTimeFormat('fr-FR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date(value));
}

export default async function ArtisansPage() {
  const selections = await getQualifiedArtisanSelections();
  const { dateGeneration, synthese } = await getSyntheseArtisans();
  const dateMaj = formatDateFr(dateGeneration);
  const annee = anneeGuide(new Date(dateGeneration));
  const syntheseParSlug = new Map(
    synthese.parMetier.map((entree) => [entree.slug, entree.synthese]),
  );

  return (
    <div className="min-h-screen bg-[#f6f1e7] text-slate-900">
      <SiteHeader action={{ href: '/', label: '← Toutes les aides' }} />

      <main className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <nav className="mb-6 text-xs font-medium text-slate-500">
          <Link href="/" className="hover:text-blue-700">Accueil</Link>
          <span className="mx-1.5">/</span>
          <span className="text-slate-800">Artisans</span>
        </nav>

        <section className="ra-radar ra-card mb-10 rounded-2xl p-6 sm:p-10">
          <span className="mb-4 inline-flex rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
            Guides {annee} par métier · synthèse du {dateMaj}
          </span>
          <h1 className="ra-display mb-3 max-w-3xl text-4xl font-bold leading-tight sm:text-5xl">
            Aides artisans {annee} par métier : montants et échéances
          </h1>
          <p className="max-w-3xl text-sm leading-relaxed text-slate-600 sm:text-base">
            Chaque métier a un guide daté sur sa page : synthèse chiffrée, tableau des montants
            publiés par la source et des dates limites aide par aide, méthode et limites
            affichées, référence prête à citer pour les blogs et ressources artisans. Ces pages
            ne dupliquent pas les fiches Radar Aides : elles regroupent les dispositifs déjà
            présents dans la base quand ils concernent réellement un métier. Le lien officiel
            gratuit reste toujours accessible avant toute option payante, et Radar Aides, site
            privé d’information non officiel, ne garantit ni l’éligibilité ni l’obtention d’une
            aide.
          </p>
          {selections.length > 0 && (
            <p className="mt-3 max-w-3xl text-sm leading-relaxed text-slate-600 sm:text-base">
              Au {dateMaj}, {synthese.metiersQualifies} pages métier sont publiées, avec{' '}
              {synthese.aidesDistinctesAffichees} aides distinctes affichées. Parmi les
              sélections complètes de ces métiers, {synthese.echeances30JoursDistinctes}{' '}
              aide{synthese.echeances30JoursDistinctes > 1 ? 's' : ''} ouverte
              {synthese.echeances30JoursDistinctes > 1 ? 's' : ''} ferme
              {synthese.echeances30JoursDistinctes > 1 ? 'nt' : ''} sous 30 jours et{' '}
              {synthese.echeances90JoursDistinctes} sous 90 jours. Synthèse calculée depuis
              le catalogue Radar Aides et régénérée chaque semaine ; une même aide peut
              concerner plusieurs métiers, les totaux ci-dessus sont dédoublonnés.
            </p>
          )}
          <p className="mt-3 max-w-3xl text-sm leading-relaxed text-slate-600 sm:text-base">
            Une échéance proche ? La page{' '}
            <Link href="/echeances" className="font-semibold text-blue-700 hover:underline">
              aides qui ferment bientôt
            </Link>{' '}
            liste les dates limites à venir, régénérée chaque semaine. Comment ces chiffres
            sont produits :{' '}
            <Link href="/methode" className="font-semibold text-blue-700 hover:underline">
              notre méthode de vérification
            </Link>
            .
          </p>
        </section>

        {selections.length > 0 ? (
          <section className="grid gap-6 md:grid-cols-2">
            {selections.map(({ metier, displayed, activityCount }) => {
              const syntheseMetier = syntheseParSlug.get(metier.slug);
              const prochaine = syntheseMetier?.prochainesEcheances[0];
              return (
              <Link
                key={metier.slug}
                href={`/artisans/${metier.slug}#guide`}
                className="ra-card group rounded-2xl border-t-4 border-t-blue-600 p-6 transition hover:-translate-y-0.5 hover:border-blue-300 sm:p-8"
              >
                <p className="mb-2 text-xs font-bold uppercase tracking-wider text-blue-700">
                  {displayed.length} aides affichées · {activityCount} liées à l’activité
                </p>
                <h2 className="ra-display mb-2 text-3xl font-bold group-hover:text-blue-700">
                  {metier.label}
                </h2>
                <p className="text-sm leading-relaxed text-slate-600">{metier.description}</p>
                {syntheseMetier && (
                  <p className="mt-3 text-sm leading-relaxed text-slate-600">
                    {syntheseMetier.echeances90Jours > 0 ? (
                      <>
                        <strong className="text-slate-900">
                          {syntheseMetier.echeances90Jours} échéance
                          {syntheseMetier.echeances90Jours > 1 ? 's' : ''} sous 90 jours
                        </strong>{' '}
                        dans la sélection complète
                        {prochaine?.aide.date_limite
                          ? `, la plus proche le ${formatDateFr(prochaine.aide.date_limite)}`
                          : ''}
                        .
                      </>
                    ) : (
                      <>Aucune échéance sous 90 jours dans la sélection complète au {dateMaj}.</>
                    )}
                  </p>
                )}
                <span className="mt-5 inline-flex text-sm font-bold text-blue-700">
                  Lire le guide {annee} {metier.shortLabel} : montants et échéances →
                </span>
              </Link>
              );
            })}
          </section>
        ) : (
          <section className="ra-card rounded-2xl p-8 text-center">
            <h2 className="mb-2 text-xl font-bold">Pages métier en préparation</h2>
            <p className="mx-auto max-w-2xl text-sm leading-relaxed text-slate-600">
              Aucune page métier n’atteint encore le seuil de qualité retenu. En attendant,
              utilisez la recherche générale.
            </p>
            <Link
              href="/"
              className="mt-5 inline-flex rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
            >
              Voir toutes les aides
            </Link>
          </section>
        )}

        <section className="mt-12 grid gap-6 lg:grid-cols-2">
          <div className="ra-radar rounded-2xl bg-slate-900 p-6 text-white sm:p-8">
            <h2 className="text-xl font-extrabold">Recevoir les nouvelles aides artisans</h2>
            <p className="mt-2 text-sm leading-relaxed text-blue-100">
              Alertes gratuites avec confirmation par e-mail et désinscription en un clic.
              Vous pourrez préciser votre région et votre secteur.
            </p>
          </div>
          <div className="ra-card rounded-2xl p-6 sm:p-8">
            <EmailAlertsPanel defaultProfile="artisan_commercant" defaultSecteur="Bâtiment" />
          </div>
        </section>
      </main>
    </div>
  );
}
