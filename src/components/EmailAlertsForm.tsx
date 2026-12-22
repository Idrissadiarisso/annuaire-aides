'use client';
import { useState } from 'react';
interface EmailAlertsFormProps {
  defaultProfile?: 'artisan_commercant' | 'createur_repreneur' | 'autre';
  defaultSecteur?: string;
  defaultRegion?: string;
}

export default function EmailAlertsForm({
  defaultProfile = 'artisan_commercant',
  defaultSecteur = '',
  defaultRegion = '',
}: EmailAlertsFormProps) {
  const [message, setMessage] = useState('');
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const response = await fetch('/api/alerts/subscribe', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: form.get('email'), profile: form.get('profile'), region: form.get('region'), secteur: form.get('secteur'), consent: form.get('consent') === 'on', website: form.get('website') }) });
    const data = await response.json().catch(() => ({}));
    setMessage(response.ok ? 'Vérifiez votre e-mail pour confirmer l’inscription.' : data.error || 'Inscription impossible.');
  }
  return <form onSubmit={submit} className="space-y-3">
    <input name="website" className="hidden" tabIndex={-1} autoComplete="off" aria-hidden="true" />
    <div className="grid sm:grid-cols-2 gap-3">
      <input name="email" type="email" required placeholder="Votre e-mail" className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-3 text-sm outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100" />
      <select name="profile" required defaultValue={defaultProfile} className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-3 text-sm outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100">
        <option value="artisan_commercant">Artisan / commerçant</option>
        <option value="createur_repreneur">Créateur / repreneur</option>
        <option value="autre">Autre profil</option>
      </select>
      <input name="region" defaultValue={defaultRegion} placeholder="Région (optionnel)" className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-3 text-sm outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100" />
      <input name="secteur" defaultValue={defaultSecteur} placeholder="Secteur (optionnel)" className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-3 text-sm outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100" />
    </div>
    <label className="flex gap-2 text-xs text-slate-600"><input type="checkbox" name="consent" required className="mt-0.5 h-4 w-4 shrink-0 accent-[#0b6b5d]" />Je souhaite recevoir les alertes gratuites Radar Aides. Désinscription possible à tout moment.</label>
    <button className="w-full rounded-xl bg-blue-600 px-5 py-3 text-sm font-bold text-white transition hover:bg-blue-700 sm:w-auto">Recevoir les alertes gratuites</button>
    {message && <p className="text-sm text-slate-700" role="status">{message}</p>}
  </form>;
}
