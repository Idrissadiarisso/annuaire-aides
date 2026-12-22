import { getOrderByDownloadToken, signedDownloadUrl } from '@/lib/dossier/server';


export async function GET(request: Request, ctx: RouteContext<'/api/dossier/download/[token]'>) {
  const { token } = await ctx.params;
  const order = await getOrderByDownloadToken(token);
  if (!order) return new Response('Lien expiré ou invalide.', { status: 404 });
  const format = new URL(request.url).searchParams.get('format');
  const path = format === 'pdf' ? order.pdf_path : order.docx_path;
  if (!path) return new Response('Fichier indisponible.', { status: 404 });
  return Response.redirect(await signedDownloadUrl(path), 302);
}
