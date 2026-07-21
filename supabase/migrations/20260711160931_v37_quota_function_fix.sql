-- Qualify columns that share names with PL/pgSQL output parameters.

create or replace function public.v37_consume_ai_quota(
  p_user_id uuid,
  p_kind text,
  p_request_id uuid,
  p_daily_limit integer,
  p_monthly_limit integer
)
returns table (allowed boolean, duplicate boolean, daily_used integer, monthly_used integer)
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

create or replace function public.v37_consume_route_quota(
  p_user_id uuid,
  p_bucket text,
  p_request_id uuid,
  p_limit integer,
  p_window_seconds integer
)
returns table (allowed boolean, duplicate boolean, used integer, retry_after_seconds integer)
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

  select count(*)::integer, min(e.created_at)
    into v_used, v_oldest
  from public.api_rate_limit_events e
  where e.user_id = p_user_id
    and e.bucket = p_bucket
    and e.allowed
    and e.created_at > now() - make_interval(secs => p_window_seconds);

  if v_existing.id is not null then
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
