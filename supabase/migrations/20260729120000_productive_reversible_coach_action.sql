-- Kryvio V50: one server-authoritative, reversible Coach mutation.
-- This migration is additive and must be applied to Preview only after separate owner approval.

begin;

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
set search_path = pg_catalog, public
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
set search_path = pg_catalog, public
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

commit;
