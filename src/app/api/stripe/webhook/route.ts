import { DOSSIER_CURRENCY, DOSSIER_PRICE_CENTS, verifyStripeSignature } from '@/lib/dossier/core';
import { fulfilPaidOrder, getOrderById, recordStripeEvent, updateOrder } from '@/lib/dossier/server';


interface StripeEvent {
  id: string;
  type: string;
  data: { object: Record<string, unknown> };
}

export async function POST(request: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret) return Response.json({ error: 'Webhook non configuré.' }, { status: 503 });
  const payload = await request.text();
  if (!verifyStripeSignature(payload, request.headers.get('stripe-signature'), secret)) {
    return Response.json({ error: 'Signature invalide.' }, { status: 400 });
  }
  let event: StripeEvent;
  try { event = JSON.parse(payload) as StripeEvent; }
  catch { return Response.json({ error: 'JSON invalide.' }, { status: 400 }); }

  const firstDelivery = await recordStripeEvent(event);
  if (!firstDelivery) return Response.json({ received: true, duplicate: true });

  const object = event.data.object;
  const metadata = object.metadata && typeof object.metadata === 'object' ? object.metadata as Record<string, unknown> : {};
  const orderId = typeof metadata.order_id === 'string' ? metadata.order_id : typeof object.client_reference_id === 'string' ? object.client_reference_id : null;
  if (!orderId) return Response.json({ received: true, ignored: 'order_id absent' });

  const order = await getOrderById(orderId);
  if (!order) return Response.json({ received: true, ignored: 'commande inconnue' });

  try {
    if (event.type === 'checkout.session.completed' || event.type === 'checkout.session.async_payment_succeeded') {
      if (object.payment_status !== 'paid') return Response.json({ received: true, pending: true });
      if (object.amount_total !== DOSSIER_PRICE_CENTS || object.currency !== DOSSIER_CURRENCY) {
        await updateOrder(order.id, { status: 'failed', last_error: 'Montant ou devise Stripe incohérent.' });
        return Response.json({ received: true, blocked: 'amount mismatch' });
      }
      if (order.status !== 'delivered' && order.status !== 'refunded') {
        await updateOrder(order.id, {
          status: 'paid',
          stripe_checkout_session_id: object.id,
          stripe_payment_intent_id: typeof object.payment_intent === 'string' ? object.payment_intent : null,
          stripe_customer_id: typeof object.customer === 'string' ? object.customer : null,
          stripe_invoice_id: typeof object.invoice === 'string' ? object.invoice : null,
          paid_at: new Date().toISOString(),
        });
      }
      await fulfilPaidOrder(order.id);
    } else if (event.type === 'checkout.session.async_payment_failed' || event.type === 'payment_intent.payment_failed') {
      if (order.status !== 'delivered') await updateOrder(order.id, { status: 'payment_failed' });
    } else if (event.type === 'charge.refunded') {
      await updateOrder(order.id, {
        status: 'refunded',
        refunded_at: new Date().toISOString(),
        download_token_hash: null,
        download_expires_at: null,
      });
    }
    return Response.json({ received: true });
  } catch (error) {
    // 500 = Stripe réessaiera. La commande est en failed/processing et le
    // claim atomique empêche une double livraison lors du retry.
    console.error('Stripe webhook fulfilment failed', order.id, error);
    return Response.json({ error: 'Livraison à réessayer.' }, { status: 500 });
  }
}
