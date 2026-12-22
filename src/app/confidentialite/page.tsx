import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Politique de confidentialité',
  robots: { index: false, follow: false },
};

export default function ConfidentialitePage() {
  return (
    <main className="ra-card mx-auto my-10 max-w-3xl space-y-5 rounded-2xl px-5 py-10 leading-relaxed text-slate-800 sm:px-10">
      <h1 className="ra-display text-4xl font-bold text-slate-900">Politique de confidentialité</h1>
      <p className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm">
        <strong>Champs à remplir au moment de la première vente :</strong>{' '}
        identité et coordonnées du responsable de traitement, e-mail de contact
        pour exercer vos droits, et confirmation des durées de conservation
        selon le statut du vendeur.
      </p>
      <section className="space-y-2">
        <h2 className="ra-display pt-3 text-2xl font-bold text-slate-900">Responsable de traitement</h2>
        <p>Responsable de traitement : [À COMPLÉTER — identité et adresse].</p>
        <p>Contact données personnelles : <a href="mailto:lead.automatisation@gmail.com" className="font-medium text-blue-700 hover:underline">lead.automatisation@gmail.com</a>.</p>
      </section>
      <section className="space-y-2">
        <h2 className="ra-display pt-3 text-2xl font-bold text-slate-900">Données utilisées</h2>
        <p>
          Pour une commande de trame : e-mail, coordonnées de contact, réponses
          du questionnaire projet, aide sélectionnée, informations de commande
          et de livraison. Les données de carte bancaire sont traitées par
          Stripe et ne sont pas stockées par Radar Aides.
        </p>
        <p>
          Pour les alertes e-mail, lorsqu’elles sont ouvertes : adresse e-mail,
          profil, région et secteur facultatifs, consentement, confirmation et
          désinscription.
        </p>
      </section>
      <section className="space-y-2">
        <h2 className="ra-display pt-3 text-2xl font-bold text-slate-900">Finalités et bases légales</h2>
        <p>
          Création et exécution de la commande, génération et livraison de la
          trame, paiement, facture, support et prévention des abus :
          exécution du contrat et obligations légales applicables.
        </p>
        <p>
          Alertes e-mail : consentement explicite, avec confirmation par e-mail
          et désinscription possible à tout moment.
        </p>
      </section>
      <section className="space-y-2">
        <h2 className="ra-display pt-3 text-2xl font-bold text-slate-900">Destinataires et sous-traitants</h2>
        <p>
          Stripe pour le paiement, Supabase pour la base de données et les
          fichiers privés, fournisseur d’e-mail transactionnel pour la
          livraison et les alertes, hébergeur du site. Aucune revente des
          réponses du questionnaire n’est prévue.
        </p>
      </section>
      <section className="space-y-2">
        <h2 className="ra-display pt-3 text-2xl font-bold text-slate-900">Conservation</h2>
        <p>
          Lien de retéléchargement de la trame : 30 jours. Inscription aux
          alertes : jusqu’à désinscription, puis suppression ou anonymisation
          dans un délai raisonnable. Données de commande et pièces comptables :
          durée légale applicable, à confirmer avec le statut du vendeur avant
          la première vente.
        </p>
      </section>
      <section className="space-y-2">
        <h2 className="ra-display pt-3 text-2xl font-bold text-slate-900">Vos droits</h2>
        <p>
          Vous pouvez demander l’accès, la rectification, l’effacement, la
          limitation ou l’opposition au traitement de vos données, ainsi que la
          portabilité lorsque ce droit s’applique, en écrivant au contact
          indiqué ci-dessus. Vous pouvez aussi saisir l’autorité de protection
          des données compétente.
        </p>
      </section>
    </main>
  );
}
