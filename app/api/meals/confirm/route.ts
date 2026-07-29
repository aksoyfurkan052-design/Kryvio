import { z } from "zod"
import { dayKeyAt, scaleNutrients, type NutrientAmounts, type NutrientKey, type NutrientProfile } from "@kryvio/core"
import { validateApiRequest } from "@/lib/apiSecurity"
import { loadServerCoachContext, normalizeMealType } from "@/lib/coachServer"
import { mealCoachSuggestions, scoreMealFit } from "@/lib/mealCoach"
import { buildMealFeedback, nutritionTodayAfterMeal, nutritionTodayFromContext, resolvedMealToScanItem, storedNutrientReference, type ResolvedMealItem } from "@/lib/mealLogServer"
import { nativeJson, nativePreflight } from "@/lib/nativeCors"
import { normalizeFoodKey } from "@/lib/foodReconciliation"
import { verifyNutritionReferencePayload } from "@/lib/nutritionToken"
import { authenticateRequest } from "@/lib/serverAuth"
import { getSupabaseAdmin } from "@/lib/supabaseAdmin"
import { buildMealCompositionInsights } from "@/lib/mealComposition"
import type { Locale, MealCoachSuggestion } from "@/lib/types"
import { runLiveReplan } from "@/lib/liveReplan"

const primarySchema = z.object({
  calories: z.number().min(0).max(3000),
  protein: z.number().min(0).max(100),
  carbs: z.number().min(0).max(100),
  fat: z.number().min(0).max(100),
  fiber: z.number().min(0).max(100),
  sugar: z.number().min(0).max(100),
  salt: z.number().min(0).max(100),
  micros: z.record(z.string(), z.number().min(0).max(1_000_000)).default({}),
}).strict()

const itemSchema = z.object({
  id: z.string().trim().min(1).max(180),
  name: z.string().trim().min(1).max(120),
  originalName: z.string().trim().min(1).max(120),
  brand: z.string().trim().max(120).optional(),
  barcode: z.string().trim().max(32).optional(),
  grams: z.number().min(1).max(3000),
  referenceToken: z.string().min(40).max(60_000).optional(),
  correctedPer100g: primarySchema.optional(),
  availableNutrients: z.array(z.string().max(32)).max(20).optional(),
  estimatedGrams: z.number().min(1).max(3000).optional(),
}).strict()

const payloadSchema = z.object({
  locale: z.enum(["de", "en", "tr"]),
  mealType: z.string().trim().min(1).max(40),
  items: z.array(itemSchema).min(1).max(8),
  dateKey: z.string().date().optional(),
  timezone: z.string().trim().min(1).max(100).optional(),
}).strict()

export async function POST(request: Request) {
  const guard = validateApiRequest(request, { methods: "POST", contentTypes: ["application/json"], maxBytes: 180_000, requireIdempotency: true })
  if (!guard.ok) return nativeJson(request, { error: guard.error }, { status: guard.status })
  const auth = await authenticateRequest(request)
  if (!auth) return nativeJson(request, { error: "authentication_required", traceId: guard.context.traceId }, { status: 401 })
  const body = payloadSchema.safeParse(await request.json().catch(() => null))
  if (!body.success) return nativeJson(request, { error: "invalid_meal", traceId: guard.context.traceId }, { status: 400 })
  const admin = getSupabaseAdmin()
  if (!admin) return nativeJson(request, { error: "service_unavailable", traceId: guard.context.traceId }, { status: 503 })
  const operationContext = { ...auth, timeZone: body.data.timezone ?? auth.timeZone }

  const reviewId = guard.context.requestId
  const existing = await admin.from("coach_meal_reviews").select("id,score,confidence,reference_coverage,gaps,reasons,suggestions,meal_ids,composition_insights").eq("id", reviewId).eq("user_id", auth.user.id).maybeSingle()
  if (existing.error) return nativeJson(request, { error: "meal_lookup_failed", traceId: guard.context.traceId }, { status: 500 })
  if (existing.data) {
    const context = await loadServerCoachContext(operationContext)
    const feedback = feedbackFromStoredReview(body.data.locale, existing.data)
    return nativeJson(request, { meals: existing.data.meal_ids ?? [], reviewId, nutritionToday: nutritionTodayFromContext(context), feedback, decision: context.decision, duplicate: true, traceId: guard.context.traceId })
  }

  let resolved: ResolvedMealItem[]
  try {
    resolved = body.data.items.map((item, index) => resolveItem(auth.user.id, item, normalizeMealType(body.data.mealType, operationContext.timeZone), index))
  } catch (error) {
    const code = error instanceof Error ? error.message : "invalid_reference"
    return nativeJson(request, { error: code, traceId: guard.context.traceId }, { status: code === "reference_expired" ? 410 : 422 })
  }

  const context = await loadServerCoachContext(operationContext).catch(() => null)
  if (!context) return nativeJson(request, { error: "nutrition_context_failed", traceId: guard.context.traceId }, { status: 503 })
  const mealType = normalizeMealType(body.data.mealType, operationContext.timeZone)
  const fitItems = resolved.map(resolvedMealToScanItem)
  const fit = scoreMealFit({
    items: fitItems,
    mealType,
    caloriesTarget: context.targets.calories,
    proteinTarget: context.targets.protein,
    caloriesConsumed: context.today.calories,
    proteinConsumed: context.today.protein,
    trainingStatus: context.training.status,
    recoveryLow: context.recovery.readinessRange?.low,
    finalized: true,
  })
  const suggestions = mealCoachSuggestions({ locale: body.data.locale, dietPreference: context.profile.dietPreference, allergies: context.profile.foodAllergies, proteinGap: fit.gaps.protein, caloriesGap: fit.gaps.calories })
  const compositionInsights = buildMealCompositionInsights({ locale: body.data.locale, items: fitItems.flatMap((item) => item.reference ? [{ name: item.name, grams: item.estimatedGrams, calories: item.calories, protein: item.protein, fiber: item.reference.per100g.fiber * item.estimatedGrams / 100, sourceFoodId: item.reference.sourceFoodId }] : []) })
  const feedback = buildMealFeedback({ locale: body.data.locale, reviewId, fit, suggestions, compositionInsights })
  const dateKey = body.data.dateKey ?? dayKeyAt(new Date(), operationContext.timeZone)
  const review = {
    id: reviewId,
    dateKey,
    mealType,
    score: fit.score,
    scoreLow: fit.score,
    scoreHigh: fit.score,
    confidence: fit.confidence,
    referenceCoverage: fit.referenceCoverage,
    breakdown: fit.breakdown,
    totals: fit.totals,
    gaps: fit.gaps,
    reasons: fit.reasonKeys,
    suggestions,
    locale: body.data.locale,
    compositionInsights,
  }
  const meals = resolved.map((item, index) => {
    const totals = scaleNutrients(item.profile.per100g, item.grams)
    const original = body.data.items[index]
    return {
      id: `food-${reviewId}-${index}`,
      name: item.name,
      brand: item.brand || item.profile.sourceLabel,
      barcode: item.barcode || "",
      grams: item.grams,
      source: sourceForMeal(item.profile, Boolean(item.barcode)),
      calories: totals.calories,
      protein: totals.protein,
      carbs: totals.carbs,
      fat: totals.fat,
      fiber: totals.fiber,
      sugar: totals.sugar,
      salt: totals.salt,
      micros: totals.micros,
      nutritionReference: storedNutrientReference(item.profile),
      sourceFoodId: item.profile.sourceFoodId || "",
      nutritionSource: item.profile.source,
      nutritionQuality: item.profile.quality,
      dataAge: item.profile.dataAge || "",
      normalizedFoodKey: original.estimatedGrams ? normalizeFoodKey(item.name) : "",
      estimatedGrams: original.estimatedGrams,
      estimatedNutrition: original.estimatedGrams ? scaleNutrients(item.profile.per100g, original.estimatedGrams) : undefined,
      confirmedNutrition: totals,
    }
  })
  const write = await admin.rpc("v38_confirm_meal_log", { p_user_id: auth.user.id, p_review: review, p_meals: meals })
  if (write.error) {
    console.error("[meals.confirm] database failure", {
      traceId: guard.context.traceId,
      code: write.error.code,
    })
    return nativeJson(request, { error: "meal_save_failed", traceId: guard.context.traceId }, { status: 500 })
  }
  const compositionWrite = await admin.from("coach_meal_reviews").update({ composition_insights: compositionInsights }).eq("id", write.data ?? reviewId).eq("user_id", auth.user.id)
  if (compositionWrite.error) return nativeJson(request, { error: "meal_review_update_failed", traceId: guard.context.traceId }, { status: 500 })

  await admin.from("daily_decisions").update({ completed_at: new Date().toISOString() }).eq("user_id", auth.user.id).eq("date_key", dateKey).eq("action", "nutrition")
  const replan = await runLiveReplan(operationContext, "meal_saved", guard.context.requestId, dateKey)
  return nativeJson(request, { meals, reviewId: write.data ?? reviewId, nutritionToday: nutritionTodayAfterMeal(context, fit), feedback, decision: replan.dailyLoop?.decision ?? context.decision, energyExpenditure: replan.energyExpenditure, intelligence: replan.intelligence, replanFailures: replan.failures, traceId: guard.context.traceId })
}

function resolveItem(userId: string, item: z.infer<typeof itemSchema>, mealType: string, index: number): ResolvedMealItem {
  const token = item.referenceToken ? verifyNutritionReferencePayload(item.referenceToken, userId) : null
  if (item.referenceToken && !token) throw new Error("reference_expired")
  if (token?.foodName && normalized(token.foodName) !== normalized(item.name)) throw new Error("food_name_changed")
  if (!token && normalized(item.originalName) !== normalized(item.name)) throw new Error("food_name_changed")
  if (!token && !item.correctedPer100g) throw new Error("nutrition_reference_required")

  let profile: NutrientProfile
  if (item.correctedPer100g) {
    const source = token ? "user_corrected" as const : "user_entered" as const
    profile = {
      basisGrams: 100,
      per100g: sanitizeAmounts(item.correctedPer100g),
      availableNutrients: sanitizeNutrientKeys(item.availableNutrients),
      source,
      sourceFoodId: token?.profile.sourceFoodId,
      sourceLabel: source === "user_corrected" ? "User corrected" : "Manual entry",
      quality: "user_entered",
      dataAge: token?.profile.dataAge,
      visual: token?.profile.visual,
    }
  } else {
    profile = token!.profile
  }
  return { id: item.id || `meal-item-${index}`, name: item.name, brand: item.brand, barcode: item.barcode, grams: item.grams, mealType, profile, estimatedGrams: item.estimatedGrams }
}

function sanitizeAmounts(value: z.infer<typeof primarySchema>): NutrientAmounts {
  const micros = Object.fromEntries(Object.entries(value.micros).filter(([key]) => microKeys.has(key)).map(([key, amount]) => [key, Math.round(Number(amount) * 10) / 10]))
  return { calories: value.calories, protein: value.protein, carbs: value.carbs, fat: value.fat, fiber: value.fiber, sugar: value.sugar, salt: value.salt, micros }
}

function sanitizeNutrientKeys(keys?: string[]): NutrientKey[] {
  if (keys === undefined) return ["calories", "protein", "carbs", "fat", "fiber", "sugar", "salt"]
  const result = (keys ?? []).filter((key): key is NutrientKey => nutrientKeys.has(key))
  return result
}

function feedbackFromStoredReview(locale: Locale, row: Record<string, any>) {
  const gaps = row.gaps && typeof row.gaps === "object" ? row.gaps : {}
  const fit = {
    score: row.score === null ? null : Number(row.score), scoreRange: null, confidence: Number(row.confidence || 0), referenceCoverage: Number(row.reference_coverage || 0),
    breakdown: { protein: 0, energy: 0, fiber: 0, training: null }, totals: { calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 },
    gaps: { protein: Number(gaps.protein || 0), calories: Number(gaps.calories || 0) }, reasons: [], reasonKeys: Array.isArray(row.reasons) ? row.reasons.map(String) : [],
  }
  const suggestions = Array.isArray(row.suggestions) ? row.suggestions as MealCoachSuggestion[] : []
  return buildMealFeedback({ locale, reviewId: String(row.id), fit, suggestions, compositionInsights: Array.isArray(row.composition_insights) ? row.composition_insights : [] })
}

function sourceForMeal(profile: NutrientProfile, barcode: boolean) {
  if (barcode) return "barcode"
  if (profile.source === "user_entered" || profile.source === "user_corrected") return "manual"
  return "search"
}

const nutrientKeys = new Set(["calories", "protein", "carbs", "fat", "fiber", "sugar", "salt", "vitaminD", "vitaminB12", "iron", "magnesium", "calcium", "potassium", "zinc", "omega3"])
const microKeys = new Set(["vitaminD", "vitaminB12", "iron", "magnesium", "calcium", "potassium", "zinc", "omega3"])
function normalized(value: string) { return value.trim().toLocaleLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim() }

export function OPTIONS(request: Request) { return nativePreflight(request, "POST, OPTIONS") }
