-- Alertes e-mail Radar Aides — double opt-in, désinscription, envois idempotents.
create extension if not exists pgcrypto;

create table if not exists public.email_alert_subscriptions (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  profile text not null check (profile in ('artisan_commercant','createur_repreneur','autre')),
  region text,
  secteur text,
  status text not null default 'pending' check (status in ('pending','active','unsubscribed')),
  confirm_token_hash text unique,
  unsubscribe_token_hash text unique,
  consent_at timestamptz not null default now(),
  confirmed_at timestamptz,
  unsubscribed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(email, profile, region, secteur)
);

create table if not exists public.email_alert_deliveries (
  subscription_id uuid not null references public.email_alert_subscriptions(id) on delete cascade,
  aide_id bigint not null,
  sent_at timestamptz not null default now(),
  primary key (subscription_id, aide_id)
);

alter table public.email_alert_subscriptions enable row level security;
alter table public.email_alert_deliveries enable row level security;
-- Aucune policy publique : accès service role uniquement.
