import type { Metadata } from 'next';
import Link from 'next/link';
import { cacheLife } from 'next/cache';
import SiteHeader from '@/components/SiteHeader';
import { getCatalogueAides } from '@/lib/catalogue';
import { fraicheurCatalogue } from '@/lib/echeances';

export const metadata: Metadata = {
  title: 'Méthode — source, vérification et limites des fiches',
  description:
    'Comment Radar Aides construit et vérifie ses fiches d’aides publiques : source Aides-territoires, filtres d’import, statuts, dates de vérification et limites.',
  alternates: { canonical: '/methode' },
};

function formatDateFr(value: string): string {
  return new Intl.DateTimeFormat('fr-FR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(value));
}

export default async function MethodePage() {
  'use cache';
  cacheLife('weeks'); // Même régénération hebdomadaire que le catalogue : les chiffres datés ci-dessous suivent ce rythme, pas un temps réel fictif.

  // Fraîcheur calculée depuis le catalogue partagé (aucune requête en
  // plus) : compteurs réels et date de vérification la plus récente.
  // Si le catalogue est vide ou illisible, aucun chiffre n'est affiché
  // plutôt qu'un zéro trompeur.
  const maintenant = new Date();
  const fraicheur = fraicheurCatalogue(await getCatalogueAides(), maintenant);
  const dateGeneration = formatDateFr(maintenant.toISOString());
  const partSansDate =
    fraicheur.ouvertes > 0
      ? Math.round((fraicheur.ouvertesSansDateLimite / fraicheur.ouvertes) * 100)
      : 0;

  return (
    <>
      <SiteHeader />
      <main className="ra-card mx-auto my-10 w-[calc(100%-2rem)] max-w-3xl space-y-5 rounded-2xl px-5 py-10 leading-relaxed text-slate-800 sm:px-10">
        <h1 className="ra-display text-4xl font-bold text-slate-900">Notre méthode</h1>
        <p>
          Radar Aides est un site privé d’information, non officiel. Cette page explique
          d’où viennent les fiches, comment elles sont vérifiées, et ce qu’elles ne
          peuvent pas garantir.
        </p>
        <section className="space-y-2">
          <h2 className="ra-display pt-3 text-2xl font-bold text-slate-900">La source</h2>
          <p>
            Les dispositifs recensés proviennent des données publiques du service{' '}
            <a
              href="https://aides-territoires.anct.gouv.fr/"
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-blue-700 hover:underline"
            >
              Aides-territoires
            </a>{' '}
            (Agence nationale de la cohésion des territoires). Chaque fiche conserve le
            lien vers la page officielle de l’organisme financeur : c’est cette page qui
            fait foi pour les conditions, les pièces demandées et le dépôt, toujours gratuit.
          </p>
        </section>
        <section className="space-y-2">
          <h2 className="ra-display pt-3 text-2xl font-bold text-slate-900">Import et filtrage</h2>
          <p>
            Les nouvelles aides sont importées de façon automatisée, avec des filtres à
            l’entrée : une aide déjà clôturée ou pas encore ouverte, sans lien officiel ou
            sans description exploitable, n’entre pas dans le catalogue public. Les fiches
            sont ensuite présentées dans un format homogène ; les montants, dates et
            conditions affichés sont ceux de la source, pas des estimations de Radar Aides.
          </p>
        </section>
        <section className="space-y-2">
          <h2 className="ra-display pt-3 text-2xl font-bold text-slate-900">Vérification et statuts</h2>
          <p>
            Le catalogue est revérifié périodiquement par comparaison avec la liste
            complète et à jour de la source. Chaque fiche affiche son statut et sa date de
            dernière vérification :
          </p>
          <ul className="list-disc space-y-1.5 pl-5">
            <li><strong>Ouverte</strong> : le dispositif figure parmi les aides ouvertes sur la source à la date de vérification.</li>
            <li><strong>À venir</strong> : l’ouverture est annoncée à une date future, affichée quand elle est connue.</li>
            <li><strong>Clôturée ou introuvable</strong> : le dispositif ne figure plus parmi les aides ouvertes sur la source. La fiche reste accessible par lien direct avec un avertissement, mais elle est retirée des listes et du compteur du site.</li>
          </ul>
          <p>
            La date limite, quand l’organisme en publie une, est affichée sur la fiche.
            Une fiche sans date limite affichée ne signifie pas « sans limite » : cela
            signifie que la source n’en publie pas.
          </p>
        </section>
        {fraicheur.total > 0 && (
          <section className="space-y-2">
            <h2 className="ra-display pt-3 text-2xl font-bold text-slate-900">
              Fraîcheur du catalogue, en chiffres
            </h2>
            <p>
              Chiffres calculés depuis le catalogue au {dateGeneration}, date de
              régénération de cette page (rythme hebdomadaire) :
            </p>
            <ul className="list-disc space-y-1.5 pl-5">
              <li>
                <strong>{fraicheur.total} fiches</strong> au catalogue, dont{' '}
                {fraicheur.ouvertes} ouvertes
                {fraicheur.aVenir > 0 ? `, ${fraicheur.aVenir} à venir` : ''}
                {fraicheur.retirees > 0
                  ? ` et ${fraicheur.retirees} clôturées ou introuvables retirées des listes`
                  : ''}
                .
              </li>
              {fraicheur.derniereVerification && (
                <li>
                  La vérification la plus récente d’une fiche date du{' '}
                  <strong>{formatDateFr(fraicheur.derniereVerification)}</strong>.
                  Au total, {fraicheur.avecDateVerification} fiches sur{' '}
                  {fraicheur.total} portent une date de vérification, dont{' '}
                  {fraicheur.verifiees30Jours} vérifiées au cours des 30 jours
                  précédant le {dateGeneration}.
                </li>
              )}
              {fraicheur.ouvertes > 0 && (
                <li>
                  {fraicheur.ouvertesSansDateLimite} aides ouvertes sur{' '}
                  {fraicheur.ouvertes} ({partSansDate} %) n’ont pas de date
                  limite publiée par la source : elles n’apparaissent pas dans
                  la{' '}
                  <Link href="/echeances" className="font-medium text-blue-700 hover:underline">
                    liste des aides qui ferment bientôt
                  </Link>
                  , et une date absente ne veut pas dire aide permanente.
                </li>
              )}
            </ul>
            <p>
              Ces chiffres décrivent notre catalogue, pas l’ensemble des aides
              existantes : voir les limites ci-dessous.
            </p>
          </section>
        )}
        <section className="space-y-2">
          <h2 className="ra-display pt-3 text-2xl font-bold text-slate-900">Les limites, en toute transparence</h2>
          <ul className="list-disc space-y-1.5 pl-5">
            <li>Entre deux vérifications, un organisme peut modifier ou fermer un dispositif : la date de dernière vérification affichée sur la fiche indique l’ancienneté du contrôle.</li>
            <li>Radar Aides n’est pas l’organisme instructeur : il ne reçoit pas les demandes, ne les transmet pas et ne connaît pas leur issue.</li>
            <li>Aucune fiche ne garantit l’éligibilité d’un projet ni l’obtention d’une aide. Seul l’organisme compétent décide, sur la base de son formulaire officiel.</li>
            <li>Le catalogue ne prétend pas être exhaustif : il couvre les dispositifs présents dans la source utilisée, filtrés comme décrit ci-dessus.</li>
          </ul>
        </section>
        <section className="space-y-2">
          <h2 className="ra-display pt-3 text-2xl font-bold text-slate-900">Signaler une erreur</h2>
          <p>
            Une fiche fausse, un lien officiel mort, une date dépassée ? Voir la{' '}
            <Link href="/contact" className="font-medium text-blue-700 hover:underline">page Contact</Link>{' '}
            pour nous le signaler. Pour toute question sur un dossier en cours, c’est
            l’organisme financeur, via le lien officiel de la fiche, qu’il faut contacter.
          </p>
          <p>
            Pour appliquer cette méthode : la{' '}
            <Link href="/echeances" className="font-medium text-blue-700 hover:underline">
              liste datée des aides qui ferment bientôt
            </Link>{' '}
            et les{' '}
            <Link href="/artisans" className="font-medium text-blue-700 hover:underline">
              aides regroupées par métier
            </Link>{' '}
            affichent statut, dates et lien officiel gratuit sur chaque fiche.
          </p>
        </section>
      </main>
    </>
  );
}
