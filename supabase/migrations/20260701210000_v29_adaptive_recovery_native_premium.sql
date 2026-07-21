-- Kryvio V29: adaptive recovery, premium recipes, native health summaries and Stripe hardening.

create or replace function public.v29_set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

alter table public.subscriptions
  add column if not exists stripe_price_id text,
  add column if not exists cancel_at_period_end boolean not null default false;

drop policy if exists subscriptions_insert_own on public.subscriptions;
drop policy if exists subscriptions_update_own on public.subscriptions;
drop policy if exists subscriptions_delete_own on public.subscriptions;
drop policy if exists subscriptions_select_own on public.subscriptions;
create policy subscriptions_select_own on public.subscriptions
  for select to authenticated
  using ((select auth.uid()) = user_id);
revoke insert, update, delete on public.subscriptions from anon, authenticated;
grant select on public.subscriptions to authenticated;

create or replace function public.v29_create_free_subscription()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.subscriptions (user_id, plan, status)
  values (new.id, 'free', 'inactive')
  on conflict (user_id) do nothing;
  return new;
end;
$$;

drop trigger if exists v29_create_free_subscription on auth.users;
create trigger v29_create_free_subscription
after insert on auth.users
for each row execute function public.v29_create_free_subscription();

insert into public.subscriptions (user_id, plan, status)
select id, 'free', 'inactive' from auth.users
on conflict (user_id) do nothing;

create or replace function public.has_paid_entitlement(required_plan text default 'pro')
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.subscriptions s
    where s.user_id = (select auth.uid())
      and s.status in ('active', 'trialing')
      and (
        s.plan = 'ultra'
        or (required_plan = 'pro' and s.plan = 'pro')
      )
  );
$$;
revoke all on function public.has_paid_entitlement(text) from public;
grant execute on function public.has_paid_entitlement(text) to authenticated, service_role;

create table if not exists public.health_daily_summaries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  date_key date not null,
  source text not null check (source in ('healthkit', 'health_connect', 'manual', 'provider')),
  source_record_id text,
  timezone text not null default 'UTC',
  steps integer not null default 0 check (steps >= 0),
  active_energy_kcal numeric not null default 0 check (active_energy_kcal >= 0),
  sleep_minutes integer not null default 0 check (sleep_minutes between 0 and 1440),
  deep_sleep_minutes integer not null default 0 check (deep_sleep_minutes between 0 and 1440),
  rem_sleep_minutes integer not null default 0 check (rem_sleep_minutes between 0 and 1440),
  hrv_ms numeric,
  hrv_method text not null default 'unknown' check (hrv_method in ('sdnn', 'rmssd', 'unknown')),
  resting_heart_rate numeric,
  workout_load numeric not null default 0 check (workout_load >= 0),
  coverage numeric not null default 0 check (coverage between 0 and 1),
  source_updated_at timestamptz not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, date_key, source, hrv_method)
);
create index if not exists health_daily_summaries_user_date_idx on public.health_daily_summaries (user_id, date_key desc);
alter table public.health_daily_summaries enable row level security;
drop policy if exists health_daily_summaries_select_own on public.health_daily_summaries;
drop policy if exists health_daily_summaries_insert_own on public.health_daily_summaries;
drop policy if exists health_daily_summaries_update_own on public.health_daily_summaries;
drop policy if exists health_daily_summaries_delete_own on public.health_daily_summaries;
create policy health_daily_summaries_select_own on public.health_daily_summaries for select to authenticated using ((select auth.uid()) = user_id);
create policy health_daily_summaries_insert_own on public.health_daily_summaries for insert to authenticated with check ((select auth.uid()) = user_id and public.has_paid_entitlement('pro'));
create policy health_daily_summaries_update_own on public.health_daily_summaries for update to authenticated using ((select auth.uid()) = user_id and public.has_paid_entitlement('pro')) with check ((select auth.uid()) = user_id and public.has_paid_entitlement('pro'));
create policy health_daily_summaries_delete_own on public.health_daily_summaries for delete to authenticated using ((select auth.uid()) = user_id);
grant select, insert, update, delete on public.health_daily_summaries to authenticated;
drop trigger if exists health_daily_summaries_updated_at on public.health_daily_summaries;
create trigger health_daily_summaries_updated_at before update on public.health_daily_summaries for each row execute function public.v29_set_updated_at();

create table if not exists public.recovery_daily_states (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  date_key date not null,
  readiness integer not null check (readiness between 0 and 100),
  confidence numeric not null check (confidence between 0 and 1),
  band text not null check (band in ('ready', 'balanced', 'recovery')),
  carryover integer not null default 0,
  tomorrow_forecast integer not null check (tomorrow_forecast between 0 and 100),
  personalized boolean not null default false,
  baseline_days integer not null default 0,
  data_age_hours numeric,
  reasons text[] not null default '{}',
  signal_scores jsonb not null default '{}',
  adaptive_energy_plan jsonb not null default '{}',
  algorithm_version text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, date_key)
);
create index if not exists recovery_daily_states_user_date_idx on public.recovery_daily_states (user_id, date_key desc);
alter table public.recovery_daily_states enable row level security;
drop policy if exists recovery_daily_states_select_own on public.recovery_daily_states;
drop policy if exists recovery_daily_states_insert_own on public.recovery_daily_states;
drop policy if exists recovery_daily_states_update_own on public.recovery_daily_states;
create policy recovery_daily_states_select_own on public.recovery_daily_states for select to authenticated using ((select auth.uid()) = user_id);
create policy recovery_daily_states_insert_own on public.recovery_daily_states for insert to authenticated with check ((select auth.uid()) = user_id);
create policy recovery_daily_states_update_own on public.recovery_daily_states for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
grant select, insert, update on public.recovery_daily_states to authenticated;
drop trigger if exists recovery_daily_states_updated_at on public.recovery_daily_states;
create trigger recovery_daily_states_updated_at before update on public.recovery_daily_states for each row execute function public.v29_set_updated_at();

create table if not exists public.recipes (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  image_path text not null,
  tags text[] not null default '{}',
  minutes integer not null check (minutes > 0),
  servings integer not null check (servings > 0),
  ingredient_payload jsonb not null default '[]',
  macro_payload jsonb not null default '{}',
  allergens text[] not null default '{}',
  steps_payload jsonb not null default '{}',
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.recipes enable row level security;
drop policy if exists recipes_paid_select on public.recipes;
create policy recipes_paid_select on public.recipes for select to authenticated using (public.has_paid_entitlement('pro'));
grant select on public.recipes to authenticated;
drop trigger if exists recipes_updated_at on public.recipes;
create trigger recipes_updated_at before update on public.recipes for each row execute function public.v29_set_updated_at();

create table if not exists public.recipe_translations (
  recipe_id uuid not null references public.recipes(id) on delete cascade,
  locale text not null check (locale in ('de', 'en', 'tr')),
  title text not null,
  description text not null,
  ingredient_labels jsonb not null default '{}',
  steps text[] not null default '{}',
  primary key (recipe_id, locale)
);
create index if not exists recipe_translations_locale_idx on public.recipe_translations (locale, recipe_id);
alter table public.recipe_translations enable row level security;
drop policy if exists recipe_translations_paid_select on public.recipe_translations;
create policy recipe_translations_paid_select on public.recipe_translations for select to authenticated using (public.has_paid_entitlement('pro'));
grant select on public.recipe_translations to authenticated;

create table if not exists public.recipe_favorites (
  user_id uuid not null references auth.users(id) on delete cascade,
  recipe_id uuid not null references public.recipes(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, recipe_id)
);
create index if not exists recipe_favorites_recipe_idx on public.recipe_favorites (recipe_id);
alter table public.recipe_favorites enable row level security;
drop policy if exists recipe_favorites_select_own on public.recipe_favorites;
drop policy if exists recipe_favorites_insert_own on public.recipe_favorites;
drop policy if exists recipe_favorites_delete_own on public.recipe_favorites;
create policy recipe_favorites_select_own on public.recipe_favorites for select to authenticated using ((select auth.uid()) = user_id);
create policy recipe_favorites_insert_own on public.recipe_favorites for insert to authenticated with check ((select auth.uid()) = user_id and public.has_paid_entitlement('pro'));
create policy recipe_favorites_delete_own on public.recipe_favorites for delete to authenticated using ((select auth.uid()) = user_id);
grant select, insert, delete on public.recipe_favorites to authenticated;

create table if not exists public.user_recipes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  locale text not null default 'de' check (locale in ('de', 'en', 'tr')),
  ingredient_payload jsonb not null default '[]',
  macro_payload jsonb not null default '{}',
  steps text[] not null default '{}',
  source text not null default 'manual' check (source in ('manual', 'ai')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists user_recipes_user_created_idx on public.user_recipes (user_id, created_at desc);
alter table public.user_recipes enable row level security;
drop policy if exists user_recipes_select_own on public.user_recipes;
drop policy if exists user_recipes_insert_own on public.user_recipes;
drop policy if exists user_recipes_update_own on public.user_recipes;
drop policy if exists user_recipes_delete_own on public.user_recipes;
create policy user_recipes_select_own on public.user_recipes for select to authenticated using ((select auth.uid()) = user_id and public.has_paid_entitlement('pro'));
create policy user_recipes_insert_own on public.user_recipes for insert to authenticated with check ((select auth.uid()) = user_id and public.has_paid_entitlement(case when source = 'ai' then 'ultra' else 'pro' end));
create policy user_recipes_update_own on public.user_recipes for update to authenticated using ((select auth.uid()) = user_id and public.has_paid_entitlement('pro')) with check ((select auth.uid()) = user_id and public.has_paid_entitlement(case when source = 'ai' then 'ultra' else 'pro' end));
create policy user_recipes_delete_own on public.user_recipes for delete to authenticated using ((select auth.uid()) = user_id);
grant select, insert, update, delete on public.user_recipes to authenticated;
drop trigger if exists user_recipes_updated_at on public.user_recipes;
create trigger user_recipes_updated_at before update on public.user_recipes for each row execute function public.v29_set_updated_at();

create table if not exists public.stripe_events (
  id text primary key,
  event_type text not null,
  livemode boolean not null default false,
  payload_version text,
  created_at timestamptz not null default now(),
  processed_at timestamptz,
  failed_at timestamptz
);
create index if not exists stripe_events_created_idx on public.stripe_events (created_at desc);
alter table public.stripe_events enable row level security;
revoke all on public.stripe_events from anon, authenticated;

alter table public.device_connections
  add column if not exists platform text,
  add column if not exists permission_status jsonb not null default '{}',
  add column if not exists sync_cursor text,
  add column if not exists measurement_methods jsonb not null default '{}';
create unique index if not exists device_connections_user_provider_uidx on public.device_connections (user_id, provider);
drop policy if exists device_connections_select_own on public.device_connections;
drop policy if exists device_connections_insert_own on public.device_connections;
drop policy if exists device_connections_update_own on public.device_connections;
drop policy if exists device_connections_delete_own on public.device_connections;
create policy device_connections_select_own on public.device_connections for select to authenticated using ((select auth.uid()) = user_id);
create policy device_connections_insert_own on public.device_connections for insert to authenticated with check ((select auth.uid()) = user_id and public.has_paid_entitlement('pro'));
create policy device_connections_update_own on public.device_connections for update to authenticated using ((select auth.uid()) = user_id and public.has_paid_entitlement('pro')) with check ((select auth.uid()) = user_id and public.has_paid_entitlement('pro'));
create policy device_connections_delete_own on public.device_connections for delete to authenticated using ((select auth.uid()) = user_id);

create index if not exists meals_user_id_idx on public.meals (user_id);
create index if not exists workouts_user_id_idx on public.workouts (user_id);
create index if not exists daily_checkins_user_date_idx on public.daily_checkins (user_id, date_key desc);
create index if not exists daily_decisions_user_date_idx on public.daily_decisions (user_id, date_key desc);
create index if not exists coach_action_proposals_user_created_idx on public.coach_action_proposals (user_id, created_at desc);
