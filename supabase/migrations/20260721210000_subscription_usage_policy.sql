-- Kryvio Free/Pro/Ultra usage policy.
-- Usage remains service-only and is scoped by account, environment and local Day Key.

alter table public.ai_usage_events
  add column if not exists environment_key text not null default 'legacy',
  add column if not exists denial_reason text;

alter table public.ai_usage_events
  drop constraint if exists ai_usage_events_environment_key_check;
alter table public.ai_usage_events
  add constraint ai_usage_events_environment_key_check
  check (environment_key in ('legacy', 'production', 'preview', 'development', 'test', 'local'));

alter table public.ai_usage_events
  drop constraint if exists ai_usage_events_user_id_kind_request_id_key;

create unique index if not exists ai_usage_events_request_environment_unique_idx
  on public.ai_usage_events (user_id, kind, request_id, environment_key);
create index if not exists ai_usage_events_environment_day_idx
  on public.ai_usage_events (user_id, environment_key, kind, day_key, allowed);
create index if not exists ai_usage_events_environment_month_idx
  on public.ai_usage_events (user_id, environment_key, kind, month_key, allowed);

create or replace function public.v48_consume_ai_usage(
  p_user_id uuid,
  p_kind text,
  p_request_id uuid,
  p_policy_mode text,
  p_daily_limit integer,
  p_monthly_limit integer,
  p_day_key date,
  p_environment_key text,
  p_abuse_window_seconds integer,
  p_abuse_limit integer
)
returns table (
  allowed boolean,
  duplicate boolean,
  daily_used integer,
  monthly_used integer,
  denial_reason text
)
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_month text := to_char(p_day_key, 'YYYY-MM');
  v_existing public.ai_usage_events%rowtype;
  v_kinds text[];
  v_bucket text;
  v_daily integer;
  v_monthly integer;
  v_recent integer;
  v_allowed boolean := false;
  v_reason text := null;
begin
  if p_user_id is null
     or p_kind not in ('coach', 'food_scan', 'recipe', 'meal_review')
     or p_policy_mode not in ('daily_limit', 'monthly_limit', 'daily_and_monthly_limit', 'fair_use_unlimited')
     or p_day_key is null
     or p_day_key < (timezone('utc', now()))::date - 1
     or p_day_key > (timezone('utc', now()))::date + 1
     or p_environment_key not in ('production', 'preview', 'development', 'test', 'local')
     or coalesce(p_abuse_window_seconds, 0) < 60
     or coalesce(p_abuse_limit, 0) < 1 then
    raise exception 'invalid_ai_usage_input';
  end if;

  if p_policy_mode in ('daily_limit', 'daily_and_monthly_limit') and coalesce(p_daily_limit, 0) < 1 then
    raise exception 'invalid_ai_daily_limit';
  end if;
  if p_policy_mode in ('monthly_limit', 'daily_and_monthly_limit') and coalesce(p_monthly_limit, 0) < 1 then
    raise exception 'invalid_ai_monthly_limit';
  end if;

  if p_kind = 'food_scan' then
    v_kinds := array['food_scan'];
    v_bucket := 'food_scan';
  else
    v_kinds := array['coach', 'recipe', 'meal_review'];
    v_bucket := 'coach';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(p_user_id::text || ':' || p_environment_key || ':' || v_bucket, 0));

  select * into v_existing
  from public.ai_usage_events e
  where e.user_id = p_user_id
    and e.kind = p_kind
    and e.request_id = p_request_id
    and e.environment_key = p_environment_key;

  select count(*)::integer into v_daily
  from public.ai_usage_events e
  where e.user_id = p_user_id
    and e.environment_key = p_environment_key
    and e.kind = any(v_kinds)
    and e.day_key = p_day_key
    and e.allowed;

  select count(*)::integer into v_monthly
  from public.ai_usage_events e
  where e.user_id = p_user_id
    and e.environment_key = p_environment_key
    and e.kind = any(v_kinds)
    and e.month_key = v_month
    and e.allowed;

  if v_existing.id is not null then
    return query select v_existing.allowed, true, v_daily, v_monthly, v_existing.denial_reason;
    return;
  end if;

  if p_policy_mode = 'daily_limit' then
    v_allowed := v_daily < p_daily_limit;
    if not v_allowed then v_reason := 'daily_limit_reached'; end if;
  elsif p_policy_mode = 'monthly_limit' then
    v_allowed := v_monthly < p_monthly_limit;
    if not v_allowed then v_reason := 'monthly_limit_reached'; end if;
  elsif p_policy_mode = 'daily_and_monthly_limit' then
    v_allowed := v_daily < p_daily_limit and v_monthly < p_monthly_limit;
    if not v_allowed then v_reason := case when v_daily >= p_daily_limit then 'daily_limit_reached' else 'monthly_limit_reached' end; end if;
  else
    select count(*)::integer into v_recent
    from public.ai_usage_events e
    where e.user_id = p_user_id
      and e.environment_key = p_environment_key
      and e.kind = any(v_kinds)
      and e.allowed
      and e.created_at >= now() - make_interval(secs => p_abuse_window_seconds);
    v_allowed := v_recent < p_abuse_limit;
    if not v_allowed then v_reason := 'fair_use_throttled'; end if;
  end if;

  insert into public.ai_usage_events (
    user_id, kind, request_id, allowed, day_key, month_key, environment_key, denial_reason
  ) values (
    p_user_id, p_kind, p_request_id, v_allowed, p_day_key, v_month, p_environment_key, v_reason
  );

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

  return query select v_allowed, false, v_daily, v_monthly, v_reason;
end;
$$;

revoke all on function public.v48_consume_ai_usage(uuid, text, uuid, text, integer, integer, date, text, integer, integer) from public, anon, authenticated;
grant execute on function public.v48_consume_ai_usage(uuid, text, uuid, text, integer, integer, date, text, integer, integer) to service_role;

comment on function public.v48_consume_ai_usage(uuid, text, uuid, text, integer, integer, date, text, integer, integer) is
  'Service-only account, environment and local-day usage gate. Fair-use throttling is separate from normal product quotas.';
