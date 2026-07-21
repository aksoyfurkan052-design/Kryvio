export type NutritionSource =
  | "recent"
  | "local"
  | "open_food_facts"
  | "usda"
  | "user_entered"
  | "user_corrected"

export type NutritionQuality = "verified" | "good" | "limited" | "user_entered"

export type MicroNutrientKey =
  | "vitaminD"
  | "vitaminB12"
  | "iron"
  | "magnesium"
  | "calcium"
  | "potassium"
  | "zinc"
  | "omega3"

export type PrimaryNutrientKey =
  | "calories"
  | "protein"
  | "carbs"
  | "fat"
  | "fiber"
  | "sugar"
  | "salt"

export type NutrientKey = PrimaryNutrientKey | MicroNutrientKey

export interface NutrientAmounts {
  calories: number
  protein: number
  carbs: number
  fat: number
  fiber: number
  sugar: number
  salt: number
  micros: Partial<Record<MicroNutrientKey, number>>
}

export type FoodVisualCategory =
  | "meat"
  | "poultry"
  | "fish"
  | "dairy"
  | "egg"
  | "grain"
  | "vegetable"
  | "fruit"
  | "oil"
  | "legume"
  | "drink"
  | "snack"
  | "supplement"
  | "prepared_meal"

export interface FoodVisual {
  kind: "product_photo" | "ingredient_photo" | "category_fallback"
  key: string
  category: FoodVisualCategory
  src?: string
  attribution?: "Open Food Facts" | "Kryvio"
  licenseLabel?: "CC BY-SA 3.0"
  licenseUrl?: string
  illustrative: boolean
}

export interface NutrientProfile {
  basisGrams: 100
  per100g: NutrientAmounts
  availableNutrients: NutrientKey[]
  source: NutritionSource
  sourceFoodId?: string
  sourceLabel: string
  quality: NutritionQuality
  dataAge?: string
  referenceToken?: string
  visual?: FoodVisual
}

export interface FoodReviewDraft {
  id: string
  name: string
  originalName: string
  brand?: string
  barcode?: string
  mealType: string
  grams: number
  profile: NutrientProfile
  totals: NutrientAmounts
  corrected: boolean
  componentId?: string
  evidence?: "visible" | "likely_hidden" | "user_confirmed"
  role?: "protein" | "plant" | "carb" | "fat" | "sauce" | "mixed"
}

export interface NutritionTodayValues {
  calories: number
  protein: number
  carbs: number
  fat: number
}

export interface NutritionToday {
  consumed: NutritionTodayValues
  targets: NutritionTodayValues
  remaining: NutritionTodayValues
  generatedAt: string
}

export type NutrientProgressStatus = "unavailable" | "limited" | "tracking" | "target_met"

export interface NutrientTargetProgress {
  key: MicroNutrientKey
  consumed: number | null
  target: number
  remaining: number | null
  unit: "mg" | "ug" | "g"
  progress: number | null
  dataCoverage: number
  status: NutrientProgressStatus
  reference: "EU_NRV" | "EFSA_AI"
}

export interface NutritionTodayV4 extends NutritionToday {
  version: 4
  micronutrients: NutrientTargetProgress[]
  microCoverage: number
  availableMicronutrients: number
  totalMicronutrients: number
  microCoverageStatus: "none" | "partial" | "complete"
}

export interface MicronutrientSource {
  micros?: object | null
  availableNutrients?: string[] | null
}

export const micronutrientReferenceTargets: Record<MicroNutrientKey, { target: number; unit: NutrientTargetProgress["unit"]; reference: NutrientTargetProgress["reference"] }> = {
  vitaminD: { target: 5, unit: "ug", reference: "EU_NRV" },
  vitaminB12: { target: 2.5, unit: "ug", reference: "EU_NRV" },
  iron: { target: 14, unit: "mg", reference: "EU_NRV" },
  magnesium: { target: 375, unit: "mg", reference: "EU_NRV" },
  calcium: { target: 800, unit: "mg", reference: "EU_NRV" },
  potassium: { target: 2000, unit: "mg", reference: "EU_NRV" },
  zinc: { target: 10, unit: "mg", reference: "EU_NRV" },
  omega3: { target: 0.25, unit: "g", reference: "EFSA_AI" },
}

export const micronutrientKeys = Object.keys(micronutrientReferenceTargets) as MicroNutrientKey[]

const micronutrientAliases: Record<string, MicroNutrientKey> = {
  vitamind: "vitaminD",
  vitamindmcg: "vitaminD",
  vitamindug: "vitaminD",
  vitaminb12: "vitaminB12",
  vitaminb12mcg: "vitaminB12",
  vitaminb12ug: "vitaminB12",
  iron: "iron",
  ironmg: "iron",
  fe: "iron",
  magnesium: "magnesium",
  magnesiummg: "magnesium",
  calcium: "calcium",
  calciummg: "calcium",
  potassium: "potassium",
  potassiummg: "potassium",
  zinc: "zinc",
  zincmg: "zinc",
  omega3: "omega3",
  omega3g: "omega3",
  omega3fattyacids: "omega3",
}

export function normalizeMicronutrientKey(value: unknown): MicroNutrientKey | null {
  const normalized = String(value ?? "").toLocaleLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "")
  return micronutrientAliases[normalized] ?? null
}

export function normalizeMicronutrientSource(source: MicronutrientSource): { micros: Partial<Record<MicroNutrientKey, number>>; availableNutrients: MicroNutrientKey[] } {
  const micros: Partial<Record<MicroNutrientKey, number>> = {}
  for (const [rawKey, rawValue] of Object.entries(source.micros ?? {})) {
    const key = normalizeMicronutrientKey(rawKey)
    const value = Number(rawValue)
    if (!key || !Number.isFinite(value) || value < 0) continue
    micros[key] = (micros[key] ?? 0) + value
  }
  const available = new Set<MicroNutrientKey>(Object.keys(micros) as MicroNutrientKey[])
  for (const rawKey of source.availableNutrients ?? []) {
    const key = normalizeMicronutrientKey(rawKey)
    if (key) available.add(key)
  }
  return { micros, availableNutrients: [...available] }
}

export interface MealCoachFeedback {
  reviewId: string
  score: number | null
  confidence: number
  referenceCoverage: number
  headline: string
  reasons: string[]
  suggestion: string | null
  proteinRemaining: number
  caloriesRemaining: number
}

export interface MealLogResult {
  meals: Array<Record<string, unknown>>
  reviewId: string
  nutritionToday: NutritionToday
  feedback: MealCoachFeedback
  decision: Record<string, unknown> | null
  queued?: boolean
}

export interface MealConfirmationItem {
  id: string
  name: string
  originalName: string
  brand?: string
  barcode?: string
  grams: number
  referenceToken?: string
  correctedPer100g?: NutrientAmounts
  availableNutrients?: NutrientKey[]
  estimatedGrams?: number
}

export const emptyNutrientAmounts: NutrientAmounts = {
  calories: 0,
  protein: 0,
  carbs: 0,
  fat: 0,
  fiber: 0,
  sugar: 0,
  salt: 0,
  micros: {},
}

export function scaleNutrients(per100g: NutrientAmounts, grams: number): NutrientAmounts {
  const safeGrams = clamp(Number.isFinite(grams) ? grams : 0, 0, 3000)
  const factor = safeGrams / 100
  return {
    calories: round(per100g.calories * factor),
    protein: round(per100g.protein * factor),
    carbs: round(per100g.carbs * factor),
    fat: round(per100g.fat * factor),
    fiber: round(per100g.fiber * factor),
    sugar: round(per100g.sugar * factor),
    salt: round(per100g.salt * factor),
    micros: Object.fromEntries(
      Object.entries(per100g.micros).map(([key, value]) => [key, round(Number(value) * factor)]),
    ) as NutrientAmounts["micros"],
  }
}

export function scaleFoodScanReference(
  reference: {
    per100g: Omit<NutrientAmounts, "micros">
    micros?: NutrientAmounts["micros"]
    nutrientProfile?: Pick<NutrientProfile, "per100g">
  } | null | undefined,
  grams: number,
) {
  if (!reference) return null
  return scaleNutrients(
    reference.nutrientProfile?.per100g ?? { ...reference.per100g, micros: reference.micros ?? {} },
    grams,
  )
}

export function nutrientProfileFromServing(input: {
  servingGrams: number
  amounts: NutrientAmounts
  availableNutrients?: NutrientKey[]
  source: NutritionSource
  sourceFoodId?: string
  sourceLabel: string
  quality: NutritionQuality
  dataAge?: string
  referenceToken?: string
  visual?: FoodVisual
}): NutrientProfile {
  const grams = clamp(input.servingGrams, 1, 3000)
  const factor = 100 / grams
  return {
    basisGrams: 100,
    per100g: scaleAmounts(input.amounts, factor),
    availableNutrients: input.availableNutrients ?? inferAvailableNutrients(input.amounts),
    source: input.source,
    sourceFoodId: input.sourceFoodId,
    sourceLabel: input.sourceLabel,
    quality: input.quality,
    dataAge: input.dataAge,
    referenceToken: input.referenceToken,
    visual: input.visual,
  }
}

export function createFoodReviewDraft(input: Omit<FoodReviewDraft, "totals" | "corrected">): FoodReviewDraft {
  const grams = clamp(input.grams, 1, 3000)
  return { ...input, grams, totals: scaleNutrients(input.profile.per100g, grams), corrected: false }
}

export function updateFoodReviewGrams(draft: FoodReviewDraft, grams: number): FoodReviewDraft {
  const safeGrams = clamp(grams, 1, 3000)
  return { ...draft, grams: safeGrams, totals: scaleNutrients(draft.profile.per100g, safeGrams) }
}

export function updateFoodReviewProfile(draft: FoodReviewDraft, per100g: NutrientAmounts, changedNutrient?: NutrientKey): FoodReviewDraft {
  const availableNutrients = changedNutrient
    ? Array.from(new Set([...draft.profile.availableNutrients, changedNutrient]))
    : draft.profile.availableNutrients
  const profile = {
    ...draft.profile,
    per100g: normalizeAmounts(per100g),
    availableNutrients,
    source: "user_corrected" as const,
    quality: "user_entered" as const,
    sourceLabel: "User corrected",
    referenceToken: undefined,
  }
  return { ...draft, profile, totals: scaleNutrients(profile.per100g, draft.grams), corrected: true }
}

export function updateFoodReviewName(draft: FoodReviewDraft, name: string): FoodReviewDraft {
  const changed = normalizeName(name) !== normalizeName(draft.originalName)
  if (!changed) return { ...draft, name, corrected: draft.profile.source === "user_corrected" }
  return {
    ...draft,
    name,
    corrected: true,
    profile: {
      ...draft.profile,
      source: "user_corrected",
      quality: "user_entered",
      sourceLabel: "User corrected",
      referenceToken: undefined,
    },
  }
}

export function hasUsableNutritionData(profile: NutrientProfile) {
  return profile.availableNutrients.some((key) =>
    key === "calories" || key === "protein" || key === "carbs" || key === "fat",
  )
}

export function createNutritionToday(
  consumed: NutritionTodayValues,
  targets: NutritionTodayValues,
  generatedAt = new Date().toISOString(),
): NutritionToday {
  const cleanConsumed = normalizeToday(consumed)
  const cleanTargets = normalizeToday(targets)
  return {
    consumed: cleanConsumed,
    targets: cleanTargets,
    remaining: {
      calories: Math.max(0, round(cleanTargets.calories - cleanConsumed.calories)),
      protein: Math.max(0, round(cleanTargets.protein - cleanConsumed.protein)),
      carbs: Math.max(0, round(cleanTargets.carbs - cleanConsumed.carbs)),
      fat: Math.max(0, round(cleanTargets.fat - cleanConsumed.fat)),
    },
    generatedAt,
  }
}

export function createNutritionTodayV4(
  consumed: NutritionTodayValues,
  targets: NutritionTodayValues,
  sources: MicronutrientSource[],
  generatedAt = new Date().toISOString(),
): NutritionTodayV4 {
  const base = createNutritionToday(consumed, targets, generatedAt)
  const normalizedSources = sources.map(normalizeMicronutrientSource)
  const sourceCount = normalizedSources.length
  const micronutrients = micronutrientKeys.map((key): NutrientTargetProgress => {
    let value = 0
    let covered = 0
    for (const source of normalizedSources) {
      const explicit = source.availableNutrients.includes(key)
      const present = source.micros != null && Object.prototype.hasOwnProperty.call(source.micros, key)
      if (!explicit && !present) continue
      covered += 1
      value += Math.max(0, Number(source.micros?.[key] ?? 0))
    }
    const dataCoverage = sourceCount ? covered / sourceCount : 0
    const reference = micronutrientReferenceTargets[key]
    if (!covered) return { key, consumed: null, target: reference.target, remaining: null, unit: reference.unit, progress: null, dataCoverage: 0, status: "unavailable", reference: reference.reference }
    const consumedValue = round(value)
    const progress = Math.min(1, consumedValue / reference.target)
    return {
      key,
      consumed: consumedValue,
      target: reference.target,
      remaining: round(Math.max(0, reference.target - consumedValue)),
      unit: reference.unit,
      progress,
      dataCoverage,
      status: progress >= 1 ? "target_met" : dataCoverage < 0.5 ? "limited" : "tracking",
      reference: reference.reference,
    }
  })
  const availableMicronutrients = micronutrients.filter((item) => item.status !== "unavailable").length
  const totalCoverage = sourceCount
    ? micronutrientKeys.reduce((sum, key) => sum + normalizedSources.filter((source) => source.availableNutrients.includes(key) || Object.prototype.hasOwnProperty.call(source.micros, key)).length, 0) / (sourceCount * micronutrientKeys.length)
    : 0
  return {
    ...base,
    version: 4,
    micronutrients,
    microCoverage: Math.round(totalCoverage * 100) / 100,
    availableMicronutrients,
    totalMicronutrients: micronutrientKeys.length,
    microCoverageStatus: availableMicronutrients === 0 ? "none" : availableMicronutrients === micronutrientKeys.length ? "complete" : "partial",
  }
}

export function mealConfirmationItems(drafts: Array<FoodReviewDraft & { estimatedGrams?: number }>): MealConfirmationItem[] {
  return drafts.map((draft) => {
    const needsManualReference = draft.corrected || draft.profile.source === "user_entered" || draft.profile.source === "user_corrected"
    return {
      id: draft.id,
      name: draft.name,
      originalName: draft.originalName,
      brand: draft.brand,
      barcode: draft.barcode,
      grams: draft.grams,
      referenceToken: draft.profile.referenceToken,
      correctedPer100g: needsManualReference ? draft.profile.per100g : undefined,
      availableNutrients: needsManualReference ? draft.profile.availableNutrients : undefined,
      estimatedGrams: draft.estimatedGrams,
    }
  })
}

export function parseNutritionDecimal(value: string) {
  const clean = value.trim()
  if (!clean || !/^\d*(?:[.,]\d*)?$/.test(clean)) return null
  const parsed = Number(clean.replace(",", "."))
  return Number.isFinite(parsed) ? parsed : null
}

function inferAvailableNutrients(amounts: NutrientAmounts): NutrientKey[] {
  const primary: PrimaryNutrientKey[] = ["calories", "protein", "carbs", "fat", "fiber", "sugar", "salt"]
  return [...primary, ...Object.keys(amounts.micros) as MicroNutrientKey[]]
}

function scaleAmounts(amounts: NutrientAmounts, factor: number): NutrientAmounts {
  return {
    calories: round(amounts.calories * factor),
    protein: round(amounts.protein * factor),
    carbs: round(amounts.carbs * factor),
    fat: round(amounts.fat * factor),
    fiber: round(amounts.fiber * factor),
    sugar: round(amounts.sugar * factor),
    salt: round(amounts.salt * factor),
    micros: Object.fromEntries(
      Object.entries(amounts.micros).map(([key, value]) => [key, round(Number(value) * factor)]),
    ) as NutrientAmounts["micros"],
  }
}

function normalizeAmounts(amounts: NutrientAmounts): NutrientAmounts {
  return scaleAmounts(amounts, 1)
}

function normalizeToday(values: NutritionTodayValues): NutritionTodayValues {
  return {
    calories: Math.max(0, round(values.calories)),
    protein: Math.max(0, round(values.protein)),
    carbs: Math.max(0, round(values.carbs)),
    fat: Math.max(0, round(values.fat)),
  }
}

function clamp(value: number, minimum: number, maximum: number) {
  return Math.min(maximum, Math.max(minimum, Number.isFinite(value) ? value : minimum))
}

function round(value: number) {
  return Math.round(Math.max(0, value) * 10) / 10
}

function normalizeName(value: string) {
  return value.trim().toLocaleLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim()
}
