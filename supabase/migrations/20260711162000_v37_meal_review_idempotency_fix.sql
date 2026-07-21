-- Serialize confirmations by review id so repeated or concurrent requests cannot create duplicate meals.

create or replace function public.v37_confirm_meal_review(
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
  if p_user_id is null or jsonb_typeof(p_meals) <> 'array' or jsonb_array_length(p_meals) = 0 then
    raise exception 'invalid_meal_review_input';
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
    v_meal_ids := array_append(v_meal_ids, v_meal->>'id');
    insert into public.meals (
      id, user_id, meal, name, brand, barcode, grams, source,
      calories, protein, carbs, fat, fiber, sugar, salt, micros, favorite, created_at
    ) values (
      v_meal->>'id', p_user_id, v_meal->>'meal', v_meal->>'name', nullif(v_meal->>'brand', ''),
      nullif(v_meal->>'barcode', ''), (v_meal->>'grams')::numeric, 'ai_scan',
      (v_meal->>'calories')::numeric, (v_meal->>'protein')::numeric,
      (v_meal->>'carbs')::numeric, (v_meal->>'fat')::numeric,
      coalesce((v_meal->>'fiber')::numeric, 0), coalesce((v_meal->>'sugar')::numeric, 0),
      coalesce((v_meal->>'salt')::numeric, 0), '{}'::jsonb, false, now()
    );

    if coalesce(v_meal->>'normalizedFoodKey', '') <> '' then
      insert into public.food_scan_corrections (
        id, user_id, normalized_food_key, locale, estimated_grams, confirmed_grams,
        estimated_nutrition, confirmed_nutrition, source_food_id, nutrition_source, created_at
      ) values (
        gen_random_uuid(), p_user_id, v_meal->>'normalizedFoodKey', coalesce(p_review->>'locale', 'de'),
        coalesce((v_meal->>'estimatedGrams')::numeric, (v_meal->>'grams')::numeric),
        (v_meal->>'grams')::numeric, coalesce(v_meal->'estimatedNutrition', '{}'::jsonb),
        coalesce(v_meal->'confirmedNutrition', '{}'::jsonb), nullif(v_meal->>'sourceFoodId', ''),
        nullif(v_meal->>'nutritionSource', ''), now()
      );
    end if;
  end loop;

  insert into public.coach_meal_reviews (
    id, user_id, date_key, meal_type, score, score_low, score_high,
    confidence, reference_coverage, breakdown, totals, gaps, reasons,
    suggestions, meal_ids, source, confirmed_at
  ) values (
    v_review_id, p_user_id, (p_review->>'dateKey')::date, p_review->>'mealType',
    nullif(p_review->>'score', '')::numeric, nullif(p_review->>'scoreLow', '')::numeric,
    nullif(p_review->>'scoreHigh', '')::numeric, (p_review->>'confidence')::numeric,
    (p_review->>'referenceCoverage')::numeric, coalesce(p_review->'breakdown', '{}'::jsonb),
    coalesce(p_review->'totals', '{}'::jsonb), coalesce(p_review->'gaps', '{}'::jsonb),
    coalesce(array(select jsonb_array_elements_text(p_review->'reasons')), '{}'::text[]),
    coalesce(p_review->'suggestions', '[]'::jsonb), v_meal_ids, 'coach_meal_review', now()
  );

  return v_review_id;
end;
$$;

revoke all on function public.v37_confirm_meal_review(uuid, jsonb, jsonb) from public, anon, authenticated;
grant execute on function public.v37_confirm_meal_review(uuid, jsonb, jsonb) to service_role;
