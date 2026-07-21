-- Kryvio legal/privacy audit records. Apply before the matching application release.

create table if not exists public.legal_document_acceptances (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  document_type text not null check (document_type in ('terms', 'privacy', 'health_ai', 'health_consent', 'wearable_consent', 'analytics')),
  version text not null,
  locale text not null check (locale in ('de', 'en', 'tr')),
  published_at date not null,
  effective_at date not null,
  accepted_at timestamptz not null,
  document_hash text not null check (document_hash ~ '^[a-f0-9]{64}$'),
  source text not null check (source in ('web', 'android', 'ios', 'api', 'migration')),
  revoked_at timestamptz,
  created_at timestamptz not null default now(),
  unique (user_id, document_type, version)
);

create index if not exists legal_document_acceptances_user_idx
  on public.legal_document_acceptances (user_id, document_type, accepted_at desc);

alter table public.legal_document_acceptances enable row level security;
revoke all on table public.legal_document_acceptances from public, anon, authenticated;
grant select on table public.legal_document_acceptances to authenticated;
grant select, insert, update, delete on table public.legal_document_acceptances to service_role;

drop policy if exists legal_document_acceptances_select_own on public.legal_document_acceptances;
create policy legal_document_acceptances_select_own
  on public.legal_document_acceptances
  for select to authenticated
  using ((select auth.uid()) = user_id);

comment on table public.legal_document_acceptances is
  'Versioned acceptance audit. Service-only mutation; users may read only their own records.';
comment on column public.legal_document_acceptances.document_hash is
  'SHA-256 of the canonical localized document presented for this version.';

create or replace function public.accept_legal_documents(
  p_user_id uuid,
  p_terms_version text,
  p_privacy_version text,
  p_wellness_version text,
  p_locale text,
  p_accepted_at timestamptz,
  p_source text,
  p_published_at date,
  p_effective_at date,
  p_terms_hash text,
  p_privacy_hash text,
  p_health_ai_hash text
)
returns void
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
begin
  insert into public.legal_acceptances (
    user_id, terms_version, privacy_version, wellness_version, locale, accepted_at
  ) values (
    p_user_id, p_terms_version, p_privacy_version, p_wellness_version, p_locale, p_accepted_at
  )
  on conflict (user_id, terms_version, privacy_version, wellness_version)
  do update set locale = excluded.locale, accepted_at = excluded.accepted_at;

  insert into public.legal_document_acceptances (
    user_id, document_type, version, locale, published_at, effective_at,
    accepted_at, document_hash, source, revoked_at
  ) values
    (p_user_id, 'terms', p_terms_version, p_locale, p_published_at, p_effective_at, p_accepted_at, p_terms_hash, p_source, null),
    (p_user_id, 'privacy', p_privacy_version, p_locale, p_published_at, p_effective_at, p_accepted_at, p_privacy_hash, p_source, null),
    (p_user_id, 'health_ai', p_wellness_version, p_locale, p_published_at, p_effective_at, p_accepted_at, p_health_ai_hash, p_source, null)
  on conflict (user_id, document_type, version)
  do update set
    locale = excluded.locale,
    published_at = excluded.published_at,
    effective_at = excluded.effective_at,
    accepted_at = excluded.accepted_at,
    document_hash = excluded.document_hash,
    source = excluded.source,
    revoked_at = null;
end;
$$;

revoke all on function public.accept_legal_documents(uuid, text, text, text, text, timestamptz, text, date, date, text, text, text)
  from public, anon, authenticated;
grant execute on function public.accept_legal_documents(uuid, text, text, text, text, timestamptz, text, date, date, text, text, text)
  to service_role;

comment on function public.accept_legal_documents(uuid, text, text, text, text, timestamptz, text, date, date, text, text, text) is
  'Atomically records the active legal gate and its three versioned audit documents. Service role only.';
