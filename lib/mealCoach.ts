import type { DietPreference, FoodScanItemV2, Locale, MealFitScore, MealType, MealCoachSuggestion } from "@/lib/types"

export type MealFitInput = {
  items: FoodScanItemV2[]
  mealType: MealType
  caloriesTarget: number
  proteinTarget: number
  caloriesConsumed: number
  proteinConsumed: number
  trainingStatus: "none" | "planned" | "active" | "completed"
  recoveryLow?: number | null
  finalized?: boolean
}

const weights = { protein: 0.45, energy: 0.25, fiber: 0.2, training: 0.1 } as const

export function scoreMealFit(input: MealFitInput): MealFitScore {
  const totals = sumNutrition(input.items, "estimated")
  const coverage = referenceCoverage(input.items)
  const confidence = average(input.items.map((item) => item.confidence * item.portionConfidence))
  const breakdown = componentScores(input, totals)
  const score = coverage < 0.65 ? null : weightedScore(breakdown)
  const scoreRange = score === null || input.finalized ? null : rangeScore(input)
  const caloriesRemaining = Math.max(0, input.caloriesTarget - input.caloriesConsumed - totals.calories)
  const proteinRemaining = Math.max(0, input.proteinTarget - input.proteinConsumed - totals.protein)
  return {
    score: score === null ? null : round1(score),
    scoreRange,
    confidence: round2(confidence),
    referenceCoverage: round2(coverage),
    breakdown: {
      protein: round2(breakdown.protein),
      energy: round2(breakdown.energy),
      fiber: round2(breakdown.fiber),
      training: breakdown.training === null ? null : round2(breakdown.training),
    },
    totals: roundTotals(totals),
    gaps: { calories: Math.round(caloriesRemaining), protein: Math.round(proteinRemaining) },
    reasonKeys: reasonKeys(breakdown, coverage, proteinRemaining),
  }
}

export function mealCoachSuggestions(input: {
  locale: Locale
  dietPreference: DietPreference
  allergies: string[]
  proteinGap: number
  caloriesGap: number
}): MealCoachSuggestion[] {
  if (input.proteinGap < 10) return []
  const allergySet = new Set(input.allergies.map((item) => item.trim().toLowerCase()))
  const options = suggestionCatalog(input.locale, input.dietPreference)
  return options
    .filter((item) => !item.allergens.some((allergen) => allergySet.has(allergen)))
    .filter((item) => input.caloriesGap <= 0 || item.calories <= Math.max(250, input.caloriesGap))
    .slice(0, 3)
    .map(({ allergens: _allergens, ...item }) => item)
}

function componentScores(input: MealFitInput, totals: NutritionTotals) {
  const mainMeal = input.mealType !== "Snacks"
  const remainingMeals = input.mealType === "Frühstück" ? 3 : input.mealType === "Mittagessen" ? 2 : 1
  const proteinNeed = Math.max(0, input.proteinTarget - input.proteinConsumed)
  const proteinTarget = clamp(proteinNeed / remainingMeals, mainMeal ? 25 : 15, mainMeal ? 50 : 30)
  const protein = clamp01(totals.protein / Math.max(1, proteinTarget))

  const share = input.mealType === "Frühstück" ? 0.25 : input.mealType === "Mittagessen" ? 0.3 : input.mealType === "Abendessen" ? 0.3 : 0.12
  const remainingCalories = Math.max(0, input.caloriesTarget - input.caloriesConsumed)
  const energyTarget = clamp(Math.min(input.caloriesTarget * share, remainingCalories || input.caloriesTarget * share), mainMeal ? 250 : 100, input.caloriesTarget * 0.45)
  const energyRatio = totals.calories / Math.max(1, energyTarget)
  const energy = energyRatio < 0.65 ? clamp01(energyRatio / 0.65) : energyRatio <= 1.25 ? 1 : clamp01(1 - (energyRatio - 1.25) / 1.0)

  const fiberTarget = mainMeal ? 6 : 3
  const fiber = clamp01(totals.fiber / fiberTarget)
  const recoveryAdjusted = input.recoveryLow !== null && input.recoveryLow !== undefined && input.recoveryLow < 45
  const trainingCarbTarget = recoveryAdjusted ? 20 : 35
  const training = input.trainingStatus === "none" || input.trainingStatus === "completed"
    ? null
    : clamp01(clamp01(totals.protein / 25) * 0.65 + clamp01(totals.carbs / trainingCarbTarget) * 0.35)
  return { protein, energy, fiber, training, recoveryAdjusted }
}

function weightedScore(scores: ReturnType<typeof componentScores>) {
  const entries: Array<[number, number]> = [
    [scores.protein, weights.protein],
    [scores.energy, weights.energy],
    [scores.fiber, weights.fiber],
  ]
  if (scores.training !== null) entries.push([scores.training, weights.training])
  const totalWeight = entries.reduce((sum, [, weight]) => sum + weight, 0)
  return 10 * entries.reduce((sum, [value, weight]) => sum + value * weight, 0) / totalWeight
}

function rangeScore(input: MealFitInput) {
  const lowItems = scaleItems(input.items, "low")
  const highItems = scaleItems(input.items, "high")
  const candidates = [
    weightedScore(componentScores(input, sumNutrition(input.items, "estimated"))),
    weightedScore(componentScores({ ...input, items: lowItems }, sumNutrition(lowItems, "estimated"))),
    weightedScore(componentScores({ ...input, items: highItems }, sumNutrition(highItems, "estimated"))),
  ]
  return { low: round1(Math.min(...candidates)), high: round1(Math.max(...candidates)) }
}

function scaleItems(items: FoodScanItemV2[], edge: "low" | "high") {
  return items.map((item) => {
    const grams = edge === "low" ? item.gramsRange.low : item.gramsRange.high
    const ratio = grams / Math.max(1, item.estimatedGrams)
    return {
      ...item,
      estimatedGrams: grams,
      calories: item.calories * ratio,
      protein: item.protein * ratio,
      carbs: item.carbs * ratio,
      fat: item.fat * ratio,
    }
  })
}

type NutritionTotals = { calories: number; protein: number; carbs: number; fat: number; fiber: number }

function sumNutrition(items: FoodScanItemV2[], _mode: "estimated"): NutritionTotals {
  return items.reduce((sum, item) => {
    const per100Fiber = item.reference?.per100g.fiber ?? 0
    return {
      calories: sum.calories + item.calories,
      protein: sum.protein + item.protein,
      carbs: sum.carbs + item.carbs,
      fat: sum.fat + item.fat,
      fiber: sum.fiber + per100Fiber * item.estimatedGrams / 100,
    }
  }, { calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 })
}

function referenceCoverage(items: FoodScanItemV2[]) {
  if (!items.length) return 0
  const totalGrams = items.reduce((sum, item) => sum + Math.max(1, item.estimatedGrams), 0)
  return items.reduce((sum, item) => sum + (item.reference ? Math.max(1, item.estimatedGrams) : 0), 0) / totalGrams
}

function reasonKeys(scores: ReturnType<typeof componentScores>, coverage: number, proteinGap: number) {
  const reasons: string[] = []
  if (coverage < 0.65) reasons.push("reference_coverage_low")
  if (scores.recoveryAdjusted && scores.training !== null) reasons.push("recovery_adjusted_fuel")
  if (scores.protein < 0.7 && proteinGap >= 10) reasons.push("protein_gap")
  else reasons.push("protein_fit")
  reasons.push(scores.energy >= 0.75 ? "energy_fit" : "energy_mismatch")
  if (scores.fiber < 0.6) reasons.push("fiber_gap")
  if (scores.training !== null) reasons.push(scores.training >= 0.7 ? "training_fit" : "training_fuel_gap")
  return reasons.slice(0, 4)
}

function suggestionCatalog(locale: Locale, diet: DietPreference) {
  const labels = {
    de: { skyr: "200 g Skyr ergänzen", tofu: "180 g Tofu ergänzen", chicken: "150 g Hähnchen ergänzen", shake: "Proteinshake ergänzen", eggs: "3 Eier ergänzen" },
    en: { skyr: "Add 200 g skyr", tofu: "Add 180 g tofu", chicken: "Add 150 g chicken", shake: "Add a protein shake", eggs: "Add 3 eggs" },
    tr: { skyr: "200 g skyr ekle", tofu: "180 g tofu ekle", chicken: "150 g tavuk ekle", shake: "Protein shake ekle", eggs: "3 yumurta ekle" },
  }[locale]
  const all = [
    { id: "skyr", label: labels.skyr, protein: 22, calories: 130, route: "/nutrition?search=skyr", allergens: ["milk", "milch", "süt"] },
    { id: "tofu", label: labels.tofu, protein: 24, calories: 220, route: "/nutrition?search=tofu", allergens: ["soy", "soja", "soya"] },
    { id: "chicken", label: labels.chicken, protein: 35, calories: 190, route: "/nutrition?search=chicken", allergens: [] },
    { id: "shake", label: labels.shake, protein: 25, calories: 150, route: "/nutrition?search=protein%20shake", allergens: ["milk", "milch", "süt"] },
    { id: "eggs", label: labels.eggs, protein: 21, calories: 234, route: "/nutrition?search=eggs", allergens: ["egg", "eier", "yumurta"] },
  ]
  if (diet === "vegan") return all.filter((item) => item.id === "tofu")
  if (diet === "vegetarian") return all.filter((item) => item.id !== "chicken")
  if (diet === "halal") return all.filter((item) => item.id !== "chicken")
  return all
}

function roundTotals(value: NutritionTotals): NutritionTotals {
  return { calories: Math.round(value.calories), protein: round1(value.protein), carbs: round1(value.carbs), fat: round1(value.fat), fiber: round1(value.fiber) }
}
function average(values: number[]) { return values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : 0 }
function clamp(value: number, min: number, max: number) { return Math.min(max, Math.max(min, value)) }
function clamp01(value: number) { return clamp(value, 0, 1) }
function round1(value: number) { return Math.round(value * 10) / 10 }
function round2(value: number) { return Math.round(value * 100) / 100 }
