-- Kryvio V41: explicit health-data consent and structured supplement quantities.

alter table public.onboarding_calibrations
  add column if not exists health_data_consent boolean not null default false,
  add column if not exists health_data_consent_version text,
  add column if not exists health_data_consented_at timestamptz,
  add column if not exists health_data_consent_withdrawn_at timestamptz;

alter table public.onboarding_calibrations
  drop constraint if exists onboarding_calibrations_health_consent_consistent;
alter table public.onboarding_calibrations
  add constraint onboarding_calibrations_health_consent_consistent check (
    (health_data_consent = false)
    or (health_data_consent_version is not null and health_data_consented_at is not null and health_data_consent_withdrawn_at is null)
  );

alter table public.supplement_routines
  add column if not exists dose_amount numeric(12,3),
  add column if not exists dose_unit text not null default 'mg';

update public.supplement_routines
set
  dose_amount = replace((regexp_match(dose_label, '([0-9]+([.,][0-9]+)?)'))[1], ',', '.')::numeric,
  dose_unit = case
    when lower(dose_label) like '%mcg%' or lower(dose_label) like '%µg%' then 'mcg'
    when lower(dose_label) like '%mg%' then 'mg'
    when lower(dose_label) ~ '[0-9][[:space:]]*g([[:space:]]|$)' then 'g'
    else dose_unit
  end
where dose_amount is null
  and dose_label ~ '[0-9]';

alter table public.supplement_routines
  drop constraint if exists supplement_routines_dose_amount_range,
  drop constraint if exists supplement_routines_dose_unit_allowed;
alter table public.supplement_routines
  add constraint supplement_routines_dose_amount_range check (dose_amount is null or (dose_amount > 0 and dose_amount <= 100000)),
  add constraint supplement_routines_dose_unit_allowed check (dose_unit in ('mg', 'g', 'mcg'));

create or replace function public.v41_complete_onboarding(
  p_user_id uuid,
  p_profile jsonb,
  p_answers jsonb,
  p_targets jsonb,
  p_supplements jsonb,
  p_template jsonb,
  p_decision jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_item jsonb;
  v_supplement_count integer := 0;
  v_date date := coalesce(nullif(p_decision->>'dateKey', '')::date, (timezone('utc', now()))::date);
  v_consent_version text := 'v41-health-personalization-2026-07-13';
  v_dose_amount numeric;
  v_dose_unit text;
begin
  if p_user_id is null
     or jsonb_typeof(p_profile) <> 'object'
     or jsonb_typeof(p_answers) <> 'object'
     or jsonb_typeof(p_targets) <> 'object'
     or jsonb_typeof(p_supplements) <> 'array'
     or jsonb_array_length(p_supplements) > 10
     or jsonb_typeof(p_template) <> 'object'
     or jsonb_typeof(p_decision) <> 'object'
     or coalesce((p_answers->>'healthDataConsent')::boolean, false) is not true then
    raise exception 'invalid_onboarding_input';
  end if;

  perform pg_advisory_xact_lock(hashtextextended('v41-onboarding:' || p_user_id::text, 0));

  insert into public.profiles (
    id, name, age, sex, height_cm, weight_kg, target_weight_kg, activity_level,
    training_experience_months, training_days_per_week, preferred_split, equipment_access,
    injuries, sleep_goal_hours, diet_preference, food_dislikes, food_allergies, goal,
    goal_deadline_weeks, calories_target, protein_target, carbs_target, fat_target,
    water_target, steps_target, locale, onboarding_done, updated_at
  ) values (
    p_user_id, left(p_profile->>'name', 80), (p_profile->>'age')::integer, p_profile->>'sex',
    (p_profile->>'heightCm')::numeric, (p_profile->>'weightKg')::numeric, (p_profile->>'targetWeightKg')::numeric,
    p_profile->>'activityLevel', (p_profile->>'trainingExperienceMonths')::integer,
    (p_profile->>'trainingDaysPerWeek')::integer, p_profile->>'preferredSplit', p_profile->>'equipmentAccess',
    left(coalesce(p_profile->>'limitations', ''), 500), (p_profile->>'sleepGoalHours')::numeric,
    p_profile->>'dietPreference', left(coalesce(p_profile->>'foodDislikes', ''), 500),
    coalesce(array(select jsonb_array_elements_text(coalesce(p_profile->'foodAllergies', '[]'::jsonb))), '{}'::text[]),
    p_profile->>'goal', (p_profile->>'goalDeadlineWeeks')::integer,
    (p_targets->>'caloriesTarget')::integer, (p_targets->>'proteinTarget')::integer,
    (p_targets->>'carbsTarget')::integer, (p_targets->>'fatTarget')::integer,
    (p_targets->>'waterTarget')::numeric, (p_targets->>'stepsTarget')::integer,
    p_profile->>'locale', false, now()
  )
  on conflict (id) do update set
    name = excluded.name, age = excluded.age, sex = excluded.sex, height_cm = excluded.height_cm,
    weight_kg = excluded.weight_kg, target_weight_kg = excluded.target_weight_kg,
    activity_level = excluded.activity_level, training_experience_months = excluded.training_experience_months,
    training_days_per_week = excluded.training_days_per_week, preferred_split = excluded.preferred_split,
    equipment_access = excluded.equipment_access, injuries = excluded.injuries,
    sleep_goal_hours = excluded.sleep_goal_hours, diet_preference = excluded.diet_preference,
    food_dislikes = excluded.food_dislikes, food_allergies = excluded.food_allergies,
    goal = excluded.goal, goal_deadline_weeks = excluded.goal_deadline_weeks,
    calories_target = excluded.calories_target, protein_target = excluded.protein_target,
    carbs_target = excluded.carbs_target, fat_target = excluded.fat_target,
    water_target = excluded.water_target, steps_target = excluded.steps_target,
    locale = excluded.locale, onboarding_done = false, updated_at = now();

  insert into public.settings (user_id, locale, updated_at)
  values (p_user_id, p_profile->>'locale', now())
  on conflict (user_id) do update set locale = excluded.locale, updated_at = now();

  insert into public.onboarding_calibrations (
    user_id, version, answers, targets, phases_completed, completed_at,
    health_data_consent, health_data_consent_version, health_data_consented_at,
    health_data_consent_withdrawn_at, updated_at
  ) values (
    p_user_id, 2, p_answers, p_targets, 7, now(), true, v_consent_version, now(), null, now()
  )
  on conflict (user_id) do update set
    version = 2, answers = excluded.answers, targets = excluded.targets,
    phases_completed = 7, completed_at = now(), health_data_consent = true,
    health_data_consent_version = v_consent_version, health_data_consented_at = now(),
    health_data_consent_withdrawn_at = null, updated_at = now();

  delete from public.supplement_routines where user_id = p_user_id and source = 'onboarding';
  for v_item in select * from jsonb_array_elements(p_supplements)
  loop
    if exists (
      select 1 from public.supplement_routines r
      where r.id = (v_item->>'id')::uuid and r.user_id <> p_user_id
    ) then
      raise exception 'supplement_id_conflict';
    end if;
    v_dose_amount := (v_item->>'doseAmount')::numeric;
    v_dose_unit := v_item->>'doseUnit';
    if v_dose_amount <= 0 or v_dose_amount > 100000 or v_dose_unit not in ('mg', 'g', 'mcg') then
      raise exception 'invalid_supplement_dose';
    end if;
    insert into public.supplement_routines (
      id, user_id, template_key, name, dose_label, dose_amount, dose_unit,
      reminder_time, reminder_enabled, active, timezone, sort_order, source, created_at, updated_at
    ) values (
      (v_item->>'id')::uuid, p_user_id, v_item->>'templateKey', left(v_item->>'name', 80),
      left(v_dose_amount::text || ' ' || v_dose_unit, 40), v_dose_amount, v_dose_unit,
      (v_item->>'reminderTime')::time, coalesce((v_item->>'reminderEnabled')::boolean, false), true,
      left(coalesce(v_item->>'timezone', 'Europe/Vienna'), 64), v_supplement_count,
      'onboarding', now(), now()
    )
    on conflict (id) do update set
      name = excluded.name, dose_label = excluded.dose_label, dose_amount = excluded.dose_amount,
      dose_unit = excluded.dose_unit, reminder_time = excluded.reminder_time,
      reminder_enabled = excluded.reminder_enabled, active = true, timezone = excluded.timezone,
      sort_order = excluded.sort_order, updated_at = now();
    v_supplement_count := v_supplement_count + 1;
  end loop;

  insert into public.workout_templates (id, user_id, name, activity_type, type, duration_min, exercises, favorite, source, created_at, updated_at)
  values (p_template->>'id', p_user_id, p_template->>'name', p_template->>'activity_type', p_template->>'type',
    (p_template->>'duration_min')::integer, coalesce(p_template->'exercises', '[]'::jsonb), true, 'onboarding', now(), now())
  on conflict (id) do update set name = excluded.name, activity_type = excluded.activity_type,
    type = excluded.type, duration_min = excluded.duration_min, exercises = excluded.exercises,
    favorite = true, source = 'onboarding', updated_at = now();

  insert into public.daily_decisions (
    id, user_id, date_key, action, action_label_key, route, reasons, readiness,
    food_gap, workout_suggestion, confidence, generated_at, alternatives, confidence_level, source_event
  ) values (
    'decision-' || p_user_id::text || '-' || v_date::text, p_user_id, v_date,
    p_decision->>'action', p_decision->>'actionLabelKey', p_decision->>'route',
    coalesce(array(select jsonb_array_elements_text(coalesce(p_decision->'reasons', '[]'::jsonb))), '{}'::text[]),
    null, coalesce(p_decision->'foodGap', '{}'::jsonb), coalesce(p_decision->'workoutSuggestion', '{}'::jsonb),
    0.25, now(), coalesce(array(select jsonb_array_elements_text(coalesce(p_decision->'alternatives', '[]'::jsonb))), '{}'::text[]),
    'low', 'bootstrap'
  )
  on conflict (user_id, date_key) do update set action = excluded.action,
    action_label_key = excluded.action_label_key, route = excluded.route, reasons = excluded.reasons,
    food_gap = excluded.food_gap, workout_suggestion = excluded.workout_suggestion,
    confidence = excluded.confidence, generated_at = now(), alternatives = excluded.alternatives,
    confidence_level = 'low', source_event = 'bootstrap';

  update public.profiles set onboarding_done = true, updated_at = now() where id = p_user_id;

  return jsonb_build_object(
    'completed', true,
    'templateCreated', true,
    'supplementCount', v_supplement_count,
    'consentVersion', v_consent_version,
    'targets', jsonb_build_object(
      'calories', (p_targets->>'caloriesTarget')::integer,
      'protein', (p_targets->>'proteinTarget')::integer,
      'carbs', (p_targets->>'carbsTarget')::integer,
      'fat', (p_targets->>'fatTarget')::integer
    )
  );
end;
$$;

revoke all on function public.v41_complete_onboarding(uuid, jsonb, jsonb, jsonb, jsonb, jsonb, jsonb) from public, anon, authenticated;
grant execute on function public.v41_complete_onboarding(uuid, jsonb, jsonb, jsonb, jsonb, jsonb, jsonb) to service_role;

comment on column public.onboarding_calibrations.health_data_consent is 'Explicit opt-in for personalized fitness, nutrition, body-data, recovery, and AI processing.';
comment on column public.supplement_routines.dose_amount is 'User-entered quantity only; Kryvio does not prescribe a dose.';

notify pgrst, 'reload schema';
