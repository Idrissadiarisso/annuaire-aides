import { unsubscribeAlert } from '@/lib/alerts/server';
export async function GET(request: Request) {
  const token = new URL(request.url).searchParams.get('token') ?? '';
  const ok = token ? await unsubscribeAlert(token) : false;
  return new Response(ok ? 'Désinscription enregistrée.' : 'Lien invalide.', { status: ok ? 200 : 404, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
