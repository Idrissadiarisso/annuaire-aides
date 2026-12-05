import Link from 'next/link';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Paiement confirmé — Radar Aides',
  robots: {
    index: false,
    follow: false,
  },
};

export default function MerciPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-slate-900">
      <header className="bg-white border-b border-slate-200/80">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="h-8 w-8 rounded-lg bg-gradient-to-br from-blue-600 to-indigo-600 text-white font-bold flex items-center justify-center text-sm">
              RA
            </span>
            <span className="font-bold tracking-tight text-slate-900 text-base">
              Radar Aides
            </span>
          </Link>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-16">
        <div className="max-w-lg w-full bg-white border border-slate-200/80 rounded-2xl p-8 sm:p-10 text-center shadow-sm">
          <div className="mx-auto mb-5 h-14 w-14 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center text-2xl font-bold">
            ✓
          </div>

          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mb-3">
            Commande confirmée !
          </h1>

          <p className="text-slate-600 text-sm sm:text-base leading-relaxed mb-6">
            Merci pour votre confiance. Votre paiement de <strong>30 €</strong> a bien été enregistré.
          </p>

          <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-4 text-left text-sm text-slate-700 space-y-2 mb-8">
            <p className="font-semibold text-slate-900">Prochaines étapes :</p>
            <p>• Vous allez recevoir votre reçu Stripe par e-mail dans quelques instants.</p>
            <p>• Votre <strong>dossier de candidature pré-rempli</strong> (argumentaire, budget type et checklist des pièces) est généré et envoyé à votre adresse e-mail sous <strong>24 heures maximum</strong>.</p>
          </div>

          <Link
            href="/"
            className="inline-flex items-center justify-center bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold px-6 py-3 rounded-xl transition"
          >
            Retourner aux dispositifs
          </Link>
        </div>
      </main>
    </div>
  );
}