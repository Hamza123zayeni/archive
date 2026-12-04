-- Migration backend pour le copilote Écho (conforme au cahier des charges §5.7)
-- À exécuter dans l'éditeur SQL Supabase si vous connectez un projet Supabase.

create table if not exists public.echo_cache (
  key text primary key,
  body text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.echo_calls (
  id bigserial primary key,
  session_hash text not null,
  created_at timestamptz not null default now()
);

create index if not exists echo_calls_session_created_idx
  on public.echo_calls (session_hash, created_at desc);

alter table public.echo_cache enable row level security;
alter table public.echo_calls enable row level security;

-- Aucune policy publique : lecture/écriture réservées au serveur via SUPABASE_SERVICE_ROLE_KEY.
