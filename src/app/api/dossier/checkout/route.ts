import { validateProjectAnswers } from '@/lib/dossier/core';
import {
  automationEnabled,
  createOrder,
  createStripeCheckout,
  getAideSnapshot,
  missingAutomationConfig,
  updateOrder,
} from '@/lib/dossier/server';


export async function POST(request: Request) {
  if (!automationEnabled() || missingAutomationConfig().length) {
    return Response.json({ error: 'La commande automatisée n’est pas encore ouverte.' }, { status: 503 });
  }
  let body: unknown;
  try { body = await request.json(); } catch { return Response.json({ error: 'Requête invalide.' }, { status: 400 }); }
  const raw = body as Record<string, unknown>;
  const slug = typeof raw.aideSlug === 'string' ? raw.aideSlug.slice(0, 300) : '';
  const validation = validateProjectAnswers(raw.answers);
  if (!slug || !validation.ok) {
    return Response.json({ error: validation.ok ? 'Aide manquante.' : validation.errors.join(' ') }, { status: 422 });
  }
  const aide = await getAideSnapshot(slug);
  if (!aide || aide.statut === 'cloturee' || aide.statut === 'introuvable') {
    return Response.json({ error: 'Cette aide n’est plus disponible à la commande.' }, { status: 404 });
  }
  if (!aide.lien_officiel) {
    return Response.json({ error: 'Lien officiel manquant : commande bloquée par sécurité.' }, { status: 409 });
  }
  const order = await createOrder(aide, validation.value);
  try {
    const url = await createStripeCheckout(order);
    return Response.json({ url, orderId: order.id });
  } catch (error) {
    await updateOrder(order.id, { status: 'failed', last_error: String(error).slice(0, 1000) }).catch(() => null);
    return Response.json({ error: 'Impossible de créer le paiement. Aucun montant n’a été débité.' }, { status: 502 });
  }
}
