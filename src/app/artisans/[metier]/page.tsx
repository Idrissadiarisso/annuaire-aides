import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import ArtisanAideCard from '@/components/ArtisanAideCard';
import DossierOfferModal from '@/components/DossierOfferModal';
import EmailAlertsPanel from '@/components/EmailAlertsPanel';
import {
  getArtisanSelection,
  getQualifiedArtisanSelections,
} from '@/lib/artisans-server';
import SiteHeader from '@/components/SiteHeader';
import { echeanceProche } from '@/lib/echeances';

type PageParams = Promise<{ metier: string }>;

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

  return {
    title: selection.metier.title,
    description: selection.metier.description,
    alternates: { canonical: `/artisans/${selection.metier.slug}` },
    openGraph: {
      title: `${selection.metier.title} | Radar Aides`,
      description: selection.metier.description,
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
  const maintenant = new Date();
  const echeancesProches = displayed.filter(
    (item) => echeanceProche(item.aide, maintenant) !== null
  ).length;
  const dossierExample = activity[0]?.aide ?? displayed[0]?.aide;

  const jsonLd = {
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
            {displayed.length} aides affichées · {activityCount} liées à l’activité
          </span>
          <h1 className="ra-display mb-3 max-w-3xl text-4xl font-bold leading-tight sm:text-5xl">
            {metier.title}
          </h1>
          <p className="max-w-3xl text-sm leading-relaxed text-slate-600 sm:text-base">
            {metier.intro}
          </p>
          {echeancesProches > 0 && (
            <p className="mt-4 max-w-3xl text-sm leading-relaxed text-slate-600">
              {echeancesProches}{' '}
              {echeancesProches > 1
                ? 'aides de cette sélection ferment'
                : 'aide de cette sélection ferme'}{' '}
              sous 90 jours :{' '}
              <Link href="/echeances" className="font-semibold text-blue-700 hover:underline">
                voir les aides qui ferment bientôt, triées par date limite
              </Link>
              .
            </p>
          )}
          <p className="mt-4 text-xs leading-relaxed text-slate-500">
            Site privé d’information, non officiel. Dépôt gratuit auprès de l’organisme.{' '}
            <Link href="/methode" className="font-medium text-blue-700 hover:underline">
              Notre méthode de vérification
            </Link>
          </p>
        </section>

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

        {dossierExample && (
          <section aria-labelledby="dossier-aide" className="mb-12">
            <h2 id="dossier-aide" className="sr-only">
              Préparer un dossier d’aide
            </h2>
            <p className="mb-2 text-sm leading-relaxed text-slate-600">
              Exemple à partir de la première aide de cette sélection. Vous pouvez aussi ouvrir
              n’importe quelle fiche ci-dessus pour préparer son dossier.
            </p>
            <DossierOfferModal
              aideTitre={dossierExample.titre_seo}
              aideSlug={dossierExample.slug}
              regionLabel={dossierExample.region}
              secteurLabel={dossierExample.secteur}
              lienOfficiel={dossierExample.lien_officiel}
            />
          </section>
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
