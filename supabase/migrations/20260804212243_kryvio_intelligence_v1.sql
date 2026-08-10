-- Kryvio Intelligence V1: provider-independent personal memory, deterministic
-- decisions, bounded outcome learning, approved knowledge, and registries.
-- Local additive draft. Remote application requires separate Preview-only owner approval.

begin;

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

commit;
