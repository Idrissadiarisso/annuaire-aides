'use client';

import { useState } from 'react';

interface DossierOfferModalProps {
  aideTitre: string;
  aideSlug: string;
  regionLabel: string;
}

const STRIPE_PAYMENT_URL = 'https://buy.stripe.com/8x27sL0UYf58fARaOqeQM00';

export default function DossierOfferModal({
  aideTitre,
  aideSlug,
  regionLabel,
}: DossierOfferModalProps) {
  const [isOpen, setIsOpen] = useState(false);

  const separator = STRIPE_PAYMENT_URL.includes('?') ? '&' : '?';
  const checkoutUrl = `${STRIPE_PAYMENT_URL}${separator}client_reference_id=${encodeURIComponent(
    aideSlug
  )}`;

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
            Voir un exemple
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
                  Aperçu — Format Word (.docx)
                </span>
                <h3
                  id="exemple-dossier-title"
                  className="text-lg font-extrabold text-slate-900 mt-0.5"
                >
                  Exemple de dossier pré-rempli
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
                  1. Note de présentation (exemple type)
                </p>
                <p className="text-xs sm:text-sm text-slate-800 leading-relaxed">
                  « Boulangerie du Centre (4 salariés) souhaite remplacer un four
                  énergivore par un modèle électrique haute performance avec
                  récupération de chaleur afin de réduire sa consommation
                  électrique d&apos;environ 30 % et sécuriser l&apos;emploi
                  local. »
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="bg-emerald-50/70 border border-emerald-200/70 rounded-xl p-3.5">
                  <p className="font-bold text-emerald-950 mb-1">
                    2. Budget type (HT)
                  </p>
                  <p className="text-emerald-900 leading-relaxed">
                    Investissement : 30 000 € HT
                    <br />
                    Aide envisagée : 9 000 € (30 %)
                  </p>
                </div>

                <div className="bg-blue-50/60 border border-blue-200/70 rounded-xl p-3.5">
                  <p className="font-bold text-blue-950 mb-1">
                    3. Pièces à joindre
                  </p>
                  <p className="text-blue-900 leading-relaxed">
                    Kbis récent, devis fournisseurs, RIB et attestations
                    fiscales/sociales.
                  </p>
                </div>
              </div>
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