'use client';

import { useState } from 'react';

const inputClass = 'w-full rounded-xl border border-slate-300 bg-white px-3.5 py-3 text-sm outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100';
const labelClass = 'block text-sm font-semibold text-slate-800 mb-1.5';

export default function DossierOrderForm({ aideSlug, enabled }: { aideSlug: string; enabled: boolean }) {
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setLoading(true);
    const form = new FormData(event.currentTarget);
    const answers = {
      email: form.get('email'), contactName: form.get('contactName'),
      organizationName: form.get('organizationName'), organizationType: form.get('organizationType'),
      siret: form.get('siret'), territory: form.get('territory'), projectTitle: form.get('projectTitle'),
      projectSummary: form.get('projectSummary'), objectives: form.get('objectives'),
      timeline: form.get('timeline'), budgetEuros: Number(form.get('budgetEuros')),
      requestedAmountEuros: form.get('requestedAmountEuros') ? Number(form.get('requestedAmountEuros')) : undefined,
      expenses: form.get('expenses'), existingDocuments: form.get('existingDocuments'),
      consentTerms: form.get('consentTerms') === 'on',
      consentImmediateDelivery: form.get('consentImmediateDelivery') === 'on',
      website: form.get('website'),
    };
    try {
      const response = await fetch('/api/dossier/checkout', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ aideSlug, answers }),
      });
      const data = await response.json();
      if (!response.ok || !data.url) throw new Error(data.error || 'Commande impossible.');
      window.location.assign(data.url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Commande impossible.');
      setLoading(false);
    }
  }

  if (!enabled) {
    return <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900">La commande automatisée est en préparation et n’est pas encore ouverte. Utilisez le lien officiel gratuit ci-dessus pour consulter ou déposer le dossier.</div>;
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5">
      <input name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />
      <div className="grid sm:grid-cols-2 gap-4">
        <div><label className={labelClass} htmlFor="email">E-mail de livraison *</label><input id="email" name="email" type="email" required className={inputClass} /></div>
        <div><label className={labelClass} htmlFor="contactName">Votre nom *</label><input id="contactName" name="contactName" required className={inputClass} /></div>
        <div><label className={labelClass} htmlFor="organizationName">Structure *</label><input id="organizationName" name="organizationName" required className={inputClass} /></div>
        <div><label className={labelClass} htmlFor="organizationType">Type de structure *</label><input id="organizationType" name="organizationType" required placeholder="TPE, artisan, association…" className={inputClass} /></div>
        <div><label className={labelClass} htmlFor="siret">SIRET (si applicable)</label><input id="siret" name="siret" inputMode="numeric" className={inputClass} /></div>
        <div><label className={labelClass} htmlFor="territory">Territoire du projet *</label><input id="territory" name="territory" required className={inputClass} /></div>
      </div>
      <div><label className={labelClass} htmlFor="projectTitle">Titre du projet *</label><input id="projectTitle" name="projectTitle" required className={inputClass} /></div>
      <div><label className={labelClass} htmlFor="projectSummary">Décrivez le projet *</label><textarea id="projectSummary" name="projectSummary" required minLength={80} rows={6} className={inputClass} placeholder="Contexte, besoin, investissement ou action prévue, public concerné…" /></div>
      <div><label className={labelClass} htmlFor="objectives">Objectifs et résultats attendus *</label><textarea id="objectives" name="objectives" required rows={4} className={inputClass} /></div>
      <div><label className={labelClass} htmlFor="timeline">Calendrier prévisionnel *</label><textarea id="timeline" name="timeline" required rows={3} className={inputClass} /></div>
      <div className="grid sm:grid-cols-2 gap-4">
        <div><label className={labelClass} htmlFor="budgetEuros">Budget total du projet (€) *</label><input id="budgetEuros" name="budgetEuros" type="number" min="1" step="0.01" required className={inputClass} /></div>
        <div><label className={labelClass} htmlFor="requestedAmountEuros">Montant d’aide envisagé (€)</label><input id="requestedAmountEuros" name="requestedAmountEuros" type="number" min="1" step="0.01" className={inputClass} /></div>
      </div>
      <div><label className={labelClass} htmlFor="expenses">Principales dépenses *</label><textarea id="expenses" name="expenses" required rows={4} className={inputClass} placeholder="Une dépense par ligne, avec montants si connus." /></div>
      <div><label className={labelClass} htmlFor="existingDocuments">Pièces déjà disponibles</label><textarea id="existingDocuments" name="existingDocuments" rows={3} className={inputClass} placeholder="Devis, Kbis, budget, attestations…" /></div>
      <label className="flex gap-3 text-sm text-slate-700"><input type="checkbox" name="consentTerms" required className="mt-1 h-4 w-4 shrink-0 accent-[#0b6b5d]" /><span>J’accepte les <a className="text-blue-700 underline" href="/cgv" target="_blank">conditions de vente</a> et je comprends que cette trame ne garantit ni l’éligibilité ni l’obtention de l’aide.</span></label>
      <label className="flex gap-3 text-sm text-slate-700"><input type="checkbox" name="consentImmediateDelivery" required className="mt-1 h-4 w-4 shrink-0 accent-[#0b6b5d]" /><span>Je demande la livraison numérique immédiate après paiement et je reconnais les conséquences prévues aux conditions de vente sur le droit de rétractation, lorsque la loi le permet.</span></label>
      {error && <p role="alert" className="rounded-xl bg-red-50 border border-red-200 p-3 text-sm text-red-800">{error}</p>}
      <button disabled={loading} className="w-full rounded-xl bg-emerald-600 px-5 py-3.5 font-bold text-white hover:bg-emerald-700 disabled:opacity-60">
        {loading ? 'Création du paiement…' : 'Payer 39 € et recevoir ma trame'}
      </button>
      <p className="text-xs text-slate-500">Paiement de 39 € par Stripe, sans montant ajouté au paiement. Le traitement des taxes sera confirmé selon le statut du vendeur avant la première vente. Après confirmation du paiement, la trame Word et PDF est envoyée automatiquement à l’e-mail indiqué.</p>
    </form>
  );
}
