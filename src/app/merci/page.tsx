import Link from 'next/link';
import type { Metadata } from 'next';
import SiteHeader from '@/components/SiteHeader';

export const metadata: Metadata = {
  title: 'Paiement confirmé — Radar Aides',
  robots: {
    index: false,
    follow: false,
  },
};

export default function MerciPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#f6f1e7] text-slate-900">
      <SiteHeader />

      <main className="flex-1 flex items-center justify-center px-4 py-16">
        <div className="ra-card w-full max-w-lg rounded-2xl p-8 text-center sm:p-10">
          <div className="mx-auto mb-5 h-14 w-14 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center text-2xl font-bold">
            ✓
          </div>

          <h1 className="ra-display mb-3 text-3xl font-bold text-slate-900">
            Merci pour votre commande
          </h1>

          <p className="text-slate-600 text-sm sm:text-base leading-relaxed mb-6">
            Si Stripe a confirmé votre paiement de <strong>39 €</strong>, la génération démarre automatiquement.
          </p>

          <div className="mb-8 space-y-2 rounded-xl border border-[#e3dac6] bg-[#faf7ef] p-4 text-left text-sm text-slate-700">
            <p className="font-semibold text-slate-900">Prochaines étapes :</p>
            <p>• Le reçu et, si activée, la facture Stripe sont envoyés par Stripe.</p>
            <p>• Votre <strong>trame Word et PDF</strong> est envoyée automatiquement à l’adresse indiquée après confirmation du paiement. Vérifiez aussi vos courriers indésirables.</p>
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