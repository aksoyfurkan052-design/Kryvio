import { z } from "zod"
import { validateApiRequest } from "@/lib/apiSecurity"
import { normalizeMealType } from "@/lib/coachServer"
import { findNutritionReference } from "@/lib/foodSearchServer"
import { buildNutritionFromReference, normalizeFoodKey, reconcileScanItem } from "@/lib/foodReconciliation"
import { mealCoachSuggestions, scoreMealFit, type MealFitInput } from "@/lib/mealCoach"
import { buildMealCompositionInsights } from "@/lib/mealComposition"
import { resolveFoodVisual } from "@/lib/foodVisuals"
import { nativeJson, nativePreflight } from "@/lib/nativeCors"
import { verifyReviewToken } from "@/lib/reviewToken"
import { authenticateRequest } from "@/lib/serverAuth"
import { getSupabaseAdmin } from "@/lib/supabaseAdmin"
import type { DietPreference, FoodAssumption, FoodComponent, FoodScanItemV2, Locale, MealCompositionInsight, MealType } from "@/lib/types"
import { getHealthConsentState } from "@/lib/healthConsent"
import { runLiveReplan } from "@/lib/liveReplan"

const schema = z.object({
  reviewToken: z.string().min(40).max(60_000),
  mealType: z.enum(["Frühstück", "Mittagessen", "Abendessen", "Snacks"]),
  items: z.array(z.object({ name: z.string().trim().min(1).max(120), grams: z.number().min(1).max(3000) })).min(1).max(8),
}).strict()

type TokenPayload = {
  userId: string
  reviewId: string
  dateKey: string
  locale: Locale
  mealType: MealType
  items: FoodScanItemV2[]
  dishName?: string
  components?: FoodComponent[]
  assumption?: FoodAssumption | null
  compositionInsights?: MealCompositionInsight[]
  context: Omit<MealFitInput, "items" | "mealType" | "finalized"> & { dietPreference: DietPreference; foodAllergies: string[] }
}

export async function POST(request: Request) {
  const guard = validateApiRequest(request, { methods: "POST", contentTypes: ["application/json"], maxBytes: 90_000, requireIdempotency: true })
  if (!guard.ok) return nativeJson(request, { error: guard.error }, { status: guard.status })
  const auth = await authenticateRequest(request)
  if (!auth) return nativeJson(request, { error: "authentication_required", traceId: guard.context.traceId }, { status: 401 })
  if (!(await getHealthConsentState(auth)).granted) return nativeJson(request, { error: "health_consent_required", traceId: guard.context.traceId }, { status: 403 })
  const parsed = schema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return nativeJson(request, { error: "invalid_confirmation", traceId: guard.context.traceId }, { status: 400 })
  const token = verifyReviewToken<TokenPayload>(parsed.data.reviewToken)
  if (!token || token.userId !== auth.user.id || !Array.isArray(token.items)) return nativeJson(request, { error: "review_expired", traceId: guard.context.traceId }, { status: 410 })

  const confirmedItems = await Promise.all(parsed.data.items.map(async (item, index) => {
    const original = token.items.find((candidate) => normalizeFoodKey(candidate.name) === normalizeFoodKey(item.name)) ?? token.items[index]
    const changedName = !original || normalizeFoodKey(item.name) !== normalizeFoodKey(original.name)
    if (!changedName && original.reference) {
      const values = buildNutritionFromReference(original.reference.per100g, item.grams)
      return {
        ...original,
        name: item.name,
        estimatedGrams: item.grams,
        gramsRange: { low: item.grams, high: item.grams },
        portionConfidence: 1,
        calories: values.calories,
        protein: values.protein,
        carbs: values.carbs,
        fat: values.fat,
      }
    }
    const reference = await findNutritionReference(item.name, token.locale)
    return reconcileScanItem({
      name: item.name,
      estimatedGrams: item.grams,
      gramsRange: { low: item.grams, high: item.grams },
      portionConfidence: 1,
      confidence: changedName ? 0.75 : original?.confidence ?? 0.65,
      hiddenIngredientsLikely: original?.hiddenIngredientsLikely ?? false,
      uncertaintyReasons: original?.uncertaintyReasons ?? ["user_added"],
      componentId: original?.componentId || `component-confirmed-${index + 1}`,
      evidence: original?.evidence || "user_confirmed",
      role: original?.role || "mixed",
      visual: original?.visual ?? resolveFoodVisual({ name: item.name }),
    }, reference ?? undefined, item.grams)
  }))
  const mealType = normalizeMealType(parsed.data.mealType, auth.timeZone)
  const fit = scoreMealFit({ ...token.context, items: confirmedItems, mealType, finalized: true })
  if (fit.score === null) return nativeJson(request, { error: "nutrition_reference_required", traceId: guard.context.traceId }, { status: 422 })
  const suggestions = mealCoachSuggestions({ locale: token.locale, dietPreference: token.context.dietPreference, allergies: token.context.foodAllergies, proteinGap: fit.gaps.protein, caloriesGap: fit.gaps.calories })
  const compositionInsights = buildMealCompositionInsights({ locale: token.locale, items: compositionItems(confirmedItems) })
  const meals = confirmedItems.map((item, index) => ({
    id: `food-${crypto.randomUUID()}`,
    meal: mealType,
    name: item.name,
    brand: item.reference ? `Kryvio · ${item.reference.sourceLabel}` : "Kryvio Coach",
    barcode: "",
    grams: item.estimatedGrams,
    calories: item.calories,
    protein: item.protein,
    carbs: item.carbs,
    fat: item.fat,
    fiber: item.reference ? item.reference.per100g.fiber * item.estimatedGrams / 100 : 0,
    sugar: item.reference ? item.reference.per100g.sugar * item.estimatedGrams / 100 : 0,
    salt: item.reference ? item.reference.per100g.salt * item.estimatedGrams / 100 : 0,
    estimatedGrams: token.items[index]?.estimatedGrams ?? item.estimatedGrams,
    normalizedFoodKey: normalizeFoodKey(item.name),
    sourceFoodId: item.reference?.sourceFoodId ?? null,
    nutritionSource: item.reference?.source ?? null,
    estimatedNutrition: token.items[index] ? nutrition(token.items[index]) : nutrition(item),
    confirmedNutrition: nutrition(item),
  }))
  const review = {
    id: token.reviewId,
    dateKey: token.dateKey,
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
    locale: token.locale,
    dishName: token.dishName ?? null,
    compositionInsights,
  }
  const admin = getSupabaseAdmin()
  if (!admin) return nativeJson(request, { error: "service_unavailable", traceId: guard.context.traceId }, { status: 503 })
  const { data: existing } = await admin
    .from("coach_meal_reviews")
    .select("id,meal_ids")
    .eq("id", token.reviewId)
    .eq("user_id", auth.user.id)
    .maybeSingle()
  if (existing) {
    return nativeJson(request, {
      saved: Array.isArray(existing.meal_ids) ? existing.meal_ids.length : 0,
      reviewId: existing.id,
      duplicate: true,
      traceId: guard.context.traceId,
    })
  }
  const { data: reviewId, error } = await admin.rpc("v37_confirm_meal_review", { p_user_id: auth.user.id, p_review: review, p_meals: meals })
  if (error) return nativeJson(request, { error: "meal_save_failed", traceId: guard.context.traceId }, { status: 500 })
  const compositionWrite = await admin.from("coach_meal_reviews").update({ composition_insights: compositionInsights }).eq("id", reviewId ?? token.reviewId).eq("user_id", auth.user.id)
  if (compositionWrite.error) return nativeJson(request, { error: "meal_review_update_failed", traceId: guard.context.traceId }, { status: 500 })
  await admin.from("daily_decisions").update({ completed_at: new Date().toISOString() }).eq("user_id", auth.user.id).eq("date_key", token.dateKey).eq("action", "nutrition")
  const replan = await runLiveReplan(auth, "meal_saved", guard.context.requestId, token.dateKey)
  return nativeJson(request, { saved: meals.length, reviewId, review: { ...review, scoreRange: null, compositionInsights }, decision: replan.dailyLoop?.decision ?? null, energyExpenditure: replan.energyExpenditure, intelligence: replan.intelligence, replanFailures: replan.failures, traceId: guard.context.traceId })
}

function nutrition(item: FoodScanItemV2) {
  return { calories: item.calories, protein: item.protein, carbs: item.carbs, fat: item.fat, fiber: item.reference ? item.reference.per100g.fiber * item.estimatedGrams / 100 : 0, sugar: item.reference ? item.reference.per100g.sugar * item.estimatedGrams / 100 : 0, salt: item.reference ? item.reference.per100g.salt * item.estimatedGrams / 100 : 0 }
}

function compositionItems(items: FoodScanItemV2[]) {
  return items.flatMap((item) => item.reference ? [{
    name: item.name,
    grams: item.estimatedGrams,
    calories: item.calories,
    protein: item.protein,
    fiber: item.reference.per100g.fiber * item.estimatedGrams / 100,
    sourceFoodId: item.reference.sourceFoodId,
  }] : [])
}

export function OPTIONS(request: Request) { return nativePreflight(request, "POST, OPTIONS") }
