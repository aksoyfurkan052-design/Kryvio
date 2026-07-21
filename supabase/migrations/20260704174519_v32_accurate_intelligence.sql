alter table public.recovery_daily_states
  alter column readiness drop not null,
  alter column tomorrow_forecast drop not null,
  add column if not exists readiness_low integer,
  add column if not exists readiness_high integer,
  add column if not exists forecast_low integer,
  add column if not exists forecast_high integer,
  add column if not exists input_coverage numeric not null default 0,
  add column if not exists freshness text not null default 'missing',
  add column if not exists insufficient_data boolean not null default false,
  add column if not exists computed_at timestamptz not null default now();

alter table public.recovery_daily_states
  drop constraint if exists recovery_daily_states_readiness_range_check,
  add constraint recovery_daily_states_readiness_range_check check (
    (readiness_low is null and readiness_high is null)
    or (readiness_low between 0 and 100 and readiness_high between 0 and 100 and readiness_low <= readiness_high)
  ),
  drop constraint if exists recovery_daily_states_forecast_range_check,
  add constraint recovery_daily_states_forecast_range_check check (
    (forecast_low is null and forecast_high is null)
    or (forecast_low between 0 and 100 and forecast_high between 0 and 100 and forecast_low <= forecast_high)
  ),
  drop constraint if exists recovery_daily_states_input_coverage_check,
  add constraint recovery_daily_states_input_coverage_check check (input_coverage between 0 and 1),
  drop constraint if exists recovery_daily_states_freshness_check,
  add constraint recovery_daily_states_freshness_check check (freshness in ('current', 'aging', 'stale', 'missing'));

create table if not exists public.food_scan_corrections (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  normalized_food_key text not null check (char_length(normalized_food_key) between 1 and 120),
  locale text not null check (locale in ('de', 'en', 'tr')),
  estimated_grams numeric not null check (estimated_grams > 0 and estimated_grams <= 3000),
  confirmed_grams numeric not null check (confirmed_grams > 0 and confirmed_grams <= 3000),
  estimated_nutrition jsonb not null default '{}'::jsonb,
  confirmed_nutrition jsonb not null default '{}'::jsonb,
  source_food_id text,
  nutrition_source text check (nutrition_source is null or nutrition_source in ('recent', 'local', 'open_food_facts', 'usda')),
  created_at timestamptz not null default now()
);

create index if not exists food_scan_corrections_user_food_created_idx
  on public.food_scan_corrections (user_id, normalized_food_key, created_at desc);

alter table public.food_scan_corrections enable row level security;
drop policy if exists food_scan_corrections_select_own on public.food_scan_corrections;
drop policy if exists food_scan_corrections_insert_own on public.food_scan_corrections;
drop policy if exists food_scan_corrections_delete_own on public.food_scan_corrections;
create policy food_scan_corrections_select_own on public.food_scan_corrections
  for select to authenticated using ((select auth.uid()) = user_id);
create policy food_scan_corrections_insert_own on public.food_scan_corrections
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy food_scan_corrections_delete_own on public.food_scan_corrections
  for delete to authenticated using ((select auth.uid()) = user_id);

revoke all on public.food_scan_corrections from anon;
grant select, insert, delete on public.food_scan_corrections to authenticated, service_role;
grant select, insert, update on public.recovery_daily_states to authenticated, service_role;
