import { confirmAlert } from '@/lib/alerts/server';
export async function GET(request: Request) {
  const token = new URL(request.url).searchParams.get('token') ?? '';
  const ok = token ? await confirmAlert(token) : false;
  return new Response(ok ? 'Inscription confirmée. Vous recevrez les alertes Radar Aides.' : 'Lien invalide ou déjà utilisé.', { status: ok ? 200 : 404, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
