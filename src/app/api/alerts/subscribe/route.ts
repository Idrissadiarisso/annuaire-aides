import { alertsEnabled, subscribeAlert } from '@/lib/alerts/server';
export async function POST(request: Request) {
  if (!alertsEnabled()) return Response.json({ error: 'Alertes non encore ouvertes.' }, { status: 503 });
  const body = await request.json().catch(() => ({})) as Record<string, unknown>;
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const profile = typeof body.profile === 'string' ? body.profile : '';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !['artisan_commercant','createur_repreneur','autre'].includes(profile) || body.consent !== true || body.website) {
    return Response.json({ error: 'Formulaire invalide.' }, { status: 422 });
  }
  await subscribeAlert({ email, profile, region: typeof body.region === 'string' ? body.region.slice(0,120) : undefined, secteur: typeof body.secteur === 'string' ? body.secteur.slice(0,120) : undefined });
  return Response.json({ ok: true });
}
