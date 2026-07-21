-- Kryvio V47: account-isolated intelligence records and provider-neutral billing.

create or replace function public.v47_set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

revoke all on function public.v47_set_updated_at() from public, anon, authenticated;
grant execute on function public.v47_set_updated_at() to service_role;

create table if not exists public.personal_baselines (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  signal_key text not null,
  unit text not null,
  measurement_method text not null default 'unknown',
  window_days integer not null default 28 check (window_days between 7 and 90),
  sample_count integer not null default 0 check (sample_count >= 0),
  center numeric,
  normal_low numeric,
  normal_high numeric,
  status text not null check (status in ('insufficient', 'personalizing', 'ready')),
  algorithm_version text not null,
  calculated_at timestamptz not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, signal_key, measurement_method)
);

create index if not exists personal_baselines_user_status_idx
  on public.personal_baselines (user_id, status, calculated_at desc);
alter table public.personal_baselines enable row level security;
revoke all on table public.personal_baselines from public, anon, authenticated;
grant select on table public.personal_baselines to authenticated;
grant select, insert, update, delete on table public.personal_baselines to service_role;
drop policy if exists personal_baselines_select_own on public.personal_baselines;
create policy personal_baselines_select_own on public.personal_baselines
  for select to authenticated using ((select auth.uid()) = user_id);
drop trigger if exists personal_baselines_updated_at on public.personal_baselines;
create trigger personal_baselines_updated_at
  before update on public.personal_baselines
  for each row execute function public.v47_set_updated_at();

create table if not exists public.recommendations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  date_key date not null,
  category text not null check (category in ('safety', 'data', 'recovery', 'training', 'nutrition', 'routine')),
  title_key text not null,
  summary_key text not null,
  evidence jsonb not null default '[]'::jsonb,
  missing_signals text[] not null default '{}',
  confidence numeric not null check (confidence between 0 and 1),
  relevance numeric not null check (relevance between 0 and 1),
  urgency numeric not null check (urgency between 0 and 1),
  actionability numeric not null check (actionability between 0 and 1),
  safety boolean not null default false,
  priority_score integer not null,
  rank integer not null check (rank > 0),
  state text not null default 'active' check (state in ('active', 'completed', 'dismissed', 'expired', 'superseded')),
  primary_action jsonb not null,
  secondary_action jsonb,
  generated_at timestamptz not null,
  expires_at timestamptz not null,
  rule_version text not null,
  model_version text,
  resolution text,
  resolved_at timestamptz,
  idempotency_key uuid not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, idempotency_key)
);

create index if not exists recommendations_user_active_idx
  on public.recommendations (user_id, date_key desc, rank)
  where state = 'active';
create index if not exists recommendations_user_expires_idx
  on public.recommendations (user_id, expires_at)
  where state = 'active';
alter table public.recommendations enable row level security;
revoke all on table public.recommendations from public, anon, authenticated;
grant select on table public.recommendations to authenticated;
grant select, insert, update, delete on table public.recommendations to service_role;
drop policy if exists recommendations_select_own on public.recommendations;
create policy recommendations_select_own on public.recommendations
  for select to authenticated using ((select auth.uid()) = user_id);
drop trigger if exists recommendations_updated_at on public.recommendations;
create trigger recommendations_updated_at
  before update on public.recommendations
  for each row execute function public.v47_set_updated_at();

create table if not exists public.plan_adjustments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  recommendation_id uuid references public.recommendations(id) on delete set null,
  area text not null check (area in ('calories', 'protein', 'workout_volume', 'workout_intensity', 'exercise', 'mobility')),
  previous_value jsonb,
  proposed_value jsonb not null,
  reason_keys text[] not null default '{}',
  source text not null check (source in ('rule', 'coach')),
  status text not null default 'proposed' check (status in ('proposed', 'accepted', 'rejected', 'reverted')),
  requires_confirmation boolean not null default true check (requires_confirmation),
  reversible boolean not null default false,
  idempotency_key uuid not null,
  created_at timestamptz not null default now(),
  resolved_at timestamptz,
  unique (user_id, idempotency_key)
);

create index if not exists plan_adjustments_user_status_idx
  on public.plan_adjustments (user_id, status, created_at desc);
create index if not exists plan_adjustments_recommendation_idx
  on public.plan_adjustments (recommendation_id)
  where recommendation_id is not null;
alter table public.plan_adjustments enable row level security;
revoke all on table public.plan_adjustments from public, anon, authenticated;
grant select on table public.plan_adjustments to authenticated;
grant select, insert, update, delete on table public.plan_adjustments to service_role;
drop policy if exists plan_adjustments_select_own on public.plan_adjustments;
create policy plan_adjustments_select_own on public.plan_adjustments
  for select to authenticated using ((select auth.uid()) = user_id);

create table if not exists public.weekly_reviews (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  period_start date not null,
  period_end date not null,
  coverage numeric not null check (coverage between 0 and 1),
  insufficient_data boolean not null,
  focus text not null check (focus in ('build_data', 'nutrition', 'training', 'recovery', 'consistency')),
  headline_key text not null,
  insights jsonb not null default '[]'::jsonb,
  algorithm_version text not null,
  generated_at timestamptz not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, period_start, period_end, algorithm_version)
);

create index if not exists weekly_reviews_user_period_idx
  on public.weekly_reviews (user_id, period_end desc);
alter table public.weekly_reviews enable row level security;
revoke all on table public.weekly_reviews from public, anon, authenticated;
grant select on table public.weekly_reviews to authenticated;
grant select, insert, update, delete on table public.weekly_reviews to service_role;
drop policy if exists weekly_reviews_select_own on public.weekly_reviews;
create policy weekly_reviews_select_own on public.weekly_reviews
  for select to authenticated using ((select auth.uid()) = user_id);
drop trigger if exists weekly_reviews_updated_at on public.weekly_reviews;
create trigger weekly_reviews_updated_at
  before update on public.weekly_reviews
  for each row execute function public.v47_set_updated_at();

create table if not exists public.billing_purchase_events (
  id uuid primary key default gen_random_uuid(),
  provider text not null check (provider in ('google_play', 'stripe')),
  provider_event_id text not null,
  user_id uuid references auth.users(id) on delete set null,
  product_id text,
  purchase_token_hash text,
  state text not null,
  error_code text,
  occurred_at timestamptz,
  processed_at timestamptz,
  created_at timestamptz not null default now(),
  unique (provider, provider_event_id)
);

create index if not exists billing_purchase_events_user_created_idx
  on public.billing_purchase_events (user_id, created_at desc)
  where user_id is not null;
create index if not exists billing_purchase_events_token_idx
  on public.billing_purchase_events (provider, purchase_token_hash)
  where purchase_token_hash is not null;
alter table public.billing_purchase_events enable row level security;
revoke all on table public.billing_purchase_events from public, anon, authenticated;
grant select, insert, update, delete on table public.billing_purchase_events to service_role;

alter table public.subscriptions
  add column if not exists billing_provider text not null default 'none',
  add column if not exists store_product_id text,
  add column if not exists store_base_plan_id text,
  add column if not exists purchase_token_hash text,
  add column if not exists provider_account_id text,
  add column if not exists grace_period_end timestamptz,
  add column if not exists verified_at timestamptz;

create index if not exists subscriptions_provider_product_idx
  on public.subscriptions (billing_provider, store_product_id, status);
create unique index if not exists subscriptions_google_token_unique_idx
  on public.subscriptions (purchase_token_hash)
  where billing_provider = 'google_play' and purchase_token_hash is not null;

-- Quotas are shared by product family, while events retain their concrete feature kind.
create or replace function public.v47_consume_ai_quota(
  p_user_id uuid,
  p_kind text,
  p_request_id uuid,
  p_daily_limit integer,
  p_monthly_limit integer
)
returns table (
  allowed boolean,
  duplicate boolean,
  daily_used integer,
  monthly_used integer
)
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_day date := (timezone('utc', now()))::date;
  v_month text := to_char(timezone('utc', now()), 'YYYY-MM');
  v_existing public.ai_usage_events%rowtype;
  v_kinds text[];
  v_bucket text;
  v_daily integer;
  v_monthly integer;
  v_allowed boolean;
begin
  if p_user_id is null
     or p_kind not in ('coach', 'food_scan', 'recipe', 'meal_review')
     or p_daily_limit < 0
     or p_monthly_limit < 0 then
    raise exception 'invalid_ai_quota_input';
  end if;

  if p_kind in ('coach', 'recipe') then
    v_kinds := array['coach', 'recipe'];
    v_bucket := 'coach';
  else
    v_kinds := array['food_scan', 'meal_review'];
    v_bucket := 'food_scan';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(p_user_id::text || ':' || v_bucket, 0));

  select * into v_existing
  from public.ai_usage_events e
  where e.user_id = p_user_id and e.kind = p_kind and e.request_id = p_request_id;

  select count(*)::integer into v_daily
    from public.ai_usage_events e
    where e.user_id = p_user_id and e.kind = any(v_kinds) and e.day_key = v_day and e.allowed;
  select count(*)::integer into v_monthly
    from public.ai_usage_events e
    where e.user_id = p_user_id and e.kind = any(v_kinds) and e.month_key = v_month and e.allowed;

  if v_existing.id is not null then
    return query select v_existing.allowed, true, v_daily, v_monthly;
    return;
  end if;

  v_allowed := v_daily < p_daily_limit and v_monthly < p_monthly_limit;
  insert into public.ai_usage_events (user_id, kind, request_id, allowed, day_key, month_key)
  values (p_user_id, p_kind, p_request_id, v_allowed, v_day, v_month);

  if v_allowed then
    v_daily := v_daily + 1;
    v_monthly := v_monthly + 1;
    insert into public.ai_usage (user_id, month_key, messages_used, scans_used, updated_at)
    values (
      p_user_id,
      v_month,
      case when v_bucket = 'coach' then 1 else 0 end,
      case when v_bucket = 'food_scan' then 1 else 0 end,
      now()
    )
    on conflict (user_id, month_key) do update
      set messages_used = public.ai_usage.messages_used + excluded.messages_used,
          scans_used = public.ai_usage.scans_used + excluded.scans_used,
          updated_at = now();
  end if;

  return query select v_allowed, false, v_daily, v_monthly;
end;
$$;

revoke all on function public.v47_consume_ai_quota(uuid, text, uuid, integer, integer) from public, anon, authenticated;
grant execute on function public.v47_consume_ai_quota(uuid, text, uuid, integer, integer) to service_role;

comment on table public.billing_purchase_events is
  'Service-only billing reconciliation metadata. Raw purchase tokens are never stored here.';
comment on column public.recommendations.evidence is
  'Structured evidence required to explain a recommendation; no coach free text.';
