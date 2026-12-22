import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Conditions de vente',
  robots: { index: false, follow: false },
};

export default function CgvPage() {
  return (
    <main className="ra-card mx-auto my-10 max-w-3xl space-y-5 rounded-2xl px-5 py-10 leading-relaxed text-slate-800 sm:px-10">
      <h1 className="ra-display text-4xl font-bold text-slate-900">Conditions de vente</h1>
      <p className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm">
        <strong>Champs à remplir au moment de la première vente :</strong>{' '}
        identité du vendeur, adresse, SIRET, régime de taxes, e-mail de support
        et médiateur si requis. Aucune vente ne doit être ouverte avant ce
        remplissage et la confirmation du traitement des taxes.
      </p>
      <section className="space-y-2">
        <h2 className="ra-display pt-3 text-2xl font-bold text-slate-900">Vendeur</h2>
        <p>Vendeur : [À COMPLÉTER — nom ou raison sociale, adresse, SIRET].</p>
        <p>Support : <a href="mailto:lead.automatisation@gmail.com" className="font-medium text-blue-700 hover:underline">lead.automatisation@gmail.com</a>. Médiateur, si requis : [À COMPLÉTER].</p>
      </section>
      <section className="space-y-2">
        <h2 className="ra-display pt-3 text-2xl font-bold text-slate-900">Produit</h2>
        <p>
          Trame numérique de préparation de dossier au format Word et PDF,
          générée à partir des réponses du client et de la fiche Radar Aides
          sélectionnée. Ce document est une aide de travail : il ne remplace ni
          le formulaire officiel, ni l’instruction par l’organisme financeur.
        </p>
      </section>
      <section className="space-y-2">
        <h2 className="ra-display pt-3 text-2xl font-bold text-slate-900">Prix et taxes</h2>
        <p>
          Prix affiché et montant débité au paiement : <strong>39 €</strong>,
          sans montant ajouté lors du paiement Stripe. Le traitement des taxes
          applicable selon le statut du vendeur sera confirmé avant la première
          vente et indiqué sur la facture ou le reçu.
        </p>
      </section>
      <section className="space-y-2">
        <h2 className="ra-display pt-3 text-2xl font-bold text-slate-900">Commande et paiement</h2>
        <p>
          Le client remplit le questionnaire, vérifie ses réponses, accepte les
          présentes conditions et paie par Stripe. La commande n’est livrée
          qu’après confirmation du paiement par Stripe.
        </p>
      </section>
      <section className="space-y-2">
        <h2 className="ra-display pt-3 text-2xl font-bold text-slate-900">Livraison</h2>
        <p>
          Après confirmation du paiement, la trame Word et PDF est envoyée
          automatiquement par e-mail, avec un lien de retéléchargement valable
          30 jours. En cas d’échec technique empêchant la livraison, le vendeur
          relivre le document ou rembourse la commande.
        </p>
      </section>
      <section className="space-y-2">
        <h2 className="ra-display pt-3 text-2xl font-bold text-slate-900">Limites</h2>
        <p>
          Le document ne garantit ni l’éligibilité, ni la complétude au regard
          du règlement officiel, ni l’obtention de l’aide. Le client doit
          vérifier les conditions, dates, bénéficiaires et pièces sur le site
          officiel gratuit de l’organisme avant tout dépôt.
        </p>
      </section>
      <section className="space-y-2">
        <h2 className="ra-display pt-3 text-2xl font-bold text-slate-900">Rétractation et remboursement</h2>
        <p>
          La trame est un contenu numérique livré immédiatement après paiement,
          avec l’accord exprès du client recueilli lors de la commande. Les
          règles applicables selon la qualité de consommateur ou de
          professionnel du client seront confirmées avant la première vente.
          En cas d’échec technique de livraison non résolu, la commande est
          remboursée.
        </p>
      </section>
      <section className="space-y-2">
        <h2 className="ra-display pt-3 text-2xl font-bold text-slate-900">Réclamations</h2>
        <p>
          Pour toute réclamation, écrivez au support indiqué ci-dessus avec
          l’e-mail de commande. À défaut de solution amiable, les voies de
          médiation et de recours applicables seront celles indiquées après
          remplissage des champs vendeur et médiateur.
        </p>
      </section>
    </main>
  );
}
