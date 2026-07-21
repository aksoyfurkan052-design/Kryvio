-- V38 additive nutrition references and atomic meal confirmation.

alter table public.meals add column if not exists nutrition_reference jsonb not null default '{}'::jsonb;
alter table public.meals add column if not exists source_food_id text;
alter table public.meals add column if not exists nutrition_source text;
alter table public.meals add column if not exists nutrition_quality text;
alter table public.meals add column if not exists data_age date;
alter table public.meals add column if not exists meal_review_id uuid references public.coach_meal_reviews(id) on delete set null;
alter table public.meals add column if not exists updated_at timestamptz not null default now();
alter table public.coach_meal_reviews add column if not exists updated_at timestamptz not null default now();

create index if not exists meals_user_created_v38_idx on public.meals (user_id, created_at desc);
create index if not exists meals_user_review_v38_idx on public.meals (user_id, meal_review_id) where meal_review_id is not null;
create index if not exists meals_user_source_food_v38_idx on public.meals (user_id, source_food_id) where source_food_id is not null;

drop trigger if exists meals_updated_at on public.meals;
create trigger meals_updated_at before update on public.meals for each row execute function public.v29_set_updated_at();

create or replace function public.v38_confirm_meal_log(
  p_user_id uuid,
  p_review jsonb,
  p_meals jsonb
)
returns uuid
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_review_id uuid := coalesce((p_review->>'id')::uuid, gen_random_uuid());
  v_meal jsonb;
  v_meal_ids text[] := '{}'::text[];
begin
  if p_user_id is null
     or jsonb_typeof(p_meals) <> 'array'
     or jsonb_array_length(p_meals) < 1
     or jsonb_array_length(p_meals) > 8 then
    raise exception 'invalid_meal_log_input';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(v_review_id::text, 0));

  if exists (
    select 1 from public.coach_meal_reviews r
    where r.id = v_review_id and r.user_id = p_user_id
  ) then
    return v_review_id;
  end if;

  if exists (select 1 from public.coach_meal_reviews r where r.id = v_review_id) then
    raise exception 'meal_review_id_conflict';
  end if;

  for v_meal in select * from jsonb_array_elements(p_meals)
  loop
    if coalesce(v_meal->>'id', '') = '' or coalesce(v_meal->>'name', '') = '' then
      raise exception 'invalid_meal_item';
    end if;
    v_meal_ids := array_append(v_meal_ids, v_meal->>'id');
  end loop;

  insert into public.coach_meal_reviews (
    id, user_id, date_key, meal_type, score, score_low, score_high,
    confidence, reference_coverage, breakdown, totals, gaps, reasons,
    suggestions, meal_ids, source, confirmed_at, created_at, updated_at
  ) values (
    v_review_id, p_user_id, (p_review->>'dateKey')::date, p_review->>'mealType',
    nullif(p_review->>'score', '')::numeric, nullif(p_review->>'scoreLow', '')::numeric,
    nullif(p_review->>'scoreHigh', '')::numeric, (p_review->>'confidence')::numeric,
    (p_review->>'referenceCoverage')::numeric, coalesce(p_review->'breakdown', '{}'::jsonb),
    coalesce(p_review->'totals', '{}'::jsonb), coalesce(p_review->'gaps', '{}'::jsonb),
    coalesce(array(select jsonb_array_elements_text(coalesce(p_review->'reasons', '[]'::jsonb))), '{}'::text[]),
    coalesce(p_review->'suggestions', '[]'::jsonb), v_meal_ids, 'fuel_intelligence', now(), now(), now()
  );

  for v_meal in select * from jsonb_array_elements(p_meals)
  loop
    insert into public.meals (
      id, user_id, meal, name, brand, barcode, grams, source,
      calories, protein, carbs, fat, fiber, sugar, salt, micros, favorite,
      nutrition_reference, source_food_id, nutrition_source, nutrition_quality,
      data_age, meal_review_id, created_at, updated_at
    ) values (
      v_meal->>'id', p_user_id, p_review->>'mealType', left(v_meal->>'name', 120),
      nullif(left(coalesce(v_meal->>'brand', ''), 120), ''), nullif(left(coalesce(v_meal->>'barcode', ''), 32), ''),
      (v_meal->>'grams')::numeric, coalesce(nullif(v_meal->>'source', ''), 'manual'),
      (v_meal->>'calories')::numeric, (v_meal->>'protein')::numeric,
      (v_meal->>'carbs')::numeric, (v_meal->>'fat')::numeric,
      coalesce((v_meal->>'fiber')::numeric, 0), coalesce((v_meal->>'sugar')::numeric, 0),
      coalesce((v_meal->>'salt')::numeric, 0), coalesce(v_meal->'micros', '{}'::jsonb), false,
      coalesce(v_meal->'nutritionReference', '{}'::jsonb), nullif(v_meal->>'sourceFoodId', ''),
      nullif(v_meal->>'nutritionSource', ''), nullif(v_meal->>'nutritionQuality', ''),
      nullif(v_meal->>'dataAge', '')::date, v_review_id, now(), now()
    );

    if coalesce(v_meal->>'normalizedFoodKey', '') <> ''
       and nullif(v_meal->>'estimatedGrams', '') is not null then
      insert into public.food_scan_corrections (
        id, user_id, normalized_food_key, locale, estimated_grams, confirmed_grams,
        estimated_nutrition, confirmed_nutrition, source_food_id, nutrition_source, created_at
      ) values (
        gen_random_uuid(), p_user_id, v_meal->>'normalizedFoodKey', coalesce(p_review->>'locale', 'de'),
        (v_meal->>'estimatedGrams')::numeric, (v_meal->>'grams')::numeric,
        coalesce(v_meal->'estimatedNutrition', '{}'::jsonb), coalesce(v_meal->'confirmedNutrition', '{}'::jsonb),
        nullif(v_meal->>'sourceFoodId', ''), nullif(v_meal->>'nutritionSource', ''), now()
      );
    end if;
  end loop;

  return v_review_id;
end;
$$;

revoke all on function public.v38_confirm_meal_log(uuid, jsonb, jsonb) from public, anon, authenticated;
grant execute on function public.v38_confirm_meal_log(uuid, jsonb, jsonb) to service_role;
