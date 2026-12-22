import type { Metadata } from 'next';
import Link from 'next/link';
import SiteHeader from '@/components/SiteHeader';

export const metadata: Metadata = {
  title: 'À propos — qui est derrière Radar Aides',
  description:
    'Radar Aides est un site privé d’information indépendant, non officiel, qui recense les aides publiques et renvoie gratuitement vers les organismes compétents.',
  alternates: { canonical: '/a-propos' },
};

export default function AProposPage() {
  return (
    <>
      <SiteHeader />
      <main className="ra-card mx-auto my-10 w-[calc(100%-2rem)] max-w-3xl space-y-5 rounded-2xl px-5 py-10 leading-relaxed text-slate-800 sm:px-10">
        <h1 className="ra-display text-4xl font-bold text-slate-900">À propos de Radar Aides</h1>
        <p>
          Radar Aides est un <strong>site privé d’information, indépendant et non officiel</strong>.
          Il n’est ni un service public, ni le site d’un organisme financeur, et il
          n’instruit aucune demande d’aide.
        </p>
        <section className="space-y-2">
          <h2 className="ra-display pt-3 text-2xl font-bold text-slate-900">Ce que fait le site</h2>
          <p>
            Radar Aides recense des aides publiques — subventions, prêts et dispositifs
            de financement — et les présente de façon filtrable par territoire et par
            secteur, pour aider à repérer celles qui peuvent concerner un projet.
            Chaque fiche renvoie vers la page officielle de l’organisme compétent :
            c’est là, et seulement là, que la demande se dépose, gratuitement.
          </p>
        </section>
        <section className="space-y-2">
          <h2 className="ra-display pt-3 text-2xl font-bold text-slate-900">Ce que le site ne fait pas</h2>
          <ul className="list-disc space-y-1.5 pl-5">
            <li>Il ne dépose aucun dossier à votre place auprès d’un organisme.</li>
            <li>Il ne garantit ni l’éligibilité à une aide, ni son obtention.</li>
            <li>Il ne remplace ni le formulaire officiel, ni les conditions publiées par l’organisme.</li>
            <li>Il ne facture jamais l’accès au lien officiel : ce lien est gratuit et placé avant toute offre éventuelle.</li>
          </ul>
        </section>
        <section className="space-y-2">
          <h2 className="ra-display pt-3 text-2xl font-bold text-slate-900">D’où viennent les informations</h2>
          <p>
            Les fiches sont construites à partir des données publiques du service{' '}
            <a
              href="https://aides-territoires.anct.gouv.fr/"
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-blue-700 hover:underline"
            >
              Aides-territoires
            </a>
            , puis vérifiées par comparaison avec la liste source. La méthode complète,
            les statuts et les dates affichées sur les fiches sont expliqués sur la{' '}
            <Link href="/methode" className="font-medium text-blue-700 hover:underline">page Méthode</Link>.
          </p>
        </section>
        <section className="space-y-2">
          <h2 className="ra-display pt-3 text-2xl font-bold text-slate-900">Éditeur et informations légales</h2>
          <p>
            L’identité complète de l’éditeur, son adresse et son immatriculation figurent
            dans les{' '}
            <Link href="/mentions-legales" className="font-medium text-blue-700 hover:underline">mentions légales</Link>.
            Pour signaler une fiche fausse ou périmée, voir la{' '}
            <Link href="/contact" className="font-medium text-blue-700 hover:underline">page Contact</Link>.
          </p>
        </section>
      </main>
    </>
  );
}
