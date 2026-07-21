-- V39 stores only deterministic meal-composition insights. Photos remain ephemeral.

alter table public.coach_meal_reviews
  add column if not exists composition_insights jsonb not null default '[]'::jsonb;

alter table public.coach_meal_reviews
  drop constraint if exists coach_meal_reviews_composition_insights_array;

alter table public.coach_meal_reviews
  add constraint coach_meal_reviews_composition_insights_array
  check (
    jsonb_typeof(composition_insights) = 'array'
    and jsonb_array_length(composition_insights) <= 8
  );

comment on column public.coach_meal_reviews.composition_insights is
  'Deterministic, localized composition signals. Never contains photos or free-form coach input.';

revoke all on table public.coach_meal_reviews from public, anon;
grant select on table public.coach_meal_reviews to authenticated;
grant all on table public.coach_meal_reviews to service_role;

notify pgrst, 'reload schema';
