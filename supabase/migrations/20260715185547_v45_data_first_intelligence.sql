-- Kryvio V45: versioned legal acceptance. Health and wearable consent remain
-- separate, optional records in onboarding_calibrations.

create table if not exists public.legal_acceptances (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  terms_version text not null check (char_length(terms_version) between 1 and 40),
  privacy_version text not null check (char_length(privacy_version) between 1 and 40),
  wellness_version text not null check (char_length(wellness_version) between 1 and 40),
  locale text not null check (locale in ('de', 'en', 'tr')),
  accepted_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  unique (user_id, terms_version, privacy_version, wellness_version)
);

create index if not exists legal_acceptances_user_accepted_idx
  on public.legal_acceptances (user_id, accepted_at desc);

alter table public.legal_acceptances enable row level security;

drop policy if exists legal_acceptances_select_own on public.legal_acceptances;
create policy legal_acceptances_select_own
  on public.legal_acceptances
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

revoke all on table public.legal_acceptances from public, anon, authenticated;
grant select on table public.legal_acceptances to authenticated;
grant all on table public.legal_acceptances to service_role;

comment on table public.legal_acceptances is
  'Versioned mandatory terms, privacy acknowledgement and wellness disclaimer acceptance. Does not grant health-data processing consent.';
