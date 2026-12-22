import type { Metadata } from 'next';
import Link from 'next/link';
import SiteHeader from '@/components/SiteHeader';

export const metadata: Metadata = {
  title: 'Contact — signaler une erreur sur une fiche',
  description:
    'Signaler une fiche d’aide fausse, périmée ou un lien officiel mort sur Radar Aides, site privé d’information non officiel.',
  alternates: { canonical: '/contact' },
};

export default function ContactPage() {
  return (
    <>
      <SiteHeader />
      <main className="ra-card mx-auto my-10 w-[calc(100%-2rem)] max-w-3xl space-y-5 rounded-2xl px-5 py-10 leading-relaxed text-slate-800 sm:px-10">
        <h1 className="ra-display text-4xl font-bold text-slate-900">Contact et signalement d’erreur</h1>
        <section className="space-y-2">
          <h2 className="ra-display pt-3 text-2xl font-bold text-slate-900">Signaler une fiche fausse ou périmée</h2>
          <p>
            Vous avez repéré une aide clôturée encore présentée comme ouverte, une date
            limite dépassée, un montant erroné ou un lien officiel qui ne fonctionne plus ?
            Écrivez-nous en indiquant l’adresse de la fiche concernée et ce qui vous
            semble faux : chaque signalement est vérifié par rapport à la source officielle.
          </p>
          <p className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm">
            Adresse e-mail de contact : <a href="mailto:lead.automatisation@gmail.com" className="font-medium text-blue-700 hover:underline">lead.automatisation@gmail.com</a>.
          </p>
        </section>
        <section className="space-y-2">
          <h2 className="ra-display pt-3 text-2xl font-bold text-slate-900">Question sur un dossier ou une aide précise</h2>
          <p>
            Radar Aides est un site privé d’information, non officiel : nous n’instruisons
            aucune demande et nous ne pouvons pas suivre un dossier. Pour toute question
            sur l’éligibilité, les pièces demandées ou l’avancement d’une demande,
            contactez directement l’organisme financeur via le lien officiel gratuit
            présent sur chaque fiche.
          </p>
        </section>
        <section className="space-y-2">
          <h2 className="ra-display pt-3 text-2xl font-bold text-slate-900">Données personnelles</h2>
          <p>
            Pour exercer vos droits sur vos données personnelles, voir la page{' '}
            <Link href="/confidentialite" className="font-medium text-blue-700 hover:underline">Confidentialité</Link>{' '}
            et les{' '}
            <Link href="/mentions-legales" className="font-medium text-blue-700 hover:underline">mentions légales</Link>.
          </p>
        </section>
      </main>
    </>
  );
}
