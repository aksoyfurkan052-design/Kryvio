-- Kryvio Web-only Production forward migration.
-- Generated from the verified Preview schema delta and hardened for Production review.
-- This file is additive. It does not copy Preview data and must not be applied
-- without the exact owner approval recorded in docs/kryvio-launch.
begin;

set local lock_timeout = '5s';
set local statement_timeout = '120s';


-- BEGIN VERIFIED PREVIEW DELTA: 20260721120000_legal_privacy_protection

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
set search_path = ''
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

-- END VERIFIED PREVIEW DELTA: 20260721120000_legal_privacy_protection


-- BEGIN VERIFIED PREVIEW DELTA: 20260721210000_subscription_usage_policy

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
set search_path = ''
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

-- END VERIFIED PREVIEW DELTA: 20260721210000_subscription_usage_policy


-- BEGIN VERIFIED PREVIEW DELTA: 20260727102000_workout_session_durability

-- The API preflight is user-friendly, while this partial index is the
-- authoritative race guard for concurrent start requests.
create unique index if not exists workouts_one_live_session_per_user_idx
  on public.workouts (user_id)
  where status in ('active', 'paused');

-- END VERIFIED PREVIEW DELTA: 20260727102000_workout_session_durability


-- BEGIN VERIFIED PREVIEW DELTA: 20260729120000_productive_reversible_coach_action

alter table public.coach_action_proposals
  drop constraint if exists coach_action_proposals_action_type_check,
  add constraint coach_action_proposals_action_type_check
    check (action_type in ('open_nutrition', 'start_workout', 'adjust_targets', 'adjust_calorie_target', 'recovery_checkin')),
  drop constraint if exists coach_action_proposals_status_check,
  add constraint coach_action_proposals_status_check
    check (status in ('pending', 'accepted', 'dismissed', 'proposed', 'confirmed', 'applied', 'undone', 'rejected', 'stale', 'failed'));

alter table public.coach_action_proposals
  add column if not exists recommendation_id uuid references public.recommendations(id) on delete set null,
  add column if not exists recommendation_version text,
  add column if not exists recommendation_date_key date,
  add column if not exists recommendation_generated_at timestamptz,
  add column if not exists rule_version text,
  add column if not exists model_version text,
  add column if not exists action_policy_version text,
  add column if not exists source_version text,
  add column if not exists source_calculated_at timestamptz,
  add column if not exists source_previous_value integer,
  add column if not exists source_current_value integer,
  add column if not exists environment_key text,
  add column if not exists before_snapshot jsonb,
  add column if not exists proposed_after_snapshot jsonb,
  add column if not exists expires_at timestamptz,
  add column if not exists confirmation_required boolean not null default true,
  add column if not exists idempotency_key uuid,
  add column if not exists request_id uuid,
  add column if not exists applied_request_id uuid,
  add column if not exists undone_request_id uuid,
  add column if not exists applied_at timestamptz,
  add column if not exists undone_at timestamptz,
  add column if not exists result_version integer not null default 0;

alter table public.coach_action_proposals
  drop constraint if exists coach_action_proposals_environment_key_check,
  add constraint coach_action_proposals_environment_key_check
    check (environment_key is null or environment_key in ('production', 'preview', 'development', 'test', 'local')),
  drop constraint if exists coach_action_proposals_confirmation_required_check,
  add constraint coach_action_proposals_confirmation_required_check
    check (confirmation_required),
  drop constraint if exists coach_action_proposals_result_version_check,
  add constraint coach_action_proposals_result_version_check
    check (result_version >= 0),
  drop constraint if exists coach_action_proposals_productive_contract_check,
  add constraint coach_action_proposals_productive_contract_check
    check (
      action_type <> 'adjust_calorie_target'
      or (
        recommendation_id is not null
        and recommendation_version is not null
        and recommendation_date_key is not null
        and recommendation_generated_at is not null
        and rule_version is not null
        and action_policy_version = 'coach-calorie-target-v1'
        and source_version is not null
        and source_calculated_at is not null
        and source_previous_value between 1200 and 5000
        and source_current_value between 1200 and 5000
        and environment_key is not null
        and before_snapshot is not null
        and proposed_after_snapshot is not null
        and expires_at is not null
        and idempotency_key is not null
        and request_id is not null
        and confirmation_required
      )
    );

create unique index if not exists coach_action_proposals_environment_idempotency_idx
  on public.coach_action_proposals (user_id, environment_key, idempotency_key)
  where idempotency_key is not null;

create index if not exists coach_action_proposals_recommendation_idx
  on public.coach_action_proposals (user_id, recommendation_id, created_at desc)
  where recommendation_id is not null;

revoke all on table public.coach_action_proposals from public, anon, authenticated;

grant select on table public.coach_action_proposals to authenticated;

grant select, insert, update, delete on table public.coach_action_proposals to service_role;

drop policy if exists coach_proposals_insert_own on public.coach_action_proposals;

drop policy if exists coach_proposals_update_own on public.coach_action_proposals;

drop policy if exists coach_proposals_delete_own on public.coach_action_proposals;

create or replace function public.v50_resolve_productive_coach_action(
  p_user_id uuid,
  p_proposal_id text,
  p_resolution text,
  p_environment_key text,
  p_request_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_proposal public.coach_action_proposals%rowtype;
  v_recommendation public.recommendations%rowtype;
  v_expenditure public.energy_expenditure_states%rowtype;
  v_before integer;
  v_after integer;
  v_current integer;
  v_now timestamptz := statement_timestamp();
  v_applied_at timestamptz;
begin
  if p_resolution not in ('accepted', 'dismissed') then
    raise exception 'invalid_resolution';
  end if;
  if p_environment_key not in ('production', 'preview', 'development', 'test', 'local') then
    raise exception 'invalid_environment';
  end if;
  if p_request_id is null then
    raise exception 'idempotency_key_required';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(
    'v50-coach:' || p_user_id::text || ':' || p_environment_key || ':' || p_proposal_id,
    0
  ));

  select * into v_proposal
  from public.coach_action_proposals
  where id = p_proposal_id
    and user_id = p_user_id
    and environment_key = p_environment_key
    and action_type = 'adjust_calorie_target'
  for update;

  if not found then
    raise exception 'proposal_not_found';
  end if;

  if p_resolution = 'accepted' and v_proposal.status = 'applied' then
    return jsonb_build_object(
      'actionId', v_proposal.id,
      'proposalId', v_proposal.id,
      'status', 'applied',
      'actionType', v_proposal.action_type,
      'route', v_proposal.route,
      'beforeSnapshot', v_proposal.before_snapshot,
      'afterSnapshot', v_proposal.proposed_after_snapshot,
      'appliedAt', v_proposal.applied_at,
      'undoneAt', v_proposal.undone_at,
      'resultVersion', v_proposal.result_version,
      'replayed', true
    );
  end if;

  if p_resolution = 'dismissed' and v_proposal.status = 'rejected' then
    return jsonb_build_object(
      'actionId', v_proposal.id,
      'proposalId', v_proposal.id,
      'status', 'rejected',
      'actionType', v_proposal.action_type,
      'route', v_proposal.route,
      'beforeSnapshot', v_proposal.before_snapshot,
      'afterSnapshot', v_proposal.proposed_after_snapshot,
      'appliedAt', v_proposal.applied_at,
      'undoneAt', v_proposal.undone_at,
      'resultVersion', v_proposal.result_version,
      'replayed', true
    );
  end if;

  if v_proposal.status <> 'proposed' then
    return jsonb_build_object('error', 'proposal_already_resolved', 'status', v_proposal.status);
  end if;

  if p_resolution = 'dismissed' then
    update public.coach_action_proposals
    set status = 'rejected',
        resolved_at = v_now,
        result_version = result_version + 1
    where id = v_proposal.id and user_id = p_user_id;

    return jsonb_build_object(
      'actionId', v_proposal.id,
      'proposalId', v_proposal.id,
      'status', 'rejected',
      'actionType', v_proposal.action_type,
      'route', v_proposal.route,
      'beforeSnapshot', v_proposal.before_snapshot,
      'afterSnapshot', v_proposal.proposed_after_snapshot,
      'appliedAt', null,
      'undoneAt', null,
      'resultVersion', v_proposal.result_version + 1,
      'replayed', false
    );
  end if;

  update public.coach_action_proposals
  set status = 'confirmed'
  where id = v_proposal.id and user_id = p_user_id;

  if v_proposal.expires_at <= v_now then
    update public.coach_action_proposals
    set status = 'stale',
        resolved_at = v_now,
        result_version = result_version + 1
    where id = v_proposal.id and user_id = p_user_id;
    return jsonb_build_object('error', 'action_expired', 'status', 'stale');
  end if;

  select * into v_recommendation
  from public.recommendations
  where id = v_proposal.recommendation_id
    and user_id = p_user_id
    and state = 'active'
  for share;

  if not found
     or v_recommendation.date_key <> v_proposal.recommendation_date_key
     or v_recommendation.rule_version <> v_proposal.rule_version
     or v_recommendation.model_version is distinct from v_proposal.model_version
     or v_recommendation.generated_at <> v_proposal.recommendation_generated_at
     or v_recommendation.expires_at <= v_now then
    update public.coach_action_proposals
    set status = 'stale',
        resolved_at = v_now,
        result_version = result_version + 1
    where id = v_proposal.id and user_id = p_user_id;
    return jsonb_build_object('error', 'stale_recommendation', 'status', 'stale');
  end if;

  if coalesce(v_proposal.before_snapshot->>'caloriesTarget', '') !~ '^[0-9]+$'
     or coalesce(v_proposal.proposed_after_snapshot->>'caloriesTarget', '') !~ '^[0-9]+$' then
    update public.coach_action_proposals
    set status = 'failed',
        resolved_at = v_now,
        result_version = result_version + 1
    where id = v_proposal.id and user_id = p_user_id;
    return jsonb_build_object('error', 'invalid_action_state', 'status', 'failed');
  end if;

  v_before := (v_proposal.before_snapshot->>'caloriesTarget')::integer;
  v_after := (v_proposal.proposed_after_snapshot->>'caloriesTarget')::integer;

  select * into v_expenditure
  from public.energy_expenditure_states
  where user_id = p_user_id
    and date_key = v_proposal.recommendation_date_key
  for share;

  if not found
     or v_expenditure.status <> 'adapting'
     or v_expenditure.confidence not in ('medium', 'high')
     or v_expenditure.algorithm_version is distinct from v_proposal.source_version
     or v_expenditure.calculated_at is distinct from v_proposal.source_calculated_at
     or v_expenditure.previous_tdee is distinct from v_proposal.source_previous_value
     or v_expenditure.estimated_tdee is distinct from v_proposal.source_current_value
     or v_expenditure.calculated_at < v_now - interval '36 hours'
     or (v_expenditure.estimated_tdee - v_expenditure.previous_tdee) <> (v_after - v_before) then
    update public.coach_action_proposals
    set status = 'stale',
        resolved_at = v_now,
        result_version = result_version + 1
    where id = v_proposal.id and user_id = p_user_id;
    return jsonb_build_object('error', 'stale_product_truth', 'status', 'stale');
  end if;

  select calories_target into v_current
  from public.profiles
  where id = p_user_id
  for update;

  if not found or v_current <> v_before then
    update public.coach_action_proposals
    set status = 'failed',
        resolved_at = v_now,
        result_version = result_version + 1
    where id = v_proposal.id and user_id = p_user_id;
    return jsonb_build_object('error', 'action_conflict', 'status', 'failed');
  end if;

  if v_before not between 1200 and 5000
     or v_after not between 1200 and 5000
     or v_after = v_before
     or abs(v_after - v_before) > 75 then
    update public.coach_action_proposals
    set status = 'failed',
        resolved_at = v_now,
        result_version = result_version + 1
    where id = v_proposal.id and user_id = p_user_id;
    return jsonb_build_object('error', 'unsafe_action', 'status', 'failed');
  end if;

  insert into public.plan_adjustments (
    user_id,
    recommendation_id,
    area,
    previous_value,
    proposed_value,
    reason_keys,
    source,
    status,
    requires_confirmation,
    reversible,
    idempotency_key,
    created_at,
    resolved_at
  ) values (
    p_user_id,
    v_proposal.recommendation_id,
    'calories',
    v_proposal.before_snapshot,
    v_proposal.proposed_after_snapshot,
    array['energy_expenditure_target_delta'],
    'coach',
    'accepted',
    true,
    true,
    v_proposal.idempotency_key,
    v_proposal.created_at,
    v_now
  )
  on conflict (user_id, idempotency_key) do nothing;

  update public.profiles
  set calories_target = v_after,
      updated_at = v_now
  where id = p_user_id;

  update public.coach_action_proposals
  set status = 'applied',
      applied_request_id = p_request_id,
      applied_at = v_now,
      resolved_at = v_now,
      result_version = result_version + 1
  where id = v_proposal.id and user_id = p_user_id
  returning applied_at into v_applied_at;

  return jsonb_build_object(
    'actionId', v_proposal.id,
    'proposalId', v_proposal.id,
    'status', 'applied',
    'actionType', v_proposal.action_type,
    'route', v_proposal.route,
    'beforeSnapshot', v_proposal.before_snapshot,
    'afterSnapshot', v_proposal.proposed_after_snapshot,
    'appliedAt', v_applied_at,
    'undoneAt', null,
    'resultVersion', v_proposal.result_version + 1,
    'replayed', false
  );
end;
$$;

create or replace function public.v50_undo_productive_coach_action(
  p_user_id uuid,
  p_proposal_id text,
  p_environment_key text,
  p_request_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_proposal public.coach_action_proposals%rowtype;
  v_before integer;
  v_after integer;
  v_current integer;
  v_now timestamptz := statement_timestamp();
  v_undone_at timestamptz;
begin
  if p_environment_key not in ('production', 'preview', 'development', 'test', 'local') then
    raise exception 'invalid_environment';
  end if;
  if p_request_id is null then
    raise exception 'idempotency_key_required';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(
    'v50-coach:' || p_user_id::text || ':' || p_environment_key || ':' || p_proposal_id,
    0
  ));

  select * into v_proposal
  from public.coach_action_proposals
  where id = p_proposal_id
    and user_id = p_user_id
    and environment_key = p_environment_key
    and action_type = 'adjust_calorie_target'
  for update;

  if not found then
    raise exception 'proposal_not_found';
  end if;

  if v_proposal.status = 'undone' then
    return jsonb_build_object(
      'actionId', v_proposal.id,
      'proposalId', v_proposal.id,
      'status', 'undone',
      'actionType', v_proposal.action_type,
      'route', v_proposal.route,
      'beforeSnapshot', v_proposal.before_snapshot,
      'afterSnapshot', v_proposal.proposed_after_snapshot,
      'appliedAt', v_proposal.applied_at,
      'undoneAt', v_proposal.undone_at,
      'resultVersion', v_proposal.result_version,
      'replayed', true
    );
  end if;

  if v_proposal.status <> 'applied' then
    return jsonb_build_object('error', 'action_not_applied', 'status', v_proposal.status);
  end if;

  v_before := (v_proposal.before_snapshot->>'caloriesTarget')::integer;
  v_after := (v_proposal.proposed_after_snapshot->>'caloriesTarget')::integer;

  select calories_target into v_current
  from public.profiles
  where id = p_user_id
  for update;

  if not found or v_current <> v_after then
    return jsonb_build_object('error', 'undo_conflict', 'status', 'applied');
  end if;

  update public.profiles
  set calories_target = v_before,
      updated_at = v_now
  where id = p_user_id;

  update public.plan_adjustments
  set status = 'reverted',
      resolved_at = v_now
  where user_id = p_user_id
    and idempotency_key = v_proposal.idempotency_key
    and source = 'coach'
    and status = 'accepted';

  if not found then
    raise exception 'adjustment_not_found';
  end if;

  update public.coach_action_proposals
  set status = 'undone',
      undone_request_id = p_request_id,
      undone_at = v_now,
      result_version = result_version + 1
  where id = v_proposal.id and user_id = p_user_id
  returning undone_at into v_undone_at;

  return jsonb_build_object(
    'actionId', v_proposal.id,
    'proposalId', v_proposal.id,
    'status', 'undone',
    'actionType', v_proposal.action_type,
    'route', v_proposal.route,
    'beforeSnapshot', v_proposal.before_snapshot,
    'afterSnapshot', v_proposal.proposed_after_snapshot,
    'appliedAt', v_proposal.applied_at,
    'undoneAt', v_undone_at,
    'resultVersion', v_proposal.result_version + 1,
    'replayed', false
  );
end;
$$;

revoke all on function public.v50_resolve_productive_coach_action(uuid, text, text, text, uuid)
  from public, anon, authenticated;

grant execute on function public.v50_resolve_productive_coach_action(uuid, text, text, text, uuid)
  to service_role;

revoke all on function public.v50_undo_productive_coach_action(uuid, text, text, uuid)
  from public, anon, authenticated;

grant execute on function public.v50_undo_productive_coach_action(uuid, text, text, uuid)
  to service_role;

-- END VERIFIED PREVIEW DELTA: 20260729120000_productive_reversible_coach_action


-- BEGIN VERIFIED PREVIEW DELTA: 20260730120000_community_foundation

create table if not exists public.community_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  environment_key text not null,
  username text not null,
  display_name text,
  display_name_searchable boolean not null default false,
  bio text,
  profile_visibility text not null default 'nobody',
  friend_request_policy text not null default 'nobody',
  activity_sharing text not null default 'off',
  challenge_visibility text not null default 'private',
  created_at timestamptz not null default statement_timestamp(),
  updated_at timestamptz not null default statement_timestamp(),
  constraint community_profiles_environment_check
    check (environment_key in ('production', 'preview', 'development', 'test', 'local')),
  constraint community_profiles_username_check
    check (username = lower(username) and username ~ '^[a-z0-9][a-z0-9._-]{1,28}[a-z0-9]$'),
  constraint community_profiles_display_name_check
    check (display_name is null or char_length(display_name) between 1 and 80),
  constraint community_profiles_bio_check
    check (bio is null or char_length(bio) <= 160),
  constraint community_profiles_visibility_check
    check (profile_visibility in ('nobody', 'friends', 'searchable')),
  constraint community_profiles_request_policy_check
    check (friend_request_policy in ('everyone', 'nobody')),
  constraint community_profiles_activity_sharing_check
    check (activity_sharing in ('off', 'friends')),
  constraint community_profiles_challenge_visibility_check
    check (challenge_visibility in ('private', 'friends')),
  unique (user_id, environment_key),
  unique (environment_key, username)
);

create table if not exists public.community_friendships (
  id uuid primary key default gen_random_uuid(),
  requester_id uuid not null references auth.users(id) on delete cascade,
  addressee_id uuid not null references auth.users(id) on delete cascade,
  pair_low_id uuid not null references auth.users(id) on delete cascade,
  pair_high_id uuid not null references auth.users(id) on delete cascade,
  environment_key text not null,
  status text not null,
  request_id uuid not null,
  created_at timestamptz not null default statement_timestamp(),
  updated_at timestamptz not null default statement_timestamp(),
  accepted_at timestamptz,
  rejected_at timestamptz,
  removed_at timestamptz,
  constraint community_friendships_environment_check
    check (environment_key in ('production', 'preview', 'development', 'test', 'local')),
  constraint community_friendships_status_check
    check (status in ('pending', 'accepted', 'rejected', 'removed')),
  constraint community_friendships_distinct_users_check
    check (requester_id <> addressee_id and pair_low_id <> pair_high_id),
  constraint community_friendships_pair_check
    check (
      pair_low_id = least(requester_id, addressee_id)
      and pair_high_id = greatest(requester_id, addressee_id)
    ),
  unique (environment_key, pair_low_id, pair_high_id),
  unique (environment_key, requester_id, request_id)
);

create table if not exists public.community_blocks (
  id uuid primary key default gen_random_uuid(),
  blocker_id uuid not null references auth.users(id) on delete cascade,
  blocked_id uuid not null references auth.users(id) on delete cascade,
  environment_key text not null,
  request_id uuid not null,
  created_at timestamptz not null default statement_timestamp(),
  constraint community_blocks_environment_check
    check (environment_key in ('production', 'preview', 'development', 'test', 'local')),
  constraint community_blocks_distinct_users_check check (blocker_id <> blocked_id),
  unique (environment_key, blocker_id, blocked_id),
  unique (environment_key, blocker_id, request_id)
);

create table if not exists public.community_relationship_operations (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid not null references auth.users(id) on delete cascade,
  target_user_id uuid not null references auth.users(id) on delete cascade,
  target_profile_id uuid not null references public.community_profiles(id) on delete cascade,
  relationship_id uuid references public.community_friendships(id) on delete cascade,
  environment_key text not null,
  operation_type text not null,
  request_id uuid not null,
  payload_snapshot jsonb not null,
  before_status text,
  after_status text not null,
  result_snapshot jsonb not null,
  created_at timestamptz not null default statement_timestamp(),
  constraint community_relationship_operations_environment_check
    check (environment_key in ('production', 'preview', 'development', 'test', 'local')),
  constraint community_relationship_operations_type_check
    check (operation_type in ('friend_request', 'accept', 'reject', 'remove', 'block')),
  constraint community_relationship_operations_payload_check
    check (jsonb_typeof(payload_snapshot) = 'object'),
  constraint community_relationship_operations_result_check
    check (jsonb_typeof(result_snapshot) = 'object'),
  constraint community_relationship_operations_actor_check check (actor_id <> target_user_id),
  constraint community_relationship_operations_before_status_check
    check (before_status is null or before_status in ('pending', 'accepted', 'rejected', 'removed', 'none')),
  constraint community_relationship_operations_after_status_check
    check (after_status in ('pending', 'accepted', 'rejected', 'removed', 'blocked')),
  unique (actor_id, environment_key, request_id)
);

create index if not exists community_profiles_search_idx
  on public.community_profiles (environment_key, username)
  where profile_visibility = 'searchable';

create index if not exists community_friendships_requester_idx
  on public.community_friendships (requester_id, environment_key, status, updated_at desc);

create index if not exists community_friendships_addressee_idx
  on public.community_friendships (addressee_id, environment_key, status, updated_at desc);

create index if not exists community_friendships_pair_low_fk_idx
  on public.community_friendships (pair_low_id);

create index if not exists community_friendships_pair_high_fk_idx
  on public.community_friendships (pair_high_id);

create index if not exists community_blocks_blocker_idx
  on public.community_blocks (blocker_id, blocked_id, environment_key);

create index if not exists community_blocks_blocked_idx
  on public.community_blocks (blocked_id, blocker_id, environment_key);

create index if not exists community_relationship_operations_target_user_idx
  on public.community_relationship_operations (target_user_id, environment_key, created_at desc);

create index if not exists community_relationship_operations_target_profile_idx
  on public.community_relationship_operations (target_profile_id);

create index if not exists community_relationship_operations_relationship_idx
  on public.community_relationship_operations (relationship_id, created_at desc);

alter table public.community_profiles enable row level security;

alter table public.community_friendships enable row level security;

alter table public.community_blocks enable row level security;

alter table public.community_relationship_operations enable row level security;

-- The application already reads through authenticated server routes and
-- service-only RPCs. No authenticated Data API policy is required.
drop policy if exists community_profiles_select_own on public.community_profiles;

drop policy if exists community_friendships_select_own on public.community_friendships;

drop policy if exists community_blocks_select_own on public.community_blocks;

revoke all on table
  public.community_profiles,
  public.community_friendships,
  public.community_blocks,
  public.community_relationship_operations
from public, anon, authenticated;

grant select, insert, update, delete on table
  public.community_profiles,
  public.community_friendships,
  public.community_blocks,
  public.community_relationship_operations
to service_role;

-- Extend the established route-quota store without weakening the legacy
-- function used by unrelated routes.
alter table public.api_rate_limit_events
  add column if not exists environment_key text not null default 'legacy';

alter table public.api_rate_limit_events
  drop constraint if exists api_rate_limit_events_environment_key_check;

alter table public.api_rate_limit_events
  add constraint api_rate_limit_events_environment_key_check
  check (environment_key in ('legacy', 'production', 'preview', 'development', 'test', 'local'));

alter table public.api_rate_limit_events
  drop constraint if exists api_rate_limit_events_user_id_bucket_request_id_key;

create unique index if not exists api_rate_limit_events_environment_request_unique_idx
  on public.api_rate_limit_events (user_id, environment_key, bucket, request_id);

create index if not exists api_rate_limit_events_environment_window_idx
  on public.api_rate_limit_events (user_id, environment_key, bucket, created_at desc);

-- Existing routes keep their original quota contract inside an explicit
-- legacy partition. New environment-aware routes use v52 below.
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
set search_path = ''
as $$
declare
  v_existing public.api_rate_limit_events%rowtype;
  v_used integer;
  v_allowed boolean;
  v_oldest timestamptz;
begin
  if p_user_id is null
     or p_request_id is null
     or p_bucket !~ '^[a-z0-9_:-]{1,64}$'
     or p_limit < 1
     or p_window_seconds < 1
     or p_window_seconds > 86400 then
    raise exception 'invalid_route_quota_input';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(
    'v37-route-quota:' || p_user_id::text || ':legacy:' || p_bucket,
    0
  ));

  select * into v_existing
  from public.api_rate_limit_events event
  where event.user_id = p_user_id
    and event.environment_key = 'legacy'
    and event.bucket = p_bucket
    and event.request_id = p_request_id;

  select count(*)::integer, min(event.created_at)
  into v_used, v_oldest
  from public.api_rate_limit_events event
  where event.user_id = p_user_id
    and event.environment_key = 'legacy'
    and event.bucket = p_bucket
    and event.allowed
    and event.created_at > now() - make_interval(secs => p_window_seconds);

  if v_existing.id is not null then
    return query
      select
        v_existing.allowed,
        true,
        v_used,
        greatest(
          0,
          coalesce(
            ceil(extract(epoch from (
              v_oldest + make_interval(secs => p_window_seconds) - now()
            )))::integer,
            0
          )
        );
    return;
  end if;

  v_allowed := v_used < p_limit;

  insert into public.api_rate_limit_events (
    user_id,
    environment_key,
    bucket,
    request_id,
    allowed
  )
  values (
    p_user_id,
    'legacy',
    p_bucket,
    p_request_id,
    v_allowed
  );

  if v_allowed then
    v_used := v_used + 1;
  end if;

  return query
    select
      v_allowed,
      false,
      v_used,
      case
        when v_allowed then 0
        else greatest(
          1,
          coalesce(
            ceil(extract(epoch from (
              v_oldest + make_interval(secs => p_window_seconds) - now()
            )))::integer,
            p_window_seconds
          )
        )
      end;
end;
$$;

create or replace function public.v52_consume_route_quota(
  p_user_id uuid,
  p_bucket text,
  p_request_id uuid,
  p_limit integer,
  p_window_seconds integer,
  p_environment_key text
)
returns table (
  allowed boolean,
  duplicate boolean,
  used integer,
  retry_after_seconds integer
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_existing public.api_rate_limit_events%rowtype;
  v_used integer;
  v_allowed boolean;
  v_oldest timestamptz;
begin
  if p_user_id is null
     or p_request_id is null
     or p_bucket !~ '^[a-z0-9_:-]{1,64}$'
     or p_limit < 1
     or p_window_seconds < 1
     or p_window_seconds > 86400
     or p_environment_key not in ('production', 'preview', 'development', 'test', 'local') then
    raise exception 'invalid_route_quota_input';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(
    'v52-route-quota:' || p_user_id::text || ':' || p_environment_key || ':' || p_bucket,
    0
  ));

  select * into v_existing
  from public.api_rate_limit_events event
  where event.user_id = p_user_id
    and event.environment_key = p_environment_key
    and event.bucket = p_bucket
    and event.request_id = p_request_id;

  select count(*)::integer, min(event.created_at)
  into v_used, v_oldest
  from public.api_rate_limit_events event
  where event.user_id = p_user_id
    and event.environment_key = p_environment_key
    and event.bucket = p_bucket
    and event.allowed
    and event.created_at > now() - make_interval(secs => p_window_seconds);

  if found and v_existing.id is not null then
    return query
      select
        v_existing.allowed,
        true,
        v_used,
        greatest(
          0,
          coalesce(
            ceil(extract(epoch from (
              v_oldest + make_interval(secs => p_window_seconds) - now()
            )))::integer,
            0
          )
        );
    return;
  end if;

  v_allowed := v_used < p_limit;

  insert into public.api_rate_limit_events (
    user_id,
    environment_key,
    bucket,
    request_id,
    allowed
  )
  values (
    p_user_id,
    p_environment_key,
    p_bucket,
    p_request_id,
    v_allowed
  );

  if v_allowed then
    v_used := v_used + 1;
  end if;

  return query
    select
      v_allowed,
      false,
      v_used,
      case
        when v_allowed then 0
        else greatest(
          1,
          coalesce(
            ceil(extract(epoch from (
              v_oldest + make_interval(secs => p_window_seconds) - now()
            )))::integer,
            p_window_seconds
          )
        )
      end;
end;
$$;

create or replace function public.v52_community_snapshot(
  p_user_id uuid,
  p_environment_key text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_profile jsonb;
  v_friends jsonb;
  v_incoming jsonb;
  v_outgoing jsonb;
  v_blocked_count integer;
begin
  if p_user_id is null then
    raise exception 'user_required';
  end if;
  if p_environment_key not in ('production', 'preview', 'development', 'test', 'local') then
    raise exception 'invalid_environment';
  end if;

  select jsonb_build_object(
    'profileId', profile.id,
    'username', profile.username,
    'displayName', profile.display_name,
    'displayNameSearchable', profile.display_name_searchable,
    'bio', profile.bio,
    'privacy', jsonb_build_object(
      'profileVisibility', profile.profile_visibility,
      'friendRequestPolicy', profile.friend_request_policy,
      'activitySharing', profile.activity_sharing,
      'challengeVisibility', profile.challenge_visibility
    ),
    'updatedAt', profile.updated_at
  )
  into v_profile
  from public.community_profiles profile
  where profile.user_id = p_user_id
    and profile.environment_key = p_environment_key;

  with visible_connections as (
    select
      friendship.id,
      friendship.requester_id,
      friendship.addressee_id,
      friendship.status,
      friendship.created_at,
      friendship.updated_at,
      other.id as profile_id,
      other.username,
      case
        when other.display_name_searchable or friendship.status = 'accepted' then other.display_name
        else null
      end as display_name
    from public.community_friendships friendship
    join public.community_profiles other
      on other.user_id = case
        when friendship.requester_id = p_user_id then friendship.addressee_id
        else friendship.requester_id
      end
     and other.environment_key = p_environment_key
    where friendship.environment_key = p_environment_key
      and p_user_id in (friendship.requester_id, friendship.addressee_id)
      and friendship.status in ('pending', 'accepted')
      and not exists (
        select 1
        from public.community_blocks block
        where block.environment_key = p_environment_key
          and (
            (block.blocker_id = p_user_id and block.blocked_id = other.user_id)
            or (block.blocker_id = other.user_id and block.blocked_id = p_user_id)
          )
      )
  )
  select
    coalesce(jsonb_agg(
      jsonb_build_object(
        'id', connection.id,
        'profile', jsonb_build_object(
          'profileId', connection.profile_id,
          'username', connection.username,
          'displayName', connection.display_name
        ),
        'state', 'accepted',
        'createdAt', connection.created_at,
        'updatedAt', connection.updated_at
      )
      order by connection.updated_at desc
    ) filter (where connection.status = 'accepted'), '[]'::jsonb),
    coalesce(jsonb_agg(
      jsonb_build_object(
        'id', connection.id,
        'profile', jsonb_build_object(
          'profileId', connection.profile_id,
          'username', connection.username,
          'displayName', connection.display_name
        ),
        'state', 'incoming_pending',
        'createdAt', connection.created_at,
        'updatedAt', connection.updated_at
      )
      order by connection.updated_at desc
    ) filter (
      where connection.status = 'pending'
        and connection.addressee_id = p_user_id
    ), '[]'::jsonb),
    coalesce(jsonb_agg(
      jsonb_build_object(
        'id', connection.id,
        'profile', jsonb_build_object(
          'profileId', connection.profile_id,
          'username', connection.username,
          'displayName', connection.display_name
        ),
        'state', 'outgoing_pending',
        'createdAt', connection.created_at,
        'updatedAt', connection.updated_at
      )
      order by connection.updated_at desc
    ) filter (
      where connection.status = 'pending'
        and connection.requester_id = p_user_id
    ), '[]'::jsonb)
  into v_friends, v_incoming, v_outgoing
  from visible_connections connection;

  select count(*)::integer
  into v_blocked_count
  from public.community_blocks block
  where block.blocker_id = p_user_id
    and block.environment_key = p_environment_key;

  return jsonb_build_object(
    'profile', v_profile,
    'friends', coalesce(v_friends, '[]'::jsonb),
    'incomingRequests', coalesce(v_incoming, '[]'::jsonb),
    'outgoingRequests', coalesce(v_outgoing, '[]'::jsonb),
    'blockedCount', coalesce(v_blocked_count, 0),
    'features', jsonb_build_object(
      'activity', false,
      'challenges', false,
      'groups', false
    ),
    'refreshedAt', statement_timestamp()
  );
end;
$$;

create or replace function public.v52_search_community_profiles(
  p_user_id uuid,
  p_environment_key text,
  p_query text,
  p_cursor text default null,
  p_limit integer default 12
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_query text := lower(trim(coalesce(p_query, '')));
  v_cursor text := lower(trim(coalesce(p_cursor, '')));
  v_limit integer := least(greatest(coalesce(p_limit, 12), 1), 20);
  v_result jsonb;
begin
  if p_user_id is null then
    raise exception 'user_required';
  end if;
  if p_environment_key not in ('production', 'preview', 'development', 'test', 'local') then
    raise exception 'invalid_environment';
  end if;
  if char_length(v_query) < 2
     or char_length(v_query) > 30
     or v_query !~ '^[a-z0-9._-]+$' then
    raise exception 'invalid_search_query';
  end if;

  with candidates as (
    select
      profile.id,
      profile.user_id,
      profile.username,
      case
        when profile.display_name_searchable then profile.display_name
        else null
      end as display_name,
      friendship.requester_id,
      friendship.addressee_id,
      friendship.status
    from public.community_profiles profile
    left join lateral (
      select
        relation.requester_id,
        relation.addressee_id,
        relation.status
      from public.community_friendships relation
      where relation.environment_key = p_environment_key
        and relation.pair_low_id = least(p_user_id, profile.user_id)
        and relation.pair_high_id = greatest(p_user_id, profile.user_id)
      limit 1
    ) friendship on true
    where profile.environment_key = p_environment_key
      and profile.user_id <> p_user_id
      and profile.profile_visibility = 'searchable'
      and (v_cursor = '' or profile.username > v_cursor)
      and (
        profile.username like v_query || '%'
        or (
          profile.display_name_searchable
          and lower(coalesce(profile.display_name, '')) like v_query || '%'
        )
      )
      and not exists (
        select 1
        from public.community_blocks block
        where block.environment_key = p_environment_key
          and (
            (block.blocker_id = p_user_id and block.blocked_id = profile.user_id)
            or (block.blocker_id = profile.user_id and block.blocked_id = p_user_id)
          )
      )
    order by profile.username, profile.id
    limit v_limit + 1
  ),
  page as (
    select *
    from candidates
    order by username, id
    limit v_limit
  )
  select jsonb_build_object(
    'items',
    coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'profileId', page.id,
          'username', page.username,
          'displayName', page.display_name,
          'relationship',
          case
            when page.status = 'accepted' then 'accepted'
            when page.status = 'pending' and page.requester_id = p_user_id then 'outgoing_pending'
            when page.status = 'pending' and page.addressee_id = p_user_id then 'incoming_pending'
            when page.status in ('removed', 'rejected') then 'removed'
            else 'none'
          end
        )
        order by page.username, page.id
      )
      from page
    ), '[]'::jsonb),
    'nextCursor',
    case
      when (select count(*) from candidates) > v_limit then (
        select page.username
        from page
        order by page.username, page.id
        offset greatest(v_limit - 1, 0)
        limit 1
      )
      else null
    end
  )
  into v_result;

  return v_result;
end;
$$;

create or replace function public.v52_upsert_community_profile(
  p_user_id uuid,
  p_environment_key text,
  p_profile jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_username text := lower(trim(coalesce(p_profile->>'username', '')));
  v_display_name text := nullif(trim(coalesce(p_profile->>'displayName', '')), '');
  v_bio text := nullif(trim(coalesce(p_profile->>'bio', '')), '');
  v_privacy jsonb := coalesce(p_profile->'privacy', '{}'::jsonb);
  v_row public.community_profiles%rowtype;
begin
  if p_user_id is null
     or not exists (
       select 1
       from auth.users account
       where account.id = p_user_id
     ) then
    raise exception 'account_unavailable';
  end if;
  if p_environment_key not in ('production', 'preview', 'development', 'test', 'local') then
    raise exception 'invalid_environment';
  end if;
  if v_username !~ '^[a-z0-9][a-z0-9._-]{1,28}[a-z0-9]$' then
    raise exception 'invalid_username';
  end if;
  if v_display_name is not null and char_length(v_display_name) > 80 then
    raise exception 'invalid_display_name';
  end if;
  if v_bio is not null and char_length(v_bio) > 160 then
    raise exception 'invalid_bio';
  end if;
  if coalesce(v_privacy->>'profileVisibility', 'nobody') not in ('nobody', 'friends', 'searchable')
     or coalesce(v_privacy->>'friendRequestPolicy', 'nobody') not in ('everyone', 'nobody')
     or coalesce(v_privacy->>'activitySharing', 'off') not in ('off', 'friends')
     or coalesce(v_privacy->>'challengeVisibility', 'private') not in ('private', 'friends') then
    raise exception 'invalid_privacy';
  end if;

  insert into public.community_profiles (
    user_id,
    environment_key,
    username,
    display_name,
    display_name_searchable,
    bio,
    profile_visibility,
    friend_request_policy,
    activity_sharing,
    challenge_visibility
  )
  values (
    p_user_id,
    p_environment_key,
    v_username,
    v_display_name,
    coalesce((p_profile->>'displayNameSearchable')::boolean, false),
    v_bio,
    coalesce(v_privacy->>'profileVisibility', 'nobody'),
    coalesce(v_privacy->>'friendRequestPolicy', 'nobody'),
    coalesce(v_privacy->>'activitySharing', 'off'),
    coalesce(v_privacy->>'challengeVisibility', 'private')
  )
  on conflict (user_id, environment_key) do update
    set username = excluded.username,
        display_name = excluded.display_name,
        display_name_searchable = excluded.display_name_searchable,
        bio = excluded.bio,
        profile_visibility = excluded.profile_visibility,
        friend_request_policy = excluded.friend_request_policy,
        activity_sharing = excluded.activity_sharing,
        challenge_visibility = excluded.challenge_visibility,
        updated_at = statement_timestamp()
  returning * into v_row;

  return jsonb_build_object(
    'profileId', v_row.id,
    'username', v_row.username,
    'displayName', v_row.display_name,
    'displayNameSearchable', v_row.display_name_searchable,
    'bio', v_row.bio,
    'privacy', jsonb_build_object(
      'profileVisibility', v_row.profile_visibility,
      'friendRequestPolicy', v_row.friend_request_policy,
      'activitySharing', v_row.activity_sharing,
      'challengeVisibility', v_row.challenge_visibility
    ),
    'updatedAt', v_row.updated_at
  );
exception
  when unique_violation then
    raise exception 'username_unavailable';
end;
$$;

create or replace function public.v52_request_friendship(
  p_user_id uuid,
  p_target_profile_id uuid,
  p_environment_key text,
  p_request_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_target public.community_profiles%rowtype;
  v_relation public.community_friendships%rowtype;
  v_operation public.community_relationship_operations%rowtype;
  v_low uuid;
  v_high uuid;
  v_now timestamptz := statement_timestamp();
  v_before_status text;
  v_state text;
  v_payload jsonb := jsonb_build_object('targetProfileId', p_target_profile_id);
  v_result jsonb;
begin
  if p_user_id is null or p_target_profile_id is null or p_request_id is null then
    raise exception 'invalid_request';
  end if;
  if p_environment_key not in ('production', 'preview', 'development', 'test', 'local') then
    raise exception 'invalid_environment';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(
    'v52-community-operation:' || p_environment_key || ':' || p_user_id::text || ':' || p_request_id::text,
    0
  ));

  select * into v_operation
  from public.community_relationship_operations operation
  where operation.actor_id = p_user_id
    and operation.environment_key = p_environment_key
    and operation.request_id = p_request_id
  for update;

  if found then
    if v_operation.operation_type <> 'friend_request'
       or v_operation.payload_snapshot <> v_payload then
      raise exception 'idempotency_key_reused_with_different_payload';
    end if;
    return v_operation.result_snapshot || jsonb_build_object('replayed', true);
  end if;

  select * into v_target
  from public.community_profiles profile
  where profile.id = p_target_profile_id
    and profile.environment_key = p_environment_key
    and profile.profile_visibility = 'searchable';

  if not found then
    raise exception 'account_unavailable';
  end if;
  if v_target.user_id = p_user_id then
    raise exception 'self_request_not_allowed';
  end if;
  if v_target.friend_request_policy <> 'everyone' then
    raise exception 'friend_requests_disabled';
  end if;
  if not exists (
    select 1
    from public.community_profiles profile
    where profile.user_id = p_user_id
      and profile.environment_key = p_environment_key
  ) then
    raise exception 'community_profile_required';
  end if;

  v_low := least(p_user_id, v_target.user_id);
  v_high := greatest(p_user_id, v_target.user_id);

  perform pg_advisory_xact_lock(hashtextextended(
    'v52-community-pair:' || p_environment_key || ':' || v_low::text || ':' || v_high::text,
    0
  ));

  if exists (
    select 1
    from public.community_blocks block
    where block.environment_key = p_environment_key
      and (
        (block.blocker_id = p_user_id and block.blocked_id = v_target.user_id)
        or (block.blocker_id = v_target.user_id and block.blocked_id = p_user_id)
      )
  ) then
    raise exception 'account_unavailable';
  end if;

  select * into v_relation
  from public.community_friendships friendship
  where friendship.environment_key = p_environment_key
    and friendship.pair_low_id = v_low
    and friendship.pair_high_id = v_high
  for update;

  v_before_status := case when found then v_relation.status else 'none' end;

  if not found then
    insert into public.community_friendships (
      requester_id,
      addressee_id,
      pair_low_id,
      pair_high_id,
      environment_key,
      status,
      request_id
    )
    values (
      p_user_id,
      v_target.user_id,
      v_low,
      v_high,
      p_environment_key,
      'pending',
      p_request_id
    )
    returning * into v_relation;
  elsif v_relation.status = 'accepted' then
    null;
  elsif v_relation.status = 'pending' and v_relation.requester_id = p_user_id then
    null;
  elsif v_relation.status = 'pending' and v_relation.addressee_id = p_user_id then
    update public.community_friendships
    set status = 'accepted',
        accepted_at = v_now,
        rejected_at = null,
        removed_at = null,
        updated_at = v_now
    where id = v_relation.id
    returning * into v_relation;
  else
    update public.community_friendships
    set requester_id = p_user_id,
        addressee_id = v_target.user_id,
        status = 'pending',
        request_id = p_request_id,
        accepted_at = null,
        rejected_at = null,
        removed_at = null,
        updated_at = v_now
    where id = v_relation.id
    returning * into v_relation;
  end if;

  v_state := case
    when v_relation.status = 'accepted' then 'accepted'
    when v_relation.requester_id = p_user_id then 'outgoing_pending'
    else 'incoming_pending'
  end;

  v_result := jsonb_build_object(
    'id', v_relation.id,
    'profile', jsonb_build_object(
      'profileId', v_target.id,
      'username', v_target.username,
      'displayName', case
        when v_target.display_name_searchable then v_target.display_name
        else null
      end
    ),
    'state', v_state,
    'createdAt', v_relation.created_at,
    'updatedAt', v_relation.updated_at,
    'replayed', false
  );

  insert into public.community_relationship_operations (
    actor_id,
    target_user_id,
    target_profile_id,
    relationship_id,
    environment_key,
    operation_type,
    request_id,
    payload_snapshot,
    before_status,
    after_status,
    result_snapshot
  )
  values (
    p_user_id,
    v_target.user_id,
    v_target.id,
    v_relation.id,
    p_environment_key,
    'friend_request',
    p_request_id,
    v_payload,
    v_before_status,
    v_relation.status,
    v_result
  );

  return v_result;
end;
$$;

create or replace function public.v52_resolve_friendship(
  p_user_id uuid,
  p_friendship_id uuid,
  p_resolution text,
  p_environment_key text,
  p_request_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_relation public.community_friendships%rowtype;
  v_operation public.community_relationship_operations%rowtype;
  v_target_profile public.community_profiles%rowtype;
  v_target_user_id uuid;
  v_now timestamptz := statement_timestamp();
  v_before_status text;
  v_state text;
  v_payload jsonb := jsonb_build_object(
    'friendshipId', p_friendship_id,
    'resolution', p_resolution
  );
  v_result jsonb;
begin
  if p_user_id is null
     or p_friendship_id is null
     or p_request_id is null
     or p_resolution not in ('accept', 'reject', 'remove') then
    raise exception 'invalid_resolution';
  end if;
  if p_environment_key not in ('production', 'preview', 'development', 'test', 'local') then
    raise exception 'invalid_environment';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(
    'v52-community-operation:' || p_environment_key || ':' || p_user_id::text || ':' || p_request_id::text,
    0
  ));

  select * into v_operation
  from public.community_relationship_operations operation
  where operation.actor_id = p_user_id
    and operation.environment_key = p_environment_key
    and operation.request_id = p_request_id
  for update;

  if found then
    if v_operation.operation_type <> p_resolution
       or v_operation.payload_snapshot <> v_payload then
      raise exception 'idempotency_key_reused_with_different_payload';
    end if;
    return v_operation.result_snapshot || jsonb_build_object('replayed', true);
  end if;

  select * into v_relation
  from public.community_friendships friendship
  where friendship.id = p_friendship_id
    and friendship.environment_key = p_environment_key
    and p_user_id in (friendship.requester_id, friendship.addressee_id);

  if not found then
    raise exception 'friendship_not_found';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(
    'v52-community-pair:' || p_environment_key || ':' || v_relation.pair_low_id::text || ':' || v_relation.pair_high_id::text,
    0
  ));

  select * into v_relation
  from public.community_friendships friendship
  where friendship.id = p_friendship_id
    and friendship.environment_key = p_environment_key
    and p_user_id in (friendship.requester_id, friendship.addressee_id)
  for update;

  if not found then
    raise exception 'friendship_not_found';
  end if;

  v_target_user_id := case
    when v_relation.requester_id = p_user_id then v_relation.addressee_id
    else v_relation.requester_id
  end;

  if exists (
    select 1
    from public.community_blocks block
    where block.environment_key = p_environment_key
      and (
        (block.blocker_id = p_user_id and block.blocked_id = v_target_user_id)
        or (block.blocker_id = v_target_user_id and block.blocked_id = p_user_id)
      )
  ) then
    raise exception 'friendship_not_found';
  end if;

  select * into v_target_profile
  from public.community_profiles profile
  where profile.user_id = v_target_user_id
    and profile.environment_key = p_environment_key;

  if not found then
    raise exception 'friendship_not_found';
  end if;

  v_before_status := v_relation.status;

  if p_resolution = 'accept' then
    if v_relation.status = 'accepted' then
      null;
    elsif v_relation.status <> 'pending'
       or v_relation.addressee_id <> p_user_id then
      raise exception 'accept_not_allowed';
    else
      update public.community_friendships
      set status = 'accepted',
          accepted_at = v_now,
          rejected_at = null,
          removed_at = null,
          updated_at = v_now
      where id = v_relation.id
      returning * into v_relation;
    end if;
  elsif p_resolution = 'reject' then
    if v_relation.status = 'rejected'
       and v_relation.addressee_id = p_user_id then
      null;
    elsif v_relation.status <> 'pending'
       or v_relation.addressee_id <> p_user_id then
      raise exception 'reject_not_allowed';
    else
      update public.community_friendships
      set status = 'rejected',
          rejected_at = v_now,
          updated_at = v_now
      where id = v_relation.id
      returning * into v_relation;
    end if;
  else
    if v_relation.status = 'removed' then
      null;
    elsif v_relation.status <> 'accepted' then
      raise exception 'remove_not_allowed';
    else
      update public.community_friendships
      set status = 'removed',
          removed_at = v_now,
          updated_at = v_now
      where id = v_relation.id
      returning * into v_relation;
    end if;
  end if;

  v_state := case
    when v_relation.status = 'pending' and v_relation.requester_id = p_user_id then 'outgoing_pending'
    when v_relation.status = 'pending' then 'incoming_pending'
    when v_relation.status = 'accepted' then 'accepted'
    else 'removed'
  end;

  v_result := jsonb_build_object(
    'id', v_relation.id,
    'state', v_state,
    'updatedAt', v_relation.updated_at,
    'replayed', false
  );

  insert into public.community_relationship_operations (
    actor_id,
    target_user_id,
    target_profile_id,
    relationship_id,
    environment_key,
    operation_type,
    request_id,
    payload_snapshot,
    before_status,
    after_status,
    result_snapshot
  )
  values (
    p_user_id,
    v_target_user_id,
    v_target_profile.id,
    v_relation.id,
    p_environment_key,
    p_resolution,
    p_request_id,
    v_payload,
    v_before_status,
    v_relation.status,
    v_result
  );

  return v_result;
end;
$$;

create or replace function public.v52_block_community_profile(
  p_user_id uuid,
  p_target_profile_id uuid,
  p_environment_key text,
  p_request_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_target public.community_profiles%rowtype;
  v_relation public.community_friendships%rowtype;
  v_operation public.community_relationship_operations%rowtype;
  v_block public.community_blocks%rowtype;
  v_low uuid;
  v_high uuid;
  v_before_status text := 'none';
  v_payload jsonb := jsonb_build_object('targetProfileId', p_target_profile_id);
  v_result jsonb;
begin
  if p_user_id is null or p_target_profile_id is null or p_request_id is null then
    raise exception 'invalid_request';
  end if;
  if p_environment_key not in ('production', 'preview', 'development', 'test', 'local') then
    raise exception 'invalid_environment';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(
    'v52-community-operation:' || p_environment_key || ':' || p_user_id::text || ':' || p_request_id::text,
    0
  ));

  select * into v_operation
  from public.community_relationship_operations operation
  where operation.actor_id = p_user_id
    and operation.environment_key = p_environment_key
    and operation.request_id = p_request_id
  for update;

  if found then
    if v_operation.operation_type <> 'block'
       or v_operation.payload_snapshot <> v_payload then
      raise exception 'idempotency_key_reused_with_different_payload';
    end if;
    return v_operation.result_snapshot || jsonb_build_object('replayed', true);
  end if;

  select * into v_target
  from public.community_profiles profile
  where profile.id = p_target_profile_id
    and profile.environment_key = p_environment_key;

  if not found then
    raise exception 'account_unavailable';
  end if;
  if v_target.user_id = p_user_id then
    raise exception 'self_block_not_allowed';
  end if;

  v_low := least(p_user_id, v_target.user_id);
  v_high := greatest(p_user_id, v_target.user_id);

  perform pg_advisory_xact_lock(hashtextextended(
    'v52-community-pair:' || p_environment_key || ':' || v_low::text || ':' || v_high::text,
    0
  ));

  select * into v_block
  from public.community_blocks block
  where block.environment_key = p_environment_key
    and block.blocker_id = p_user_id
    and block.blocked_id = v_target.user_id
  for update;

  if not found then
    insert into public.community_blocks (
      blocker_id,
      blocked_id,
      environment_key,
      request_id
    )
    values (
      p_user_id,
      v_target.user_id,
      p_environment_key,
      p_request_id
    )
    returning * into v_block;
  end if;

  select * into v_relation
  from public.community_friendships friendship
  where friendship.environment_key = p_environment_key
    and friendship.pair_low_id = v_low
    and friendship.pair_high_id = v_high
  for update;

  if found then
    v_before_status := v_relation.status;
    if v_relation.status <> 'removed' then
      update public.community_friendships
      set status = 'removed',
          removed_at = statement_timestamp(),
          updated_at = statement_timestamp()
      where id = v_relation.id
      returning * into v_relation;
    end if;
  end if;

  v_result := jsonb_build_object(
    'profileId', p_target_profile_id,
    'blocked', true,
    'replayed', false,
    'updatedAt', v_block.created_at
  );

  insert into public.community_relationship_operations (
    actor_id,
    target_user_id,
    target_profile_id,
    relationship_id,
    environment_key,
    operation_type,
    request_id,
    payload_snapshot,
    before_status,
    after_status,
    result_snapshot
  )
  values (
    p_user_id,
    v_target.user_id,
    v_target.id,
    case when v_relation.id is null then null else v_relation.id end,
    p_environment_key,
    'block',
    p_request_id,
    v_payload,
    v_before_status,
    'blocked',
    v_result
  );

  return v_result;
end;
$$;

revoke all on function public.v52_consume_route_quota(uuid, text, uuid, integer, integer, text)
  from public, anon, authenticated;

revoke all on function public.v37_consume_route_quota(uuid, text, uuid, integer, integer)
  from public, anon, authenticated;

revoke all on function public.v52_community_snapshot(uuid, text)
  from public, anon, authenticated;

revoke all on function public.v52_search_community_profiles(uuid, text, text, text, integer)
  from public, anon, authenticated;

revoke all on function public.v52_upsert_community_profile(uuid, text, jsonb)
  from public, anon, authenticated;

revoke all on function public.v52_request_friendship(uuid, uuid, text, uuid)
  from public, anon, authenticated;

revoke all on function public.v52_resolve_friendship(uuid, uuid, text, text, uuid)
  from public, anon, authenticated;

revoke all on function public.v52_block_community_profile(uuid, uuid, text, uuid)
  from public, anon, authenticated;

grant execute on function public.v52_consume_route_quota(uuid, text, uuid, integer, integer, text)
  to service_role;

grant execute on function public.v37_consume_route_quota(uuid, text, uuid, integer, integer)
  to service_role;

grant execute on function public.v52_community_snapshot(uuid, text)
  to service_role;

grant execute on function public.v52_search_community_profiles(uuid, text, text, text, integer)
  to service_role;

grant execute on function public.v52_upsert_community_profile(uuid, text, jsonb)
  to service_role;

grant execute on function public.v52_request_friendship(uuid, uuid, text, uuid)
  to service_role;

grant execute on function public.v52_resolve_friendship(uuid, uuid, text, text, uuid)
  to service_role;

grant execute on function public.v52_block_community_profile(uuid, uuid, text, uuid)
  to service_role;

comment on table public.community_profiles is
  'Privacy-first community identity. Health, nutrition, body and billing values are intentionally excluded.';

comment on table public.community_friendships is
  'Server-authoritative friendship state. Safety blocks are stored separately and never exposed as relationship metadata.';

comment on table public.community_blocks is
  'Directional safety blocks. The blocked account receives no direct table or relationship access.';

comment on table public.community_relationship_operations is
  'Service-only immutable operation ledger for payload-bound replay and minimal relationship audit history.';

-- END VERIFIED PREVIEW DELTA: 20260730120000_community_foundation


-- BEGIN VERIFIED PREVIEW DELTA: 20260730123000_personal_onboarding_plan

create table if not exists public.onboarding_drafts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  environment_key text not null,
  onboarding_version integer not null,
  current_step integer not null,
  current_phase text not null,
  request_id uuid not null,
  draft jsonb not null,
  status text not null default 'active',
  created_at timestamptz not null default statement_timestamp(),
  updated_at timestamptz not null default statement_timestamp(),
  constraint onboarding_drafts_environment_check
    check (environment_key in ('production', 'preview', 'development', 'test', 'local')),
  constraint onboarding_drafts_version_check check (onboarding_version >= 2),
  constraint onboarding_drafts_step_check check (current_step between 0 and 12),
  constraint onboarding_drafts_phase_check
    check (current_phase in ('motivation', 'current_state', 'nutrition', 'recovery', 'plan')),
  constraint onboarding_drafts_status_check check (status in ('active', 'completed', 'abandoned')),
  constraint onboarding_drafts_json_check check (jsonb_typeof(draft) = 'object'),
  unique (user_id, environment_key)
);

create table if not exists public.onboarding_draft_operations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  environment_key text not null,
  request_id uuid not null,
  resume_request_id uuid not null,
  payload_snapshot jsonb not null,
  result_snapshot jsonb not null,
  created_at timestamptz not null default statement_timestamp(),
  constraint onboarding_draft_operations_environment_check
    check (environment_key in ('production', 'preview', 'development', 'test', 'local')),
  constraint onboarding_draft_operations_payload_check
    check (jsonb_typeof(payload_snapshot) = 'object'),
  constraint onboarding_draft_operations_result_check
    check (jsonb_typeof(result_snapshot) = 'object'),
  unique (user_id, environment_key, request_id)
);

create table if not exists public.personal_plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  environment_key text not null,
  request_id uuid not null,
  onboarding_version integer not null,
  plan_policy_version text not null,
  request_payload jsonb not null,
  input_snapshot jsonb not null,
  output_snapshot jsonb not null,
  status text not null default 'active',
  source text not null default 'onboarding',
  locale text not null,
  timezone text not null,
  created_at timestamptz not null default statement_timestamp(),
  applied_at timestamptz,
  superseded_at timestamptz,
  constraint personal_plans_environment_check
    check (environment_key in ('production', 'preview', 'development', 'test', 'local')),
  constraint personal_plans_version_check check (onboarding_version >= 2),
  constraint personal_plans_policy_check check (char_length(plan_policy_version) between 3 and 80),
  constraint personal_plans_request_payload_check check (jsonb_typeof(request_payload) = 'object'),
  constraint personal_plans_input_check check (jsonb_typeof(input_snapshot) = 'object'),
  constraint personal_plans_output_check check (jsonb_typeof(output_snapshot) = 'object'),
  constraint personal_plans_status_check check (status in ('active', 'superseded', 'paused')),
  constraint personal_plans_source_check check (source in ('onboarding', 'user_recalibration')),
  constraint personal_plans_locale_check check (locale in ('de', 'en', 'tr')),
  constraint personal_plans_timezone_check check (char_length(timezone) between 1 and 64),
  unique (user_id, environment_key, request_id)
);

-- V41 writes account-global profile, settings and starter-plan state. A single
-- active V52 plan per account prevents logical environments in one project
-- from overwriting that shared state.
create unique index if not exists personal_plans_one_active_per_user_idx
  on public.personal_plans (user_id)
  where status = 'active';

create index if not exists personal_plans_user_history_idx
  on public.personal_plans (user_id, environment_key, created_at desc);

create index if not exists onboarding_draft_operations_resume_idx
  on public.onboarding_draft_operations (resume_request_id, user_id, environment_key);

alter table public.onboarding_drafts enable row level security;

alter table public.onboarding_draft_operations enable row level security;

alter table public.personal_plans enable row level security;

-- All reads and writes already pass through authenticated server routes using
-- the service role. No base-table Data API policy is required.
drop policy if exists onboarding_drafts_select_own on public.onboarding_drafts;

drop policy if exists onboarding_draft_operations_select_own on public.onboarding_draft_operations;

drop policy if exists personal_plans_select_own on public.personal_plans;

revoke all on table
  public.onboarding_drafts,
  public.onboarding_draft_operations,
  public.personal_plans
from public, anon, authenticated;

grant select, insert, update, delete on table
  public.onboarding_drafts,
  public.onboarding_draft_operations,
  public.personal_plans
to service_role;

create or replace function public.v52_save_onboarding_draft(
  p_user_id uuid,
  p_environment_key text,
  p_request_id uuid,
  p_resume_request_id uuid,
  p_onboarding_version integer,
  p_current_step integer,
  p_current_phase text,
  p_draft jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_operation public.onboarding_draft_operations%rowtype;
  v_plan public.personal_plans%rowtype;
  v_draft public.onboarding_drafts%rowtype;
  v_payload jsonb := jsonb_build_object(
    'resumeRequestId', p_resume_request_id,
    'onboardingVersion', p_onboarding_version,
    'currentStep', p_current_step,
    'currentPhase', p_current_phase,
    'draft', p_draft
  );
  v_result jsonb;
begin
  if p_user_id is null
     or p_request_id is null
     or p_resume_request_id is null
     or p_environment_key not in ('production', 'preview', 'development', 'test', 'local')
     or p_onboarding_version < 2
     or p_current_step not between 0 and 12
     or p_current_phase not in ('motivation', 'current_state', 'nutrition', 'recovery', 'plan')
     or jsonb_typeof(p_draft) <> 'object' then
    raise exception 'invalid_onboarding_draft_input';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(
    'v52-onboarding:' || p_user_id::text,
    0
  ));

  select * into v_operation
  from public.onboarding_draft_operations operation
  where operation.user_id = p_user_id
    and operation.environment_key = p_environment_key
    and operation.request_id = p_request_id
  for update;

  if found then
    if v_operation.payload_snapshot <> v_payload then
      raise exception 'idempotency_key_reused_with_different_payload';
    end if;
    return v_operation.result_snapshot || jsonb_build_object('replayed', true);
  end if;

  select * into v_plan
  from public.personal_plans plan
  where plan.user_id = p_user_id
    and plan.status = 'active'
  for update;

  if found then
    if v_plan.environment_key <> p_environment_key then
      raise exception 'onboarding_environment_conflict';
    end if;
    raise exception 'onboarding_already_completed';
  end if;

  if exists (
    select 1
    from public.profiles profile
    where profile.id = p_user_id
      and profile.onboarding_done
  ) then
    raise exception 'onboarding_already_completed';
  end if;

  insert into public.onboarding_drafts (
    user_id,
    environment_key,
    onboarding_version,
    current_step,
    current_phase,
    request_id,
    draft,
    status,
    updated_at
  )
  values (
    p_user_id,
    p_environment_key,
    p_onboarding_version,
    p_current_step,
    p_current_phase,
    p_resume_request_id,
    p_draft,
    'active',
    statement_timestamp()
  )
  on conflict (user_id, environment_key) do update
    set onboarding_version = excluded.onboarding_version,
        current_step = excluded.current_step,
        current_phase = excluded.current_phase,
        request_id = excluded.request_id,
        draft = excluded.draft,
        status = 'active',
        updated_at = statement_timestamp()
  returning * into v_draft;

  v_result := jsonb_build_object(
    'saved', true,
    'requestId', v_draft.request_id,
    'step', v_draft.current_step,
    'updatedAt', v_draft.updated_at,
    'replayed', false
  );

  insert into public.onboarding_draft_operations (
    user_id,
    environment_key,
    request_id,
    resume_request_id,
    payload_snapshot,
    result_snapshot
  )
  values (
    p_user_id,
    p_environment_key,
    p_request_id,
    p_resume_request_id,
    v_payload,
    v_result
  );

  return v_result;
end;
$$;

create or replace function public.v52_complete_personal_onboarding(
  p_user_id uuid,
  p_environment_key text,
  p_request_id uuid,
  p_onboarding_version integer,
  p_plan_policy_version text,
  p_locale text,
  p_timezone text,
  p_profile jsonb,
  p_answers jsonb,
  p_targets jsonb,
  p_personal_plan jsonb,
  p_supplements jsonb,
  p_template jsonb,
  p_decision jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_existing public.personal_plans%rowtype;
  v_plan public.personal_plans%rowtype;
  v_completion jsonb;
  v_now timestamptz := statement_timestamp();
  v_payload jsonb := jsonb_build_object(
    'onboardingVersion', p_onboarding_version,
    'planPolicyVersion', p_plan_policy_version,
    'locale', p_locale,
    'timezone', p_timezone,
    'profile', p_profile,
    'answers', p_answers,
    'targets', p_targets,
    'personalPlan', p_personal_plan,
    'supplements', p_supplements,
    'template', p_template,
    'decision', p_decision
  );
begin
  if p_user_id is null
     or p_request_id is null
     or p_environment_key not in ('production', 'preview', 'development', 'test', 'local')
     or p_onboarding_version < 2
     or char_length(coalesce(p_plan_policy_version, '')) not between 3 and 80
     or p_locale not in ('de', 'en', 'tr')
     or char_length(coalesce(p_timezone, '')) not between 1 and 64
     or jsonb_typeof(p_profile) <> 'object'
     or jsonb_typeof(p_answers) <> 'object'
     or jsonb_typeof(p_targets) <> 'object'
     or jsonb_typeof(p_personal_plan) <> 'object'
     or jsonb_typeof(p_supplements) <> 'array'
     or jsonb_typeof(p_template) <> 'object'
     or jsonb_typeof(p_decision) <> 'object' then
    raise exception 'invalid_personal_onboarding_input';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(
    'v52-onboarding:' || p_user_id::text,
    0
  ));

  select * into v_existing
  from public.personal_plans plan
  where plan.user_id = p_user_id
    and plan.environment_key = p_environment_key
    and plan.request_id = p_request_id
  for update;

  if found then
    if v_existing.request_payload <> v_payload then
      raise exception 'idempotency_key_reused_with_different_payload';
    end if;
    return jsonb_build_object(
      'completed', true,
      'planId', v_existing.id,
      'requestId', v_existing.request_id,
      'planPolicyVersion', v_existing.plan_policy_version,
      'personalPlan', v_existing.output_snapshot,
      'appliedAt', v_existing.applied_at,
      'replayed', true
    );
  end if;

  select * into v_existing
  from public.personal_plans plan
  where plan.user_id = p_user_id
    and plan.status = 'active'
  for update;

  if found then
    if v_existing.environment_key <> p_environment_key then
      raise exception 'onboarding_environment_conflict';
    end if;
    return jsonb_build_object(
      'completed', true,
      'planId', v_existing.id,
      'requestId', v_existing.request_id,
      'planPolicyVersion', v_existing.plan_policy_version,
      'personalPlan', v_existing.output_snapshot,
      'appliedAt', v_existing.applied_at,
      'replayed', true
    );
  end if;

  if exists (
    select 1
    from public.profiles profile
    where profile.id = p_user_id
      and profile.onboarding_done
  ) then
    raise exception 'onboarding_legacy_state_conflict';
  end if;

  select public.v41_complete_onboarding(
    p_user_id,
    p_profile,
    p_answers,
    p_targets,
    p_supplements,
    p_template,
    p_decision
  )
  into v_completion;

  insert into public.personal_plans (
    user_id,
    environment_key,
    request_id,
    onboarding_version,
    plan_policy_version,
    request_payload,
    input_snapshot,
    output_snapshot,
    status,
    source,
    locale,
    timezone,
    applied_at
  )
  values (
    p_user_id,
    p_environment_key,
    p_request_id,
    p_onboarding_version,
    p_plan_policy_version,
    v_payload,
    p_answers,
    p_personal_plan,
    'active',
    'onboarding',
    p_locale,
    p_timezone,
    v_now
  )
  returning * into v_plan;

  delete from public.onboarding_drafts draft
  where draft.user_id = p_user_id
    and draft.environment_key = p_environment_key;

  return coalesce(v_completion, '{}'::jsonb) || jsonb_build_object(
    'planId', v_plan.id,
    'requestId', v_plan.request_id,
    'planPolicyVersion', v_plan.plan_policy_version,
    'personalPlan', v_plan.output_snapshot,
    'appliedAt', v_plan.applied_at,
    'replayed', false
  );
end;
$$;

revoke all on function public.v52_save_onboarding_draft(
  uuid, text, uuid, uuid, integer, integer, text, jsonb
) from public, anon, authenticated;

revoke all on function public.v52_complete_personal_onboarding(
  uuid, text, uuid, integer, text, text, text, jsonb, jsonb, jsonb, jsonb, jsonb, jsonb, jsonb
) from public, anon, authenticated;

grant execute on function public.v52_save_onboarding_draft(
  uuid, text, uuid, uuid, integer, integer, text, jsonb
) to service_role;

grant execute on function public.v52_complete_personal_onboarding(
  uuid, text, uuid, integer, text, text, text, jsonb, jsonb, jsonb, jsonb, jsonb, jsonb, jsonb
) to service_role;

comment on table public.onboarding_drafts is
  'Service-only account and environment scoped onboarding resume state.';

comment on table public.onboarding_draft_operations is
  'Service-only payload-bound idempotency ledger for onboarding draft saves.';

comment on table public.personal_plans is
  'Versioned starter plans with immutable completion request and output snapshots.';

-- END VERIFIED PREVIEW DELTA: 20260730123000_personal_onboarding_plan


-- BEGIN VERIFIED PREVIEW DELTA: 20260731120000_body_composition_adaptive_training

create table if not exists public.body_composition_measurements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  environment_key text not null,
  body_fat_percent numeric(5,2) not null,
  measured_at timestamptz not null,
  source text not null,
  device_provider text,
  note text,
  confidence_class text not null,
  is_estimate boolean not null,
  request_id uuid not null,
  idempotency_key text not null,
  request_payload jsonb not null,
  created_at timestamptz not null default statement_timestamp(),
  updated_at timestamptz not null default statement_timestamp(),
  constraint body_composition_environment_check check (environment_key in ('production', 'preview', 'development', 'test', 'local')),
  constraint body_composition_value_check check (body_fat_percent between 2 and 75),
  constraint body_composition_source_check check (source in ('manual_estimate', 'smart_scale_bia', 'skinfold_caliper', 'dexa', 'professional_measurement', 'other', 'unknown')),
  constraint body_composition_provider_check check (device_provider is null or char_length(device_provider) <= 120),
  constraint body_composition_note_check check (note is null or char_length(note) <= 500),
  constraint body_composition_confidence_check check (confidence_class in ('low', 'medium', 'high')),
  constraint body_composition_idempotency_check check (char_length(idempotency_key) between 8 and 128),
  constraint body_composition_payload_check check (jsonb_typeof(request_payload) = 'object'),
  unique (user_id, environment_key, idempotency_key)
);

create index if not exists body_composition_user_measured_idx
  on public.body_composition_measurements (user_id, environment_key, measured_at desc);

create table if not exists public.training_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  environment_key text not null,
  profile_version integer not null,
  setup_version integer not null,
  policy_version text not null,
  source text not null,
  profile_snapshot jsonb not null,
  request_payload jsonb not null,
  request_id uuid not null,
  idempotency_key text not null,
  status text not null default 'active',
  created_at timestamptz not null default statement_timestamp(),
  updated_at timestamptz not null default statement_timestamp(),
  superseded_at timestamptz,
  constraint training_profiles_environment_check check (environment_key in ('production', 'preview', 'development', 'test', 'local')),
  constraint training_profiles_version_check check (profile_version >= 1 and setup_version >= 1),
  constraint training_profiles_policy_check check (char_length(policy_version) between 3 and 100),
  constraint training_profiles_source_check check (source in ('onboarding', 'training_setup', 'user_review')),
  constraint training_profiles_snapshot_check check (jsonb_typeof(profile_snapshot) = 'object'),
  constraint training_profiles_payload_check check (jsonb_typeof(request_payload) = 'object'),
  constraint training_profiles_status_check check (status in ('active', 'superseded')),
  constraint training_profiles_idempotency_check check (char_length(idempotency_key) between 8 and 128),
  unique (user_id, environment_key, idempotency_key),
  unique (user_id, environment_key, profile_version),
  unique (id, user_id, environment_key)
);

create unique index if not exists training_profiles_one_active_per_environment_idx
  on public.training_profiles (user_id, environment_key) where status = 'active';

create index if not exists training_profiles_user_history_idx
  on public.training_profiles (user_id, environment_key, profile_version desc);

create table if not exists public.training_plan_versions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  environment_key text not null,
  training_profile_id uuid not null,
  plan_version integer not null,
  policy_version text not null,
  input_snapshot jsonb not null,
  output_snapshot jsonb not null,
  status text not null default 'active',
  confirmation_required boolean not null default true,
  confirmed_at timestamptz,
  created_at timestamptz not null default statement_timestamp(),
  superseded_at timestamptz,
  constraint training_plans_environment_check check (environment_key in ('production', 'preview', 'development', 'test', 'local')),
  constraint training_plans_version_check check (plan_version >= 1),
  constraint training_plans_policy_check check (char_length(policy_version) between 3 and 100),
  constraint training_plans_input_check check (jsonb_typeof(input_snapshot) = 'object'),
  constraint training_plans_output_check check (jsonb_typeof(output_snapshot) = 'object'),
  constraint training_plans_status_check check (status in ('active', 'superseded', 'paused')),
  constraint training_plans_profile_scope_fk foreign key (training_profile_id, user_id, environment_key) references public.training_profiles(id, user_id, environment_key) on delete restrict,
  unique (user_id, environment_key, plan_version),
  unique (id, user_id, environment_key)
);

create unique index if not exists training_plan_versions_one_active_per_environment_idx
  on public.training_plan_versions (user_id, environment_key) where status = 'active';

create index if not exists training_plan_versions_profile_idx
  on public.training_plan_versions (training_profile_id, plan_version desc);

create index if not exists training_plan_versions_user_history_idx
  on public.training_plan_versions (user_id, environment_key, plan_version desc);

create table if not exists public.training_setup_receipts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  environment_key text not null,
  setup_version integer not null,
  completed_at timestamptz,
  skipped_at timestamptz,
  source text not null,
  plan_version integer,
  current_phase text not null,
  request_id uuid not null,
  draft_snapshot jsonb,
  draft_step smallint,
  draft_phase text,
  draft_updated_at timestamptz,
  draft_request_id uuid,
  draft_idempotency_key text,
  created_at timestamptz not null default statement_timestamp(),
  updated_at timestamptz not null default statement_timestamp(),
  constraint training_receipts_environment_check check (environment_key in ('production', 'preview', 'development', 'test', 'local')),
  constraint training_receipts_version_check check (setup_version >= 1),
  constraint training_receipts_source_check check (source in ('training_setup', 'onboarding_import', 'user_review')),
  constraint training_receipts_phase_check check (current_phase in ('welcome', 'questions', 'preview', 'completed', 'skipped')),
  constraint training_receipts_draft_check check (draft_snapshot is null or jsonb_typeof(draft_snapshot) = 'object'),
  constraint training_receipts_draft_step_check check (draft_step is null or draft_step between 0 and 2),
  constraint training_receipts_draft_phase_check check (draft_phase is null or draft_phase in ('questions', 'preview')),
  constraint training_receipts_terminal_check check ((current_phase = 'completed' and completed_at is not null and plan_version is not null) or (current_phase = 'skipped' and skipped_at is not null) or current_phase in ('welcome', 'questions', 'preview')),
  constraint training_receipts_plan_scope_fk foreign key (user_id, environment_key, plan_version) references public.training_plan_versions(user_id, environment_key, plan_version) on delete restrict,
  unique (user_id, environment_key)
);

create index if not exists training_setup_receipts_user_idx
  on public.training_setup_receipts (user_id, environment_key);

create table if not exists public.training_adaptation_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  environment_key text not null,
  training_plan_id uuid not null,
  session_id text not null,
  event_type text not null,
  before_snapshot jsonb not null,
  after_snapshot jsonb not null,
  evidence_snapshot jsonb not null,
  reversible boolean not null default true,
  status text not null default 'proposed',
  request_id uuid not null,
  idempotency_key text not null,
  created_at timestamptz not null default statement_timestamp(),
  resolved_at timestamptz,
  reverted_at timestamptz,
  constraint training_adaptations_environment_check check (environment_key in ('production', 'preview', 'development', 'test', 'local')),
  constraint training_adaptations_type_check check (event_type in ('readiness_session_adjustment', 'soreness_session_adjustment', 'movement_exclusion', 'progression_suggestion', 'plan_review')),
  constraint training_adaptations_before_check check (jsonb_typeof(before_snapshot) = 'object'),
  constraint training_adaptations_after_check check (jsonb_typeof(after_snapshot) = 'object'),
  constraint training_adaptations_evidence_check check (jsonb_typeof(evidence_snapshot) = 'object'),
  constraint training_adaptations_status_check check (status in ('proposed', 'accepted', 'dismissed', 'reverted')),
  constraint training_adaptations_idempotency_check check (char_length(idempotency_key) between 8 and 128),
  constraint training_adaptations_plan_scope_fk foreign key (training_plan_id, user_id, environment_key) references public.training_plan_versions(id, user_id, environment_key) on delete restrict,
  unique (user_id, environment_key, idempotency_key)
);

create index if not exists training_adaptation_events_plan_idx
  on public.training_adaptation_events (training_plan_id, created_at desc);

create index if not exists training_adaptation_events_user_idx
  on public.training_adaptation_events (user_id, environment_key, created_at desc);

alter table public.body_composition_measurements enable row level security;

alter table public.training_profiles enable row level security;

alter table public.training_plan_versions enable row level security;

alter table public.training_setup_receipts enable row level security;

alter table public.training_adaptation_events enable row level security;

revoke all on table
  public.body_composition_measurements,
  public.training_profiles,
  public.training_plan_versions,
  public.training_setup_receipts,
  public.training_adaptation_events
from public, anon, authenticated;

grant select, insert, update, delete on table
  public.body_composition_measurements,
  public.training_profiles,
  public.training_plan_versions,
  public.training_setup_receipts,
  public.training_adaptation_events
to service_role;

create or replace function public.v53_save_body_composition(
  p_user_id uuid,
  p_environment_key text,
  p_request_id uuid,
  p_idempotency_key text,
  p_body_fat_percent numeric,
  p_measured_at timestamptz,
  p_source text,
  p_device_provider text,
  p_note text,
  p_confidence_class text,
  p_is_estimate boolean
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_existing public.body_composition_measurements%rowtype;
  v_saved public.body_composition_measurements%rowtype;
  v_payload jsonb := jsonb_build_object(
    'bodyFatPercent', p_body_fat_percent,
    'measuredAt', p_measured_at,
    'source', p_source,
    'deviceProvider', p_device_provider,
    'note', p_note,
    'confidenceClass', p_confidence_class,
    'isEstimate', p_is_estimate
  );
begin
  if p_user_id is null
     or p_environment_key not in ('production', 'preview', 'development', 'test', 'local')
     or p_request_id is null
     or char_length(p_idempotency_key) not between 8 and 128
     or p_body_fat_percent not between 2 and 75
     or p_source not in ('manual_estimate', 'smart_scale_bia', 'skinfold_caliper', 'dexa', 'professional_measurement', 'other', 'unknown')
     or p_confidence_class not in ('low', 'medium', 'high') then
    raise exception 'invalid_body_composition_input';
  end if;

  perform pg_advisory_xact_lock(hashtextextended('v53-body:' || p_user_id::text || ':' || p_environment_key, 0));

  select * into v_existing
  from public.body_composition_measurements measurement
  where measurement.user_id = p_user_id
    and measurement.environment_key = p_environment_key
    and measurement.idempotency_key = p_idempotency_key
  for update;

  if found then
    if v_existing.request_id <> p_request_id or v_existing.request_payload <> v_payload then
      raise exception 'idempotency_key_reused_with_different_payload';
    end if;
    return to_jsonb(v_existing) || jsonb_build_object('replayed', true);
  end if;

  insert into public.body_composition_measurements (
    user_id, environment_key, body_fat_percent, measured_at, source,
    device_provider, note, confidence_class, is_estimate, request_id,
    idempotency_key, request_payload
  ) values (
    p_user_id, p_environment_key, p_body_fat_percent, p_measured_at, p_source,
    nullif(trim(p_device_provider), ''), nullif(trim(p_note), ''), p_confidence_class,
    p_is_estimate, p_request_id, p_idempotency_key, v_payload
  ) returning * into v_saved;

  return to_jsonb(v_saved) || jsonb_build_object('replayed', false);
end;
$$;

create or replace function public.v53_save_training_setup_draft(
  p_user_id uuid,
  p_environment_key text,
  p_request_id uuid,
  p_idempotency_key text,
  p_source text,
  p_draft jsonb,
  p_step smallint,
  p_phase text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_receipt public.training_setup_receipts%rowtype;
begin
  if p_user_id is null
     or p_environment_key not in ('production', 'preview', 'development', 'test', 'local')
     or p_request_id is null
     or char_length(p_idempotency_key) not between 8 and 128
     or p_source not in ('training_setup', 'user_review')
     or jsonb_typeof(p_draft) <> 'object'
     or p_step not between 0 and 2
     or p_phase not in ('questions', 'preview') then
    raise exception 'invalid_training_setup_draft';
  end if;

  perform pg_advisory_xact_lock(hashtextextended('v53-training-draft:' || p_user_id::text || ':' || p_environment_key, 0));
  select * into v_receipt
  from public.training_setup_receipts receipt
  where receipt.user_id = p_user_id and receipt.environment_key = p_environment_key
  for update;

  if found and v_receipt.draft_idempotency_key = p_idempotency_key then
    if v_receipt.draft_request_id <> p_request_id
       or v_receipt.draft_snapshot <> p_draft
       or v_receipt.draft_step <> p_step
       or v_receipt.draft_phase <> p_phase then
      raise exception 'idempotency_key_reused_with_different_payload';
    end if;
    return jsonb_build_object('saved', true, 'replayed', true, 'updatedAt', v_receipt.draft_updated_at);
  end if;

  insert into public.training_setup_receipts (
    user_id, environment_key, setup_version, completed_at, skipped_at, source,
    plan_version, current_phase, request_id, draft_snapshot, draft_step,
    draft_phase, draft_updated_at, draft_request_id, draft_idempotency_key
  ) values (
    p_user_id, p_environment_key, 1, null, null, p_source, null, p_phase,
    p_request_id, p_draft, p_step, p_phase, statement_timestamp(), p_request_id,
    p_idempotency_key
  )
  on conflict (user_id, environment_key) do update set
    source = excluded.source,
    current_phase = excluded.current_phase,
    request_id = excluded.request_id,
    draft_snapshot = excluded.draft_snapshot,
    draft_step = excluded.draft_step,
    draft_phase = excluded.draft_phase,
    draft_updated_at = excluded.draft_updated_at,
    draft_request_id = excluded.draft_request_id,
    draft_idempotency_key = excluded.draft_idempotency_key,
    updated_at = statement_timestamp();

  return jsonb_build_object('saved', true, 'replayed', false, 'updatedAt', statement_timestamp());
end;
$$;

create or replace function public.v53_skip_training_setup(
  p_user_id uuid,
  p_environment_key text,
  p_request_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_has_plan boolean;
  v_receipt public.training_setup_receipts%rowtype;
begin
  if p_user_id is null
     or p_environment_key not in ('production', 'preview', 'development', 'test', 'local')
     or p_request_id is null then
    raise exception 'invalid_training_setup_skip';
  end if;

  perform pg_advisory_xact_lock(hashtextextended('v53-training-skip:' || p_user_id::text || ':' || p_environment_key, 0));
  select * into v_receipt
  from public.training_setup_receipts
  where user_id = p_user_id and environment_key = p_environment_key;
  if found and v_receipt.current_phase = 'skipped' then
    return jsonb_build_object('skipped', true, 'replayed', true, 'skippedAt', v_receipt.skipped_at);
  end if;

  select exists(
    select 1 from public.training_plan_versions plan
    where plan.user_id = p_user_id and plan.environment_key = p_environment_key and plan.status = 'active'
    union all
    select 1 from public.workout_templates template
    where template.user_id = p_user_id
      and (template.activity_type <> 'strength' or jsonb_array_length(template.exercises) > 0)
  ) into v_has_plan;
  if not v_has_plan then raise exception 'training_setup_skip_requires_plan'; end if;

  insert into public.training_setup_receipts (
    user_id, environment_key, setup_version, completed_at, skipped_at, source,
    plan_version, current_phase, request_id
  ) values (
    p_user_id, p_environment_key, 1, null, statement_timestamp(), 'training_setup',
    null, 'skipped', p_request_id
  )
  on conflict (user_id, environment_key) do update set
    skipped_at = statement_timestamp(),
    current_phase = 'skipped',
    request_id = excluded.request_id,
    draft_snapshot = null,
    draft_step = null,
    draft_phase = null,
    draft_updated_at = null,
    draft_request_id = null,
    draft_idempotency_key = null,
    updated_at = statement_timestamp();

  return jsonb_build_object('skipped', true, 'replayed', false, 'skippedAt', statement_timestamp());
end;
$$;

create or replace function public.v53_complete_training_setup(
  p_user_id uuid,
  p_environment_key text,
  p_request_id uuid,
  p_idempotency_key text,
  p_setup_version integer,
  p_profile_policy_version text,
  p_plan_policy_version text,
  p_source text,
  p_profile jsonb,
  p_plan_input jsonb,
  p_plan_output jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_existing public.training_profiles%rowtype;
  v_profile public.training_profiles%rowtype;
  v_plan public.training_plan_versions%rowtype;
  v_profile_version integer;
  v_plan_version integer;
  v_payload jsonb := jsonb_build_object(
    'setupVersion', p_setup_version,
    'profilePolicyVersion', p_profile_policy_version,
    'planPolicyVersion', p_plan_policy_version,
    'source', p_source,
    'profile', p_profile,
    'planInput', p_plan_input,
    'planOutput', p_plan_output
  );
begin
  if p_user_id is null
     or p_environment_key not in ('production', 'preview', 'development', 'test', 'local')
     or p_request_id is null
     or char_length(p_idempotency_key) not between 8 and 128
     or p_setup_version < 1
     or p_source not in ('onboarding', 'training_setup', 'user_review')
     or jsonb_typeof(p_profile) <> 'object'
     or jsonb_typeof(p_plan_input) <> 'object'
     or jsonb_typeof(p_plan_output) <> 'object' then
    raise exception 'invalid_training_setup_input';
  end if;

  perform pg_advisory_xact_lock(hashtextextended('v53-training:' || p_user_id::text || ':' || p_environment_key, 0));

  select * into v_existing
  from public.training_profiles profile
  where profile.user_id = p_user_id
    and profile.environment_key = p_environment_key
    and profile.idempotency_key = p_idempotency_key
  for update;

  if found then
    if v_existing.request_id <> p_request_id or v_existing.request_payload <> v_payload then
      raise exception 'idempotency_key_reused_with_different_payload';
    end if;
    select * into v_plan
    from public.training_plan_versions plan
    where plan.training_profile_id = v_existing.id
    order by plan.plan_version desc
    limit 1;
    return jsonb_build_object('profileId', v_existing.id, 'profileVersion', v_existing.profile_version, 'planId', v_plan.id, 'planVersion', v_plan.plan_version, 'replayed', true);
  end if;

  select coalesce(max(profile.profile_version), 0) + 1 into v_profile_version
  from public.training_profiles profile
  where profile.user_id = p_user_id and profile.environment_key = p_environment_key;
  select coalesce(max(plan.plan_version), 0) + 1 into v_plan_version
  from public.training_plan_versions plan
  where plan.user_id = p_user_id and plan.environment_key = p_environment_key;

  update public.training_profiles
  set status = 'superseded', superseded_at = statement_timestamp(), updated_at = statement_timestamp()
  where user_id = p_user_id and environment_key = p_environment_key and status = 'active';
  update public.training_plan_versions
  set status = 'superseded', superseded_at = statement_timestamp()
  where user_id = p_user_id and environment_key = p_environment_key and status = 'active';

  insert into public.training_profiles (
    user_id, environment_key, profile_version, setup_version, policy_version,
    source, profile_snapshot, request_payload, request_id, idempotency_key,
    status
  ) values (
    p_user_id, p_environment_key, v_profile_version, p_setup_version,
    p_profile_policy_version, p_source, p_profile, v_payload, p_request_id,
    p_idempotency_key, 'active'
  ) returning * into v_profile;

  insert into public.training_plan_versions (
    user_id, environment_key, training_profile_id, plan_version,
    policy_version, input_snapshot, output_snapshot, status,
    confirmation_required, confirmed_at
  ) values (
    p_user_id, p_environment_key, v_profile.id, v_plan_version,
    p_plan_policy_version, p_plan_input, p_plan_output, 'active', true,
    statement_timestamp()
  ) returning * into v_plan;

  insert into public.training_setup_receipts (
    user_id, environment_key, setup_version, completed_at, skipped_at,
    source, plan_version, current_phase, request_id
  ) values (
    p_user_id, p_environment_key, p_setup_version, statement_timestamp(), null,
    case when p_source = 'onboarding' then 'onboarding_import' else p_source end,
    v_plan_version, 'completed', p_request_id
  )
  on conflict (user_id, environment_key) do update set
    setup_version = excluded.setup_version,
    completed_at = excluded.completed_at,
    skipped_at = null,
    source = excluded.source,
    plan_version = excluded.plan_version,
    current_phase = 'completed',
    request_id = excluded.request_id,
    draft_snapshot = null,
    draft_step = null,
    draft_phase = null,
    draft_updated_at = null,
    draft_request_id = null,
    draft_idempotency_key = null,
    updated_at = statement_timestamp();

  return jsonb_build_object('profileId', v_profile.id, 'profileVersion', v_profile_version, 'planId', v_plan.id, 'planVersion', v_plan_version, 'replayed', false);
end;
$$;

revoke all on function public.v53_save_body_composition(uuid, text, uuid, text, numeric, timestamptz, text, text, text, text, boolean) from public, anon, authenticated;

grant execute on function public.v53_save_body_composition(uuid, text, uuid, text, numeric, timestamptz, text, text, text, text, boolean) to service_role;

revoke all on function public.v53_complete_training_setup(uuid, text, uuid, text, integer, text, text, text, jsonb, jsonb, jsonb) from public, anon, authenticated;

grant execute on function public.v53_complete_training_setup(uuid, text, uuid, text, integer, text, text, text, jsonb, jsonb, jsonb) to service_role;

revoke all on function public.v53_save_training_setup_draft(uuid, text, uuid, text, text, jsonb, smallint, text) from public, anon, authenticated;

grant execute on function public.v53_save_training_setup_draft(uuid, text, uuid, text, text, jsonb, smallint, text) to service_role;

revoke all on function public.v53_skip_training_setup(uuid, text, uuid) from public, anon, authenticated;

grant execute on function public.v53_skip_training_setup(uuid, text, uuid) to service_role;

-- END VERIFIED PREVIEW DELTA: 20260731120000_body_composition_adaptive_training


-- BEGIN VERIFIED PREVIEW DELTA: 20260801234110_training_adaptation_event_runtime

alter table public.training_adaptation_events
  add column if not exists plan_version integer,
  add column if not exists workout_id text,
  add column if not exists day_key date,
  add column if not exists canonical_event_type text,
  add column if not exists trigger_key text,
  add column if not exists source_key text,
  add column if not exists input_snapshot jsonb,
  add column if not exists proposed_after_snapshot jsonb,
  add column if not exists applied_after_snapshot jsonb,
  add column if not exists confidence_class text,
  add column if not exists canonical_status text,
  add column if not exists reason_code text,
  add column if not exists recommendation_id uuid,
  add column if not exists recommendation_version text,
  add column if not exists payload_hash text,
  add column if not exists parent_event_id uuid,
  add column if not exists applied_at timestamptz,
  add column if not exists superseded_at timestamptz,
  add column if not exists actor text,
  add column if not exists policy_version text,
  add column if not exists schema_version smallint,
  add column if not exists result_version integer;

do $migration$
begin
  if not exists (
    select 1 from pg_catalog.pg_constraint where conname = 'training_adaptation_events_parent_fk'
  ) then
    alter table public.training_adaptation_events
      add constraint training_adaptation_events_parent_fk
      foreign key (parent_event_id) references public.training_adaptation_events(id) on delete restrict;
  end if;

  if not exists (
    select 1 from pg_catalog.pg_constraint where conname = 'training_adaptation_events_runtime_contract_check'
  ) then
    alter table public.training_adaptation_events
      add constraint training_adaptation_events_runtime_contract_check check (
        schema_version is null
        or (
          schema_version = 1
          and plan_version >= 1
          and workout_id is not null and char_length(workout_id) between 8 and 180
          and day_key is not null
          and canonical_event_type in (
            'session_volume_reduced', 'session_volume_restored',
            'exercise_substituted', 'exercise_restored',
            'load_progression_proposed', 'load_progression_applied', 'load_progression_rejected',
            'set_target_adjusted', 'rest_interval_adjusted', 'session_duration_adjusted',
            'recovery_constraint_applied', 'soreness_constraint_applied', 'equipment_constraint_applied',
            'post_workout_review_recorded', 'plan_review_proposed', 'plan_review_applied',
            'adaptation_reverted'
          )
          and trigger_key in ('post_workout_review', 'user_confirmation', 'user_rejection', 'user_revert', 'session_start')
          and source_key in ('deterministic_rules', 'user_feedback', 'stored_event')
          and jsonb_typeof(input_snapshot) = 'object'
          and jsonb_typeof(before_snapshot) = 'object'
          and (proposed_after_snapshot is null or jsonb_typeof(proposed_after_snapshot) = 'object')
          and (applied_after_snapshot is null or jsonb_typeof(applied_after_snapshot) = 'object')
          and confidence_class in ('low', 'medium', 'high')
          and canonical_status in ('recorded', 'proposed', 'applied', 'rejected', 'reverted', 'superseded')
          and reason_code in (
            'review_only', 'optional_volume_too_hard', 'repeated_upper_range',
            'proposal_declined', 'movement_concern_requires_review',
            'insufficient_history', 'insufficient_data', 'restored_by_user'
          )
          and payload_hash ~ '^[0-9a-f]{64}$'
          and actor in ('system', 'user')
          and policy_version = 'kryvio-training-adaptation-v1'
          and result_version >= 1
          and octet_length(input_snapshot::text) <= 16384
          and octet_length(before_snapshot::text) <= 8192
          and (proposed_after_snapshot is null or octet_length(proposed_after_snapshot::text) <= 8192)
          and (applied_after_snapshot is null or octet_length(applied_after_snapshot::text) <= 8192)
        )
      );
  end if;

  if not exists (
    select 1 from pg_catalog.pg_constraint where conname = 'training_adaptation_events_runtime_state_check'
  ) then
    alter table public.training_adaptation_events
      add constraint training_adaptation_events_runtime_state_check check (
        schema_version is null
        or (
          (canonical_status = 'recorded' and canonical_event_type = 'post_workout_review_recorded' and applied_after_snapshot is null)
          or (canonical_status = 'proposed' and canonical_event_type in ('load_progression_proposed', 'plan_review_proposed') and proposed_after_snapshot is not null and applied_after_snapshot is null)
          or (canonical_status = 'applied' and canonical_event_type in ('session_volume_reduced', 'session_volume_restored', 'exercise_substituted', 'exercise_restored', 'load_progression_applied', 'set_target_adjusted', 'rest_interval_adjusted', 'session_duration_adjusted', 'recovery_constraint_applied', 'soreness_constraint_applied', 'equipment_constraint_applied', 'plan_review_applied') and applied_after_snapshot is not null and applied_at is not null)
          or (canonical_status = 'rejected' and canonical_event_type in ('post_workout_review_recorded', 'load_progression_rejected') and applied_after_snapshot is null)
          or (canonical_status = 'reverted' and canonical_event_type = 'adaptation_reverted' and parent_event_id is not null and applied_after_snapshot is not null and reverted_at is not null)
          or (canonical_status = 'superseded' and superseded_at is not null)
        )
      );
  end if;
end;
$migration$;

create unique index if not exists training_adaptation_events_runtime_request_idx
  on public.training_adaptation_events (user_id, environment_key, request_id)
  where schema_version = 1;

create unique index if not exists training_adaptation_events_single_revert_idx
  on public.training_adaptation_events (parent_event_id)
  where schema_version = 1 and canonical_event_type = 'adaptation_reverted';

create index if not exists training_adaptation_events_runtime_history_idx
  on public.training_adaptation_events (user_id, environment_key, plan_version, session_id, created_at desc)
  where schema_version = 1;

create index if not exists training_adaptation_events_runtime_workout_idx
  on public.training_adaptation_events (user_id, environment_key, workout_id, created_at desc)
  where schema_version = 1;

create index if not exists training_adaptation_events_runtime_recommendation_idx
  on public.training_adaptation_events (user_id, recommendation_id, created_at desc)
  where schema_version = 1 and recommendation_id is not null;

alter table public.training_adaptation_events enable row level security;

revoke all on table public.training_adaptation_events from public, anon, authenticated, service_role;

grant select, insert on table public.training_adaptation_events to service_role;

create or replace function public.v54_record_training_adaptation_event(
  p_user_id uuid,
  p_environment_key text,
  p_request_id uuid,
  p_idempotency_key text,
  p_payload_hash text,
  p_event jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_existing public.training_adaptation_events%rowtype;
  v_parent public.training_adaptation_events%rowtype;
  v_plan public.training_plan_versions%rowtype;
  v_workout public.workouts%rowtype;
  v_event public.training_adaptation_events%rowtype;
  v_event_type text;
  v_status text;
  v_legacy_type text;
  v_legacy_status text;
  v_now timestamptz := statement_timestamp();
  v_plan_version integer;
  v_session_id text;
  v_workout_id text;
  v_parent_id uuid;
  v_recommendation_id uuid;
  v_expected_template text;
  v_after_snapshot jsonb;
  v_snapshot jsonb;
begin
  if p_user_id is null or p_request_id is null then
    raise exception 'training_adaptation_identity_required';
  end if;
  if p_environment_key not in ('production', 'preview', 'development', 'test', 'local') then
    raise exception 'invalid_environment';
  end if;
  if p_idempotency_key is null or char_length(p_idempotency_key) not between 8 and 128 then
    raise exception 'idempotency_key_required';
  end if;
  if p_payload_hash is null or p_payload_hash !~ '^[0-9a-f]{64}$' then
    raise exception 'invalid_payload_hash';
  end if;
  if jsonb_typeof(p_event) <> 'object' or octet_length(p_event::text) > 32768 then
    raise exception 'invalid_training_adaptation_payload';
  end if;
  if p_event - array[
    'planId', 'planVersion', 'workoutId', 'sessionId', 'dayKey',
    'eventType', 'trigger', 'source', 'inputSnapshot', 'beforeSnapshot',
    'proposedAfterSnapshot', 'appliedAfterSnapshot', 'confidenceClass',
    'status', 'reasonCode', 'recommendationId', 'recommendationVersion',
    'parentEventId', 'reversible', 'actor', 'policyVersion', 'schemaVersion'
  ]::text[] <> '{}'::jsonb then
    raise exception 'unknown_training_adaptation_field';
  end if;
  if p_event::text ~* '<[[:space:]]*script|javascript[[:space:]]*:' then
    raise exception 'unsafe_training_adaptation_payload';
  end if;

  v_event_type := p_event->>'eventType';
  v_status := p_event->>'status';
  v_plan_version := (p_event->>'planVersion')::integer;
  v_session_id := p_event->>'sessionId';
  v_workout_id := p_event->>'workoutId';
  v_parent_id := nullif(p_event->>'parentEventId', '')::uuid;
  v_recommendation_id := nullif(p_event->>'recommendationId', '')::uuid;

  if coalesce((p_event->>'schemaVersion')::integer, 0) <> 1
     or p_event->>'policyVersion' <> 'kryvio-training-adaptation-v1'
     or v_event_type not in (
       'session_volume_reduced', 'session_volume_restored',
       'exercise_substituted', 'exercise_restored',
       'load_progression_proposed', 'load_progression_applied', 'load_progression_rejected',
       'set_target_adjusted', 'rest_interval_adjusted', 'session_duration_adjusted',
       'recovery_constraint_applied', 'soreness_constraint_applied', 'equipment_constraint_applied',
       'post_workout_review_recorded', 'plan_review_proposed', 'plan_review_applied',
       'adaptation_reverted'
     )
     or p_event->>'trigger' not in ('post_workout_review', 'user_confirmation', 'user_rejection', 'user_revert', 'session_start')
     or p_event->>'source' not in ('deterministic_rules', 'user_feedback', 'stored_event')
     or p_event->>'confidenceClass' not in ('low', 'medium', 'high')
     or v_status not in ('recorded', 'proposed', 'applied', 'rejected', 'reverted', 'superseded')
     or p_event->>'actor' not in ('system', 'user')
     or p_event->>'reasonCode' not in ('review_only', 'optional_volume_too_hard', 'repeated_upper_range', 'proposal_declined', 'movement_concern_requires_review', 'insufficient_history', 'insufficient_data', 'restored_by_user')
     or jsonb_typeof(p_event->'inputSnapshot') <> 'object'
     or jsonb_typeof(p_event->'beforeSnapshot') <> 'object'
     or coalesce(jsonb_typeof(p_event->'proposedAfterSnapshot'), 'null') not in ('object', 'null')
     or coalesce(jsonb_typeof(p_event->'appliedAfterSnapshot'), 'null') not in ('object', 'null') then
    raise exception 'invalid_training_adaptation_contract';
  end if;

  if not ((p_event->'inputSnapshot') ?& array[
    'plannedSets', 'completedSets', 'completion', 'durationSeconds',
    'difficulty', 'technique', 'movementConcern', 'energy',
    'qualifyingPriorSessions', 'recoveryFreshness', 'nutritionPhase'
  ]::text[])
     or (p_event->'inputSnapshot') - array[
    'plannedSets', 'completedSets', 'completion', 'durationSeconds',
    'difficulty', 'technique', 'movementConcern', 'energy',
    'qualifyingPriorSessions', 'recoveryFreshness', 'nutritionPhase'
  ]::text[] <> '{}'::jsonb
     or jsonb_typeof(p_event->'inputSnapshot'->'plannedSets') <> 'number'
     or jsonb_typeof(p_event->'inputSnapshot'->'completedSets') <> 'number'
     or jsonb_typeof(p_event->'inputSnapshot'->'completion') <> 'number'
     or jsonb_typeof(p_event->'inputSnapshot'->'durationSeconds') <> 'number'
     or jsonb_typeof(p_event->'inputSnapshot'->'movementConcern') <> 'boolean'
     or jsonb_typeof(p_event->'inputSnapshot'->'qualifyingPriorSessions') <> 'number'
     or coalesce(jsonb_typeof(p_event->'inputSnapshot'->'difficulty'), 'null') not in ('string', 'null')
     or coalesce(jsonb_typeof(p_event->'inputSnapshot'->'technique'), 'null') not in ('string', 'null')
     or coalesce(jsonb_typeof(p_event->'inputSnapshot'->'energy'), 'null') not in ('string', 'null')
     or (p_event->'inputSnapshot'->'difficulty' <> 'null'::jsonb and p_event->'inputSnapshot'->>'difficulty' not in ('comfortable', 'challenging', 'too_hard'))
     or (p_event->'inputSnapshot'->'technique' <> 'null'::jsonb and p_event->'inputSnapshot'->>'technique' not in ('controlled', 'uncertain', 'compromised'))
     or (p_event->'inputSnapshot'->'energy' <> 'null'::jsonb and p_event->'inputSnapshot'->>'energy' not in ('low', 'normal', 'high'))
     or p_event->'inputSnapshot'->>'recoveryFreshness' not in ('current', 'aging', 'stale', 'missing')
     or p_event->'inputSnapshot'->>'nutritionPhase' not in ('surplus', 'deficit', 'recomposition', 'maintenance', 'performance', 'unknown')
     or (p_event->'inputSnapshot'->>'plannedSets')::integer not between 0 and 800
     or (p_event->'inputSnapshot'->>'completedSets')::integer not between 0 and 800
     or (p_event->'inputSnapshot'->>'completion')::numeric not between 0 and 1
     or (p_event->'inputSnapshot'->>'durationSeconds')::integer not between 0 and 86400
     or (p_event->'inputSnapshot'->>'qualifyingPriorSessions')::integer not between 0 and 100 then
    raise exception 'invalid_training_adaptation_input_snapshot';
  end if;

  for v_snapshot in
    select snapshot.value
    from pg_catalog.jsonb_array_elements(pg_catalog.jsonb_build_array(
      p_event->'beforeSnapshot',
      p_event->'proposedAfterSnapshot',
      p_event->'appliedAfterSnapshot'
    )) snapshot(value)
    where snapshot.value <> 'null'::jsonb
  loop
    if not (v_snapshot ?& array['sessionId', 'exerciseId', 'field', 'value', 'totalSessionSets']::text[])
       or v_snapshot - array['sessionId', 'exerciseId', 'field', 'value', 'totalSessionSets']::text[] <> '{}'::jsonb
       or jsonb_typeof(v_snapshot->'sessionId') <> 'string'
       or v_snapshot->>'sessionId' is distinct from v_session_id
       or coalesce(jsonb_typeof(v_snapshot->'exerciseId'), 'null') not in ('string', 'null')
       or char_length(coalesce(v_snapshot->>'exerciseId', 'none')) not between 4 and 180
       or v_snapshot->>'field' not in ('working_sets', 'load_kg', 'exercise', 'rest_seconds', 'duration_minutes', 'review')
       or coalesce(jsonb_typeof(v_snapshot->'value'), 'null') not in ('number', 'string', 'null')
       or coalesce(jsonb_typeof(v_snapshot->'totalSessionSets'), 'null') not in ('number', 'null')
       or (v_snapshot->'totalSessionSets' <> 'null'::jsonb and (v_snapshot->>'totalSessionSets')::integer not between 0 and 800)
       or (v_snapshot->>'field' = 'working_sets' and (jsonb_typeof(v_snapshot->'value') <> 'number' or (v_snapshot->>'value')::integer not between 1 and 20))
       or (v_snapshot->>'field' = 'load_kg' and (jsonb_typeof(v_snapshot->'value') <> 'number' or (v_snapshot->>'value')::numeric not between 0.5 and 1000)) then
      raise exception 'invalid_training_adaptation_snapshot';
    end if;
  end loop;

  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(
    'v54-training-adaptation:' || p_user_id::text || ':' || p_environment_key || ':' || p_idempotency_key,
    0
  ));

  select event.* into v_existing
  from public.training_adaptation_events event
  where event.user_id = p_user_id
    and event.environment_key = p_environment_key
    and event.idempotency_key = p_idempotency_key
  for update;

  if found then
    if v_existing.payload_hash is distinct from p_payload_hash then
      raise exception 'idempotency_key_reused_with_different_payload';
    end if;
    return jsonb_build_object(
      'id', v_existing.id,
      'planId', v_existing.training_plan_id,
      'planVersion', v_existing.plan_version,
      'workoutId', v_existing.workout_id,
      'sessionId', v_existing.session_id,
      'dayKey', v_existing.day_key,
      'eventType', v_existing.canonical_event_type,
      'trigger', v_existing.trigger_key,
      'source', v_existing.source_key,
      'inputSnapshot', v_existing.input_snapshot,
      'beforeSnapshot', v_existing.before_snapshot,
      'proposedAfterSnapshot', v_existing.proposed_after_snapshot,
      'appliedAfterSnapshot', v_existing.applied_after_snapshot,
      'confidenceClass', v_existing.confidence_class,
      'reversible', v_existing.reversible,
      'status', v_existing.canonical_status,
      'reasonCode', v_existing.reason_code,
      'recommendationId', v_existing.recommendation_id,
      'recommendationVersion', v_existing.recommendation_version,
      'idempotencyKey', v_existing.idempotency_key,
      'payloadHash', v_existing.payload_hash,
      'parentEventId', v_existing.parent_event_id,
      'createdAt', v_existing.created_at,
      'appliedAt', v_existing.applied_at,
      'revertedAt', v_existing.reverted_at,
      'supersededAt', v_existing.superseded_at,
      'actor', v_existing.actor,
      'schemaVersion', v_existing.schema_version,
      'resultVersion', v_existing.result_version,
      'replayed', true
    );
  end if;

  select plan.* into v_plan
  from public.training_plan_versions plan
  where plan.id = (p_event->>'planId')::uuid
    and plan.user_id = p_user_id
    and plan.environment_key = p_environment_key
    and plan.plan_version = v_plan_version
  for share;

  if not found then
    raise exception 'training_plan_not_found';
  end if;
  if v_status <> 'reverted' and v_plan.status <> 'active' then
    raise exception 'stale_training_plan_version';
  end if;
  if not exists (
    select 1
    from pg_catalog.jsonb_array_elements(coalesce(v_plan.output_snapshot->'sessions', '[]'::jsonb)) plan_session
    where plan_session->>'id' = v_session_id
  ) then
    raise exception 'training_session_not_found';
  end if;

  select workout.* into v_workout
  from public.workouts workout
  where workout.id = v_workout_id
    and workout.user_id = p_user_id
  for share;

  if not found then
    raise exception 'workout_not_found';
  end if;
  if v_workout.status <> 'completed' or not v_workout.completed or v_workout.ended_at is null then
    raise exception 'workout_not_completed';
  end if;
  v_expected_template := 'adaptive-' || p_user_id::text || '-' || v_plan_version::text || '-' || v_session_id;
  if v_workout.template_id is distinct from v_expected_template then
    raise exception 'workout_session_mismatch';
  end if;

  if v_event_type = 'adaptation_reverted' then
    if v_parent_id is null then
      raise exception 'adaptation_parent_required';
    end if;
    perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(
      'v54-training-adaptation-revert:' || p_user_id::text || ':' || p_environment_key || ':' || v_parent_id::text,
      0
    ));
    select event.* into v_parent
    from public.training_adaptation_events event
    where event.id = v_parent_id
      and event.user_id = p_user_id
      and event.environment_key = p_environment_key
      and event.training_plan_id = v_plan.id
      and event.session_id = v_session_id
      and event.canonical_status = 'applied'
      and event.reversible
      and event.schema_version = 1
    for share;
    if not found then
      raise exception 'adaptation_not_revertible';
    end if;
    if exists (
      select 1 from public.training_adaptation_events revert_event
      where revert_event.parent_event_id = v_parent_id
        and revert_event.canonical_event_type = 'adaptation_reverted'
        and revert_event.schema_version = 1
    ) then
      raise exception 'adaptation_already_reverted';
    end if;
    if p_event->'beforeSnapshot' is distinct from v_parent.applied_after_snapshot
       or p_event->'appliedAfterSnapshot' is distinct from v_parent.before_snapshot then
      raise exception 'adaptation_revert_snapshot_conflict';
    end if;
  elsif v_parent_id is not null then
    raise exception 'unexpected_adaptation_parent';
  end if;

  v_legacy_type := case
    when v_event_type in ('recovery_constraint_applied', 'session_volume_reduced', 'session_volume_restored', 'rest_interval_adjusted', 'session_duration_adjusted') then 'readiness_session_adjustment'
    when v_event_type = 'soreness_constraint_applied' then 'soreness_session_adjustment'
    when v_event_type in ('exercise_substituted', 'exercise_restored', 'equipment_constraint_applied') then 'movement_exclusion'
    when v_event_type in ('load_progression_proposed', 'load_progression_applied', 'load_progression_rejected', 'set_target_adjusted') then 'progression_suggestion'
    else 'plan_review'
  end;
  v_legacy_status := case
    when v_status = 'applied' then 'accepted'
    when v_status = 'rejected' then 'dismissed'
    when v_status = 'reverted' then 'reverted'
    else 'proposed'
  end;
  v_after_snapshot := coalesce(
    nullif(p_event->'appliedAfterSnapshot', 'null'::jsonb),
    nullif(p_event->'proposedAfterSnapshot', 'null'::jsonb),
    p_event->'beforeSnapshot'
  );

  insert into public.training_adaptation_events (
    user_id, environment_key, training_plan_id, plan_version, workout_id,
    session_id, day_key, event_type, canonical_event_type, trigger_key, source_key,
    input_snapshot, before_snapshot, after_snapshot, proposed_after_snapshot,
    applied_after_snapshot, evidence_snapshot, confidence_class, reversible,
    status, canonical_status, reason_code, recommendation_id,
    recommendation_version, request_id, idempotency_key, payload_hash,
    parent_event_id, created_at, resolved_at, applied_at, reverted_at,
    superseded_at, actor, policy_version, schema_version, result_version
  ) values (
    p_user_id, p_environment_key, v_plan.id, v_plan_version, v_workout_id,
    v_session_id, (p_event->>'dayKey')::date, v_legacy_type, v_event_type,
    p_event->>'trigger', p_event->>'source', p_event->'inputSnapshot',
    p_event->'beforeSnapshot', v_after_snapshot,
    nullif(p_event->'proposedAfterSnapshot', 'null'::jsonb),
    nullif(p_event->'appliedAfterSnapshot', 'null'::jsonb),
    p_event->'inputSnapshot',
    p_event->>'confidenceClass', coalesce((p_event->>'reversible')::boolean, false),
    v_legacy_status, v_status, p_event->>'reasonCode', v_recommendation_id,
    nullif(p_event->>'recommendationVersion', ''), p_request_id,
    p_idempotency_key, p_payload_hash, v_parent_id, v_now,
    case when v_status in ('applied', 'rejected', 'reverted') then v_now else null end,
    case when v_status = 'applied' then v_now else null end,
    case when v_status = 'reverted' then v_now else null end,
    case when v_status = 'superseded' then v_now else null end,
    p_event->>'actor', p_event->>'policyVersion', 1, 1
  )
  returning * into v_event;

  return jsonb_build_object(
    'id', v_event.id,
    'planId', v_event.training_plan_id,
    'planVersion', v_event.plan_version,
    'workoutId', v_event.workout_id,
    'sessionId', v_event.session_id,
    'dayKey', v_event.day_key,
    'eventType', v_event.canonical_event_type,
    'trigger', v_event.trigger_key,
    'source', v_event.source_key,
    'inputSnapshot', v_event.input_snapshot,
    'beforeSnapshot', v_event.before_snapshot,
    'proposedAfterSnapshot', v_event.proposed_after_snapshot,
    'appliedAfterSnapshot', v_event.applied_after_snapshot,
    'confidenceClass', v_event.confidence_class,
    'reversible', v_event.reversible,
    'status', v_event.canonical_status,
    'reasonCode', v_event.reason_code,
    'recommendationId', v_event.recommendation_id,
    'recommendationVersion', v_event.recommendation_version,
    'idempotencyKey', v_event.idempotency_key,
    'payloadHash', v_event.payload_hash,
    'parentEventId', v_event.parent_event_id,
    'createdAt', v_event.created_at,
    'appliedAt', v_event.applied_at,
    'revertedAt', v_event.reverted_at,
    'supersededAt', v_event.superseded_at,
    'actor', v_event.actor,
    'schemaVersion', v_event.schema_version,
    'resultVersion', v_event.result_version,
    'replayed', false
  );
end;
$$;

revoke all on function public.v54_record_training_adaptation_event(uuid, text, uuid, text, text, jsonb)
  from public, anon, authenticated;

grant execute on function public.v54_record_training_adaptation_event(uuid, text, uuid, text, text, jsonb)
  to service_role;

-- END VERIFIED PREVIEW DELTA: 20260801234110_training_adaptation_event_runtime


-- BEGIN VERIFIED PREVIEW DELTA: 20260804212243_kryvio_intelligence_v1

create table if not exists public.intelligence_memory_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  environment_key text not null,
  stable_id text not null,
  memory_class text not null,
  category text not null,
  memory_key text not null,
  typed_value jsonb not null,
  source_kind text not null,
  source_reference_id text,
  evidence_ids jsonb not null default '[]'::jsonb,
  confidence text not null,
  status text not null default 'active',
  created_at timestamptz not null,
  updated_at timestamptz not null,
  expires_at timestamptz,
  review_at timestamptz,
  user_editable boolean not null,
  user_visible boolean not null,
  sensitivity text not null,
  source_event_cursor text,
  payload_hash text not null,
  policy_version text not null,
  schema_version smallint not null,
  result_version integer not null default 1,
  constraint intelligence_memory_environment_check check (environment_key in ('production', 'preview', 'development', 'test', 'local')),
  constraint intelligence_memory_stable_id_check check (stable_id ~ '^[A-Za-z0-9][A-Za-z0-9:._-]{2,179}$'),
  constraint intelligence_memory_class_check check (memory_class in ('declared', 'observed', 'inferred', 'preference', 'constraint', 'temporary', 'historical', 'rejected_inference')),
  constraint intelligence_memory_category_check check (category in ('training', 'nutrition', 'recovery', 'body_composition', 'adherence', 'product', 'locale', 'units')),
  constraint intelligence_memory_key_check check (memory_key ~ '^[a-z0-9][a-z0-9_.-]{1,119}$'),
  constraint intelligence_memory_typed_value_check check (
    jsonb_typeof(typed_value) = 'object'
    and typed_value ?& array['kind', 'value']
    and typed_value - array['kind', 'value', 'unit']::text[] = '{}'::jsonb
    and typed_value->>'kind' in ('boolean', 'number', 'string', 'enum', 'string_list')
    and octet_length(typed_value::text) <= 4096
  ),
  constraint intelligence_memory_source_check check (source_kind in ('explicit_user', 'authoritative_profile', 'canonical_events', 'confirmed_outcome', 'user_correction')),
  constraint intelligence_memory_evidence_check check (jsonb_typeof(evidence_ids) = 'array' and octet_length(evidence_ids::text) <= 8192),
  constraint intelligence_memory_confidence_check check (confidence in ('low', 'medium', 'high')),
  constraint intelligence_memory_status_check check (status in ('active', 'rejected', 'expired', 'forgotten', 'superseded')),
  constraint intelligence_memory_sensitivity_check check (sensitivity in ('private', 'sensitive')),
  constraint intelligence_memory_declared_source_check check (
    memory_class <> 'declared'
    or source_kind in ('explicit_user', 'authoritative_profile', 'user_correction')
  ),
  constraint intelligence_memory_inferred_evidence_check check (
    source_kind <> 'canonical_events'
    or evidence_ids <> '[]'::jsonb
  ),
  constraint intelligence_memory_dates_check check (
    updated_at >= created_at
    and (expires_at is null or expires_at >= created_at)
    and (review_at is null or review_at >= created_at)
  ),
  constraint intelligence_memory_hash_check check (payload_hash ~ '^[0-9a-f]{64}$'),
  constraint intelligence_memory_version_check check (
    policy_version = 'kryvio-personal-memory-v1'
    and schema_version = 1
    and result_version >= 1
  ),
  unique (user_id, environment_key, stable_id, result_version)
);

create unique index if not exists intelligence_memory_current_key_idx
  on public.intelligence_memory_entries (user_id, environment_key, memory_key)
  where status = 'active';

create index if not exists intelligence_memory_scope_updated_idx
  on public.intelligence_memory_entries (user_id, environment_key, updated_at desc);

create index if not exists intelligence_memory_review_idx
  on public.intelligence_memory_entries (environment_key, review_at)
  where status = 'active' and review_at is not null;

create table if not exists public.exercise_response_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  environment_key text not null,
  exercise_identity_key text not null,
  exercise_identity jsonb not null,
  profile jsonb not null,
  evidence_session_ids jsonb not null default '[]'::jsonb,
  evidence_outcome_ids jsonb not null default '[]'::jsonb,
  evidence_window_start timestamptz,
  evidence_window_end timestamptz,
  confidence text not null,
  status text not null default 'active',
  source_event_cursor text,
  payload_hash text not null,
  policy_version text not null,
  schema_version smallint not null,
  result_version integer not null default 1,
  created_at timestamptz not null default statement_timestamp(),
  updated_at timestamptz not null default statement_timestamp(),
  expires_at timestamptz not null,
  constraint exercise_response_environment_check check (environment_key in ('production', 'preview', 'development', 'test', 'local')),
  constraint exercise_response_identity_key_check check (
    exercise_identity_key ~ '^exercise-v1:[A-Za-z0-9%:._-]+$'
    and char_length(exercise_identity_key) between 20 and 1024
  ),
  constraint exercise_response_identity_check check (jsonb_typeof(exercise_identity) = 'object' and octet_length(exercise_identity::text) <= 8192),
  constraint exercise_response_profile_check check (jsonb_typeof(profile) = 'object' and octet_length(profile::text) <= 32768),
  constraint exercise_response_evidence_check check (
    jsonb_typeof(evidence_session_ids) = 'array'
    and jsonb_typeof(evidence_outcome_ids) = 'array'
    and octet_length(evidence_session_ids::text) <= 8192
    and octet_length(evidence_outcome_ids::text) <= 8192
  ),
  constraint exercise_response_confidence_check check (confidence in ('low', 'medium', 'high')),
  constraint exercise_response_status_check check (status in ('active', 'expired', 'forgotten', 'superseded')),
  constraint exercise_response_window_check check (
    (evidence_window_start is null and evidence_window_end is null)
    or (evidence_window_start is not null and evidence_window_end is not null and evidence_window_end >= evidence_window_start)
  ),
  constraint exercise_response_hash_check check (payload_hash ~ '^[0-9a-f]{64}$'),
  constraint exercise_response_version_check check (
    policy_version = 'kryvio-exercise-response-v1'
    and schema_version = 1
    and result_version >= 1
  ),
  constraint exercise_response_dates_check check (updated_at >= created_at and expires_at > updated_at),
  unique (user_id, environment_key, exercise_identity_key)
);

create index if not exists exercise_response_scope_updated_idx
  on public.exercise_response_profiles (user_id, environment_key, updated_at desc);

create table if not exists public.intelligence_decisions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  environment_key text not null,
  decision_key text not null,
  domain text not null,
  candidate_type text not null,
  decision_payload jsonb not null,
  evidence jsonb not null default '[]'::jsonb,
  missing_evidence jsonb not null default '[]'::jsonb,
  safety_constraints jsonb not null default '[]'::jsonb,
  confidence text not null,
  status text not null default 'active',
  shadow boolean not null default false,
  user_confirmation_required boolean not null default false,
  reversible boolean not null default false,
  recommendation_id text,
  recommendation_version text,
  source_event_cursor text,
  idempotency_key text not null,
  payload_hash text not null,
  policy_version text not null,
  model_version text,
  schema_version smallint not null,
  result_version integer not null default 1,
  generated_at timestamptz not null,
  expires_at timestamptz not null,
  resolved_at timestamptz,
  created_at timestamptz not null default statement_timestamp(),
  constraint intelligence_decision_environment_check check (environment_key in ('production', 'preview', 'development', 'test', 'local')),
  constraint intelligence_decision_key_check check (decision_key ~ '^[A-Za-z0-9][A-Za-z0-9:._-]{2,179}$'),
  constraint intelligence_decision_domain_check check (domain in ('training', 'nutrition', 'recovery', 'body_composition', 'adherence', 'daily_planning', 'community', 'product_help', 'account', 'privacy', 'safety')),
  constraint intelligence_decision_candidate_check check (candidate_type ~ '^[a-z][a-z0-9_]{1,79}$'),
  constraint intelligence_decision_payload_check check (
    jsonb_typeof(decision_payload) = 'object'
    and jsonb_typeof(evidence) = 'array'
    and jsonb_typeof(missing_evidence) = 'array'
    and jsonb_typeof(safety_constraints) = 'array'
    and octet_length(decision_payload::text) <= 32768
    and octet_length(evidence::text) <= 16384
    and octet_length(missing_evidence::text) <= 8192
    and octet_length(safety_constraints::text) <= 8192
  ),
  constraint intelligence_decision_confidence_check check (confidence in ('low', 'medium', 'high')),
  constraint intelligence_decision_status_check check (status in ('active', 'confirmed', 'rejected', 'expired', 'superseded', 'reverted')),
  constraint intelligence_decision_idempotency_check check (char_length(idempotency_key) between 8 and 180),
  constraint intelligence_decision_hash_check check (payload_hash ~ '^[0-9a-f]{64}$'),
  constraint intelligence_decision_version_check check (schema_version = 1 and result_version >= 1),
  constraint intelligence_decision_dates_check check (expires_at > generated_at and (resolved_at is null or resolved_at >= generated_at)),
  unique (user_id, environment_key, decision_key),
  unique (user_id, environment_key, idempotency_key)
);

create index if not exists intelligence_decisions_active_idx
  on public.intelligence_decisions (user_id, environment_key, generated_at desc)
  where status = 'active';

create index if not exists intelligence_decisions_recommendation_idx
  on public.intelligence_decisions (user_id, environment_key, recommendation_id, generated_at desc)
  where recommendation_id is not null;

create table if not exists public.intelligence_outcomes (
  id uuid primary key default gen_random_uuid(),
  outcome_key text not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  environment_key text not null,
  decision_id uuid not null references public.intelligence_decisions(id) on delete cascade,
  decision_key text not null,
  exercise_identity_key text not null,
  candidate_type text not null,
  resolution text not null,
  completed boolean not null,
  target_achieved boolean not null,
  reverted boolean not null,
  observed_outcome_quality text not null,
  occurred_at timestamptz not null,
  recommendation_id text,
  recommendation_version text,
  source_event_cursor text,
  request_id uuid not null,
  idempotency_key text not null,
  payload_hash text not null,
  decision_policy_version text not null,
  learning_policy_version text not null,
  schema_version smallint not null,
  result_version integer not null default 1,
  created_at timestamptz not null default statement_timestamp(),
  constraint intelligence_outcome_environment_check check (environment_key in ('production', 'preview', 'development', 'test', 'local')),
  constraint intelligence_outcome_key_check check (outcome_key ~ '^[A-Za-z0-9][A-Za-z0-9:._-]{2,179}$'),
  constraint intelligence_outcome_identity_check check (
    exercise_identity_key ~ '^exercise-v1:[A-Za-z0-9%:._-]+$'
    and char_length(exercise_identity_key) between 20 and 1024
  ),
  constraint intelligence_outcome_candidate_check check (candidate_type ~ '^[a-z][a-z0-9_]{1,79}$'),
  constraint intelligence_outcome_resolution_check check (resolution in ('accepted', 'rejected', 'expired')),
  constraint intelligence_outcome_quality_check check (observed_outcome_quality in ('complete', 'partial', 'insufficient')),
  constraint intelligence_outcome_idempotency_check check (char_length(idempotency_key) between 8 and 180),
  constraint intelligence_outcome_hash_check check (payload_hash ~ '^[0-9a-f]{64}$'),
  constraint intelligence_outcome_version_check check (
    learning_policy_version = 'kryvio-outcome-learning-v1'
    and schema_version = 1
    and result_version >= 1
  ),
  unique (user_id, environment_key, outcome_key),
  unique (user_id, environment_key, request_id),
  unique (user_id, environment_key, idempotency_key)
);

create index if not exists intelligence_outcomes_exercise_idx
  on public.intelligence_outcomes (user_id, environment_key, exercise_identity_key, occurred_at desc);

create index if not exists intelligence_outcomes_decision_idx
  on public.intelligence_outcomes (decision_id, occurred_at desc);

create table if not exists public.intelligence_snapshots (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  environment_key text not null,
  snapshot jsonb not null,
  source_event_cursor text,
  confidence text not null,
  payload_hash text not null,
  policy_version text not null,
  schema_version smallint not null,
  result_version integer not null default 1,
  generated_at timestamptz not null,
  expires_at timestamptz not null,
  created_at timestamptz not null default statement_timestamp(),
  constraint intelligence_snapshot_environment_check check (environment_key in ('production', 'preview', 'development', 'test', 'local')),
  constraint intelligence_snapshot_payload_check check (jsonb_typeof(snapshot) = 'object' and octet_length(snapshot::text) <= 262144),
  constraint intelligence_snapshot_confidence_check check (confidence in ('low', 'medium', 'high')),
  constraint intelligence_snapshot_hash_check check (payload_hash ~ '^[0-9a-f]{64}$'),
  constraint intelligence_snapshot_version_check check (
    policy_version = 'kryvio-intelligence-v1'
    and schema_version = 1
    and result_version >= 1
  ),
  constraint intelligence_snapshot_dates_check check (expires_at > generated_at),
  unique (user_id, environment_key, result_version)
);

create index if not exists intelligence_snapshots_latest_idx
  on public.intelligence_snapshots (user_id, environment_key, result_version desc);

create table if not exists public.kryvio_knowledge_entries (
  id uuid primary key default gen_random_uuid(),
  knowledge_key text not null,
  domain text not null,
  title text not null,
  claim text not null,
  source_label text not null,
  source_type text not null,
  publication_date date not null,
  reviewed_at timestamptz not null,
  reviewer_state text not null,
  canonical_locale text not null,
  applicable_population jsonb not null default '[]'::jsonb,
  limitations jsonb not null default '[]'::jsonb,
  confidence text not null,
  expires_at timestamptz,
  content_hash text not null,
  status text not null,
  visibility text not null,
  user_id uuid references auth.users(id) on delete cascade,
  environment_key text,
  version integer not null,
  created_at timestamptz not null default statement_timestamp(),
  constraint kryvio_knowledge_key_check check (knowledge_key ~ '^[A-Za-z0-9][A-Za-z0-9:._-]{2,179}$'),
  constraint kryvio_knowledge_domain_check check (domain in ('training_progression', 'training_technique', 'nutrition', 'recovery', 'body_composition', 'product_help', 'privacy', 'safety')),
  constraint kryvio_knowledge_text_check check (
    char_length(title) between 1 and 240
    and char_length(claim) between 1 and 4000
    and char_length(source_label) between 1 and 500
  ),
  constraint kryvio_knowledge_source_check check (source_type in ('product_contract', 'approved_reference', 'official_guidance')),
  constraint kryvio_knowledge_reviewer_check check (reviewer_state in ('reviewed', 'pending', 'rejected')),
  constraint kryvio_knowledge_locale_check check (canonical_locale in ('de', 'en', 'tr')),
  constraint kryvio_knowledge_arrays_check check (
    jsonb_typeof(applicable_population) = 'array'
    and jsonb_typeof(limitations) = 'array'
    and octet_length(applicable_population::text) <= 4096
    and octet_length(limitations::text) <= 4096
  ),
  constraint kryvio_knowledge_confidence_check check (confidence in ('low', 'medium', 'high')),
  constraint kryvio_knowledge_status_check check (status in ('approved', 'draft', 'outdated', 'rejected')),
  constraint kryvio_knowledge_visibility_check check (visibility in ('public', 'private')),
  constraint kryvio_knowledge_scope_check check (
    (visibility = 'public' and user_id is null and environment_key is null)
    or (visibility = 'private' and user_id is not null and environment_key in ('production', 'preview', 'development', 'test', 'local'))
  ),
  constraint kryvio_knowledge_hash_check check (content_hash ~ '^[0-9a-f]{64}$'),
  constraint kryvio_knowledge_version_check check (version >= 1),
  unique (knowledge_key, version, user_id, environment_key)
);

create index if not exists kryvio_knowledge_retrieval_idx
  on public.kryvio_knowledge_entries (domain, status, reviewed_at desc);

create table if not exists public.intelligence_policy_registry (
  id uuid primary key default gen_random_uuid(),
  policy_id text not null,
  version text not null,
  code_hash text not null,
  evaluation_result_id text not null,
  intended_scope jsonb not null,
  prohibited_scope jsonb not null,
  status text not null,
  rollback_target text,
  approved_at timestamptz,
  created_at timestamptz not null default statement_timestamp(),
  schema_version smallint not null,
  constraint intelligence_policy_registry_id_check check (policy_id ~ '^[a-z0-9][a-z0-9_.-]{1,119}$'),
  constraint intelligence_policy_registry_hash_check check (code_hash ~ '^[0-9a-f]{64}$'),
  constraint intelligence_policy_registry_scope_check check (jsonb_typeof(intended_scope) = 'array' and jsonb_typeof(prohibited_scope) = 'array'),
  constraint intelligence_policy_registry_status_check check (status in ('draft', 'shadow', 'preview', 'production', 'retired')),
  constraint intelligence_policy_registry_version_check check (schema_version = 1),
  unique (policy_id, version)
);

create table if not exists public.intelligence_model_registry (
  id uuid primary key default gen_random_uuid(),
  model_id text not null,
  model_family text not null,
  version text not null,
  feature_schema text not null,
  label_schema text not null,
  training_dataset_version text,
  training_code_hash text,
  artifact_hash text,
  evaluation_result_id text not null,
  calibration_result_id text,
  intended_scope jsonb not null,
  prohibited_scope jsonb not null,
  status text not null,
  rollback_target text,
  approved_at timestamptz,
  created_at timestamptz not null default statement_timestamp(),
  schema_version smallint not null,
  constraint intelligence_model_registry_id_check check (model_id ~ '^[a-z0-9][a-z0-9_.-]{1,119}$'),
  constraint intelligence_model_registry_hash_check check (
    (training_code_hash is null or training_code_hash ~ '^[0-9a-f]{64}$')
    and (artifact_hash is null or artifact_hash ~ '^[0-9a-f]{64}$')
  ),
  constraint intelligence_model_registry_scope_check check (jsonb_typeof(intended_scope) = 'array' and jsonb_typeof(prohibited_scope) = 'array'),
  constraint intelligence_model_registry_status_check check (status in ('draft', 'shadow', 'preview', 'production', 'retired')),
  constraint intelligence_model_registry_version_check check (schema_version = 1),
  unique (model_id, version)
);

create table if not exists public.intelligence_audit_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  environment_key text not null,
  object_type text not null,
  object_id text not null,
  event_type text not null,
  actor_type text not null,
  request_id uuid,
  previous_payload_hash text,
  payload_hash text,
  result_version integer not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default statement_timestamp(),
  constraint intelligence_audit_environment_check check (environment_key in ('production', 'preview', 'development', 'test', 'local')),
  constraint intelligence_audit_object_check check (object_type in ('memory', 'exercise_profile', 'decision', 'outcome', 'snapshot', 'knowledge', 'policy', 'model')),
  constraint intelligence_audit_event_check check (event_type in ('created', 'updated', 'rejected', 'expired', 'forgotten', 'confirmed', 'replayed', 'conflict', 'rebuilt', 'retired')),
  constraint intelligence_audit_actor_check check (actor_type in ('user', 'server', 'system', 'owner_review')),
  constraint intelligence_audit_hash_check check (
    (previous_payload_hash is null or previous_payload_hash ~ '^[0-9a-f]{64}$')
    and (payload_hash is null or payload_hash ~ '^[0-9a-f]{64}$')
  ),
  constraint intelligence_audit_metadata_check check (jsonb_typeof(metadata) = 'object' and octet_length(metadata::text) <= 4096),
  constraint intelligence_audit_result_version_check check (result_version >= 1)
);

create unique index if not exists intelligence_audit_request_idx
  on public.intelligence_audit_events (user_id, environment_key, request_id, event_type)
  where request_id is not null;

create index if not exists intelligence_audit_object_idx
  on public.intelligence_audit_events (user_id, environment_key, object_type, object_id, created_at desc);

alter table public.intelligence_memory_entries enable row level security;

alter table public.exercise_response_profiles enable row level security;

alter table public.intelligence_decisions enable row level security;

alter table public.intelligence_outcomes enable row level security;

alter table public.intelligence_snapshots enable row level security;

alter table public.kryvio_knowledge_entries enable row level security;

alter table public.intelligence_policy_registry enable row level security;

alter table public.intelligence_model_registry enable row level security;

alter table public.intelligence_audit_events enable row level security;

revoke all on table public.intelligence_memory_entries from public, anon, authenticated, service_role;

revoke all on table public.exercise_response_profiles from public, anon, authenticated, service_role;

revoke all on table public.intelligence_decisions from public, anon, authenticated, service_role;

revoke all on table public.intelligence_outcomes from public, anon, authenticated, service_role;

revoke all on table public.intelligence_snapshots from public, anon, authenticated, service_role;

revoke all on table public.kryvio_knowledge_entries from public, anon, authenticated, service_role;

revoke all on table public.intelligence_policy_registry from public, anon, authenticated, service_role;

revoke all on table public.intelligence_model_registry from public, anon, authenticated, service_role;

revoke all on table public.intelligence_audit_events from public, anon, authenticated, service_role;

grant select, insert, update on table public.intelligence_memory_entries to service_role;

grant select, insert, update on table public.exercise_response_profiles to service_role;

grant select, insert, update on table public.intelligence_decisions to service_role;

grant select, insert on table public.intelligence_outcomes to service_role;

grant select, insert on table public.intelligence_snapshots to service_role;

grant select, insert, update on table public.kryvio_knowledge_entries to service_role;

grant select, insert, update on table public.intelligence_policy_registry to service_role;

grant select, insert, update on table public.intelligence_model_registry to service_role;

grant select, insert on table public.intelligence_audit_events to service_role;

create or replace function public.v55_record_intelligence_outcome(
  p_user_id uuid,
  p_environment_key text,
  p_decision_key text,
  p_request_id uuid,
  p_idempotency_key text,
  p_payload_hash text,
  p_outcome jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_decision public.intelligence_decisions%rowtype;
  v_existing public.intelligence_outcomes%rowtype;
  v_inserted public.intelligence_outcomes%rowtype;
  v_now timestamptz := statement_timestamp();
begin
  if p_user_id is null or p_request_id is null then
    raise exception 'intelligence_identity_required';
  end if;
  if p_environment_key not in ('production', 'preview', 'development', 'test', 'local') then
    raise exception 'invalid_environment';
  end if;
  if p_decision_key is null or p_decision_key !~ '^[A-Za-z0-9][A-Za-z0-9:._-]{2,179}$' then
    raise exception 'invalid_decision_key';
  end if;
  if p_idempotency_key is null or char_length(p_idempotency_key) not between 8 and 180 then
    raise exception 'idempotency_key_required';
  end if;
  if p_payload_hash is null or p_payload_hash !~ '^[0-9a-f]{64}$' then
    raise exception 'invalid_payload_hash';
  end if;
  if jsonb_typeof(p_outcome) <> 'object' or octet_length(p_outcome::text) > 16384 then
    raise exception 'invalid_outcome_payload';
  end if;
  if p_outcome - array[
    'outcomeId', 'exerciseIdentityKey', 'candidateType', 'resolution',
    'completed', 'targetAchieved', 'reverted', 'occurredAt',
    'decisionPolicyVersion', 'recommendationId', 'recommendationVersion',
    'observedOutcomeQuality', 'sourceEventCursor', 'schemaVersion',
    'learningPolicyVersion'
  ]::text[] <> '{}'::jsonb then
    raise exception 'unknown_outcome_field';
  end if;
  if not (p_outcome ?& array[
    'outcomeId', 'exerciseIdentityKey', 'candidateType', 'resolution',
    'completed', 'targetAchieved', 'reverted', 'occurredAt',
    'decisionPolicyVersion', 'observedOutcomeQuality', 'schemaVersion',
    'learningPolicyVersion'
  ]::text[]) then
    raise exception 'missing_outcome_field';
  end if;
  if p_outcome->>'resolution' not in ('accepted', 'rejected', 'expired')
     or p_outcome->>'observedOutcomeQuality' not in ('complete', 'partial', 'insufficient')
     or jsonb_typeof(p_outcome->'completed') <> 'boolean'
     or jsonb_typeof(p_outcome->'targetAchieved') <> 'boolean'
     or jsonb_typeof(p_outcome->'reverted') <> 'boolean'
     or coalesce((p_outcome->>'schemaVersion')::integer, 0) <> 1
     or p_outcome->>'learningPolicyVersion' <> 'kryvio-outcome-learning-v1'
     or coalesce(p_outcome->>'exerciseIdentityKey', '') !~ '^exercise-v1:[A-Za-z0-9%:._-]+$'
     or char_length(coalesce(p_outcome->>'exerciseIdentityKey', '')) not between 20 and 1024
     or coalesce(p_outcome->>'candidateType', '') !~ '^[a-z][a-z0-9_]{1,79}$' then
    raise exception 'invalid_outcome_contract';
  end if;

  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(
    'v55-outcome:' || p_user_id::text || ':' || p_environment_key || ':' || p_decision_key,
    0
  ));

  select * into v_existing
  from public.intelligence_outcomes
  where user_id = p_user_id
    and environment_key = p_environment_key
    and (request_id = p_request_id or idempotency_key = p_idempotency_key)
  order by created_at asc
  limit 1;

  if found then
    if v_existing.payload_hash <> p_payload_hash then
      raise exception 'outcome_payload_conflict';
    end if;
    return pg_catalog.jsonb_build_object(
      'outcomeId', v_existing.outcome_key,
      'status', 'recorded',
      'resultVersion', v_existing.result_version,
      'replayed', true
    );
  end if;

  select * into v_decision
  from public.intelligence_decisions
  where user_id = p_user_id
    and environment_key = p_environment_key
    and decision_key = p_decision_key
    and status = 'active'
  for update;

  if not found then
    raise exception 'intelligence_decision_not_found';
  end if;
  if v_decision.expires_at <= v_now then
    raise exception 'intelligence_decision_expired';
  end if;
  if v_decision.candidate_type <> p_outcome->>'candidateType'
     or v_decision.policy_version <> p_outcome->>'decisionPolicyVersion'
     or v_decision.recommendation_id is distinct from nullif(p_outcome->>'recommendationId', '')
     or v_decision.recommendation_version is distinct from nullif(p_outcome->>'recommendationVersion', '') then
    raise exception 'stale_intelligence_decision';
  end if;

  insert into public.intelligence_outcomes (
    outcome_key, user_id, environment_key, decision_id, decision_key,
    exercise_identity_key, candidate_type, resolution, completed,
    target_achieved, reverted, observed_outcome_quality, occurred_at,
    recommendation_id, recommendation_version, source_event_cursor,
    request_id, idempotency_key, payload_hash, decision_policy_version,
    learning_policy_version, schema_version, result_version
  ) values (
    p_outcome->>'outcomeId', p_user_id, p_environment_key, v_decision.id, p_decision_key,
    p_outcome->>'exerciseIdentityKey', p_outcome->>'candidateType', p_outcome->>'resolution',
    (p_outcome->>'completed')::boolean, (p_outcome->>'targetAchieved')::boolean,
    (p_outcome->>'reverted')::boolean, p_outcome->>'observedOutcomeQuality',
    (p_outcome->>'occurredAt')::timestamptz, nullif(p_outcome->>'recommendationId', ''),
    nullif(p_outcome->>'recommendationVersion', ''), nullif(p_outcome->>'sourceEventCursor', ''),
    p_request_id, p_idempotency_key, p_payload_hash, p_outcome->>'decisionPolicyVersion',
    p_outcome->>'learningPolicyVersion', 1, 1
  ) returning * into v_inserted;

  insert into public.intelligence_audit_events (
    user_id, environment_key, object_type, object_id, event_type, actor_type,
    request_id, payload_hash, result_version, metadata
  ) values (
    p_user_id, p_environment_key, 'outcome', v_inserted.outcome_key, 'created', 'server',
    p_request_id, p_payload_hash, 1,
    pg_catalog.jsonb_build_object('decisionKey', p_decision_key, 'candidateType', v_inserted.candidate_type)
  );

  return pg_catalog.jsonb_build_object(
    'outcomeId', v_inserted.outcome_key,
    'status', 'recorded',
    'resultVersion', v_inserted.result_version,
    'replayed', false
  );
end;
$$;

create or replace function public.v55_forget_personal_memory(
  p_user_id uuid,
  p_environment_key text,
  p_stable_id text,
  p_expected_result_version integer,
  p_request_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_memory public.intelligence_memory_entries%rowtype;
  v_audit public.intelligence_audit_events%rowtype;
  v_now timestamptz := statement_timestamp();
begin
  if p_user_id is null or p_request_id is null then
    raise exception 'intelligence_identity_required';
  end if;
  if p_environment_key not in ('production', 'preview', 'development', 'test', 'local') then
    raise exception 'invalid_environment';
  end if;

  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(
    'v55-memory:' || p_user_id::text || ':' || p_environment_key || ':' || p_stable_id,
    0
  ));

  select * into v_audit
  from public.intelligence_audit_events
  where user_id = p_user_id
    and environment_key = p_environment_key
    and request_id = p_request_id
    and event_type = 'forgotten';
  if found then
    return pg_catalog.jsonb_build_object('memoryId', v_audit.object_id, 'status', 'forgotten', 'resultVersion', v_audit.result_version, 'replayed', true);
  end if;

  select * into v_memory
  from public.intelligence_memory_entries
  where user_id = p_user_id
    and environment_key = p_environment_key
    and stable_id = p_stable_id
    and status = 'active'
  for update;

  if not found then
    raise exception 'personal_memory_not_found';
  end if;
  if not v_memory.user_editable then
    raise exception 'personal_memory_not_editable';
  end if;
  if v_memory.result_version <> p_expected_result_version then
    raise exception 'stale_personal_memory_version';
  end if;

  update public.intelligence_memory_entries
  set status = 'forgotten', updated_at = v_now, result_version = result_version + 1
  where id = v_memory.id;

  insert into public.intelligence_audit_events (
    user_id, environment_key, object_type, object_id, event_type, actor_type,
    request_id, previous_payload_hash, payload_hash, result_version
  ) values (
    p_user_id, p_environment_key, 'memory', v_memory.stable_id, 'forgotten', 'user',
    p_request_id, v_memory.payload_hash, v_memory.payload_hash, v_memory.result_version + 1
  );

  return pg_catalog.jsonb_build_object('memoryId', v_memory.stable_id, 'status', 'forgotten', 'resultVersion', v_memory.result_version + 1, 'replayed', false);
end;
$$;

create or replace function public.v55_reset_personalization(
  p_user_id uuid,
  p_environment_key text,
  p_request_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_existing public.intelligence_audit_events%rowtype;
  v_count integer := 0;
  v_now timestamptz := statement_timestamp();
begin
  if p_user_id is null or p_request_id is null then
    raise exception 'intelligence_identity_required';
  end if;
  if p_environment_key not in ('production', 'preview', 'development', 'test', 'local') then
    raise exception 'invalid_environment';
  end if;

  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(
    'v55-reset:' || p_user_id::text || ':' || p_environment_key,
    0
  ));

  select * into v_existing
  from public.intelligence_audit_events
  where user_id = p_user_id
    and environment_key = p_environment_key
    and request_id = p_request_id
    and object_type = 'memory'
    and object_id = 'personalization-reset';
  if found then
    return pg_catalog.jsonb_build_object('status', 'reset', 'affected', coalesce((v_existing.metadata->>'affected')::integer, 0), 'replayed', true);
  end if;

  update public.intelligence_memory_entries
  set status = 'forgotten', updated_at = v_now, result_version = result_version + 1
  where user_id = p_user_id
    and environment_key = p_environment_key
    and status = 'active'
    and memory_class not in ('declared', 'constraint');
  get diagnostics v_count = row_count;

  update public.exercise_response_profiles
  set status = 'forgotten',
      updated_at = v_now,
      expires_at = v_now + interval '1 microsecond',
      result_version = result_version + 1
  where user_id = p_user_id
    and environment_key = p_environment_key
    and status = 'active';

  insert into public.intelligence_audit_events (
    user_id, environment_key, object_type, object_id, event_type, actor_type,
    request_id, result_version, metadata
  ) values (
    p_user_id, p_environment_key, 'memory', 'personalization-reset', 'forgotten', 'user',
    p_request_id, 1, pg_catalog.jsonb_build_object('affected', v_count)
  );

  return pg_catalog.jsonb_build_object('status', 'reset', 'affected', v_count, 'replayed', false);
end;
$$;

create or replace function public.v55_correct_personal_memory(
  p_user_id uuid,
  p_environment_key text,
  p_stable_id text,
  p_expected_result_version integer,
  p_request_id uuid,
  p_payload_hash text,
  p_typed_value jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_memory public.intelligence_memory_entries%rowtype;
  v_existing public.intelligence_audit_events%rowtype;
  v_inserted public.intelligence_memory_entries%rowtype;
  v_now timestamptz := statement_timestamp();
begin
  if p_user_id is null or p_request_id is null then
    raise exception 'intelligence_identity_required';
  end if;
  if p_environment_key not in ('production', 'preview', 'development', 'test', 'local') then
    raise exception 'invalid_environment';
  end if;
  if p_stable_id is null or p_stable_id !~ '^[A-Za-z0-9][A-Za-z0-9:._-]{2,179}$' then
    raise exception 'invalid_personal_memory_id';
  end if;
  if p_expected_result_version is null or p_expected_result_version < 1 then
    raise exception 'invalid_personal_memory_version';
  end if;
  if p_payload_hash is null or p_payload_hash !~ '^[0-9a-f]{64}$' then
    raise exception 'invalid_payload_hash';
  end if;
  if jsonb_typeof(p_typed_value) <> 'object'
     or not (p_typed_value ?& array['kind', 'value'])
     or p_typed_value - array['kind', 'value', 'unit']::text[] <> '{}'::jsonb
     or p_typed_value->>'kind' not in ('boolean', 'number', 'enum', 'string_list')
     or octet_length(p_typed_value::text) > 2048 then
    raise exception 'invalid_personal_memory_value';
  end if;
  if (p_typed_value->>'kind' = 'boolean' and jsonb_typeof(p_typed_value->'value') <> 'boolean')
     or (p_typed_value->>'kind' = 'number' and (
       jsonb_typeof(p_typed_value->'value') <> 'number'
       or abs((p_typed_value->>'value')::numeric) > 1000000
     ))
     or (p_typed_value->>'kind' = 'enum' and (
       jsonb_typeof(p_typed_value->'value') <> 'string'
       or p_typed_value->>'value' !~ '^[A-Za-z0-9][A-Za-z0-9:._-]{0,179}$'
     ))
     or (p_typed_value->>'kind' = 'string_list' and (
       jsonb_typeof(p_typed_value->'value') <> 'array'
       or jsonb_array_length(p_typed_value->'value') not between 1 and 20
       or exists (
         select 1
         from pg_catalog.jsonb_array_elements(p_typed_value->'value') as item(value)
         where pg_catalog.jsonb_typeof(item.value) <> 'string'
            or item.value #>> '{}' !~ '^[A-Za-z0-9][A-Za-z0-9:._-]{0,179}$'
       )
     ))
     or (p_typed_value ? 'unit' and p_typed_value->'unit' <> 'null'::jsonb and (
       jsonb_typeof(p_typed_value->'unit') <> 'string'
       or p_typed_value->>'unit' !~ '^[A-Za-z0-9][A-Za-z0-9:._-]{0,39}$'
     )) then
    raise exception 'invalid_personal_memory_value';
  end if;

  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(
    'v55-memory-correction:' || p_user_id::text || ':' || p_environment_key || ':' || p_stable_id,
    0
  ));

  select * into v_existing
  from public.intelligence_audit_events
  where user_id = p_user_id
    and environment_key = p_environment_key
    and request_id = p_request_id
    and object_type = 'memory'
    and object_id = p_stable_id
    and event_type = 'updated';
  if found then
    if v_existing.payload_hash is distinct from p_payload_hash then
      raise exception 'personal_memory_payload_conflict';
    end if;
    return pg_catalog.jsonb_build_object(
      'memoryId', v_existing.object_id,
      'status', 'corrected',
      'resultVersion', v_existing.result_version,
      'replayed', true
    );
  end if;

  select * into v_memory
  from public.intelligence_memory_entries
  where user_id = p_user_id
    and environment_key = p_environment_key
    and stable_id = p_stable_id
    and status = 'active'
  for update;

  if not found then
    raise exception 'personal_memory_not_found';
  end if;
  if not v_memory.user_editable then
    raise exception 'personal_memory_not_editable';
  end if;
  if v_memory.memory_class <> 'inferred' then
    raise exception 'personal_memory_not_correctable';
  end if;
  if v_memory.result_version <> p_expected_result_version then
    raise exception 'stale_personal_memory_version';
  end if;

  update public.intelligence_memory_entries
  set memory_class = 'rejected_inference', status = 'rejected', updated_at = v_now
  where id = v_memory.id;

  insert into public.intelligence_memory_entries (
    user_id, environment_key, stable_id, memory_class, category, memory_key,
    typed_value, source_kind, source_reference_id, evidence_ids, confidence,
    status, created_at, updated_at, expires_at, review_at, user_editable,
    user_visible, sensitivity, source_event_cursor, payload_hash, policy_version,
    schema_version, result_version
  ) values (
    p_user_id, p_environment_key, v_memory.stable_id, 'declared', v_memory.category,
    v_memory.memory_key, p_typed_value, 'user_correction', v_memory.id::text,
    pg_catalog.jsonb_build_array(v_memory.id::text), 'high', 'active', v_now, v_now,
    null, null, true, true, v_memory.sensitivity, v_memory.source_event_cursor,
    p_payload_hash, 'kryvio-personal-memory-v1', 1, v_memory.result_version + 1
  ) returning * into v_inserted;

  insert into public.intelligence_audit_events (
    user_id, environment_key, object_type, object_id, event_type, actor_type,
    request_id, previous_payload_hash, payload_hash, result_version, metadata
  ) values (
    p_user_id, p_environment_key, 'memory', v_memory.stable_id, 'updated', 'user',
    p_request_id, v_memory.payload_hash, p_payload_hash, v_inserted.result_version,
    pg_catalog.jsonb_build_object('action', 'corrected_inference', 'previousMemoryId', v_memory.id::text)
  );

  return pg_catalog.jsonb_build_object(
    'memoryId', v_inserted.stable_id,
    'status', 'corrected',
    'resultVersion', v_inserted.result_version,
    'replayed', false
  );
end;
$$;

create or replace function public.v55_set_personalization_enabled(
  p_user_id uuid,
  p_environment_key text,
  p_enabled boolean,
  p_request_id uuid,
  p_payload_hash text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_control public.intelligence_memory_entries%rowtype;
  v_existing public.intelligence_audit_events%rowtype;
  v_inserted public.intelligence_memory_entries%rowtype;
  v_next_version integer := 1;
  v_now timestamptz := statement_timestamp();
begin
  if p_user_id is null or p_request_id is null or p_enabled is null then
    raise exception 'intelligence_identity_required';
  end if;
  if p_environment_key not in ('production', 'preview', 'development', 'test', 'local') then
    raise exception 'invalid_environment';
  end if;
  if p_payload_hash is null or p_payload_hash !~ '^[0-9a-f]{64}$' then
    raise exception 'invalid_payload_hash';
  end if;

  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(
    'v55-personalization-control:' || p_user_id::text || ':' || p_environment_key,
    0
  ));

  select * into v_existing
  from public.intelligence_audit_events
  where user_id = p_user_id
    and environment_key = p_environment_key
    and request_id = p_request_id
    and object_type = 'memory'
    and object_id = 'personalization-control'
    and event_type = 'updated';
  if found then
    if v_existing.payload_hash is distinct from p_payload_hash then
      raise exception 'personalization_control_payload_conflict';
    end if;
    return pg_catalog.jsonb_build_object(
      'enabled', (v_existing.metadata->>'enabled')::boolean,
      'resultVersion', v_existing.result_version,
      'replayed', true
    );
  end if;

  select * into v_control
  from public.intelligence_memory_entries
  where user_id = p_user_id
    and environment_key = p_environment_key
    and memory_key = 'personalization_enabled'
    and status = 'active'
  for update;

  if found then
    v_next_version := v_control.result_version;
    if v_control.typed_value <> pg_catalog.jsonb_build_object('kind', 'boolean', 'value', p_enabled) then
      v_next_version := v_control.result_version + 1;
      update public.intelligence_memory_entries
      set status = 'superseded', updated_at = v_now
      where id = v_control.id;
    end if;
  end if;

  if not found or v_next_version > v_control.result_version then
    insert into public.intelligence_memory_entries (
      user_id, environment_key, stable_id, memory_class, category, memory_key,
      typed_value, source_kind, source_reference_id, evidence_ids, confidence,
      status, created_at, updated_at, expires_at, review_at, user_editable,
      user_visible, sensitivity, source_event_cursor, payload_hash, policy_version,
      schema_version, result_version
    ) values (
      p_user_id, p_environment_key, 'personalization-control', 'declared', 'product',
      'personalization_enabled', pg_catalog.jsonb_build_object('kind', 'boolean', 'value', p_enabled),
      'explicit_user', null, '[]'::jsonb, 'high', 'active', v_now, v_now, null, null,
      true, true, 'private', null, p_payload_hash, 'kryvio-personal-memory-v1', 1,
      v_next_version
    ) returning * into v_inserted;
  else
    v_inserted := v_control;
  end if;

  insert into public.intelligence_audit_events (
    user_id, environment_key, object_type, object_id, event_type, actor_type,
    request_id, previous_payload_hash, payload_hash, result_version, metadata
  ) values (
    p_user_id, p_environment_key, 'memory', 'personalization-control', 'updated', 'user',
    p_request_id, v_control.payload_hash, p_payload_hash, v_inserted.result_version,
    pg_catalog.jsonb_build_object('action', 'personalization_control', 'enabled', p_enabled)
  );

  return pg_catalog.jsonb_build_object(
    'enabled', p_enabled,
    'resultVersion', v_inserted.result_version,
    'replayed', false
  );
end;
$$;

revoke all on function public.v55_record_intelligence_outcome(uuid, text, text, uuid, text, text, jsonb) from public, anon, authenticated, service_role;

revoke all on function public.v55_forget_personal_memory(uuid, text, text, integer, uuid) from public, anon, authenticated, service_role;

revoke all on function public.v55_reset_personalization(uuid, text, uuid) from public, anon, authenticated, service_role;

revoke all on function public.v55_correct_personal_memory(uuid, text, text, integer, uuid, text, jsonb) from public, anon, authenticated, service_role;

revoke all on function public.v55_set_personalization_enabled(uuid, text, boolean, uuid, text) from public, anon, authenticated, service_role;

grant execute on function public.v55_record_intelligence_outcome(uuid, text, text, uuid, text, text, jsonb) to service_role;

grant execute on function public.v55_forget_personal_memory(uuid, text, text, integer, uuid) to service_role;

grant execute on function public.v55_reset_personalization(uuid, text, uuid) to service_role;

grant execute on function public.v55_correct_personal_memory(uuid, text, text, integer, uuid, text, jsonb) to service_role;

grant execute on function public.v55_set_personalization_enabled(uuid, text, boolean, uuid, text) to service_role;

-- END VERIFIED PREVIEW DELTA: 20260804212243_kryvio_intelligence_v1


-- BEGIN VERIFIED PREVIEW DELTA: 20260808160000_kryvio_knowledge_user_scope_index

create index if not exists kryvio_knowledge_user_scope_retrieval_idx
  on public.kryvio_knowledge_entries (
    user_id,
    environment_key,
    domain,
    status,
    reviewer_state,
    visibility,
    reviewed_at desc
  );

-- END VERIFIED PREVIEW DELTA: 20260808160000_kryvio_knowledge_user_scope_index


-- BEGIN EXISTING SECURITY DEFINER SEARCH PATH HARDENING
-- Every referenced relation in these established functions is already schema-qualified.
alter function public.v35_beta_access() set search_path = '';
alter function public.v35_enforce_beta_invite_limit() set search_path = '';
alter function public.v37_confirm_meal_review(uuid, jsonb, jsonb) set search_path = '';
alter function public.v37_consume_ai_quota(uuid, text, uuid, integer, integer) set search_path = '';
alter function public.v38_confirm_meal_log(uuid, jsonb, jsonb) set search_path = '';
alter function public.v40_complete_onboarding(uuid, jsonb, jsonb, jsonb, jsonb, jsonb, jsonb) set search_path = '';
alter function public.v41_complete_onboarding(uuid, jsonb, jsonb, jsonb, jsonb, jsonb, jsonb) set search_path = '';
alter function public.v42_resolve_coach_action(uuid, text, text) set search_path = '';
alter function public.v47_consume_ai_quota(uuid, text, uuid, integer, integer) set search_path = '';

do $migration$
begin
  if pg_catalog.to_regprocedure('public.search_kryvio_users(text)') is not null then
    execute 'alter function public.search_kryvio_users(text) set search_path = ''''';
  end if;
end;
$migration$;
-- END EXISTING SECURITY DEFINER SEARCH PATH HARDENING

-- BEGIN WEB BILLING EVENT ORDERING AND IDEMPOTENCY
alter table public.stripe_events
  add column if not exists provider_created_at timestamptz,
  add column if not exists provider_environment_key text not null default 'legacy',
  add column if not exists processing_started_at timestamptz,
  add column if not exists attempt_count integer not null default 0,
  add column if not exists last_error_code text;

alter table public.stripe_events
  drop constraint if exists stripe_events_provider_environment_key_check;

alter table public.stripe_events
  add constraint stripe_events_provider_environment_key_check
  check (provider_environment_key in ('legacy', 'production', 'preview', 'development', 'test', 'local'));

alter table public.stripe_events
  drop constraint if exists stripe_events_attempt_count_check;

alter table public.stripe_events
  add constraint stripe_events_attempt_count_check
  check (attempt_count >= 0);

create index if not exists stripe_events_environment_created_idx
  on public.stripe_events (provider_environment_key, provider_created_at desc, id);

alter table public.subscriptions
  add column if not exists provider_event_id text,
  add column if not exists provider_event_created_at timestamptz,
  add column if not exists provider_environment_key text,
  add column if not exists provider_event_version bigint not null default 0;

alter table public.subscriptions
  drop constraint if exists subscriptions_provider_environment_key_check;

alter table public.subscriptions
  add constraint subscriptions_provider_environment_key_check
  check (
    provider_environment_key is null
    or provider_environment_key in ('legacy', 'production', 'preview', 'development', 'test', 'local')
  );

create unique index if not exists subscriptions_stripe_customer_unique_idx
  on public.subscriptions (stripe_customer_id)
  where stripe_customer_id is not null;

create unique index if not exists subscriptions_stripe_subscription_unique_idx
  on public.subscriptions (stripe_subscription_id)
  where stripe_subscription_id is not null;

create index if not exists subscriptions_provider_event_order_idx
  on public.subscriptions (provider_environment_key, provider_event_created_at desc, provider_event_id)
  where provider_event_id is not null;

create or replace function public.v56_claim_stripe_event(
  p_event_id text,
  p_event_type text,
  p_livemode boolean,
  p_payload_version text,
  p_provider_created_at timestamptz,
  p_environment_key text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_event public.stripe_events%rowtype;
  v_attempt_count integer;
begin
  if p_event_id is null or pg_catalog.btrim(p_event_id) = ''
    or p_event_type is null or pg_catalog.btrim(p_event_type) = ''
    or p_provider_created_at is null
    or p_environment_key not in ('production', 'preview', 'development', 'test', 'local')
  then
    raise exception 'stripe_event_invalid' using errcode = '22023';
  end if;

  if (p_livemode and p_environment_key <> 'production')
    or (not p_livemode and p_environment_key = 'production')
  then
    raise exception 'stripe_event_environment_mismatch' using errcode = '22023';
  end if;

  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended('stripe:event:' || p_event_id, 0)
  );

  insert into public.stripe_events (
    id,
    event_type,
    livemode,
    payload_version,
    provider_created_at,
    provider_environment_key
  )
  values (
    p_event_id,
    p_event_type,
    p_livemode,
    p_payload_version,
    p_provider_created_at,
    p_environment_key
  )
  on conflict (id) do nothing;

  select *
  into v_event
  from public.stripe_events
  where id = p_event_id
  for update;

  if not found
    or v_event.event_type is distinct from p_event_type
    or v_event.livemode is distinct from p_livemode
    or v_event.payload_version is distinct from p_payload_version
    or v_event.provider_created_at is distinct from p_provider_created_at
    or v_event.provider_environment_key is distinct from p_environment_key
  then
    raise exception 'stripe_event_replay_conflict' using errcode = '22023';
  end if;

  if v_event.processed_at is not null then
    return pg_catalog.jsonb_build_object(
      'claimed', false,
      'reason', 'processed',
      'attemptCount', v_event.attempt_count
    );
  end if;

  if v_event.processing_started_at is not null
    and v_event.processing_started_at > pg_catalog.clock_timestamp() - interval '5 minutes'
  then
    return pg_catalog.jsonb_build_object(
      'claimed', false,
      'reason', 'busy',
      'attemptCount', v_event.attempt_count
    );
  end if;

  update public.stripe_events
  set processing_started_at = pg_catalog.clock_timestamp(),
      attempt_count = attempt_count + 1,
      failed_at = null,
      last_error_code = null
  where id = p_event_id
  returning attempt_count into v_attempt_count;

  return pg_catalog.jsonb_build_object(
    'claimed', true,
    'reason', 'claimed',
    'attemptCount', v_attempt_count
  );
end;
$$;

create or replace function public.v56_finish_stripe_event(
  p_event_id text,
  p_succeeded boolean,
  p_error_code text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_row_count integer;
begin
  if p_event_id is null or pg_catalog.btrim(p_event_id) = '' then
    raise exception 'stripe_event_invalid' using errcode = '22023';
  end if;

  if not p_succeeded and (
    p_error_code is null
    or pg_catalog.char_length(p_error_code) > 64
    or p_error_code !~ '^[a-z0-9_]+$'
  ) then
    raise exception 'stripe_event_error_code_invalid' using errcode = '22023';
  end if;

  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended('stripe:event:' || p_event_id, 0)
  );

  update public.stripe_events
  set processed_at = case when p_succeeded then pg_catalog.clock_timestamp() else processed_at end,
      failed_at = case when p_succeeded then null else pg_catalog.clock_timestamp() end,
      processing_started_at = null,
      last_error_code = case when p_succeeded then null else p_error_code end
  where id = p_event_id
    and processed_at is null;

  get diagnostics v_row_count = row_count;
  if v_row_count = 0 then
    if exists (
      select 1 from public.stripe_events
      where id = p_event_id and processed_at is not null
    ) then
      return pg_catalog.jsonb_build_object('finished', true, 'duplicate', true);
    end if;
    raise exception 'stripe_event_not_claimed' using errcode = 'P0002';
  end if;

  return pg_catalog.jsonb_build_object('finished', true, 'duplicate', false);
end;
$$;

create or replace function public.v56_apply_stripe_subscription_event(
  p_user_id uuid,
  p_plan text,
  p_status text,
  p_customer_id text,
  p_subscription_id text,
  p_price_id text,
  p_billing_period text,
  p_cancel_at_period_end boolean,
  p_current_period_end timestamptz,
  p_event_id text,
  p_event_created_at timestamptz,
  p_environment_key text,
  p_verified_at timestamptz
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_conflicting_user uuid;
  v_result_version bigint;
begin
  if p_user_id is null
    or p_plan not in ('pro', 'ultra')
    or p_status is null or pg_catalog.btrim(p_status) = ''
    or p_customer_id is null or pg_catalog.btrim(p_customer_id) = ''
    or p_subscription_id is null or pg_catalog.btrim(p_subscription_id) = ''
    or p_price_id is null or pg_catalog.btrim(p_price_id) = ''
    or p_event_id is null or pg_catalog.btrim(p_event_id) = ''
    or p_event_created_at is null
    or p_environment_key not in ('production', 'preview', 'development', 'test', 'local')
    or (p_billing_period is not null and p_billing_period not in ('monthly', 'yearly'))
  then
    raise exception 'stripe_subscription_event_invalid' using errcode = '22023';
  end if;

  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended('stripe:subscription:' || p_subscription_id, 0)
  );

  select user_id
  into v_conflicting_user
  from public.subscriptions
  where user_id <> p_user_id
    and (
      stripe_customer_id = p_customer_id
      or stripe_subscription_id = p_subscription_id
    )
  limit 1
  for update;

  if v_conflicting_user is not null then
    raise exception 'stripe_subscription_account_conflict' using errcode = '23505';
  end if;

  insert into public.subscriptions (
    user_id,
    plan,
    status,
    stripe_customer_id,
    stripe_subscription_id,
    stripe_price_id,
    billing_provider,
    store_product_id,
    store_base_plan_id,
    purchase_token_hash,
    provider_account_id,
    cancel_at_period_end,
    current_period_end,
    verified_at,
    provider_event_id,
    provider_event_created_at,
    provider_environment_key,
    provider_event_version,
    updated_at
  )
  values (
    p_user_id,
    p_plan,
    p_status,
    p_customer_id,
    p_subscription_id,
    p_price_id,
    'stripe',
    p_price_id,
    p_billing_period,
    null,
    p_customer_id,
    p_cancel_at_period_end,
    p_current_period_end,
    coalesce(p_verified_at, pg_catalog.clock_timestamp()),
    p_event_id,
    p_event_created_at,
    p_environment_key,
    1,
    pg_catalog.clock_timestamp()
  )
  on conflict (user_id) do update
  set plan = excluded.plan,
      status = excluded.status,
      stripe_customer_id = excluded.stripe_customer_id,
      stripe_subscription_id = excluded.stripe_subscription_id,
      stripe_price_id = excluded.stripe_price_id,
      billing_provider = excluded.billing_provider,
      store_product_id = excluded.store_product_id,
      store_base_plan_id = excluded.store_base_plan_id,
      purchase_token_hash = null,
      provider_account_id = excluded.provider_account_id,
      cancel_at_period_end = excluded.cancel_at_period_end,
      current_period_end = excluded.current_period_end,
      verified_at = excluded.verified_at,
      provider_event_id = excluded.provider_event_id,
      provider_event_created_at = excluded.provider_event_created_at,
      provider_environment_key = excluded.provider_environment_key,
      provider_event_version = public.subscriptions.provider_event_version + 1,
      updated_at = excluded.updated_at
  where public.subscriptions.provider_event_created_at is null
    or excluded.provider_event_created_at > public.subscriptions.provider_event_created_at
    or (
      excluded.provider_event_created_at = public.subscriptions.provider_event_created_at
      and excluded.provider_event_id > coalesce(public.subscriptions.provider_event_id, '')
    )
  returning provider_event_version into v_result_version;

  if found then
    return pg_catalog.jsonb_build_object(
      'applied', true,
      'resultVersion', v_result_version
    );
  end if;

  select provider_event_version
  into v_result_version
  from public.subscriptions
  where user_id = p_user_id;

  return pg_catalog.jsonb_build_object(
    'applied', false,
    'reason', 'stale_event',
    'resultVersion', v_result_version
  );
end;
$$;

revoke all on function public.v56_claim_stripe_event(text, text, boolean, text, timestamptz, text)
  from public, anon, authenticated;
revoke all on function public.v56_finish_stripe_event(text, boolean, text)
  from public, anon, authenticated;
revoke all on function public.v56_apply_stripe_subscription_event(
  uuid, text, text, text, text, text, text, boolean, timestamptz, text, timestamptz, text, timestamptz
) from public, anon, authenticated;

grant execute on function public.v56_claim_stripe_event(text, text, boolean, text, timestamptz, text)
  to service_role;
grant execute on function public.v56_finish_stripe_event(text, boolean, text)
  to service_role;
grant execute on function public.v56_apply_stripe_subscription_event(
  uuid, text, text, text, text, text, text, boolean, timestamptz, text, timestamptz, text, timestamptz
) to service_role;

comment on function public.v56_claim_stripe_event(text, text, boolean, text, timestamptz, text)
  is 'Claims an immutable Stripe event for bounded, retry-safe service processing.';
comment on function public.v56_apply_stripe_subscription_event(
  uuid, text, text, text, text, text, text, boolean, timestamptz, text, timestamptz, text, timestamptz
) is 'Applies a verified Stripe subscription snapshot only when its provider event ordering is newer.';
-- END WEB BILLING EVENT ORDERING AND IDEMPOTENCY

commit;
