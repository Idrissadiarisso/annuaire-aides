import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Mentions légales',
  robots: { index: false, follow: false },
};

export default function MentionsLegalesPage() {
  return (
    <main className="ra-card mx-auto my-10 max-w-3xl space-y-5 rounded-2xl px-5 py-10 leading-relaxed text-slate-800 sm:px-10">
      <h1 className="ra-display text-4xl font-bold text-slate-900">Mentions légales</h1>
      <p className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm">
        <strong>Champs à remplir au moment de la première vente :</strong>{' '}
        identité de l’éditeur, adresse, SIRET, e-mail de contact, directeur de
        la publication et coordonnées complètes de l’hébergeur. Aucune vente ne
        doit être ouverte avant ce remplissage.
      </p>
      <section className="space-y-2">
        <h2 className="ra-display pt-3 text-2xl font-bold text-slate-900">Éditeur</h2>
        <p>Éditeur du site Radar Aides : [À COMPLÉTER — nom ou raison sociale].</p>
        <p>Adresse : [À COMPLÉTER]. SIRET : [À COMPLÉTER].</p>
        <p>E-mail de contact : <a href="mailto:lead.automatisation@gmail.com" className="font-medium text-blue-700 hover:underline">lead.automatisation@gmail.com</a>.</p>
        <p>Directeur ou directrice de la publication : [À COMPLÉTER].</p>
      </section>
      <section className="space-y-2">
        <h2 className="ra-display pt-3 text-2xl font-bold text-slate-900">Hébergement</h2>
        <p>Hébergeur : [À COMPLÉTER — nom, adresse et téléphone].</p>
      </section>
      <section className="space-y-2">
        <h2 className="ra-display pt-3 text-2xl font-bold text-slate-900">Nature du site</h2>
        <p>
          Radar Aides est un site privé d’information. Il n’est ni un service
          public, ni le site officiel des organismes financeurs. Le dépôt d’une
          demande auprès de l’organisme compétent reste gratuit sur son site
          officiel.
        </p>
        <p>
          Les informations publiées sont fournies à titre indicatif et peuvent
          évoluer. Avant toute démarche, vérifiez le bénéficiaire, les
          conditions, les dates et les pièces demandées sur la page officielle
          de l’aide. Radar Aides ne garantit ni l’éligibilité ni l’obtention
          d’une aide.
        </p>
      </section>
      <section className="space-y-2">
        <h2 className="ra-display pt-3 text-2xl font-bold text-slate-900">Propriété intellectuelle</h2>
        <p>
          Les textes, la présentation et les éléments graphiques propres à
          Radar Aides ne peuvent pas être réutilisés sans autorisation, hors
          exceptions prévues par la loi. Les noms et contenus des organismes
          tiers restent la propriété de leurs titulaires respectifs.
        </p>
      </section>
    </main>
  );
}
