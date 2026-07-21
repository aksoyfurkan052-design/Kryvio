-- Kryvio V36: make the recovery loop explainable, server-owned and measurable
-- without adding another recovery table.

alter table public.daily_checkins
  add column if not exists evening_outcome text,
  add column if not exists evening_recorded_at timestamptz;

alter table public.daily_decisions
  add column if not exists alternatives text[] not null default '{}',
  add column if not exists confidence_level text not null default 'low',
  add column if not exists source_event text not null default 'bootstrap',
  add column if not exists acted_at timestamptz,
  add column if not exists completed_at timestamptz,
  add column if not exists outcome text;

alter table public.recovery_daily_states
  add column if not exists confidence_level text not null default 'low',
  add column if not exists missing_signals text[] not null default '{}';

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'daily_checkins_evening_outcome_check') then
    alter table public.daily_checkins add constraint daily_checkins_evening_outcome_check
      check (evening_outcome is null or evening_outcome in ('followed', 'adjusted', 'missed'));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'daily_decisions_confidence_level_check') then
    alter table public.daily_decisions add constraint daily_decisions_confidence_level_check
      check (confidence_level in ('low', 'medium', 'high'));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'daily_decisions_source_event_check') then
    alter table public.daily_decisions add constraint daily_decisions_source_event_check
      check (source_event in ('bootstrap', 'check_in', 'health_sync', 'workout_completed', 'meal_changed', 'manual_recalculate'));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'daily_decisions_outcome_check') then
    alter table public.daily_decisions add constraint daily_decisions_outcome_check
      check (outcome is null or outcome in ('followed', 'adjusted', 'missed'));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'recovery_daily_states_confidence_level_check') then
    alter table public.recovery_daily_states add constraint recovery_daily_states_confidence_level_check
      check (confidence_level in ('low', 'medium', 'high'));
  end if;
end
$$;

update public.daily_decisions
set confidence_level = case when confidence >= 0.75 then 'high' when confidence >= 0.55 then 'medium' else 'low' end;

update public.recovery_daily_states
set confidence_level = case when confidence >= 0.75 then 'high' when confidence >= 0.55 then 'medium' else 'low' end;

create index if not exists daily_decisions_user_acted_idx
  on public.daily_decisions (user_id, acted_at desc)
  where acted_at is not null;

create index if not exists user_events_user_created_idx
  on public.user_events (user_id, created_at desc);

alter table public.user_events enable row level security;
revoke all on table public.user_events from anon;
revoke update, delete, truncate, references, trigger on table public.user_events from authenticated;
grant select, insert on table public.user_events to authenticated;

drop policy if exists user_events_select_own on public.user_events;
drop policy if exists user_events_insert_own on public.user_events;
create policy user_events_select_own on public.user_events
  for select to authenticated using ((select auth.uid()) = user_id);
create policy user_events_insert_own on public.user_events
  for insert to authenticated with check ((select auth.uid()) = user_id);

comment on column public.recovery_daily_states.missing_signals is
  'Signal names only; never raw health measurements.';
comment on column public.daily_decisions.source_event is
  'Deterministic event that caused the daily loop to be recalculated.';
