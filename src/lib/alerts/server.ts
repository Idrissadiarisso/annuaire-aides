import { createHmac } from 'node:crypto';
import { hashDownloadToken, makeDownloadToken } from '@/lib/dossier/core';

export function alertsEnabled(): boolean {
  return process.env.EMAIL_ALERTS_ENABLED === 'true' && Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY &&
    process.env.RESEND_API_KEY && process.env.DOSSIER_EMAIL_FROM && process.env.NEXT_PUBLIC_SITE_URL && process.env.ALERT_TOKEN_SECRET,
  );
}

async function sb(path: string, init: RequestInit = {}): Promise<Response> {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY!;
  return fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL!.replace(/\/$/, '')}${path}`, {
    ...init,
    headers: { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json', ...(init.headers as Record<string,string> | undefined) },
    cache: 'no-store',
  });
}

async function json<T>(response: Response, context: string): Promise<T> {
  if (!response.ok) throw new Error(`${context}: HTTP ${response.status} ${await response.text()}`.slice(0, 1000));
  return response.json() as Promise<T>;
}

async function sendEmail(to: string, subject: string, html: string): Promise<void> {
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: process.env.DOSSIER_EMAIL_FROM, to, subject, html }),
    cache: 'no-store',
  });
  if (!response.ok) throw new Error(`E-mail alertes: HTTP ${response.status}`);
}

export async function subscribeAlert(input: { email: string; profile: string; region?: string; secteur?: string }): Promise<void> {
  const confirm = makeDownloadToken();
  const unsubscribeToken = createHmac('sha256', process.env.ALERT_TOKEN_SECRET!).update(`${input.email}|${input.profile}|${input.region || ''}|${input.secteur || ''}`).digest('base64url');
  const response = await sb('/rest/v1/email_alert_subscriptions?on_conflict=email,profile,region,secteur', {
    method: 'POST',
    headers: { Prefer: 'resolution=merge-duplicates,return=representation' },
    body: JSON.stringify({
      email: input.email, profile: input.profile, region: input.region || null, secteur: input.secteur || null,
      status: 'pending', confirm_token_hash: confirm.tokenHash,
      unsubscribe_token_hash: hashDownloadToken(unsubscribeToken), consent_at: new Date().toISOString(),
      confirmed_at: null, unsubscribed_at: null, updated_at: new Date().toISOString(),
    }),
  });
  await json(response, 'Inscription alerte');
  const site = process.env.NEXT_PUBLIC_SITE_URL!.replace(/\/$/, '');
  await sendEmail(input.email, 'Confirmez vos alertes Radar Aides',
    `<p>Confirmez votre inscription aux alertes gratuites Radar Aides :</p><p><a href="${site}/api/alerts/confirm?token=${confirm.token}">Confirmer mon inscription</a></p><p>Si vous n’êtes pas à l’origine de cette demande, ignorez cet e-mail.</p>`);
}

export async function confirmAlert(token: string): Promise<boolean> {
  const response = await sb(`/rest/v1/email_alert_subscriptions?confirm_token_hash=eq.${hashDownloadToken(token)}`, {
    method: 'PATCH', headers: { Prefer: 'return=representation' },
    body: JSON.stringify({ status: 'active', confirmed_at: new Date().toISOString(), confirm_token_hash: null, updated_at: new Date().toISOString() }),
  });
  return (await json<unknown[]>(response, 'Confirmation alerte')).length > 0;
}

export async function unsubscribeAlert(token: string): Promise<boolean> {
  const response = await sb(`/rest/v1/email_alert_subscriptions?unsubscribe_token_hash=eq.${hashDownloadToken(token)}`, {
    method: 'PATCH', headers: { Prefer: 'return=representation' },
    body: JSON.stringify({ status: 'unsubscribed', unsubscribed_at: new Date().toISOString(), updated_at: new Date().toISOString() }),
  });
  return (await json<unknown[]>(response, 'Désinscription alerte')).length > 0;
}

interface Subscription { id: string; email: string; profile: string; region: string | null; secteur: string | null; unsubscribe_token_hash: string; }
interface AideRow { id: number; titre_seo: string; slug: string; region: string; secteur: string; statut: string | null; date_limite: string | null; lien_officiel: string; }

function norm(value?: string | null): string { return (value ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); }

export async function sendRecentAlerts(): Promise<{ subscriptions: number; sent: number }> {
  const subs = await json<Subscription[]>(await sb('/rest/v1/email_alert_subscriptions?status=eq.active&select=*'), 'Lecture abonnés');
  const since = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
  const aides = await json<AideRow[]>(await sb(`/rest/v1/aides?created_at=gte.${encodeURIComponent(since)}&select=id,titre_seo,slug,region,secteur,statut,date_limite,lien_officiel&limit=200`), 'Lecture aides récentes');
  const site = process.env.NEXT_PUBLIC_SITE_URL!.replace(/\/$/, '');
  let sent = 0;
  for (const sub of subs) {
    const matches = aides.filter((aide) =>
      aide.statut !== 'cloturee' && aide.statut !== 'introuvable' &&
      (!sub.region || norm(aide.region).includes(norm(sub.region)) || norm(aide.region).includes('france entiere')) &&
      (!sub.secteur || norm(aide.secteur).includes(norm(sub.secteur))),
    ).slice(0, 10);
    const fresh: AideRow[] = [];
    for (const aide of matches) {
      const inserted = await json<unknown[]>(await sb('/rest/v1/email_alert_deliveries?on_conflict=subscription_id,aide_id', {
        method: 'POST', headers: { Prefer: 'resolution=ignore-duplicates,return=representation' },
        body: JSON.stringify({ subscription_id: sub.id, aide_id: aide.id }),
      }), 'Journal alerte');
      if (inserted.length) fresh.push(aide);
    }
    if (!fresh.length) continue;
    const items = fresh.map((aide) => `<li><a href="${site}/aide/${aide.slug}">${aide.titre_seo}</a>${aide.date_limite ? ` — date limite connue : ${aide.date_limite}` : ''} · <a href="${aide.lien_officiel}">site officiel gratuit</a></li>`).join('');
    try {
      await sendEmail(sub.email, 'Nouvelles aides Radar Aides pour votre profil',
        `<p>Voici les nouvelles aides correspondant à vos critères :</p><ul>${items}</ul><p>Vérifiez toujours les conditions sur le site officiel. Radar Aides ne garantit ni éligibilité ni obtention.</p><p><a href="${site}/api/alerts/unsubscribe?token=${createHmac('sha256', process.env.ALERT_TOKEN_SECRET!).update(`${sub.email}|${sub.profile}|${sub.region || ''}|${sub.secteur || ''}`).digest('base64url')}">Se désinscrire</a></p>`);
      sent++;
    } catch (error) {
      for (const aide of fresh) {
        await sb(`/rest/v1/email_alert_deliveries?subscription_id=eq.${sub.id}&aide_id=eq.${aide.id}`, { method: 'DELETE' }).catch(() => null);
      }
      throw error;
    }
  }
  return { subscriptions: subs.length, sent };
}
