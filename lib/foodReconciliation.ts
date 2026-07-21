import type { FoodClarification, FoodScanItemV2, FoodSearchResult, NutritionReference } from "@/lib/types"
import { nutrientProfileFromSearchResult } from "@/lib/nutritionProfile"

export type NutritionValues = Pick<FoodSearchResult, "calories" | "protein" | "carbs" | "fat" | "fiber" | "sugar" | "salt">

export function normalizeFoodKey(value: string) {
  return value
    .trim()
    .toLocaleLowerCase("en")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
}

export function buildNutritionFromReference(reference: NutritionValues, grams: number): NutritionValues {
  const factor = clamp(grams, 0, 3000) / 100
  return {
    calories: round(reference.calories * factor),
    protein: round(reference.protein * factor),
    carbs: round(reference.carbs * factor),
    fat: round(reference.fat * factor),
    fiber: round(reference.fiber * factor),
    sugar: round(reference.sugar * factor),
    salt: round(reference.salt * factor),
  }
}

export function referenceFromSearchResult(result: FoodSearchResult): NutritionReference {
  const nutrientProfile = nutrientProfileFromSearchResult(result)
  const per100g = nutrientProfile.per100g
  return {
    sourceFoodId: result.id,
    source: result.source,
    sourceLabel: result.sourceLabel,
    quality: result.quality,
    per100g: { calories: per100g.calories, protein: per100g.protein, carbs: per100g.carbs, fat: per100g.fat, fiber: per100g.fiber, sugar: per100g.sugar, salt: per100g.salt },
    micros: nutrientProfile.per100g.micros,
    availableNutrients: nutrientProfile.availableNutrients,
    nutrientProfile,
    referenceToken: result.referenceToken,
    visual: result.visual,
  }
}

export function chooseClarification(input: { portionConfidence: number; hiddenIngredientsLikely: boolean; itemCount: number }): FoodClarification | null {
  if (input.hiddenIngredientsLikely) {
    return {
      type: "hidden_ingredients",
      question: "Wurde zusätzlich Öl, Sauce oder Dressing verwendet?",
      options: ["Nein", "Wenig", "Normal", "Viel"],
    }
  }
  if (input.portionConfidence < 0.65) {
    return input.itemCount > 2
      ? { type: "total_weight", question: "Wie groß war die gesamte Portion ungefähr?", options: ["250 g", "400 g", "550 g", "Eigener Wert"] }
      : { type: "portion_size", question: "Wie groß war diese Portion?", options: ["Klein", "Mittel", "Groß", "Eigener Wert"] }
  }
  return null
}

export function applyPersonalPortionPrior(estimatedGrams: number, corrections: Array<{ estimatedGrams: number; confirmedGrams: number }>) {
  const valid = corrections.filter((entry) => entry.estimatedGrams > 0 && entry.confirmedGrams > 0)
  if (valid.length < 3) return round(estimatedGrams)
  const ratios = valid.map((entry) => entry.confirmedGrams / entry.estimatedGrams).sort((a, b) => a - b)
  const middle = Math.floor(ratios.length / 2)
  const median = ratios.length % 2 ? ratios[middle] : (ratios[middle - 1] + ratios[middle]) / 2
  return round(estimatedGrams * clamp(median, 0.7, 1.3))
}

export function reconcileScanItem(item: Omit<FoodScanItemV2, "reference" | "calories" | "protein" | "carbs" | "fat">, match?: FoodSearchResult, confirmedGrams = item.estimatedGrams): FoodScanItemV2 {
  if (!match) return { ...item, calories: 0, protein: 0, carbs: 0, fat: 0 }
  const reference = referenceFromSearchResult(match)
  const nutrition = buildNutritionFromReference(reference.per100g, confirmedGrams)
  return {
    ...item,
    estimatedGrams: confirmedGrams,
    reference,
    referenceToken: reference.referenceToken,
    visual: reference.visual ?? item.visual,
    calories: nutrition.calories,
    protein: nutrition.protein,
    carbs: nutrition.carbs,
    fat: nutrition.fat,
  }
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, Number.isFinite(value) ? value : min))
}

function round(value: number) {
  return Math.round(value * 10) / 10
}
