alter table public.recommendations
  add column if not exists source_event text not null default 'bootstrap';

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'recommendations_source_event_check'
  ) then
    alter table public.recommendations
      add constraint recommendations_source_event_check
      check (source_event in ('bootstrap', 'meal', 'weight', 'workout', 'check_in', 'health_sync', 'supplement'));
  end if;
end $$;

create index if not exists recommendations_user_activity_idx
  on public.recommendations (user_id, generated_at desc);

comment on column public.recommendations.source_event is
  'Server-authored trigger for a material recommendation refresh. Used to explain Ultra Activity without exposing health values.';
