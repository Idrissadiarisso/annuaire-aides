-- Radar Aides — commandes de trames de dossier
-- À appliquer manuellement après validation. Aucune donnée client n'est lisible
-- avec la clé anon : seul le service role (serveur) accède aux tables.

create extension if not exists pgcrypto;

create table if not exists public.dossier_orders (
  id uuid primary key default gen_random_uuid(),
  aide_id bigint not null,
  aide_slug text not null,
  aide_snapshot jsonb not null,
  answers jsonb not null,
  email text not null,
  amount_cents integer not null check (amount_cents > 0),
  currency text not null default 'eur',
  status text not null default 'pending_payment' check (status in (
    'pending_payment','checkout_created','paid','processing','delivered',
    'failed','refunded','payment_failed','cancelled'
  )),
  stripe_checkout_session_id text unique,
  stripe_payment_intent_id text unique,
  stripe_customer_id text,
  stripe_invoice_id text,
  docx_path text,
  pdf_path text,
  download_token_hash text unique,
  download_expires_at timestamptz,
  attempts integer not null default 0,
  last_error text,
  paid_at timestamptz,
  delivered_at timestamptz,
  refunded_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists dossier_orders_status_idx on public.dossier_orders(status, created_at);
create index if not exists dossier_orders_email_idx on public.dossier_orders(email);

create table if not exists public.stripe_events (
  stripe_event_id text primary key,
  event_type text not null,
  payload jsonb not null,
  received_at timestamptz not null default now(),
  processed_at timestamptz
);

alter table public.dossier_orders enable row level security;
alter table public.stripe_events enable row level security;
-- Aucune policy anon/authenticated : accès refusé par défaut.
-- Le service role contourne RLS côté serveur uniquement.

create or replace function public.claim_dossier_order(p_order_id uuid)
returns setof public.dossier_orders
language sql
security definer
set search_path = public
as $$
  update public.dossier_orders
  set status = 'processing',
      attempts = attempts + 1,
      updated_at = now()
  where id = p_order_id
    and (
      status in ('paid', 'failed')
      or (status = 'processing' and updated_at < now() - interval '15 minutes')
    )
  returning *;
$$;

revoke all on function public.claim_dossier_order(uuid) from public, anon, authenticated;
grant execute on function public.claim_dossier_order(uuid) to service_role;

insert into storage.buckets (id, name, public)
values ('dossier-deliveries', 'dossier-deliveries', false)
on conflict (id) do update set public = false;

-- Aucune policy Storage publique : les fichiers ne sortent que via URL signée
-- courte générée côté serveur après contrôle du jeton de téléchargement.
