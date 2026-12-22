import {
  AideSnapshot,
  DOSSIER_CURRENCY,
  DOSSIER_PRICE_CENTS,
  ProjectAnswers,
  generateDocx,
  generatePdf,
  hashDownloadToken,
  makeDownloadToken,
} from './core';

export interface DossierOrder {
  id: string;
  aide_id: number;
  aide_slug: string;
  aide_snapshot: AideSnapshot;
  answers: ProjectAnswers;
  email: string;
  amount_cents: number;
  currency: string;
  status: string;
  stripe_checkout_session_id: string | null;
  stripe_payment_intent_id: string | null;
  download_token_hash: string | null;
  download_expires_at: string | null;
  docx_path: string | null;
  pdf_path: string | null;
  attempts: number;
  last_error: string | null;
  created_at: string;
  updated_at: string;
}

const REQUIRED = [
  'NEXT_PUBLIC_SUPABASE_URL',
  'SUPABASE_SERVICE_ROLE_KEY',
  'STRIPE_SECRET_KEY',
  'STRIPE_WEBHOOK_SECRET',
  'RESEND_API_KEY',
  'DOSSIER_EMAIL_FROM',
  'NEXT_PUBLIC_SITE_URL',
] as const;

export function automationEnabled(): boolean {
  return process.env.DOSSIER_AUTOMATION_ENABLED === 'true';
}

export function missingAutomationConfig(): string[] {
  return REQUIRED.filter((key) => !process.env[key]);
}

function supabaseHeaders(extra: Record<string, string> = {}): Record<string, string> {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY!;
  return { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json', ...extra };
}

async function supabaseFetch(path: string, init: RequestInit = {}): Promise<Response> {
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL!.replace(/\/$/, '');
  return fetch(`${base}${path}`, { ...init, headers: { ...supabaseHeaders(), ...(init.headers as Record<string, string> | undefined) }, cache: 'no-store' });
}

async function expectJson<T>(response: Response, context: string): Promise<T> {
  if (!response.ok) throw new Error(`${context}: HTTP ${response.status} ${await response.text()}`.slice(0, 1000));
  return response.json() as Promise<T>;
}

export async function getAideSnapshot(slug: string): Promise<AideSnapshot | null> {
  const response = await supabaseFetch(`/rest/v1/aides?slug=eq.${encodeURIComponent(slug)}&select=*&limit=1`);
  const rows = await expectJson<AideSnapshot[]>(response, 'Lecture aide');
  return rows[0] ?? null;
}

export async function createOrder(aide: AideSnapshot, answers: ProjectAnswers): Promise<DossierOrder> {
  const response = await supabaseFetch('/rest/v1/dossier_orders', {
    method: 'POST',
    headers: { Prefer: 'return=representation' },
    body: JSON.stringify({
      aide_id: aide.id,
      aide_slug: aide.slug,
      aide_snapshot: aide,
      answers,
      email: answers.email,
      amount_cents: DOSSIER_PRICE_CENTS,
      currency: DOSSIER_CURRENCY,
      status: 'pending_payment',
    }),
  });
  const rows = await expectJson<DossierOrder[]>(response, 'Création commande');
  return rows[0];
}

export async function updateOrder(id: string, patch: Record<string, unknown>): Promise<DossierOrder | null> {
  const response = await supabaseFetch(`/rest/v1/dossier_orders?id=eq.${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: { Prefer: 'return=representation' },
    body: JSON.stringify({ ...patch, updated_at: new Date().toISOString() }),
  });
  const rows = await expectJson<DossierOrder[]>(response, 'Mise à jour commande');
  return rows[0] ?? null;
}

export async function getOrderById(id: string): Promise<DossierOrder | null> {
  const response = await supabaseFetch(`/rest/v1/dossier_orders?id=eq.${encodeURIComponent(id)}&select=*&limit=1`);
  const rows = await expectJson<DossierOrder[]>(response, 'Lecture commande');
  return rows[0] ?? null;
}

export async function getOrderByDownloadToken(token: string): Promise<DossierOrder | null> {
  const hash = hashDownloadToken(token);
  const response = await supabaseFetch(`/rest/v1/dossier_orders?download_token_hash=eq.${hash}&select=*&limit=1`);
  const rows = await expectJson<DossierOrder[]>(response, 'Lecture téléchargement');
  const order = rows[0] ?? null;
  if (!order?.download_expires_at || new Date(order.download_expires_at) < new Date()) return null;
  if (order.status !== 'delivered') return null;
  return order;
}

export async function createStripeCheckout(order: DossierOrder): Promise<string> {
  const site = process.env.NEXT_PUBLIC_SITE_URL!.replace(/\/$/, '');
  const params = new URLSearchParams({
    mode: 'payment',
    customer_email: order.email,
    client_reference_id: order.id,
    success_url: `${site}/merci?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${site}/dossier/${encodeURIComponent(order.aide_slug)}?cancelled=1`,
    'line_items[0][quantity]': '1',
    'line_items[0][price_data][currency]': DOSSIER_CURRENCY,
    'line_items[0][price_data][unit_amount]': String(DOSSIER_PRICE_CENTS),
    'line_items[0][price_data][product_data][name]': `Trame de dossier Radar Aides — ${order.aide_snapshot.titre_seo}`.slice(0, 250),
    'line_items[0][price_data][product_data][description]': "Document de travail numérique. Ne garantit ni l'éligibilité ni l'obtention de l'aide.",
    'metadata[order_id]': order.id,
    'metadata[aide_slug]': order.aide_slug,
    'payment_intent_data[metadata][order_id]': order.id,
    'invoice_creation[enabled]': 'true',
    'invoice_creation[invoice_data][description]': 'Trame de dossier Radar Aides (document numérique)',
    'invoice_creation[invoice_data][metadata][order_id]': order.id,
  });
  const response = await fetch('https://api.stripe.com/v1/checkout/sessions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${process.env.STRIPE_SECRET_KEY}`,
      'Content-Type': 'application/x-www-form-urlencoded',
      'Idempotency-Key': `dossier-checkout-${order.id}`,
    },
    body: params,
    cache: 'no-store',
  });
  const data = await expectJson<{ id: string; url: string }>(response, 'Création Stripe Checkout');
  await updateOrder(order.id, { stripe_checkout_session_id: data.id, status: 'checkout_created' });
  return data.url;
}

/** Returns false when Stripe already delivered this event. */
export async function recordStripeEvent(event: { id: string; type: string; data: unknown }): Promise<boolean> {
  const response = await supabaseFetch('/rest/v1/stripe_events?on_conflict=stripe_event_id', {
    method: 'POST',
    headers: { Prefer: 'resolution=ignore-duplicates,return=representation' },
    body: JSON.stringify({ stripe_event_id: event.id, event_type: event.type, payload: event }),
  });
  const rows = await expectJson<unknown[]>(response, 'Journal événement Stripe');
  return rows.length > 0;
}

async function claimOrder(id: string): Promise<DossierOrder | null> {
  const response = await supabaseFetch('/rest/v1/rpc/claim_dossier_order', {
    method: 'POST',
    body: JSON.stringify({ p_order_id: id }),
  });
  const rows = await expectJson<DossierOrder[]>(response, 'Réservation commande');
  return rows[0] ?? null;
}

async function uploadPrivate(path: string, body: Buffer, contentType: string): Promise<void> {
  const response = await supabaseFetch(`/storage/v1/object/dossier-deliveries/${path}`, {
    method: 'POST',
    headers: { 'Content-Type': contentType, 'x-upsert': 'true' },
    body: new Uint8Array(body),
  });
  if (!response.ok) throw new Error(`Upload Storage: HTTP ${response.status} ${await response.text()}`.slice(0, 1000));
}

export async function signedDownloadUrl(path: string): Promise<string> {
  const response = await supabaseFetch(`/storage/v1/object/sign/dossier-deliveries/${path}`, {
    method: 'POST',
    body: JSON.stringify({ expiresIn: 900 }),
  });
  const data = await expectJson<{ signedURL: string }>(response, 'Lien signé');
  return `${process.env.NEXT_PUBLIC_SUPABASE_URL!.replace(/\/$/, '')}/storage/v1${data.signedURL}`;
}

async function sendEmail(input: {
  to: string;
  subject: string;
  html: string;
  attachments?: { filename: string; content: string }[];
}): Promise<void> {
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: process.env.DOSSIER_EMAIL_FROM, ...input }),
    cache: 'no-store',
  });
  if (!response.ok) throw new Error(`Envoi e-mail: HTTP ${response.status} ${await response.text()}`.slice(0, 1000));
}

async function alertAdmin(orderId: string, error: unknown): Promise<void> {
  const to = process.env.DOSSIER_ADMIN_EMAIL;
  if (!to || !process.env.RESEND_API_KEY || !process.env.DOSSIER_EMAIL_FROM) return;
  try {
    await sendEmail({
      to,
      subject: `[Radar Aides] Échec livraison dossier ${orderId}`,
      html: `<p>La commande ${orderId} nécessite une vérification.</p><pre>${String(error).replace(/[<>&]/g, '')}</pre>`,
    });
  } catch {
    // The original error is stored on the order; alerting must not mask it.
  }
}

export async function fulfilPaidOrder(orderId: string): Promise<'delivered' | 'already-handled'> {
  const order = await claimOrder(orderId);
  if (!order) return 'already-handled';
  try {
    const docx = generateDocx(order.aide_snapshot, order.answers);
    const pdf = generatePdf(order.aide_snapshot, order.answers);
    const docxPath = `${order.id}/trame-dossier.docx`;
    const pdfPath = `${order.id}/trame-dossier.pdf`;
    await uploadPrivate(docxPath, docx, 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
    await uploadPrivate(pdfPath, pdf, 'application/pdf');
    const { token, tokenHash } = makeDownloadToken();
    const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
    const downloadUrl = `${process.env.NEXT_PUBLIC_SITE_URL!.replace(/\/$/, '')}/api/dossier/download/${token}`;
    await sendEmail({
      to: order.email,
      subject: 'Votre trame de dossier Radar Aides est prête',
      html: `<p>Bonjour ${order.answers.contactName},</p><p>Votre trame de dossier pour « ${order.aide_snapshot.titre_seo} » est jointe en Word et PDF.</p><p>Vous pouvez aussi la retélécharger pendant 30 jours : <a href="${downloadUrl}">${downloadUrl}</a></p><p>Ce document est une trame de travail. Il ne garantit ni l'éligibilité ni l'obtention de l'aide. Vérifiez toujours les conditions et pièces sur le site officiel gratuit : <a href="${order.aide_snapshot.lien_officiel}">${order.aide_snapshot.lien_officiel}</a></p>`,
      attachments: [
        { filename: 'trame-dossier-radar-aides.docx', content: docx.toString('base64') },
        { filename: 'trame-dossier-radar-aides.pdf', content: pdf.toString('base64') },
      ],
    });
    await updateOrder(order.id, {
      status: 'delivered',
      docx_path: docxPath,
      pdf_path: pdfPath,
      download_token_hash: tokenHash,
      download_expires_at: expiresAt,
      delivered_at: new Date().toISOString(),
      last_error: null,
    });
    return 'delivered';
  } catch (error) {
    await updateOrder(order.id, { status: 'failed', last_error: String(error).slice(0, 1000) }).catch(() => null);
    await alertAdmin(order.id, error);
    throw error;
  }
}
