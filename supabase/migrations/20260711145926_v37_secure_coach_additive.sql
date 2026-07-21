-- Kryvio V37: additive secure-coach primitives.
-- This migration is compatible with V36 clients. Write revocations ship separately.

alter table public.profiles
  add column if not exists food_allergies text[] not null default '{}'::text[];

create or replace function public.v37_guard_profile_privilege_columns()
returns trigger
language plpgsql
set search_path = pg_catalog, public
as $$
begin
  if coalesce(auth.jwt()->>'role', '') = 'authenticated' then
    if tg_op = 'INSERT' then
      new.developer_access := 'locked';
    elsif new.developer_access is distinct from old.developer_access then
      raise exception 'privileged_profile_field';
    end if;
  end if;
  return new;
end;
$$;

revoke all on function public.v37_guard_profile_privilege_columns() from public, anon, authenticated;
drop trigger if exists profiles_v37_privilege_guard on public.profiles;
create trigger profiles_v37_privilege_guard
  before insert or update on public.profiles
  for each row execute function public.v37_guard_profile_privilege_columns();

create table if not exists public.ai_usage_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null check (kind in ('coach', 'food_scan', 'recipe', 'meal_review')),
  request_id uuid not null,
  allowed boolean not null,
  day_key date not null default (timezone('utc', now()))::date,
  month_key text not null default to_char(timezone('utc', now()), 'YYYY-MM'),
  created_at timestamptz not null default now(),
  unique (user_id, kind, request_id)
);

alter table public.ai_usage_events enable row level security;

revoke all on table public.ai_usage_events from public, anon, authenticated;
grant all on table public.ai_usage_events to service_role;

create index if not exists ai_usage_events_user_kind_day_idx
  on public.ai_usage_events (user_id, kind, day_key, allowed);
create index if not exists ai_usage_events_user_kind_month_idx
  on public.ai_usage_events (user_id, kind, month_key, allowed);

create table if not exists public.coach_meal_reviews (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  date_key date not null,
  meal_type text not null,
  score numeric(3,1),
  score_low numeric(3,1),
  score_high numeric(3,1),
  confidence numeric not null check (confidence >= 0 and confidence <= 1),
  reference_coverage numeric not null check (reference_coverage >= 0 and reference_coverage <= 1),
  breakdown jsonb not null default '{}'::jsonb,
  totals jsonb not null default '{}'::jsonb,
  gaps jsonb not null default '{}'::jsonb,
  reasons text[] not null default '{}'::text[],
  suggestions jsonb not null default '[]'::jsonb,
  meal_ids text[] not null default '{}'::text[],
  source text not null default 'coach_meal_review',
  created_at timestamptz not null default now(),
  confirmed_at timestamptz not null default now()
);

alter table public.coach_meal_reviews enable row level security;

revoke all on table public.coach_meal_reviews from public, anon, authenticated;
grant select on table public.coach_meal_reviews to authenticated;
grant all on table public.coach_meal_reviews to service_role;

drop policy if exists coach_meal_reviews_select_own on public.coach_meal_reviews;
create policy coach_meal_reviews_select_own
  on public.coach_meal_reviews
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

create index if not exists coach_meal_reviews_user_date_idx
  on public.coach_meal_reviews (user_id, date_key desc, created_at desc);

create or replace function public.v37_consume_ai_quota(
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

  perform pg_advisory_xact_lock(hashtextextended(p_user_id::text || ':' || p_kind, 0));

  select * into v_existing
  from public.ai_usage_events e
  where e.user_id = p_user_id and e.kind = p_kind and e.request_id = p_request_id;

  if found then
    select count(*)::integer into v_daily
      from public.ai_usage_events e
      where e.user_id = p_user_id and e.kind = p_kind and e.day_key = v_day and e.allowed;
    select count(*)::integer into v_monthly
      from public.ai_usage_events e
      where e.user_id = p_user_id and e.kind = p_kind and e.month_key = v_month and e.allowed;
    return query select v_existing.allowed, true, v_daily, v_monthly;
    return;
  end if;

  select count(*)::integer into v_daily
    from public.ai_usage_events e
    where e.user_id = p_user_id and e.kind = p_kind and e.day_key = v_day and e.allowed;
  select count(*)::integer into v_monthly
    from public.ai_usage_events e
    where e.user_id = p_user_id and e.kind = p_kind and e.month_key = v_month and e.allowed;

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
      case when p_kind = 'coach' then 1 else 0 end,
      case when p_kind in ('food_scan', 'recipe', 'meal_review') then 1 else 0 end,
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

revoke all on function public.v37_consume_ai_quota(uuid, text, uuid, integer, integer) from public, anon, authenticated;
grant execute on function public.v37_consume_ai_quota(uuid, text, uuid, integer, integer) to service_role;

create or replace function public.v37_confirm_meal_review(
  p_user_id uuid,
  p_review jsonb,
  p_meals jsonb
)
returns uuid
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_review_id uuid := coalesce((p_review->>'id')::uuid, gen_random_uuid());
  v_meal jsonb;
  v_meal_ids text[] := '{}'::text[];
begin
  if p_user_id is null or jsonb_typeof(p_meals) <> 'array' or jsonb_array_length(p_meals) = 0 then
    raise exception 'invalid_meal_review_input';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(v_review_id::text, 0));

  if exists (
    select 1 from public.coach_meal_reviews r
    where r.id = v_review_id and r.user_id = p_user_id
  ) then
    return v_review_id;
  end if;

  if exists (select 1 from public.coach_meal_reviews r where r.id = v_review_id) then
    raise exception 'meal_review_id_conflict';
  end if;

  for v_meal in select * from jsonb_array_elements(p_meals)
  loop
    v_meal_ids := array_append(v_meal_ids, v_meal->>'id');
    insert into public.meals (
      id, user_id, meal, name, brand, barcode, grams, source,
      calories, protein, carbs, fat, fiber, sugar, salt, micros, favorite, created_at
    ) values (
      v_meal->>'id', p_user_id, v_meal->>'meal', v_meal->>'name', nullif(v_meal->>'brand', ''),
      nullif(v_meal->>'barcode', ''), (v_meal->>'grams')::numeric, 'ai_scan',
      (v_meal->>'calories')::numeric, (v_meal->>'protein')::numeric,
      (v_meal->>'carbs')::numeric, (v_meal->>'fat')::numeric,
      coalesce((v_meal->>'fiber')::numeric, 0), coalesce((v_meal->>'sugar')::numeric, 0),
      coalesce((v_meal->>'salt')::numeric, 0), '{}'::jsonb, false, now()
    );

    if coalesce(v_meal->>'normalizedFoodKey', '') <> '' then
      insert into public.food_scan_corrections (
        id, user_id, normalized_food_key, locale, estimated_grams, confirmed_grams,
        estimated_nutrition, confirmed_nutrition, source_food_id, nutrition_source, created_at
      ) values (
        gen_random_uuid(), p_user_id, v_meal->>'normalizedFoodKey', coalesce(p_review->>'locale', 'de'),
        coalesce((v_meal->>'estimatedGrams')::numeric, (v_meal->>'grams')::numeric),
        (v_meal->>'grams')::numeric, coalesce(v_meal->'estimatedNutrition', '{}'::jsonb),
        coalesce(v_meal->'confirmedNutrition', '{}'::jsonb), nullif(v_meal->>'sourceFoodId', ''),
        nullif(v_meal->>'nutritionSource', ''), now()
      );
    end if;
  end loop;

  insert into public.coach_meal_reviews (
    id, user_id, date_key, meal_type, score, score_low, score_high,
    confidence, reference_coverage, breakdown, totals, gaps, reasons,
    suggestions, meal_ids, source, confirmed_at
  ) values (
    v_review_id, p_user_id, (p_review->>'dateKey')::date, p_review->>'mealType',
    nullif(p_review->>'score', '')::numeric, nullif(p_review->>'scoreLow', '')::numeric,
    nullif(p_review->>'scoreHigh', '')::numeric, (p_review->>'confidence')::numeric,
    (p_review->>'referenceCoverage')::numeric, coalesce(p_review->'breakdown', '{}'::jsonb),
    coalesce(p_review->'totals', '{}'::jsonb), coalesce(p_review->'gaps', '{}'::jsonb),
    coalesce(array(select jsonb_array_elements_text(p_review->'reasons')), '{}'::text[]),
    coalesce(p_review->'suggestions', '[]'::jsonb), v_meal_ids, 'coach_meal_review', now()
  );

  return v_review_id;
end;
$$;

revoke all on function public.v37_confirm_meal_review(uuid, jsonb, jsonb) from public, anon, authenticated;
grant execute on function public.v37_confirm_meal_review(uuid, jsonb, jsonb) to service_role;

create table if not exists public.api_rate_limit_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  bucket text not null,
  request_id uuid not null,
  allowed boolean not null,
  created_at timestamptz not null default now(),
  unique (user_id, bucket, request_id)
);

alter table public.api_rate_limit_events enable row level security;
revoke all on table public.api_rate_limit_events from public, anon, authenticated;
grant all on table public.api_rate_limit_events to service_role;

create index if not exists api_rate_limit_events_window_idx
  on public.api_rate_limit_events (user_id, bucket, created_at desc);

create or replace function public.v37_consume_route_quota(
  p_user_id uuid,
  p_bucket text,
  p_request_id uuid,
  p_limit integer,
  p_window_seconds integer
)
returns table (
  allowed boolean,
  duplicate boolean,
  used integer,
  retry_after_seconds integer
)
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_existing public.api_rate_limit_events%rowtype;
  v_used integer;
  v_allowed boolean;
  v_oldest timestamptz;
begin
  if p_user_id is null
     or p_bucket !~ '^[a-z0-9_:-]{1,64}$'
     or p_limit < 1
     or p_window_seconds < 1
     or p_window_seconds > 86400 then
    raise exception 'invalid_route_quota_input';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(p_user_id::text || ':' || p_bucket, 0));

  select * into v_existing
  from public.api_rate_limit_events e
  where e.user_id = p_user_id and e.bucket = p_bucket and e.request_id = p_request_id;

  select count(*)::integer, min(created_at)
    into v_used, v_oldest
  from public.api_rate_limit_events e
  where e.user_id = p_user_id
    and e.bucket = p_bucket
    and e.allowed
    and e.created_at > now() - make_interval(secs => p_window_seconds);

  if found and v_existing.id is not null then
    return query select v_existing.allowed, true, v_used,
      greatest(0, coalesce(ceil(extract(epoch from (v_oldest + make_interval(secs => p_window_seconds) - now())))::integer, 0));
    return;
  end if;

  v_allowed := v_used < p_limit;
  insert into public.api_rate_limit_events (user_id, bucket, request_id, allowed)
  values (p_user_id, p_bucket, p_request_id, v_allowed);

  if v_allowed then v_used := v_used + 1; end if;
  return query select v_allowed, false, v_used,
    case when v_allowed then 0 else greatest(1, coalesce(ceil(extract(epoch from (v_oldest + make_interval(secs => p_window_seconds) - now())))::integer, p_window_seconds)) end;
end;
$$;

revoke all on function public.v37_consume_route_quota(uuid, text, uuid, integer, integer) from public, anon, authenticated;
grant execute on function public.v37_consume_route_quota(uuid, text, uuid, integer, integer) to service_role;
