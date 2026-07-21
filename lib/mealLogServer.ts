import "server-only"

import { createNutritionToday, scaleNutrients, type MealCoachFeedback, type NutrientProfile, type NutritionToday } from "@kryvio/core"
import type { ServerCoachContext } from "@/lib/coachServer"
import type { FoodScanItemV2, Locale, MealCoachSuggestion, MealCompositionInsight, MealFitScore } from "@/lib/types"

export type ResolvedMealItem = {
  id: string
  name: string
  brand?: string
  barcode?: string
  grams: number
  mealType: string
  profile: NutrientProfile
  estimatedGrams?: number
}

export function resolvedMealToScanItem(item: ResolvedMealItem): FoodScanItemV2 {
  const totals = scaleNutrients(item.profile.per100g, item.grams)
  const providerReference = ["recent", "local", "open_food_facts", "usda"].includes(item.profile.source)
    ? {
      sourceFoodId: item.profile.sourceFoodId || item.id,
      source: item.profile.source as "recent" | "local" | "open_food_facts" | "usda",
      sourceLabel: item.profile.sourceLabel,
      quality: item.profile.quality === "user_entered" ? "limited" as const : item.profile.quality,
      per100g: {
        calories: item.profile.per100g.calories,
        protein: item.profile.per100g.protein,
        carbs: item.profile.per100g.carbs,
        fat: item.profile.per100g.fat,
        fiber: item.profile.per100g.fiber,
        sugar: item.profile.per100g.sugar,
        salt: item.profile.per100g.salt,
      },
      micros: item.profile.per100g.micros,
      availableNutrients: item.profile.availableNutrients,
      nutrientProfile: item.profile,
      referenceToken: item.profile.referenceToken,
      visual: item.profile.visual,
    }
    : undefined
  return {
    name: item.name,
    estimatedGrams: item.grams,
    gramsRange: { low: item.grams, high: item.grams },
    portionConfidence: 1,
    confidence: confidenceForQuality(item.profile.quality),
    hiddenIngredientsLikely: false,
    uncertaintyReasons: item.profile.quality === "limited" ? ["limited_reference"] : [],
    reference: providerReference,
    referenceToken: item.profile.referenceToken,
    visual: item.profile.visual,
    calories: totals.calories,
    protein: totals.protein,
    carbs: totals.carbs,
    fat: totals.fat,
  }
}

export function nutritionTodayAfterMeal(context: ServerCoachContext, fit: MealFitScore): NutritionToday {
  return createNutritionToday({
    calories: context.today.calories + fit.totals.calories,
    protein: context.today.protein + fit.totals.protein,
    carbs: context.today.carbs + fit.totals.carbs,
    fat: context.today.fat + fit.totals.fat,
  }, {
    calories: context.targets.calories,
    protein: context.targets.protein,
    carbs: context.targets.carbs,
    fat: context.targets.fat,
  })
}

export function nutritionTodayFromContext(context: ServerCoachContext): NutritionToday {
  return createNutritionToday({
    calories: context.today.calories,
    protein: context.today.protein,
    carbs: context.today.carbs,
    fat: context.today.fat,
  }, {
    calories: context.targets.calories,
    protein: context.targets.protein,
    carbs: context.targets.carbs,
    fat: context.targets.fat,
  })
}

export function buildMealFeedback(input: { locale: Locale; reviewId: string; fit: MealFitScore; suggestions: MealCoachSuggestion[]; compositionInsights?: MealCompositionInsight[] }): MealCoachFeedback {
  const c = feedbackCopy[input.locale]
  const composition = input.compositionInsights?.find((item) => item.key === "high_added_oil" || item.key === "low_protein_density" || item.key === "low_plant_coverage")
  const reason = composition?.message ?? (input.fit.reasonKeys.includes("protein_gap")
    ? c.proteinGap
    : input.fit.reasonKeys.includes("fiber_gap")
      ? c.fiberGap
      : input.fit.reasonKeys.includes("energy_mismatch")
        ? c.energyMismatch
        : c.goodChoice)
  const scoreLead = input.fit.score === null ? c.lowCoverage : input.fit.score >= 8 ? c.strongFit : input.fit.score >= 6 ? c.solidFit : c.needsWork
  return {
    reviewId: input.reviewId,
    score: input.fit.score,
    confidence: input.fit.confidence,
    referenceCoverage: input.fit.referenceCoverage,
    headline: `${scoreLead} ${reason}`,
    reasons: [...(input.compositionInsights?.map((item) => item.key) ?? []), ...input.fit.reasonKeys],
    suggestion: input.suggestions[0]?.label ?? null,
    proteinRemaining: input.fit.gaps.protein,
    caloriesRemaining: input.fit.gaps.calories,
  }
}

export function storedNutrientReference(profile: NutrientProfile) {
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

function confidenceForQuality(quality: NutrientProfile["quality"]) {
  return quality === "verified" ? 0.98 : quality === "good" ? 0.9 : quality === "limited" ? 0.72 : 0.6
}

const feedbackCopy = {
  de: {
    lowCoverage: "Noch kein belastbarer Score.", strongFit: "Sehr gute Auswahl.", solidFit: "Gute Grundlage.", needsWork: "Für dein heutiges Ziel noch ausbaufähig.",
    proteinGap: "Dir fehlt danach noch Protein.", fiberGap: "Etwas Obst oder Gemüse würde die Mahlzeit abrunden.", energyMismatch: "Die Energiemenge passt noch nicht optimal zum restlichen Tag.", goodChoice: "Protein und Energie passen gut in deinen Tag.",
  },
  en: {
    lowCoverage: "No reliable score yet.", strongFit: "Strong choice.", solidFit: "Good foundation.", needsWork: "This still needs work for today's target.",
    proteinGap: "You will still have a protein gap afterward.", fiberGap: "Fruit or vegetables would round this meal out.", energyMismatch: "The energy amount is not yet a good fit for the rest of your day.", goodChoice: "Protein and energy fit your day well.",
  },
  tr: {
    lowCoverage: "Henüz güvenilir puan yok.", strongFit: "Çok iyi seçim.", solidFit: "İyi bir temel.", needsWork: "Bugünkü hedefin için biraz daha geliştirilmeli.",
    proteinGap: "Sonrasında hâlâ protein açığın olacak.", fiberGap: "Biraz meyve veya sebze öğünü tamamlar.", energyMismatch: "Enerji miktarı günün geri kalanına henüz tam uymuyor.", goodChoice: "Protein ve enerji gününe iyi uyuyor.",
  },
} as const
