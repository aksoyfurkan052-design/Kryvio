import {
  createFoodReviewDraft,
  nutrientProfileFromServing,
  type FoodReviewDraft,
  type NutrientAmounts,
  type NutrientKey,
  type NutrientProfile,
  type NutritionQuality,
  type NutritionSource,
} from "@kryvio/core"
import type { FoodEntry, FoodScanItemV2, FoodSearchResult, MealType, MicroNutrients } from "@/lib/types"

export function nutrientAmounts(input: {
  calories?: number
  protein?: number
  carbs?: number
  fat?: number
  fiber?: number
  sugar?: number
  salt?: number
  micros?: Partial<MicroNutrients>
}): NutrientAmounts {
  return {
    calories: finite(input.calories),
    protein: finite(input.protein),
    carbs: finite(input.carbs),
    fat: finite(input.fat),
    fiber: finite(input.fiber),
    sugar: finite(input.sugar),
    salt: finite(input.salt),
    micros: Object.fromEntries(Object.entries(input.micros ?? {}).filter(([, value]) => Number.isFinite(Number(value))).map(([key, value]) => [key, Math.max(0, Number(value))])) as NutrientAmounts["micros"],
  }
}

export function nutrientProfileFromSearchResult(result: FoodSearchResult): NutrientProfile {
  if (result.nutrientProfile) return result.nutrientProfile
  return nutrientProfileFromServing({
    servingGrams: result.servingGrams,
    amounts: nutrientAmounts(result),
    availableNutrients: result.availableNutrients as NutrientKey[] | undefined,
    source: result.source,
    sourceFoodId: result.id,
    sourceLabel: result.sourceLabel,
    quality: result.quality,
    dataAge: result.dataAge,
    referenceToken: result.referenceToken,
    visual: result.visual,
  })
}

export function nutrientProfileFromScanItem(item: FoodScanItemV2): NutrientProfile {
  if (item.reference?.nutrientProfile) return item.reference.nutrientProfile
  if (item.reference) {
    return nutrientProfileFromServing({
      servingGrams: 100,
      amounts: nutrientAmounts({ ...item.reference.per100g, micros: item.reference.micros }),
      availableNutrients: item.reference.availableNutrients as NutrientKey[] | undefined,
      source: item.reference.source,
      sourceFoodId: item.reference.sourceFoodId,
      sourceLabel: item.reference.sourceLabel,
      quality: item.reference.quality,
      referenceToken: item.reference.referenceToken ?? item.referenceToken,
      visual: item.reference.visual ?? item.visual,
    })
  }
  return nutrientProfileFromServing({
    servingGrams: Math.max(1, item.estimatedGrams),
    amounts: nutrientAmounts(item),
    availableNutrients: [],
    source: "user_entered",
    sourceLabel: "Manual estimate",
    quality: "user_entered",
    visual: item.visual,
  })
}

export function nutrientProfileFromFoodEntry(food: FoodEntry): NutrientProfile {
  const stored = (food as FoodEntry & { nutrientProfile?: NutrientProfile }).nutrientProfile
  if (stored) return stored
  return nutrientProfileFromServing({
    servingGrams: Math.max(1, food.grams),
    amounts: nutrientAmounts(food),
    source: sourceFromFoodEntry(food.source),
    sourceFoodId: food.barcode,
    sourceLabel: food.brand || "Kryvio",
    quality: food.source === "manual" ? "user_entered" : "limited",
  })
}

export function reviewDraftFromSearchResult(result: FoodSearchResult, mealType: MealType): FoodReviewDraft {
  return createFoodReviewDraft({
    id: result.id,
    name: result.name,
    originalName: result.name,
    brand: result.brand,
    barcode: result.barcode,
    mealType,
    grams: result.servingGrams,
    profile: nutrientProfileFromSearchResult(result),
  })
}

export function reviewDraftFromScanItem(item: FoodScanItemV2, mealType: MealType, index: number): FoodReviewDraft {
  return createFoodReviewDraft({
    id: item.reference?.sourceFoodId || `scan-${index}`,
    name: item.name,
    originalName: item.name,
    mealType,
    grams: item.estimatedGrams,
    profile: nutrientProfileFromScanItem(item),
    componentId: item.componentId,
    evidence: item.evidence,
    role: item.role,
  })
}

export function reviewDraftFromFoodEntry(food: FoodEntry): FoodReviewDraft {
  return createFoodReviewDraft({
    id: food.id,
    name: food.name,
    originalName: food.name,
    brand: food.brand,
    barcode: food.barcode,
    mealType: food.meal,
    grams: food.grams,
    profile: nutrientProfileFromFoodEntry(food),
  })
}

export function serializeNutrientProfile(profile: NutrientProfile) {
  return {
    basisGrams: 100,
    per100g: profile.per100g,
    availableNutrients: profile.availableNutrients,
    source: profile.source,
    sourceFoodId: profile.sourceFoodId,
    sourceLabel: profile.sourceLabel,
    quality: profile.quality,
    dataAge: profile.dataAge,
    visual: profile.visual,
  }
}

export function normalizeStoredNutrientProfile(value: unknown): NutrientProfile | null {
  if (!value || typeof value !== "object") return null
  const source = value as Partial<NutrientProfile>
  if (!source.per100g || typeof source.per100g !== "object") return null
  return {
    basisGrams: 100,
    per100g: nutrientAmounts(source.per100g),
    availableNutrients: Array.isArray(source.availableNutrients) ? source.availableNutrients.filter((item): item is NutrientKey => typeof item === "string") : [],
    source: isNutritionSource(source.source) ? source.source : "user_entered",
    sourceFoodId: typeof source.sourceFoodId === "string" ? source.sourceFoodId : undefined,
    sourceLabel: typeof source.sourceLabel === "string" ? source.sourceLabel : "Kryvio",
    quality: isNutritionQuality(source.quality) ? source.quality : "limited",
    dataAge: typeof source.dataAge === "string" ? source.dataAge : undefined,
    visual: normalizeFoodVisual(source.visual),
  }
}

function normalizeFoodVisual(value: unknown): NutrientProfile["visual"] {
  if (!value || typeof value !== "object") return undefined
  const visual = value as NonNullable<NutrientProfile["visual"]>
  if (!visual.key || !visual.kind || !visual.category) return undefined
  if (!["product_photo", "ingredient_photo", "category_fallback"].includes(visual.kind)) return undefined
  return {
    kind: visual.kind,
    key: visual.key,
    category: visual.category,
    src: typeof visual.src === "string" ? visual.src : undefined,
    attribution: visual.attribution === "Open Food Facts" ? "Open Food Facts" : "Kryvio",
    licenseLabel: visual.licenseLabel === "CC BY-SA 3.0" ? "CC BY-SA 3.0" : undefined,
    licenseUrl: typeof visual.licenseUrl === "string" ? visual.licenseUrl : undefined,
    illustrative: Boolean(visual.illustrative),
  }
}

function sourceFromFoodEntry(source: FoodEntry["source"]): NutritionSource {
  if (source === "barcode") return "open_food_facts"
  if (source === "search") return "recent"
  if (source === "manual") return "user_entered"
  return "recent"
}

function isNutritionSource(value: unknown): value is NutritionSource {
  return ["recent", "local", "open_food_facts", "usda", "user_entered", "user_corrected"].includes(String(value))
}

function isNutritionQuality(value: unknown): value is NutritionQuality {
  return ["verified", "good", "limited", "user_entered"].includes(String(value))
}

function finite(value: unknown) {
  const number = Number(value)
  return Number.isFinite(number) ? Math.max(0, number) : 0
}
