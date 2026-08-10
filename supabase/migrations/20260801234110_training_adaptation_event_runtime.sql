-- Kryvio V54: append-only, server-authoritative training adaptation events.
-- Local draft. Remote application requires separate Preview-only owner approval.

begin;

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

commit;
