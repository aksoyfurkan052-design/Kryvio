import type { NutritionSource, SupportedLocale } from "@kryvio/core"
import type { FoodEntry, FoodSearchResult } from "./types"
import {
  resolveFoodDisplayName,
  type FoodDisplayResolution,
} from "./foodDisplayPolicy"

export function foodSearchDisplay(
  food: FoodSearchResult,
  locale: SupportedLocale,
): FoodDisplayResolution {
  return resolveFoodDisplayName({
    name: food.name,
    source: food.nutrientProfile?.source ?? food.source,
    sourceFoodId: food.nutrientProfile?.sourceFoodId ?? food.id,
    verifiedAlias: food.verifiedDisplayAlias,
  }, locale)
}

export function foodEntryDisplay(
  food: FoodEntry,
  locale: SupportedLocale,
): FoodDisplayResolution {
  return resolveFoodDisplayName({
    name: food.name,
    source: food.nutrientProfile?.source ?? sourceForLegacyFoodEntry(food),
    sourceFoodId: food.nutrientProfile?.sourceFoodId,
  }, locale)
}

export function persistedMealDisplay(
  value: unknown,
  locale: SupportedLocale,
): FoodDisplayResolution {
  const meal = asRecord(value)
  const reference = asRecord(
    meal.nutrition_reference
    ?? meal.nutrient_profile
    ?? meal.nutrientProfile,
  )
  return resolveFoodDisplayName({
    name: text(meal.name),
    source: nutritionSource(reference.source ?? meal.nutrition_source),
    sourceFoodId: text(
      reference.sourceFoodId
      ?? reference.source_food_id
      ?? meal.source_food_id,
    ),
  }, locale)
}

function sourceForLegacyFoodEntry(food: FoodEntry): NutritionSource | null {
  if (food.source === "manual") return "user_entered"
  return null
}

function nutritionSource(value: unknown): NutritionSource | null {
  const source = text(value)
  return [
    "recent",
    "local",
    "open_food_facts",
    "usda",
    "user_entered",
    "user_corrected",
  ].includes(source) ? source as NutritionSource : null
}

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === "object"
    ? value as Record<string, unknown>
    : {}
}

function text(value: unknown) {
  return typeof value === "string" || typeof value === "number"
    ? String(value).trim()
    : ""
}
