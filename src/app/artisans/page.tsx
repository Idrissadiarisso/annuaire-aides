import type { Metadata } from 'next';
import Link from 'next/link';
import EmailAlertsPanel from '@/components/EmailAlertsPanel';
import { getQualifiedArtisanSelections } from '@/lib/artisans-server';
import SiteHeader from '@/components/SiteHeader';

export async function generateMetadata(): Promise<Metadata> {
  const selections = await getQualifiedArtisanSelections();
  return {
    title: 'Aides pour artisans par métier',
    description:
      'Pages d’entrée Radar Aides pour couvreurs, chauffagistes, artisans du bâtiment, créateurs et repreneurs : aides regroupées par métier et liens officiels gratuits.',
    alternates: { canonical: '/artisans' },
    ...(selections.length === 0
      ? { robots: { index: false, follow: true } }
      : {}),
  };
}

export default async function ArtisansPage() {
  const selections = await getQualifiedArtisanSelections();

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
            Aides par métier
          </span>
          <h1 className="ra-display mb-3 max-w-3xl text-4xl font-bold leading-tight sm:text-5xl">
            Aides publiques pour artisans, regroupées par métier
          </h1>
          <p className="max-w-3xl text-sm leading-relaxed text-slate-600 sm:text-base">
            Ces pages ne dupliquent pas les fiches Radar Aides : elles regroupent les dispositifs
            déjà présents dans la base quand ils concernent réellement un métier. Le lien officiel
            gratuit reste toujours accessible avant toute option payante, et Radar Aides ne garantit
            ni l’éligibilité ni l’obtention d’une aide.
          </p>
          <p className="mt-3 max-w-3xl text-sm leading-relaxed text-slate-600 sm:text-base">
            Une échéance proche ? La page{' '}
            <Link href="/echeances" className="font-semibold text-blue-700 hover:underline">
              aides qui ferment bientôt
            </Link>{' '}
            liste les dates limites à venir, régénérée chaque semaine.
          </p>
        </section>

        {selections.length > 0 ? (
          <section className="grid gap-6 md:grid-cols-2">
            {selections.map(({ metier, displayed, activityCount }) => (
              <Link
                key={metier.slug}
                href={`/artisans/${metier.slug}`}
                className="ra-card group rounded-2xl border-t-4 border-t-blue-600 p-6 transition hover:-translate-y-0.5 hover:border-blue-300 sm:p-8"
              >
                <p className="mb-2 text-xs font-bold uppercase tracking-wider text-blue-700">
                  {displayed.length} aides affichées · {activityCount} liées à l’activité
                </p>
                <h2 className="ra-display mb-2 text-3xl font-bold group-hover:text-blue-700">
                  {metier.label}
                </h2>
                <p className="text-sm leading-relaxed text-slate-600">{metier.description}</p>
                <span className="mt-5 inline-flex text-sm font-bold text-blue-700">
                  Voir les aides {metier.shortLabel} →
                </span>
              </Link>
            ))}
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
