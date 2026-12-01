'use client';

import { useState } from 'react';

interface DossierOfferModalProps {
  aideTitre: string;
  aideSlug: string;
  regionLabel: string;
  secteurLabel?: string;
}

interface ExempleSectoriel {
  note: string;
  budget: string;
  aide: string;
  pieces: string;
}

const STRIPE_PAYMENT_URL = 'https://buy.stripe.com/8x27sL0UYf58fARaOqeQM00';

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
}: DossierOfferModalProps) {
  const [isOpen, setIsOpen] = useState(false);

  const separator = STRIPE_PAYMENT_URL.includes('?') ? '&' : '?';
  const checkoutUrl = `${STRIPE_PAYMENT_URL}${separator}client_reference_id=${encodeURIComponent(
    aideSlug
  )}`;

  const exemple = getExempleParSecteur(secteurLabel);

  return (
    <>
      <div className="mt-8 pt-6 border-t border-slate-200/80 bg-slate-50/90 border rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1">
          <p className="text-sm font-bold text-slate-900">
            Besoin de la trame de dossier déjà rédigée au format Word (.docx) ?
          </p>
          <p className="text-xs text-slate-600 leading-relaxed">
            Note de présentation, argumentaire, budget type et liste des pièces
            adaptés à votre projet — livrés par e-mail sous 24h ouvrées.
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
            target="_blank"
            rel="noopener noreferrer nofollow"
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
            className="bg-white rounded-2xl border border-slate-200 max-w-xl w-full p-6 shadow-xl space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-blue-600">
                  Petit aperçu — Extrait du fichier Word (.docx)
                </span>
                <h3
                  id="exemple-dossier-title"
                  className="text-lg font-extrabold text-slate-900 mt-0.5"
                >
                  Aperçu synthétique du dossier pré-rempli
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
                  1. Extrait de la note de présentation
                </p>
                <p className="text-xs sm:text-sm text-slate-800 leading-relaxed">
                  {exemple.note}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="bg-emerald-50/70 border border-emerald-200/70 rounded-xl p-3.5">
                  <p className="font-bold text-emerald-950 mb-1">
                    2. Aperçu du budget (HT)
                  </p>
                  <p className="text-emerald-900 leading-relaxed">
                    {exemple.budget}
                    <br />
                    {exemple.aide}
                  </p>
                </div>

                <div className="bg-blue-50/60 border border-blue-200/70 rounded-xl p-3.5">
                  <p className="font-bold text-blue-950 mb-1">
                    3. Pièces justificatives
                  </p>
                  <p className="text-blue-900 leading-relaxed">
                    {exemple.pieces}
                  </p>
                </div>
              </div>

              <p className="text-[11px] text-slate-500 bg-slate-50 border border-slate-200/60 rounded-lg px-3 py-2 leading-relaxed">
                Ceci n&apos;est qu&apos;un petit aperçu : le document Word (.docx)
                livré comprend l&apos;argumentaire complet point par point, le
                tableau de financement détaillé et la checklist complète adaptée
                à votre projet.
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
                target="_blank"
                rel="noopener noreferrer nofollow"
                className="inline-flex items-center justify-center px-5 py-2.5 rounded-xl text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 shadow-xs transition"
              >
                Commander mon dossier — 39 € ↗
              </a>
            </div>
          </div>
        </div>
      )}
    </>
  );
}