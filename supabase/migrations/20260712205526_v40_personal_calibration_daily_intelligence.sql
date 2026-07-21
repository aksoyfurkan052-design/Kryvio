-- Kryvio V40: shared calibration, supplement routines, and daily adherence.

create table if not exists public.onboarding_calibrations (
  user_id uuid primary key references auth.users(id) on delete cascade,
  version integer not null default 1 check (version between 1 and 20),
  answers jsonb not null default '{}'::jsonb,
  targets jsonb not null default '{}'::jsonb,
  phases_completed smallint not null default 0 check (phases_completed between 0 and 7),
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint onboarding_calibrations_answers_object check (jsonb_typeof(answers) = 'object'),
  constraint onboarding_calibrations_targets_object check (jsonb_typeof(targets) = 'object')
);

create table if not exists public.supplement_routines (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  template_key text not null default 'custom' check (template_key in ('creatine', 'vitamin_d', 'protein_powder', 'custom')),
  name text not null check (char_length(name) between 1 and 80),
  dose_label text not null default '' check (char_length(dose_label) <= 40),
  reminder_time time without time zone not null default time '15:00',
  reminder_enabled boolean not null default false,
  active boolean not null default true,
  timezone text not null default 'Europe/Vienna' check (char_length(timezone) between 1 and 64),
  sort_order smallint not null default 0 check (sort_order between 0 and 100),
  source text not null default 'user' check (source in ('onboarding', 'user')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, user_id)
);

create table if not exists public.supplement_logs (
  id uuid primary key default gen_random_uuid(),
  routine_id uuid not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  date_key date not null,
  status text not null check (status in ('taken', 'skipped')),
  acted_at timestamptz not null default now(),
  timezone text not null default 'Europe/Vienna' check (char_length(timezone) between 1 and 64),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (routine_id, date_key),
  foreign key (routine_id, user_id) references public.supplement_routines(id, user_id) on delete cascade
);

create index if not exists supplement_routines_user_active_idx on public.supplement_routines (user_id, active, reminder_time);
create index if not exists supplement_logs_user_date_idx on public.supplement_logs (user_id, date_key desc);

alter table public.onboarding_calibrations enable row level security;
alter table public.supplement_routines enable row level security;
alter table public.supplement_logs enable row level security;

drop policy if exists onboarding_calibrations_select_own on public.onboarding_calibrations;
create policy onboarding_calibrations_select_own on public.onboarding_calibrations for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists supplement_routines_select_own on public.supplement_routines;
create policy supplement_routines_select_own on public.supplement_routines for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists supplement_logs_select_own on public.supplement_logs;
create policy supplement_logs_select_own on public.supplement_logs for select to authenticated using ((select auth.uid()) = user_id);

revoke all on table public.onboarding_calibrations, public.supplement_routines, public.supplement_logs from public, anon, authenticated;
grant select on table public.onboarding_calibrations, public.supplement_routines, public.supplement_logs to authenticated;
grant all on table public.onboarding_calibrations, public.supplement_routines, public.supplement_logs to service_role;

drop trigger if exists onboarding_calibrations_updated_at on public.onboarding_calibrations;
create trigger onboarding_calibrations_updated_at before update on public.onboarding_calibrations for each row execute function public.v29_set_updated_at();
drop trigger if exists supplement_routines_updated_at on public.supplement_routines;
create trigger supplement_routines_updated_at before update on public.supplement_routines for each row execute function public.v29_set_updated_at();
drop trigger if exists supplement_logs_updated_at on public.supplement_logs;
create trigger supplement_logs_updated_at before update on public.supplement_logs for each row execute function public.v29_set_updated_at();

create or replace function public.v40_complete_onboarding(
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
begin
  if p_user_id is null
     or jsonb_typeof(p_profile) <> 'object'
     or jsonb_typeof(p_answers) <> 'object'
     or jsonb_typeof(p_targets) <> 'object'
     or jsonb_typeof(p_supplements) <> 'array'
     or jsonb_array_length(p_supplements) > 10
     or jsonb_typeof(p_template) <> 'object'
     or jsonb_typeof(p_decision) <> 'object' then
    raise exception 'invalid_onboarding_input';
  end if;

  perform pg_advisory_xact_lock(hashtextextended('v40-onboarding:' || p_user_id::text, 0));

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

  insert into public.onboarding_calibrations (user_id, version, answers, targets, phases_completed, completed_at, updated_at)
  values (p_user_id, 1, p_answers, p_targets, 7, now(), now())
  on conflict (user_id) do update set version = 1, answers = excluded.answers, targets = excluded.targets,
    phases_completed = 7, completed_at = now(), updated_at = now();

  delete from public.supplement_routines where user_id = p_user_id and source = 'onboarding';
  for v_item in select * from jsonb_array_elements(p_supplements)
  loop
    if exists (
      select 1 from public.supplement_routines r
      where r.id = (v_item->>'id')::uuid and r.user_id <> p_user_id
    ) then
      raise exception 'supplement_id_conflict';
    end if;
    insert into public.supplement_routines (
      id, user_id, template_key, name, dose_label, reminder_time, reminder_enabled,
      active, timezone, sort_order, source, created_at, updated_at
    ) values (
      (v_item->>'id')::uuid, p_user_id, v_item->>'templateKey', left(v_item->>'name', 80),
      left(coalesce(v_item->>'doseLabel', ''), 40), (v_item->>'reminderTime')::time,
      coalesce((v_item->>'reminderEnabled')::boolean, false), true,
      left(coalesce(v_item->>'timezone', 'Europe/Vienna'), 64), v_supplement_count,
      'onboarding', now(), now()
    )
    on conflict (id) do update set name = excluded.name, dose_label = excluded.dose_label,
      reminder_time = excluded.reminder_time, reminder_enabled = excluded.reminder_enabled,
      active = true, timezone = excluded.timezone, sort_order = excluded.sort_order, updated_at = now();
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
    'targets', jsonb_build_object(
      'calories', (p_targets->>'caloriesTarget')::integer,
      'protein', (p_targets->>'proteinTarget')::integer,
      'carbs', (p_targets->>'carbsTarget')::integer,
      'fat', (p_targets->>'fatTarget')::integer
    )
  );
end;
$$;

revoke all on function public.v40_complete_onboarding(uuid, jsonb, jsonb, jsonb, jsonb, jsonb, jsonb) from public, anon, authenticated;
grant execute on function public.v40_complete_onboarding(uuid, jsonb, jsonb, jsonb, jsonb, jsonb, jsonb) to service_role;

comment on table public.onboarding_calibrations is 'Structured non-clinical calibration answers. No diagnoses or medication data.';
comment on table public.supplement_routines is 'User-authored reminder routines. Kryvio does not prescribe doses.';

notify pgrst, 'reload schema';
