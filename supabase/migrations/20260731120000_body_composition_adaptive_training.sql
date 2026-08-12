-- Kryvio V53: private body composition and deterministic adaptive training.
-- Local draft only. Apply only to an isolated Preview project after owner review.

begin;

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

commit;
