import { z } from "zod"
import { createNutritionToday, dayKeyAt, nutrientProfileFromServing, scaleNutrients, type NutrientAmounts, type NutrientKey, type NutrientProfile } from "@kryvio/core"
import { validateApiRequest } from "@/lib/apiSecurity"
import { loadServerCoachContext, normalizeMealType } from "@/lib/coachServer"
import { mealCoachSuggestions, scoreMealFit } from "@/lib/mealCoach"
import { buildMealFeedback, nutritionTodayFromContext, resolvedMealToScanItem, storedNutrientReference } from "@/lib/mealLogServer"
import { nativeJson, nativePreflight } from "@/lib/nativeCors"
import { nutrientAmounts, normalizeStoredNutrientProfile } from "@/lib/nutritionProfile"
import { verifyNutritionReferencePayload } from "@/lib/nutritionToken"
import { recalculateDailyLoop } from "@/lib/recoveryServer"
import { authenticateRequest } from "@/lib/serverAuth"
import { getSupabaseAdmin } from "@/lib/supabaseAdmin"
import { buildMealCompositionInsights } from "@/lib/mealComposition"
import { recalculateEnergyExpenditure } from "@/lib/expenditureServer"

const amountsSchema = z.object({
  calories: z.number().min(0).max(3000), protein: z.number().min(0).max(100), carbs: z.number().min(0).max(100), fat: z.number().min(0).max(100),
  fiber: z.number().min(0).max(100), sugar: z.number().min(0).max(100), salt: z.number().min(0).max(100), micros: z.record(z.string(), z.number().min(0).max(1_000_000)).default({}),
}).strict()
const patchSchema = z.object({
  locale: z.enum(["de", "en", "tr"]),
  name: z.string().trim().min(1).max(120).optional(),
  mealType: z.string().trim().min(1).max(40).optional(),
  grams: z.number().min(1).max(3000).optional(),
  favorite: z.boolean().optional(),
  referenceToken: z.string().min(40).max(60_000).optional(),
  correctedPer100g: amountsSchema.optional(),
  availableNutrients: z.array(z.string().max(32)).max(20).optional(),
}).strict()

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const guard = validateApiRequest(request, { methods: "PATCH", contentTypes: ["application/json"], maxBytes: 96_000, requireIdempotency: true })
  if (!guard.ok) return nativeJson(request, { error: guard.error }, { status: guard.status })
  const auth = await authenticateRequest(request)
  if (!auth) return nativeJson(request, { error: "authentication_required" }, { status: 401 })
  const body = patchSchema.safeParse(await request.json().catch(() => null))
  if (!body.success) return nativeJson(request, { error: "invalid_meal_update" }, { status: 400 })
  const { id } = await params
  const admin = getSupabaseAdmin()
  if (!admin) return nativeJson(request, { error: "service_unavailable" }, { status: 503 })
  const current = await admin.from("meals").select("*").eq("id", id).eq("user_id", auth.user.id).maybeSingle()
  if (current.error) return nativeJson(request, { error: "meal_lookup_failed" }, { status: 500 })
  if (!current.data) return nativeJson(request, { error: "meal_not_found" }, { status: 404 })

  const row = current.data as Record<string, any>
  const nextName = body.data.name ?? String(row.name)
  const nameChanged = normalized(nextName) !== normalized(String(row.name))
  const verified = body.data.referenceToken ? verifyNutritionReferencePayload(body.data.referenceToken, auth.user.id) : null
  if (body.data.referenceToken && !verified) return nativeJson(request, { error: "reference_expired" }, { status: 410 })
  if (nameChanged && (!verified || (verified.foodName && normalized(verified.foodName) !== normalized(nextName)))) return nativeJson(request, { error: "food_name_changed" }, { status: 422 })

  const storedProfile = normalizeStoredNutrientProfile(row.nutrition_reference) ?? fallbackProfile(row)
  let profile = verified?.profile ?? storedProfile
  if (body.data.correctedPer100g) profile = correctedProfile(profile, body.data.correctedPer100g, body.data.availableNutrients)
  const grams = body.data.grams ?? Number(row.grams || 100)
  const totals = scaleNutrients(profile.per100g, grams)
  const mealType = normalizeMealType(body.data.mealType ?? row.meal, auth.timeZone)
  const context = await loadServerCoachContext(auth).catch(() => null)
  if (!context) return nativeJson(request, { error: "nutrition_context_failed" }, { status: 503 })
  const old = nutrientAmounts(row)
  const item = resolvedMealToScanItem({ id, name: nextName, brand: row.brand, barcode: row.barcode, grams, mealType, profile })
  const fit = scoreMealFit({
    items: [item], mealType, caloriesTarget: context.targets.calories, proteinTarget: context.targets.protein,
    caloriesConsumed: Math.max(0, context.today.calories - old.calories), proteinConsumed: Math.max(0, context.today.protein - old.protein),
    trainingStatus: context.training.status, recoveryLow: context.recovery.readinessRange?.low, finalized: true,
  })
  const suggestions = mealCoachSuggestions({ locale: body.data.locale, dietPreference: context.profile.dietPreference, allergies: context.profile.foodAllergies, proteinGap: fit.gaps.protein, caloriesGap: fit.gaps.calories })
  const reviewId = String(row.meal_review_id || guard.context.requestId)
  const compositionInsights = buildMealCompositionInsights({ locale: body.data.locale, items: item.reference ? [{ name: item.name, grams: item.estimatedGrams, calories: item.calories, protein: item.protein, fiber: item.reference.per100g.fiber * item.estimatedGrams / 100, sourceFoodId: item.reference.sourceFoodId }] : [] })
  const feedback = buildMealFeedback({ locale: body.data.locale, reviewId, fit, suggestions, compositionInsights })
  const values = {
    name: nextName, meal: mealType, grams, favorite: body.data.favorite ?? Boolean(row.favorite),
    calories: totals.calories, protein: totals.protein, carbs: totals.carbs, fat: totals.fat, fiber: totals.fiber, sugar: totals.sugar, salt: totals.salt, micros: totals.micros,
    nutrition_reference: storedNutrientReference(profile), source_food_id: profile.sourceFoodId ?? null, nutrition_source: profile.source,
    nutrition_quality: profile.quality, data_age: profile.dataAge ?? null, updated_at: new Date().toISOString(),
  }
  const update = await admin.from("meals").update(values).eq("id", id).eq("user_id", auth.user.id).select("*").single()
  if (update.error) return nativeJson(request, { error: "meal_update_failed" }, { status: 500 })
  if (row.meal_review_id) await admin.from("coach_meal_reviews").update({ score: fit.score, score_low: fit.score, score_high: fit.score, confidence: fit.confidence, reference_coverage: fit.referenceCoverage, breakdown: fit.breakdown, totals: fit.totals, gaps: fit.gaps, reasons: fit.reasonKeys, suggestions, composition_insights: compositionInsights, updated_at: new Date().toISOString() }).eq("id", row.meal_review_id).eq("user_id", auth.user.id)
  const dateKey = dayKeyAt(String(row.created_at || Date.now()), auth.timeZone)
  const loop = await recalculateDailyLoop(auth, dateKey, "meal_changed").catch(() => null)
  const energyExpenditure = await recalculateEnergyExpenditure(auth, dateKey).catch(() => null)
  return nativeJson(request, { meal: update.data, nutritionToday: replacementToday(context, old, totals), feedback, decision: loop?.decision ?? context.decision, energyExpenditure })
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const guard = validateApiRequest(request, { methods: "DELETE", requireIdempotency: true })
  if (!guard.ok) return nativeJson(request, { error: guard.error }, { status: guard.status })
  const auth = await authenticateRequest(request)
  if (!auth) return nativeJson(request, { error: "authentication_required" }, { status: 401 })
  const { id } = await params
  const admin = getSupabaseAdmin()
  if (!admin) return nativeJson(request, { error: "service_unavailable" }, { status: 503 })
  const current = await admin.from("meals").select("id,meal_review_id,created_at").eq("id", id).eq("user_id", auth.user.id).maybeSingle()
  if (current.error) return nativeJson(request, { error: "meal_lookup_failed" }, { status: 500 })
  if (!current.data) return nativeJson(request, { deleted: true, duplicate: true })
  const remove = await admin.from("meals").delete().eq("id", id).eq("user_id", auth.user.id)
  if (remove.error) return nativeJson(request, { error: "meal_delete_failed" }, { status: 500 })
  if (current.data.meal_review_id) {
    const review = await admin.from("coach_meal_reviews").select("meal_ids").eq("id", current.data.meal_review_id).eq("user_id", auth.user.id).maybeSingle()
    const remaining = (Array.isArray(review.data?.meal_ids) ? review.data.meal_ids : []).filter((mealId: string) => mealId !== id)
    if (remaining.length) await admin.from("coach_meal_reviews").update({ meal_ids: remaining, updated_at: new Date().toISOString() }).eq("id", current.data.meal_review_id).eq("user_id", auth.user.id)
    else await admin.from("coach_meal_reviews").delete().eq("id", current.data.meal_review_id).eq("user_id", auth.user.id)
  }
  const dateKey = dayKeyAt(String(current.data.created_at || Date.now()), auth.timeZone)
  const loop = await recalculateDailyLoop(auth, dateKey, "meal_changed").catch(() => null)
  const energyExpenditure = await recalculateEnergyExpenditure(auth, dateKey).catch(() => null)
  const context = await loadServerCoachContext(auth).catch(() => null)
  return nativeJson(request, { deleted: true, nutritionToday: context ? nutritionTodayFromContext(context) : null, decision: loop?.decision ?? context?.decision ?? null, energyExpenditure })
}

function fallbackProfile(row: Record<string, any>): NutrientProfile {
  return nutrientProfileFromServing({ servingGrams: Math.max(1, Number(row.grams || 100)), amounts: nutrientAmounts(row), source: "user_entered", sourceFoodId: row.source_food_id || undefined, sourceLabel: row.brand || "Legacy meal", quality: "user_entered", dataAge: row.data_age || undefined })
}
function correctedProfile(base: NutrientProfile, amounts: z.infer<typeof amountsSchema>, keys?: string[]): NutrientProfile {
  return { ...base, per100g: nutrientAmounts(amounts), availableNutrients: (keys ?? ["calories", "protein", "carbs", "fat", "fiber", "sugar", "salt"]).filter((key): key is NutrientKey => nutrientKeys.has(key)), source: "user_corrected", sourceLabel: "User corrected", quality: "user_entered", referenceToken: undefined }
}
function replacementToday(context: Awaited<ReturnType<typeof loadServerCoachContext>>, old: NutrientAmounts, next: NutrientAmounts) {
  return createNutritionToday({ calories: context.today.calories - old.calories + next.calories, protein: context.today.protein - old.protein + next.protein, carbs: context.today.carbs - old.carbs + next.carbs, fat: context.today.fat - old.fat + next.fat }, context.targets)
}
const nutrientKeys = new Set(["calories", "protein", "carbs", "fat", "fiber", "sugar", "salt", "vitaminD", "vitaminB12", "iron", "magnesium", "calcium", "potassium", "zinc", "omega3"])
function normalized(value: string) { return value.trim().toLocaleLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim() }

export function OPTIONS(request: Request) { return nativePreflight(request, "PATCH, DELETE, OPTIONS") }
