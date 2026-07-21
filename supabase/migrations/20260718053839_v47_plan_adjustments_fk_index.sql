-- Cover the nullable recommendation foreign key used during recommendation cleanup.

create index if not exists plan_adjustments_recommendation_idx
  on public.plan_adjustments (recommendation_id)
  where recommendation_id is not null;
