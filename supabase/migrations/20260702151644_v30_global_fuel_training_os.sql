-- Kryvio V30: reusable workout templates and explicit session lifecycle.

create table if not exists public.workout_templates (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 120),
  activity_type text not null default 'strength' check (activity_type in ('strength', 'run', 'ride', 'mobility', 'cardio')),
  type text not null,
  duration_min integer not null default 45 check (duration_min between 1 and 1440),
  exercises jsonb not null default '[]'::jsonb,
  favorite boolean not null default false,
  source text not null default 'user' check (source in ('user', 'onboarding', 'kryvio')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists workout_templates_user_updated_idx on public.workout_templates (user_id, favorite desc, updated_at desc);
alter table public.workout_templates enable row level security;
drop policy if exists workout_templates_select_own on public.workout_templates;
drop policy if exists workout_templates_insert_own on public.workout_templates;
drop policy if exists workout_templates_update_own on public.workout_templates;
drop policy if exists workout_templates_delete_own on public.workout_templates;
create policy workout_templates_select_own on public.workout_templates for select to authenticated using ((select auth.uid()) = user_id);
create policy workout_templates_insert_own on public.workout_templates for insert to authenticated with check ((select auth.uid()) = user_id);
create policy workout_templates_update_own on public.workout_templates for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy workout_templates_delete_own on public.workout_templates for delete to authenticated using ((select auth.uid()) = user_id);
grant select, insert, update, delete on public.workout_templates to authenticated;
drop trigger if exists workout_templates_updated_at on public.workout_templates;
create trigger workout_templates_updated_at before update on public.workout_templates for each row execute function public.v29_set_updated_at();

alter table public.workouts
  add column if not exists template_id text,
  add column if not exists status text not null default 'planned',
  add column if not exists activity_type text not null default 'strength',
  add column if not exists started_at timestamptz,
  add column if not exists paused_at timestamptz,
  add column if not exists ended_at timestamptz,
  add column if not exists elapsed_seconds integer not null default 0,
  add column if not exists metrics jsonb not null default '{}'::jsonb,
  add column if not exists recovery_snapshot jsonb not null default '{}'::jsonb,
  add column if not exists source text not null default 'manual';

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'workouts_template_id_fkey') then
    alter table public.workouts add constraint workouts_template_id_fkey foreign key (template_id) references public.workout_templates(id) on delete set null;
  end if;
  if not exists (select 1 from pg_constraint where conname = 'workouts_status_check') then
    alter table public.workouts add constraint workouts_status_check check (status in ('planned', 'active', 'paused', 'completed', 'canceled'));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'workouts_activity_type_check') then
    alter table public.workouts add constraint workouts_activity_type_check check (activity_type in ('strength', 'run', 'ride', 'mobility', 'cardio'));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'workouts_elapsed_seconds_check') then
    alter table public.workouts add constraint workouts_elapsed_seconds_check check (elapsed_seconds >= 0);
  end if;
end $$;

update public.workouts
set status = case when completed then 'completed' else 'planned' end,
    activity_type = case when type = 'Mobility' then 'mobility' when type = 'Cardio' then 'cardio' else 'strength' end,
    ended_at = case when completed then coalesce(ended_at, updated_at, created_at) else ended_at end
where status = 'planned';

insert into public.workout_templates (id, user_id, name, activity_type, type, duration_min, exercises, favorite, source, created_at, updated_at)
select
  'legacy-template-' || substr(md5(w.user_id::text || ':' || w.id), 1, 24),
  w.user_id,
  w.name,
  w.activity_type,
  w.type,
  w.duration_min,
  w.exercises,
  false,
  'onboarding',
  w.created_at,
  coalesce(w.updated_at, w.created_at)
from public.workouts w
where w.completed = false
on conflict (id) do nothing;

update public.workouts
set status = 'canceled', ended_at = coalesce(ended_at, now()), source = 'onboarding'
where completed = false and status = 'planned';

create unique index if not exists workouts_one_live_session_per_user_idx
  on public.workouts (user_id)
  where status in ('active', 'paused');
create index if not exists workouts_user_status_created_idx on public.workouts (user_id, status, created_at desc);
