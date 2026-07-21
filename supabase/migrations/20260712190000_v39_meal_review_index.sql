-- Cover the meal_review_id foreign key used by V38/V39 review updates.

create index if not exists meals_review_id_v39_idx
  on public.meals (meal_review_id)
  where meal_review_id is not null;
