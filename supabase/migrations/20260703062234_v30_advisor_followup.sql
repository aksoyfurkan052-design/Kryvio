-- Cover the V30 workout-template foreign key used by plan deletion and session history queries.
create index if not exists workouts_template_id_idx on public.workouts (template_id) where template_id is not null;
