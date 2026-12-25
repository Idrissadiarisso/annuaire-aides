import type { Metadata } from 'next';
import Link from 'next/link';
import { cacheLife } from 'next/cache';
import SiteHeader from '@/components/SiteHeader';
import { getCatalogueAides } from '@/lib/catalogue';
import { syntheseEcheances } from '@/lib/echeances';
import { normalizeRegion, normalizeSector, toCategorySlug } from '@/lib/taxonomy';
import type { Aide } from '@/lib/supabase';

export const metadata: Metadata = {
  title: 'Aides publiques qui ferment bientôt : échéances à venir',
  description:
    'Liste datée des aides publiques ouvertes dont la date limite approche, triées par échéance, avec statut, région, secteur et lien officiel gratuit. Source Aides-territoires, mise à jour hebdomadaire.',
  alternates: { canonical: '/echeances' },
};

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

function CarteEcheance({ aide }: { aide: Aide }) {
  const dateLimite = formatDateFr(aide.date_limite);
  const montant = cleanText(aide.montant_resume);
  return (
    <article className="ra-card flex h-full flex-col justify-between rounded-2xl border-t-4 border-t-emerald-600 p-6 transition hover:-translate-y-0.5 hover:border-emerald-300">
      <div>
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <span className="inline-flex rounded-md bg-red-50 px-2.5 py-1 text-[11px] font-bold text-red-700">
            Ferme le {dateLimite}
          </span>
          <span className="inline-flex max-w-[170px] truncate rounded-md bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-700">
            {normalizeRegion(aide.region)}
          </span>
          <span className="inline-flex max-w-[190px] truncate rounded-md bg-blue-50 px-2.5 py-1 text-[11px] font-semibold text-blue-700">
            {normalizeSector(aide.secteur)}
          </span>
        </div>
        <h3 className="ra-display mb-2.5 text-xl font-bold leading-snug text-slate-900">
          <Link href={`/aide/${aide.slug}`} className="hover:text-blue-700">
            {aide.titre_seo}
          </Link>
        </h3>
        {montant ? (
          <p className="mb-2 text-sm font-semibold text-emerald-700">{montant}</p>
        ) : null}
        <p className="text-sm text-slate-600">
          Date limite : <strong className="text-slate-900">{dateLimite}</strong>
          {aide.financeurs ? <> · {cleanText(aide.financeurs)}</> : null}
        </p>
      </div>
      <div className="mt-5 flex flex-wrap gap-3 text-sm font-bold">
        <Link href={`/aide/${aide.slug}`} className="text-blue-700 hover:underline">
          Voir la fiche →
        </Link>
        {aide.lien_officiel ? (
          <a
            href={aide.lien_officiel}
            target="_blank"
            rel="noopener noreferrer"
            className="text-emerald-700 hover:underline"
          >
            Site officiel (gratuit) ↗
          </a>
        ) : null}
      </div>
    </article>
  );
}

export default async function EcheancesPage() {
  'use cache';
  cacheLife('weeks'); // 1 régénération/semaine : dates limites absolues affichées, aucun compte à rebours à rafraîchir chaque jour.

  const maintenant = new Date();
  const aides = await getCatalogueAides();
  const synthese = syntheseEcheances(aides, maintenant, {
    secteur: normalizeSector,
    region: normalizeRegion,
  });
  const dateMaj = formatDateFr(maintenant.toISOString());
  const partSansDate =
    synthese.ouvertesTotal > 0
      ? Math.round((synthese.ouvertesSansDateLimite / synthese.ouvertesTotal) * 100)
      : 0;

  return (
    <div className="min-h-screen bg-[#f6f1e7] text-slate-900">
      <SiteHeader action={{ href: '/', label: '← Toutes les aides' }} />

      <main className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <nav className="mb-6 text-xs font-medium text-slate-500">
          <Link href="/" className="hover:text-blue-700">Accueil</Link>
          <span className="mx-1.5">/</span>
          <span className="text-slate-800">Échéances</span>
        </nav>

        <section className="ra-radar ra-card mb-10 rounded-2xl bg-[#fffdf8] p-6 text-slate-900 sm:p-10">
          <span className="mb-4 inline-flex rounded-full bg-red-50 px-3 py-1 text-xs font-semibold text-red-700">
            Échéances à venir
          </span>
          <h1 className="ra-display mb-3 max-w-3xl text-4xl font-bold leading-tight text-slate-900 sm:text-5xl">
            Aides publiques qui ferment bientôt
          </h1>
          <p className="max-w-3xl text-sm leading-relaxed text-slate-600 sm:text-base">
            Au {dateMaj}, <strong>{synthese.total30Jours} aides ouvertes</strong> de notre
            catalogue ferment sous 30 jours, et {synthese.total90Jours} sous 90 jours. Cette
            liste est triée par date limite, régénérée chaque semaine à partir des données{' '}
            <a
              href="https://aides-territoires.beta.gouv.fr/"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-blue-700 hover:underline"
            >
              Aides-territoires
            </a>
            . Le dépôt se fait gratuitement auprès de l’organisme, via le lien officiel de
            chaque fiche.
          </p>
          <p className="mt-3 max-w-3xl text-sm leading-relaxed text-slate-600">
            Honnêteté des chiffres : sur {synthese.ouvertesTotal} aides ouvertes,{' '}
            {synthese.ouvertesSansDateLimite} ({partSansDate} %) n’ont pas de date limite
            publiée par la source. Elles n’apparaissent donc pas ici, et une date absente ne
            veut pas dire aide permanente. Notre méthode est publique :{' '}
            <Link href="/methode" className="font-semibold text-blue-700 hover:underline">
              comment nous vérifions les fiches
            </Link>
            .
          </p>
          <div className="mt-6 flex flex-wrap gap-3 text-sm font-bold">
            <span className="rounded-xl bg-red-600 px-4 py-2.5 text-white">
              {synthese.total7Jours} sous 7 jours
            </span>
            <span className="rounded-xl bg-slate-900 px-4 py-2.5 text-white">
              {synthese.total30Jours} sous 30 jours
            </span>
            <span className="rounded-xl bg-blue-700 px-4 py-2.5 text-white">
              {synthese.total90Jours} sous 90 jours
            </span>
            <Link
              href="/artisans"
              className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-blue-700 hover:border-blue-300"
            >
              Aides par métier →
            </Link>
          </div>
          <p className="mt-4 text-xs text-slate-500">
            Site privé d’information, non officiel. Dépôt gratuit auprès de l’organisme.
            Aucune garantie d’éligibilité : l’organisme décide.
          </p>
        </section>

        {synthese.parSecteur.length > 0 ? (
          <section className="ra-card mb-10 rounded-2xl p-6 sm:p-8">
            <h2 className="ra-display mb-4 text-2xl font-bold">
              Répartition des échéances sous 90 jours
            </h2>
            <div className="grid gap-8 md:grid-cols-2">
              <div>
                <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-blue-700">
                  Par secteur
                </h3>
                <ul className="space-y-1 text-sm text-slate-700">
                  {synthese.parSecteur.map(({ secteur, count }) => (
                    <li key={secteur} className="flex justify-between gap-4">
                      <Link
                        href={`/secteur/${toCategorySlug(secteur)}`}
                        className="font-medium text-blue-700 hover:underline"
                      >
                        {secteur}
                      </Link>
                      <strong>{count}</strong>
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-blue-700">
                  Par région
                </h3>
                <ul className="space-y-1 text-sm text-slate-700">
                  {synthese.parRegion.map(({ region, count }) => (
                    <li key={region} className="flex justify-between gap-4">
                      <Link
                        href={`/region/${toCategorySlug(region)}`}
                        className="font-medium text-blue-700 hover:underline"
                      >
                        {region}
                      </Link>
                      <strong>{count}</strong>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
            <p className="mt-4 text-xs leading-relaxed text-slate-500">
              Les échéances proches concernent souvent des programmes européens ou culturels :
              peu d’entre elles visent directement les artisans. Pour les aides de votre
              métier, voyez les{' '}
              <Link href="/artisans" className="font-semibold text-blue-700 hover:underline">
                pages par métier
              </Link>
              .
            </p>
          </section>
        ) : null}

        {synthese.horizons.map((horizon) => (
          <section key={horizon.id} id={horizon.id} className="mb-12">
            <h2 className="ra-display mb-2 text-3xl font-bold">
              {horizon.label} ({horizon.aides.length})
            </h2>
            {horizon.aides.length > 0 ? (
              <div className="mt-5 grid gap-6 md:grid-cols-2">
                {horizon.aides.map((aide) => (
                  <CarteEcheance key={aide.id} aide={aide} />
                ))}
              </div>
            ) : (
              <p className="mt-3 text-sm text-slate-600">
                Aucune aide ouverte du catalogue ne ferme dans cet horizon à la date du{' '}
                {dateMaj}.
              </p>
            )}
          </section>
        ))}

        <section className="ra-card rounded-2xl p-6 text-sm leading-relaxed text-slate-600 sm:p-8">
          <h2 className="ra-display mb-2 text-2xl font-bold text-slate-900">
            Comment lire cette liste
          </h2>
          <p>
            Chaque aide renvoie à sa fiche Radar Aides et au site officiel de l’organisme,
            où le dépôt est gratuit. Vérifiez toujours la date limite sur le site officiel
            avant de déposer : une échéance peut être prolongée ou fermée par anticipation.
            Une fiche fausse ou périmée ?{' '}
            <Link href="/contact" className="font-semibold text-blue-700 hover:underline">
              Signalez-la nous
            </Link>
            .
          </p>
        </section>
      </main>
    </div>
  );
}
