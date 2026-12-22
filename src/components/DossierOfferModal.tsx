'use client';

import { useState } from 'react';

interface DossierOfferModalProps {
  aideTitre: string;
  aideSlug: string;
  regionLabel: string;
  secteurLabel?: string;
  lienOfficiel?: string;
}

interface ExempleSectoriel {
  note: string;
  budget: string;
  aide: string;
  pieces: string;
}

const EXEMPLE_DEFAUT: ExempleSectoriel = {
  note: '« Entreprise locale (5 salariés) souhaitant structurer son projet de développement et moderniser son équipement afin d’augmenter sa capacité de production et de sécuriser l’emploi sur le territoire. »',
  budget: 'Investissement : 30 000 € HT',
  aide: 'Aide envisagée : 9 000 € (30 %)',
  pieces: 'Kbis récent, devis fournisseurs, RIB et attestations fiscales/sociales.',
};

function getExempleParSecteur(secteur?: string): ExempleSectoriel {
  const s = (secteur || '').toLowerCase();

  if (s.includes('agric') || s.includes('forêt') || s.includes('aliment')) {
    return {
      note: '« Exploitation et filière locale souhaitant investir dans du matériel et des équipements de transformation/stockage afin de valoriser sa production sur le territoire et limiter les pertes. »',
      budget: 'Investissement : 35 000 € HT',
      aide: 'Aide envisagée : 10 500 € (30 %)',
      pieces: 'Kbis / MSA, devis chiffrés HT, RIB et justificatifs d’activité.',
    };
  }

  if (
    s.includes('énerg') ||
    s.includes('climat') ||
    s.includes('écolog') ||
    s.includes('transition') ||
    s.includes('vert')
  ) {
    return {
      note: '« Entreprise souhaitant remplacer des équipements énergivores par des solutions à haut rendement énergétique afin de réduire sa consommation d’énergie d’environ 30 % et son empreinte carbone. »',
      budget: 'Investissement : 30 000 € HT',
      aide: 'Aide envisagée : 9 000 € (30 %)',
      pieces: 'Kbis récent, devis techniques HT, RIB et attestations à jour.',
    };
  }

  if (
    s.includes('numér') ||
    s.includes('digital') ||
    s.includes('ia') ||
    s.includes('cyber')
  ) {
    return {
      note: '« PME souhaitant déployer de nouveaux outils numériques et de cybersécurité pour automatiser ses processus, améliorer son pilotage commercial et renforcer la protection de ses données. »',
      budget: 'Investissement : 20 000 € HT',
      aide: 'Aide envisagée : 8 000 € (40 %)',
      pieces: 'Kbis récent, devis prestataires HT, RIB et attestations fiscales/sociales.',
    };
  }

  if (
    s.includes('export') ||
    s.includes('international') ||
    s.includes('créat') ||
    s.includes('reprise') ||
    s.includes('emploi') ||
    s.includes('recrut')
  ) {
    return {
      note: '« Entreprise en phase de développement ou de structuration souhaitant engager un programme d’investissement et de recrutement afin d’accélérer son activité et consolider ses équipes. »',
      budget: 'Investissement : 25 000 € HT',
      aide: 'Aide envisagée : 7 500 € (30 %)',
      pieces: 'Kbis récent, devis / prévisionnel, RIB et attestations à jour.',
    };
  }

  return EXEMPLE_DEFAUT;
}

export default function DossierOfferModal({
  aideTitre,
  aideSlug,
  regionLabel,
  secteurLabel,
  lienOfficiel,
}: DossierOfferModalProps) {
  const [isOpen, setIsOpen] = useState(false);

  const checkoutUrl = `/dossier/${encodeURIComponent(aideSlug)}`;

  const exemple = getExempleParSecteur(secteurLabel);

  return (
    <>
      <div className="mt-8 flex flex-col gap-4 rounded-2xl border border-[#ddd3bf] border-l-4 border-l-emerald-600 bg-[#faf7ef] p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-2">
          {lienOfficiel && (
            <a href={lienOfficiel} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex text-xs font-bold text-blue-700 hover:underline">
              Consulter gratuitement le site officiel ↗
            </a>
          )}
          <p className="text-sm font-bold text-slate-900">
            Besoin d’une trame de dossier personnalisée en Word et PDF ?
          </p>
          <p className="text-xs text-slate-600 leading-relaxed">
            Structure de présentation, budget déclaré et checklist de préparation
            repris de vos réponses. Prix : 39 €, sans montant ajouté au paiement ;
            le traitement des taxes sera confirmé selon le statut du vendeur avant la première vente. Radar Aides est un site privé d’information, non officiel. Le dépôt officiel reste gratuit ; cette option ne garantit ni l’éligibilité ni l’obtention de l’aide.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setIsOpen(true)}
            className="inline-flex items-center justify-center px-4 py-2.5 rounded-xl text-xs font-semibold text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 transition cursor-pointer"
          >
            Voir un aperçu
          </button>

          <a
            href={checkoutUrl}
            className="inline-flex items-center justify-center px-4 py-2.5 rounded-xl text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 shadow-xs transition"
          >
            Commander — 39 €
          </a>
        </div>
      </div>

      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="exemple-dossier-title"
          onClick={() => setIsOpen(false)}
        >
          <div
            className="ra-card max-h-[90vh] w-full max-w-xl space-y-5 overflow-y-auto rounded-2xl p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-blue-600">
                  Petit aperçu — Exemple de structure Word et PDF
                </span>
                <h3
                  id="exemple-dossier-title"
                  className="text-lg font-extrabold text-slate-900 mt-0.5"
                >
                  Exemple synthétique de trame de préparation
                </h3>
                <p className="text-xs text-slate-500 mt-0.5 line-clamp-1">
                  Dispositif : {aideTitre} ({regionLabel})
                </p>
              </div>

              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label="Fermer l'aperçu"
                className="text-slate-400 hover:text-slate-700 text-sm font-semibold px-2 py-1 rounded-lg hover:bg-slate-100 transition cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="space-y-4 text-sm text-slate-700">
              <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-4 space-y-2">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  1. Exemple de note de présentation
                </p>
                <p className="text-xs sm:text-sm text-slate-800 leading-relaxed">
                  {exemple.note}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="bg-emerald-50/70 border border-emerald-200/70 rounded-xl p-3.5">
                  <p className="font-bold text-emerald-950 mb-1">
                    2. Exemple de budget déclaré
                  </p>
                  <p className="text-emerald-900 leading-relaxed">
                    {exemple.budget}
                    <br />
                    {exemple.aide}
                  </p>
                </div>

                <div className="bg-blue-50/60 border border-blue-200/70 rounded-xl p-3.5">
                  <p className="font-bold text-blue-950 mb-1">
                    3. Exemples de pièces à vérifier
                  </p>
                  <p className="text-blue-900 leading-relaxed">
                    {exemple.pieces}
                  </p>
                </div>
              </div>

              <p className="text-[11px] text-slate-500 bg-slate-50 border border-slate-200/60 rounded-lg px-3 py-2 leading-relaxed">
                Exemple fictif, non contractuel. La trame Word et PDF livrée reprend
                vos réponses, le budget déclaré et une checklist de préparation.
                Elle ne remplace ni le formulaire officiel, ni la vérification des
                conditions et pièces auprès de l’organisme.
              </p>
            </div>

            <div className="pt-3 border-t border-slate-100 flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-3">
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="text-xs font-semibold text-slate-600 hover:text-slate-900 px-3 py-2 cursor-pointer"
              >
                Fermer
              </button>

              <a
                href={checkoutUrl}
                className="inline-flex items-center justify-center px-5 py-2.5 rounded-xl text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 shadow-xs transition"
              >
                Commander ma trame — 39 € ↗
              </a>
            </div>
          </div>
        </div>
      )}
    </>
  );
}