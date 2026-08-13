import type { Session } from "@supabase/supabase-js"
import type { CanonicalCoachContextRef } from "@kryvio/product-ui/daily-intelligence"
import { buildAnalyticsPayload, buildProductTruth, createAiQuotaSnapshot, createDayContext, createFoodReviewDraft, createNutritionToday, createNutritionTodayV4, dayKeyAt, deniedAccess, KryvioApiError, mealConfirmationItems, MobileBootstrapError, normalizeAiQuotaSnapshot, normalizeProductCapabilities, resolveProductCapabilities, runtimeTimeZone, unavailableBillingCatalog, type AdaptiveTrainingPlan, type AnalyticsPayload, type AnalyticsRange, type BillingPurchaseResult, type BodyCompositionMeasurement, type BodyCompositionSource, type BodyConcern, type BodyWeightEntry, type BootstrapPayload, type BootstrapPayloadV7, type DailyLoopEvent, type DashboardViewModel, type EnergyExpenditureState, type FoodReviewDraft, type FoodScanResultV2, type FoodScanResultV3, type HealthSignalState, type LegalGateState, type MealLogResult, type NutritionTodayV4, type OnboardingCalibrationSnapshot, type OnboardingCompletion, type OnboardingDraft, type PostWorkoutFeedback, type PostWorkoutReview, type ProductiveCoachActionResult, type ProductTruthSnapshot, type SupplementLogStatus, type SupplementRoutine, type SupplementToday, type TrainingAdaptationEvent, type TrainingProfile, type TrainingSetupReceipt, type UrgentRecoverySignal } from "@kryvio/core"
import type { FoodSearchResult, MealCoachReview, MealType, WorkoutSession, WorkoutTemplate } from "../../lib/types"
import { orderedWorkoutMutationTimestamp } from "../../lib/training"
import { persistOrQueue } from "./offline"
import { supabase } from "./supabase"
import { apiBase, apiPlatform } from "./runtime"
import type { NativeGooglePurchase } from "./billing"
import { isDeviceOffline } from "./network"
import { qaNowForUser, qaRequestHeadersForUser } from "./qaTestClock"

function nativeDayHeaders(session: Session, extra: Record<string, string> = {}, qaHeaders: Record<string, string> = {}) {
  return {
    Authorization: `Bearer ${session.access_token}`,
    "X-Kryvio-Timezone": runtimeTimeZone(),
    ...qaHeaders,
    ...extra,
  }
}

export type MobileData = {
  mfaRequired?: boolean
  betaAccess: BootstrapPayload["betaAccess"]
  exerciseMedia: BootstrapPayload["exerciseMedia"]
  profile: Record<string, any> | null
  plan: "free" | "pro" | "ultra"
  meals: Array<Record<string, any>>
  mealHistory: Array<Record<string, any>>
  nutritionToday: NutritionTodayV4
  mealReviews: Array<Record<string, any>>
  templates: WorkoutTemplate[]
  workouts: WorkoutSession[]
  health: Record<string, any> | null
  healthHistory: Array<Record<string, any>>
  recovery: Record<string, any> | null
  recoveryHistory: Array<Record<string, any>>
  checkIn: Record<string, any> | null
  checkIns: Array<Record<string, any>>
  decision: Record<string, any> | null
  decisions: Array<Record<string, any>>
  device: Record<string, any> | null
  settings: Record<string, any> | null
  entitlement: BootstrapPayload["entitlement"]
  activeSession: Record<string, any> | null
  devices: Array<Record<string, any>>
  coachProposals: Array<Record<string, any>>
  weeklyReview: BootstrapPayload["weeklyReview"]
  betaReview: BootstrapPayload["betaReview"]
  starter: BootstrapPayload["starter"]
  onboarding: OnboardingCalibrationSnapshot | null
  supplements: SupplementRoutine[]
  supplementToday: SupplementToday[]
  healthConsent: { granted: boolean; version: string | null; consentedAt: string | null; withdrawnAt: string | null }
  wearableConsent: { granted: boolean; version: string | null; consentedAt: string | null; withdrawnAt: string | null }
  weightHistory: BodyWeightEntry[]
  energyExpenditure: EnergyExpenditureState | null
  activeEnergyFuel: { currentKcal: number; capKcal: 600; source: "health" | "none" }
  legal: LegalGateState
  dashboard: DashboardViewModel
  healthSignals: HealthSignalState[]
  compactTrends: AnalyticsPayload
  capabilities: BootstrapPayloadV7["capabilities"]
  aiQuota: BootstrapPayloadV7["aiQuota"]
  recommendations: BootstrapPayloadV7["recommendations"]
  intelligenceActivity: BootstrapPayloadV7["intelligenceActivity"]
  baselineSummary: BootstrapPayloadV7["baselineSummary"]
  weeklyIntelligence: BootstrapPayloadV7["weeklyIntelligence"]
  billingCatalog: BootstrapPayloadV7["billingCatalog"]
  syncDiagnostics: BootstrapPayloadV7["syncDiagnostics"]
  truth: ProductTruthSnapshot
}

export type MobileBodyCompositionResponse = {
  snapshot: NonNullable<ProductTruthSnapshot["bodyComposition"]>
  measurements: BodyCompositionMeasurement[]
  schemaAvailable: boolean
}

export type MobilePersonalizationValue =
  | { kind: "boolean"; value: boolean }
  | { kind: "number"; value: number; unit?: string | null }
  | { kind: "enum"; value: string }
  | { kind: "string_list"; value: string[] }

export type MobilePersonalizationOverview = {
  schemaVersion: 1
  environment: "preview" | "development" | "test" | "local"
  personalizationEnabled: boolean
  memory: Array<{ id: string; stableId: string; memoryClass: string; category: string; key: string; value: unknown; sourceKind: string; evidenceIds: string[]; confidence: "low" | "medium" | "high"; status: string; updatedAt: string; expiresAt: string | null; reviewAt: string | null; userEditable: boolean; policyVersion: string; resultVersion: number }>
  exerciseProfiles: Array<{ id: string; exerciseIdentityKey: string; exerciseIdentity: Record<string, unknown>; profile: Record<string, unknown>; confidence: "low" | "medium" | "high"; evidenceSessionIds: string[]; evidenceOutcomeIds: string[]; updatedAt: string; expiresAt: string; policyVersion: string; resultVersion: number }>
  currentDecisions: Array<{ id: string; decisionKey: string; subjectKey: string | null; domain: string; candidateType: string; titleKey: string | null; nextActionKey: string | null; before: Record<string, unknown> | null; after: Record<string, unknown> | null; confidence: "low" | "medium" | "high"; usedInputs: Array<{ id: string; kind: string }>; evidence: Array<{ code: string; sourceIds: string[] }>; missingEvidence: Array<{ code: string }>; safetyConstraints: Array<{ code: string }>; userConfirmationRequired: boolean; reversible: boolean; recommendationId: string | null; recommendationVersion: string | null; policyVersion: string; modelVersion: string | null; resultVersion: number; generatedAt: string; expiresAt: string }>
  progressionHistory: Array<{ id: string; eventType: string; status: string; before: Record<string, unknown> | null; after: Record<string, unknown> | null; reversible: boolean; parentEventId: string | null; createdAt: string; appliedAt: string | null; revertedAt: string | null }>
  currentDecisionCount: number
  lastSnapshotAt: string | null
  canReset: boolean
  globalLearningEnabled: false
}

export type MobileTrainingSetupPayload = Pick<TrainingProfile,
  "primaryGoal" | "secondaryGoal" | "preferredStyle" | "sessionsPerWeek" | "flexibleSchedule" | "preferredDays" |
  "sessionDurationMin" | "equipment" | "experience" | "musclePriorities" | "movementPreferences" | "movementExclusions" |
  "constraints" | "recoveryTolerance" | "volumePreference" | "progressionPreference" | "source"
>

export type MobileTrainingSystemResponse = {
  profile: TrainingProfile | null
  activePlan: AdaptiveTrainingPlan | null
  receipt: TrainingSetupReceipt | null
  planHistory: Array<{ id: string; planVersion: number; status: string; createdAt: string }>
  schemaAvailable: boolean
}

export async function loadMobileData(session: Session): Promise<MobileData> {
  if (await isDeviceOffline()) throw new MobileBootstrapError("offline", { retryable: true })
  const qaHeaders = await qaRequestHeadersForUser(session.user.id)
  const controller = new AbortController()
  const timer = window.setTimeout(() => controller.abort("bootstrap_timeout"), 12_000)
  let response: Response
  try {
    response = await fetch(`${apiBase()}/api/app/bootstrap`, {
      headers: nativeDayHeaders(session, { "X-Kryvio-Platform": apiPlatform() }, qaHeaders),
      signal: controller.signal,
    })
  } catch (error) {
    if (await isDeviceOffline()) throw new MobileBootstrapError("offline", { retryable: true, cause: error })
    if (controller.signal.aborted) throw new MobileBootstrapError("timeout", { retryable: true, cause: error })
    throw new MobileBootstrapError("server_error", { retryable: true, cause: error })
  } finally {
    window.clearTimeout(timer)
  }
  const responsePayload = await response.json().catch(() => null)
  if (response.ok) {
    const payload = responsePayload as BootstrapPayload
    const meals = Array.isArray(payload.meals) ? payload.meals : []
    const mealHistory = Array.isArray(payload.mealHistory) ? payload.mealHistory : meals
    const templates = Array.isArray(payload.templates) ? payload.templates : []
    const workouts = Array.isArray(payload.workouts) ? payload.workouts : []
    const healthHistory = Array.isArray(payload.healthHistory) ? payload.healthHistory : payload.health ? [payload.health] : []
    const recoveryHistory = Array.isArray(payload.recoveryHistory) ? payload.recoveryHistory : payload.recovery ? [payload.recovery] : []
    const checkIns = Array.isArray(payload.checkIns) ? payload.checkIns : payload.checkIn ? [payload.checkIn] : []
    const decisions = Array.isArray(payload.decisions) ? payload.decisions : payload.decision ? [payload.decision] : []
    const devices = Array.isArray(payload.devices) ? payload.devices : payload.device ? [payload.device] : []
    const nutritionToday = "nutritionToday" in payload && "version" in payload.nutritionToday ? payload.nutritionToday : fallbackNutritionToday(payload.profile, meals)
    const dashboard = "dashboard" in payload ? payload.dashboard : fallbackDashboard(payload.profile, meals)
    const healthSignals = "healthSignals" in payload ? payload.healthSignals : []
    const capabilities = normalizeProductCapabilities(payload.entitlement, "capabilities" in payload ? payload.capabilities : null)
    const aiQuota = normalizeAiQuotaSnapshot(payload.entitlement.plan, "aiQuota" in payload ? payload.aiQuota : null, payload.generatedAt)
    const recommendations = "recommendations" in payload ? payload.recommendations : []
    const syncDiagnostics = "syncDiagnostics" in payload ? payload.syncDiagnostics : []
    const truth = "truth" in payload ? { ...payload.truth, capabilities } : buildProductTruth({
      dayContext: createDayContext({ now: payload.generatedAt, timeZone: runtimeTimeZone() }),
      currentUser: { id: session.user.id, displayName: typeof payload.profile?.name === "string" ? payload.profile.name : null },
      profile: payload.profile,
      locale: payload.profile?.locale ?? payload.settings?.locale,
      capabilities,
      entitlement: payload.entitlement,
      nutritionToday,
      currentCheckin: payload.checkIn,
      currentWorkout: payload.activeSession,
      readiness: dashboard.recovery,
      recommendations,
      healthSignals,
      syncDiagnostics,
      notificationState: {
        morningBriefingEnabled: Boolean(payload.settings?.morning_briefing_enabled),
        morningBriefingTime: typeof payload.settings?.morning_briefing_time === "string" ? payload.settings.morning_briefing_time : null,
      },
      lastUpdatedAt: payload.generatedAt,
    })
    return {
      betaAccess: payload.betaAccess ?? deniedAccess(),
      exerciseMedia: Array.isArray(payload.exerciseMedia) ? payload.exerciseMedia : [],
      profile: payload.profile,
      settings: payload.settings,
      entitlement: payload.entitlement,
      plan: payload.entitlement.plan,
      meals,
      mealHistory,
      nutritionToday,
      mealReviews: "mealReviews" in payload && Array.isArray(payload.mealReviews) ? payload.mealReviews : [],
      templates: templates.map(rowToTemplate),
      workouts: workouts.map(rowToWorkout),
      health: payload.health,
      healthHistory,
      recovery: payload.recovery,
      recoveryHistory,
      checkIn: payload.checkIn,
      checkIns,
      decision: payload.decision,
      decisions,
      device: payload.device,
      devices,
      coachProposals: Array.isArray(payload.coachProposals) ? payload.coachProposals : [],
      weeklyReview: payload.weeklyReview ?? { workouts: 0, mealsLogged: mealHistory.length, checkIns: checkIns.length, consistency: 0, focus: "check_in" },
      betaReview: payload.betaReview ?? { eligible: false, day: 0, completed: false },
      starter: payload.starter ?? createStarterFallback({ healthHistory, checkIns, templates, meals }),
      onboarding: "onboarding" in payload ? payload.onboarding : null,
      supplements: "supplements" in payload && Array.isArray(payload.supplements) ? payload.supplements : [],
      supplementToday: "supplementToday" in payload && Array.isArray(payload.supplementToday) ? payload.supplementToday : [],
      healthConsent: "healthConsent" in payload ? payload.healthConsent : { granted: Boolean("onboarding" in payload && payload.onboarding?.healthDataConsent), version: null, consentedAt: null, withdrawnAt: null },
      wearableConsent: "wearableConsent" in payload ? payload.wearableConsent : { granted: false, version: null, consentedAt: null, withdrawnAt: null },
      weightHistory: "weightHistory" in payload && Array.isArray(payload.weightHistory) ? payload.weightHistory : [],
      energyExpenditure: "energyExpenditure" in payload ? payload.energyExpenditure : null,
      activeEnergyFuel: "activeEnergyFuel" in payload ? payload.activeEnergyFuel : { currentKcal: 0, capKcal: 600, source: "none" },
      activeSession: payload.activeSession,
      legal: "legal" in payload ? payload.legal : fallbackLegalState(),
      dashboard,
      healthSignals,
      compactTrends: "compactTrends" in payload ? payload.compactTrends : buildAnalyticsPayload({ range: "7d", timeZone: runtimeTimeZone() }),
      capabilities,
      aiQuota,
      recommendations,
      intelligenceActivity: "intelligenceActivity" in payload ? payload.intelligenceActivity : [],
      baselineSummary: "baselineSummary" in payload ? payload.baselineSummary : [],
      weeklyIntelligence: "weeklyIntelligence" in payload ? payload.weeklyIntelligence : null,
      billingCatalog: "billingCatalog" in payload ? payload.billingCatalog : unavailableBillingCatalog("google_play", "native_catalog_required"),
      syncDiagnostics,
      truth,
    }
  }
  if (response.status === 403 && responsePayload?.error === "beta_access_required") return blockedMobileData(responsePayload.betaAccess, session.user.id)
  if (response.status === 403 && responsePayload?.error === "mfa_required") return { ...blockedMobileData(responsePayload.betaAccess, session.user.id), mfaRequired: true }
  if (response.status === 401) throw new MobileBootstrapError("unauthorized", { status: response.status, retryable: true })
  if (response.status === 403) throw new MobileBootstrapError("beta_access_required", { status: response.status, retryable: false })
  if (response.status >= 500) throw new MobileBootstrapError("server_error", { status: response.status, retryable: true })
  throw new MobileBootstrapError("invalid_response", { status: response.status, retryable: true })
}

function blockedMobileData(betaAccess: BootstrapPayload["betaAccess"] | undefined, userId: string): MobileData {
  const access = betaAccess ?? deniedAccess()
  const blockedEntitlement = { plan: "free", status: "inactive", cookbook: false, deviceSync: false, adaptiveMobility: false, aiRecipes: false } as const
  const nutritionToday = createNutritionTodayV4({ calories: 0, protein: 0, carbs: 0, fat: 0 }, { calories: 0, protein: 0, carbs: 0, fat: 0 }, [])
  const dashboard = fallbackDashboard(null, [])
  const capabilities = resolveProductCapabilities(blockedEntitlement)
  return {
    betaAccess: access,
    exerciseMedia: [],
    profile: null,
    settings: null,
    entitlement: blockedEntitlement,
    plan: "free",
    meals: [], mealHistory: [], nutritionToday, mealReviews: [], templates: [], workouts: [], health: null, healthHistory: [], recovery: null, recoveryHistory: [], checkIn: null, checkIns: [], decision: null, decisions: [], device: null, devices: [], coachProposals: [],
    weeklyReview: { workouts: 0, mealsLogged: 0, checkIns: 0, consistency: 0, focus: "connect_health" },
    betaReview: { eligible: false, day: 0, completed: false },
    starter: { required: true, templateCreated: false, nextAction: "connect_health" },
    activeSession: null,
    onboarding: null,
    supplements: [],
    supplementToday: [],
    healthConsent: { granted: false, version: null, consentedAt: null, withdrawnAt: null },
    wearableConsent: { granted: false, version: null, consentedAt: null, withdrawnAt: null },
    weightHistory: [],
    energyExpenditure: null,
    activeEnergyFuel: { currentKcal: 0, capKcal: 600, source: "none" },
    legal: fallbackLegalState(),
    dashboard,
    healthSignals: [],
    compactTrends: buildAnalyticsPayload({ range: "7d", timeZone: runtimeTimeZone() }),
    capabilities,
    aiQuota: createAiQuotaSnapshot("free", { coachDaily: 0, coachMonthly: 0, foodScanDaily: 0, foodScanMonthly: 0 }),
    recommendations: [],
    intelligenceActivity: [],
    baselineSummary: [],
    weeklyIntelligence: null,
    billingCatalog: unavailableBillingCatalog("google_play", "native_catalog_required"),
    syncDiagnostics: [],
    truth: buildProductTruth({ dayContext: createDayContext({ timeZone: runtimeTimeZone() }), currentUser: { id: userId }, profile: null, locale: "en", capabilities, entitlement: blockedEntitlement, nutritionToday, currentCheckin: null, currentWorkout: null, readiness: null, recommendations: [], healthSignals: [], lastUpdatedAt: new Date().toISOString() }),
    mfaRequired: false,
  }
}

function fallbackLegalState(): LegalGateState {
  return {
    required: true,
    accepted: false,
    acceptedAt: null,
    termsVersion: "2026-07-15",
    privacyVersion: "2026-07-15",
    wellnessVersion: "2026-07-15",
    missing: ["terms", "privacy", "wellness"],
  }
}

function fallbackDashboard(profile: Record<string, any> | null, meals: Array<Record<string, any>>): DashboardViewModel {
  const nutrition = fallbackNutritionToday(profile, meals)
  return {
    decision: null,
    recovery: null,
    healthSignals: [],
    calories: { consumed: nutrition.consumed.calories, target: nutrition.targets.calories, remaining: nutrition.remaining.calories },
    macros: {
      protein: { consumed: nutrition.consumed.protein, target: nutrition.targets.protein, remaining: nutrition.remaining.protein },
      carbs: { consumed: nutrition.consumed.carbs, target: nutrition.targets.carbs, remaining: nutrition.remaining.carbs },
      fat: { consumed: nutrition.consumed.fat, target: nutrition.targets.fat, remaining: nutrition.remaining.fat },
    },
    nextWorkout: null,
    habits: { checkIn: false, nutritionLogged: meals.length > 0, trainingCompleted: false, supplementsCompleted: 0, supplementsTotal: 0 },
  }
}

export async function acceptLegal(session: Session, locale: "de" | "en" | "tr"): Promise<LegalGateState> {
  const response = await fetch(`${apiBase()}/api/legal/acceptance`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${session.access_token}`,
      "Content-Type": "application/json",
      "Idempotency-Key": crypto.randomUUID(),
    },
    body: JSON.stringify({ locale, terms: true, privacy: true, wellness: true }),
  })
  const payload = await response.json().catch(() => null)
  if (!response.ok || !payload?.legal) throw new Error(payload?.error || "legal_acceptance_failed")
  return payload.legal as LegalGateState
}

export async function loadAnalytics(session: Session, range: AnalyticsRange): Promise<AnalyticsPayload> {
  return apiJson<AnalyticsPayload>(`${apiBase()}/api/analytics?range=${range}`, {
    headers: nativeDayHeaders(session),
  }, 12_000)
}

export async function verifyGooglePlayPurchase(session: Session, purchase: NativeGooglePurchase): Promise<BillingPurchaseResult> {
  const response = await fetch(`${apiBase()}/api/billing/google/verify`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${session.access_token}`,
      "Content-Type": "application/json",
      "Idempotency-Key": crypto.randomUUID(),
    },
    body: JSON.stringify({ productId: purchase.productId, purchaseToken: purchase.purchaseToken }),
  })
  const payload = await response.json().catch(() => null)
  if (!response.ok) throw new KryvioApiError("request_failed", { status: response.status, serverCode: payload?.error || "verification_failed" })
  return payload as BillingPurchaseResult
}

export async function restoreGooglePlayPurchases(session: Session, purchases: NativeGooglePurchase[]) {
  const response = await fetch(`${apiBase()}/api/billing/google/restore`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${session.access_token}`,
      "Content-Type": "application/json",
      "Idempotency-Key": crypto.randomUUID(),
    },
    body: JSON.stringify({ purchases: purchases.map(({ productId, purchaseToken }) => ({ productId, purchaseToken })) }),
  })
  const payload = await response.json().catch(() => null)
  if (!response.ok) throw new KryvioApiError("request_failed", { status: response.status, serverCode: payload?.error || "restore_failed" })
  return payload as { restored: BillingPurchaseResult | null; results: BillingPurchaseResult[] }
}

function fallbackNutritionToday(profile: Record<string, any> | null, meals: Array<Record<string, any>>) {
  const consumed = meals.reduce<{ calories: number; protein: number; carbs: number; fat: number }>((sum, meal) => ({ calories: sum.calories + Number(meal.calories || 0), protein: sum.protein + Number(meal.protein || 0), carbs: sum.carbs + Number(meal.carbs || 0), fat: sum.fat + Number(meal.fat || 0) }), { calories: 0, protein: 0, carbs: 0, fat: 0 })
  return createNutritionTodayV4(consumed, { calories: Number(profile?.calories_target || 0), protein: Number(profile?.protein_target || 0), carbs: Number(profile?.carbs_target || 0), fat: Number(profile?.fat_target || 0) }, meals.map((meal) => ({ micros: meal.micros || {}, availableNutrients: meal.nutrition_reference?.availableNutrients || Object.keys(meal.micros || {}) })))
}

export async function searchFoods(session: Session, query: string, locale: string) {
  const country = locale === "de" ? "germany" : locale === "tr" ? "turkey" : "global"
  const payload = await apiJson<{ groups?: { staples?: FoodSearchResult[]; brands?: FoodSearchResult[] } }>(`${apiBase()}/api/foods/search?q=${encodeURIComponent(query)}&locale=${locale}&country=${country}`, { headers: { Authorization: `Bearer ${session.access_token}` } }, 12_000)
  return [...(payload.groups?.staples || []), ...(payload.groups?.brands || [])] as FoodSearchResult[]
}

export async function lookupBarcode(session: Session, code: string, locale: "en" | "de" | "tr") {
  const payload = await apiJson<{ found?: boolean; product?: FoodSearchResult }>(`${apiBase()}/api/barcode/${encodeURIComponent(code)}?locale=${locale}`, { headers: { Authorization: `Bearer ${session.access_token}`, "X-Request-ID": crypto.randomUUID() } }, 12_000)
  if (!payload?.found || !payload.product) throw new KryvioApiError("request_failed", { status: 404, serverCode: "not_found" })
  return payload.product as FoodSearchResult
}

export async function loadFoodReference(session: Session, name: string, locale: string) {
  const response = await fetch(`${apiBase()}/api/foods/reference?q=${encodeURIComponent(name)}&locale=${locale}`, { headers: { Authorization: `Bearer ${session.access_token}` } })
  const payload = await response.json().catch(() => null)
  if (!response.ok || !payload?.nutrientProfile) throw new Error(payload?.error || "nutrition_reference_required")
  return payload as { reference: FoodSearchResult; nutrientProfile: FoodSearchResult["nutrientProfile"]; referenceToken: string }
}

export async function addMeal(session: Session, locale: "de" | "en" | "tr", mealType: MealType, drafts: Array<FoodReviewDraft & { estimatedGrams?: number }>): Promise<MealLogResult> {
  const idempotencyKey = crypto.randomUUID()
  const timezone = runtimeTimeZone()
  const body = { locale, mealType, items: mealConfirmationItems(drafts), dateKey: dayKeyAt(new Date(), timezone), timezone }
  const result = await persistOrQueue({ id: idempotencyKey, operationType: "meal_upsert", payload: { body, idempotencyKey }, idempotencyKey, createdAt: new Date().toISOString() }, session)
  if (!result.queued) return result.value as MealLogResult
  return {
    meals: [], reviewId: idempotencyKey,
    nutritionToday: createNutritionToday({ calories: 0, protein: 0, carbs: 0, fat: 0 }, { calories: 0, protein: 0, carbs: 0, fat: 0 }),
    feedback: { reviewId: idempotencyKey, score: null, confidence: 0, referenceCoverage: 0, headline: offlineFeedback[locale], reasons: ["offline"], suggestion: null, proteinRemaining: 0, caloriesRemaining: 0 },
    decision: null, queued: true,
  }
}

export async function updateMeal(session: Session, mealId: string, locale: "de" | "en" | "tr", draft: FoodReviewDraft, favorite?: boolean): Promise<MealLogResult> {
  const item = mealConfirmationItems([draft])[0]
  const response = await fetch(`${apiBase()}/api/meals/${encodeURIComponent(mealId)}`, { method: "PATCH", headers: nativeDayHeaders(session, { "Content-Type": "application/json", "Idempotency-Key": crypto.randomUUID() }), body: JSON.stringify({ locale, name: item.name, mealType: draft.mealType, grams: item.grams, favorite, referenceToken: item.referenceToken, correctedPer100g: item.correctedPer100g, availableNutrients: item.availableNutrients }) })
  const payload = await response.json().catch(() => null)
  if (!response.ok) throw new Error(payload?.error || "meal_update_failed")
  return payload as MealLogResult
}

export async function deleteMeal(session: Session, mealId: string) {
  const response = await fetch(`${apiBase()}/api/meals/${encodeURIComponent(mealId)}`, { method: "DELETE", headers: nativeDayHeaders(session, { "Idempotency-Key": crypto.randomUUID() }) })
  const payload = await response.json().catch(() => null)
  if (!response.ok) throw new Error(payload?.error || "meal_delete_failed")
  return payload
}

export async function startWorkout(session: Session, template: WorkoutTemplate) {
  const response = await fetch(`${apiBase()}/api/workouts/sessions`, {
    method: "POST",
    headers: nativeDayHeaders(session, { "Content-Type": "application/json", "Idempotency-Key": crypto.randomUUID() }),
    body: JSON.stringify({ templateId: template.id, recoverySnapshot: {}, adjusted: false }),
  })
  const payload = await response.json().catch(() => null)
  if (!response.ok) throw new Error(payload?.error || "session_start_failed")
  return rowToWorkout(payload.workout)
}

export async function loadMobileBodyComposition(session: Session) {
  return apiJson<MobileBodyCompositionResponse>(`${apiBase()}/api/body-composition`, {
    headers: nativeDayHeaders(session, { "X-Kryvio-Platform": apiPlatform() }),
  })
}

export async function saveMobileBodyComposition(session: Session, input: { bodyFatPercent: number; measuredAt: string; source: BodyCompositionSource; deviceProvider: string | null; note: string | null }) {
  return apiJson<{ measurement: BodyCompositionMeasurement; replayed: boolean; targetChanged: false }>(`${apiBase()}/api/body-composition`, {
    method: "POST",
    headers: nativeDayHeaders(session, { "X-Kryvio-Platform": apiPlatform(), "Content-Type": "application/json", "Idempotency-Key": crypto.randomUUID() }),
    body: JSON.stringify(input),
  })
}

export async function removeMobileBodyComposition(session: Session, measurementId: string) {
  return apiJson<{ removed: true }>(`${apiBase()}/api/body-composition/${encodeURIComponent(measurementId)}`, {
    method: "DELETE",
    headers: nativeDayHeaders(session, { "X-Kryvio-Platform": apiPlatform(), "Idempotency-Key": crypto.randomUUID() }),
  })
}

export async function loadMobileTrainingSystem(session: Session) {
  return apiJson<MobileTrainingSystemResponse>(`${apiBase()}/api/training/setup`, {
    headers: nativeDayHeaders(session, { "X-Kryvio-Platform": apiPlatform() }),
  })
}

export async function previewMobileTrainingSetup(session: Session, input: MobileTrainingSetupPayload) {
  const payload = await apiJson<{ profile: TrainingProfile; preview: AdaptiveTrainingPlan; persisted: false }>(`${apiBase()}/api/training/setup/preview`, {
    method: "POST",
    headers: nativeDayHeaders(session, { "X-Kryvio-Platform": apiPlatform(), "Content-Type": "application/json" }),
    body: JSON.stringify(input),
  })
  return payload.preview
}

export async function completeMobileTrainingSetup(session: Session, input: MobileTrainingSetupPayload) {
  return apiJson<MobileTrainingSystemResponse & { replayed: boolean; targetChanged: false }>(`${apiBase()}/api/training/setup`, {
    method: "POST",
    headers: nativeDayHeaders(session, { "X-Kryvio-Platform": apiPlatform(), "Content-Type": "application/json", "Idempotency-Key": crypto.randomUUID() }),
    body: JSON.stringify(input),
  })
}

export async function saveMobileTrainingSetupDraft(session: Session, input: { answers: MobileTrainingSetupPayload; step: 0 | 1 | 2; phase: "questions" | "preview" }) {
  return apiJson<{ saved: true; replayed: boolean; updatedAt: string }>(`${apiBase()}/api/training/setup/draft`, {
    method: "PUT",
    headers: nativeDayHeaders(session, { "X-Kryvio-Platform": apiPlatform(), "Content-Type": "application/json", "Idempotency-Key": crypto.randomUUID() }),
    body: JSON.stringify(input),
  })
}

export async function skipMobileTrainingSetup(session: Session) {
  return apiJson<{ skipped: true; replayed: boolean; skippedAt: string }>(`${apiBase()}/api/training/setup/skip`, {
    method: "POST",
    headers: nativeDayHeaders(session, { "X-Kryvio-Platform": apiPlatform(), "Content-Type": "application/json", "Idempotency-Key": crypto.randomUUID() }),
    body: "{}",
  })
}

export async function startAdaptiveWorkout(session: Session, planId: string, adaptiveSessionId: string) {
  const payload = await apiJson<{ workout: unknown; replayed: boolean }>(`${apiBase()}/api/training/sessions/start`, {
    method: "POST",
    headers: nativeDayHeaders(session, { "X-Kryvio-Platform": apiPlatform(), "Content-Type": "application/json", "Idempotency-Key": crypto.randomUUID() }),
    body: JSON.stringify({ planId, sessionId: adaptiveSessionId }),
  })
  return rowToWorkout(payload.workout)
}

export async function updateWorkout(session: Session, workout: WorkoutSession) {
  const timezone = runtimeTimeZone()
  const idempotencyKey = crypto.randomUUID()
  const mutationCreatedAt = orderedWorkoutMutationTimestamp()
  const body = {
    status: workout.status,
    progress: workout.progress,
    exercises: workout.exercises,
    elapsedSeconds: workout.elapsedSeconds || 0,
    metrics: workout.metrics || {},
    mutationCreatedAt,
    pausedAt: workout.pausedAt || null,
    endedAt: workout.endedAt || null,
    completedDayKey: workout.status === "completed" ? dayKeyAt(workout.endedAt || new Date(), timezone) : undefined,
    timezone,
  }
  const result = await persistOrQueue({ id: `workout:${workout.id}`, operationType: "workout_update", payload: { id: workout.id, body, idempotencyKey }, idempotencyKey, createdAt: mutationCreatedAt }, session)
  if (result.queued) return { queued: true as const }
  const payload = result.value as { workout?: unknown }
  return { queued: false as const, workout: payload?.workout ? rowToWorkout(payload.workout) : workout }
}

export type MobilePostWorkoutReviewRequest = {
  workoutId: string
  planId: string
  planVersion: number
  sessionId: string
  feedback: PostWorkoutFeedback
}

export async function previewMobilePostWorkoutReview(session: Session, request: MobilePostWorkoutReviewRequest) {
  return apiJson<{ review: PostWorkoutReview; reviewVersion: string }>(`${apiBase()}/api/training/post-workout`, {
    method: "POST",
    headers: nativeDayHeaders(session, { "X-Kryvio-Platform": apiPlatform(), "Content-Type": "application/json" }),
    body: JSON.stringify(request),
  }, 15_000)
}

export async function resolveMobilePostWorkoutReview(session: Session, request: MobilePostWorkoutReviewRequest & { reviewVersion: string; resolution: "accepted" | "rejected" | "recorded" }, requestId: string = crypto.randomUUID()) {
  const result = await persistOrQueue({
    id: `training-adaptation:${request.workoutId}:${request.reviewVersion}`,
    operationType: "training_adaptation_resolve",
    payload: { body: request, idempotencyKey: requestId },
    idempotencyKey: requestId,
  }, session)
  if (result.queued) return { queued: true as const, event: null }
  const payload = result.value as { event?: TrainingAdaptationEvent }
  if (!payload.event) throw new Error("training_adaptation_resolution_failed")
  return { queued: false as const, event: payload.event }
}

export async function loadMobileTrainingAdaptations(session: Session, query: { planVersion?: number; sessionId?: string } = {}) {
  const parameters = new URLSearchParams()
  if (query.planVersion !== undefined) parameters.set("planVersion", String(query.planVersion))
  if (query.sessionId) parameters.set("sessionId", query.sessionId)
  const suffix = parameters.size ? `?${parameters}` : ""
  const payload = await apiJson<{ events: TrainingAdaptationEvent[] }>(`${apiBase()}/api/training/adaptations${suffix}`, {
    headers: nativeDayHeaders(session, { "X-Kryvio-Platform": apiPlatform() }),
  }, 10_000)
  return payload.events
}

export async function revertMobileTrainingAdaptation(session: Session, eventId: string, requestId: string = crypto.randomUUID()) {
  const result = await persistOrQueue({
    id: `training-adaptation-revert:${eventId}`,
    operationType: "training_adaptation_revert",
    payload: { eventId, idempotencyKey: requestId },
    idempotencyKey: requestId,
  }, session)
  if (result.queued) return { queued: true as const, event: null }
  const payload = result.value as { event?: TrainingAdaptationEvent }
  if (!payload.event) throw new Error("training_adaptation_revert_failed")
  return { queued: false as const, event: payload.event }
}

export async function createWorkoutTemplate(session: Session, template: Omit<WorkoutTemplate, "id" | "createdAt" | "updatedAt" | "source">) {
  const response = await fetch(`${apiBase()}/api/workouts/templates`, {
    method: "POST",
    headers: { Authorization: `Bearer ${session.access_token}`, "Content-Type": "application/json", "Idempotency-Key": crypto.randomUUID() },
    body: JSON.stringify(template),
  })
  const payload = await response.json().catch(() => null)
  if (!response.ok) throw new Error(payload?.error || "template_create_failed")
  return rowToTemplate(payload.template)
}

export async function saveWorkoutTemplate(session: Session, template: WorkoutTemplate) {
  const response = await fetch(`${apiBase()}/api/workouts/templates/${encodeURIComponent(template.id)}`, {
    method: "PATCH",
    headers: { Authorization: `Bearer ${session.access_token}`, "Content-Type": "application/json", "Idempotency-Key": crypto.randomUUID() },
    body: JSON.stringify(template),
  })
  const payload = await response.json().catch(() => null)
  if (!response.ok) throw new Error(payload?.error || "template_update_failed")
  return rowToTemplate(payload.template)
}

export async function deleteWorkoutTemplate(session: Session, id: string) {
  const response = await fetch(`${apiBase()}/api/workouts/templates/${encodeURIComponent(id)}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${session.access_token}`, "Idempotency-Key": crypto.randomUUID() },
  })
  const payload = await response.json().catch(() => null)
  if (!response.ok) throw new Error(payload?.error || "template_delete_failed")
  return true
}

export async function scanFood(session: Session, image: string, locale: string, requestId: string = crypto.randomUUID()) {
  return apiJson<FoodScanResultV3>(`${apiBase()}/api/ai/food-scan`, { method: "POST", headers: { Authorization: `Bearer ${session.access_token}`, "Content-Type": "application/json", "Idempotency-Key": requestId }, body: JSON.stringify({ image, locale }) }, 45_000)
}

export async function reconcileFoodScan(session: Session, locale: string, result: FoodScanResultV3, clarification: { type: "portion_size" | "total_weight" | "hidden_ingredients"; answer: string | number; optionId?: string; customGrams?: number } | null) {
  const response = await fetch(`${apiBase()}/api/foods/reconcile`, { method: "POST", headers: { Authorization: `Bearer ${session.access_token}`, "Content-Type": "application/json", "Idempotency-Key": crypto.randomUUID() }, body: JSON.stringify({ locale, dishName: result.dishName, items: result.items, assumption: result.assumption, clarification }) })
  const payload = await response.json()
  if (!response.ok) throw new Error(payload?.error || "reconciliation_failed")
  return { ...result, ...payload, clarification: null, assumption: null } as FoodScanResultV3
}

export async function confirmFoodScan(session: Session, locale: "de" | "en" | "tr", meal: string, originalItems: FoodScanResultV2["items"], confirmedItems: FoodScanResultV2["items"]) {
  const drafts = confirmedItems.map((item, index) => {
    const profile = item.reference?.nutrientProfile
    if (!profile) throw new Error("nutrition_reference_required")
    return { ...createFoodReviewDraft({ id: item.reference?.sourceFoodId || `scan-${index}`, name: item.name, originalName: item.name, mealType: meal, grams: item.estimatedGrams, profile }), estimatedGrams: originalItems[index]?.estimatedGrams || item.estimatedGrams }
  })
  return addMeal(session, locale, meal as MealType, drafts)
}

export async function recalculateRecovery(session: Session, sourceEvent: "bootstrap" | "check_in" | "health_sync" | "workout_completed" | "meal_changed" | "manual_recalculate" = "manual_recalculate") {
  const response = await fetch(`${apiBase()}/api/recovery/recalculate`, { method: "POST", headers: nativeDayHeaders(session, { "Content-Type": "application/json", "Idempotency-Key": crypto.randomUUID() }), body: JSON.stringify({ dateKey: dayKeyAt(new Date(), runtimeTimeZone()), sourceEvent }) })
  if (!response.ok) throw new Error("recovery_failed")
  return response.json()
}

export async function saveMobileCheckIn(session: Session, input: { sleepHours: number; energy: number; stress: number; soreness: number; notes: string; locale: "de" | "en" | "tr"; sleepQuality?: number; sleepRegularity?: number; bodyConcerns?: BodyConcern[]; urgentSignals?: UrgentRecoverySignal[]; eveningOutcome?: "followed" | "adjusted" | "missed" }) {
  const timezone = runtimeTimeZone()
  const mutationNow = await qaNowForUser(session.user.id)
  const dateKey = dayKeyAt(mutationNow, timezone)
  const idempotencyKey = crypto.randomUUID()
  const body = {
    dateKey,
    sleepHours: Math.max(0, Math.min(16, input.sleepHours)),
    energy: Math.max(1, Math.min(5, Math.round(input.energy))),
    stress: Math.max(1, Math.min(5, Math.round(input.stress))),
    soreness: Math.max(1, Math.min(5, Math.round(input.soreness))),
    sleepQuality: input.sleepQuality == null ? undefined : Math.max(1, Math.min(5, Math.round(input.sleepQuality))),
    sleepRegularity: input.sleepRegularity == null ? undefined : Math.max(1, Math.min(5, Math.round(input.sleepRegularity))),
    bodyConcerns: input.bodyConcerns,
    urgentSignals: input.urgentSignals,
    notes: input.notes.slice(0, 1000),
    eveningOutcome: input.eveningOutcome,
    platform: "android" as const,
    locale: input.locale,
  }
  const result = await persistOrQueue({
    id: `checkin:${dateKey}`,
    operationType: "check_in_upsert",
    payload: { body, idempotencyKey, timezone },
    idempotencyKey,
    createdAt: mutationNow.toISOString(),
  }, session)
  return result.queued ? { queued: true as const, dateKey } : result.value
}

export async function recordMobileDailyEvent(session: Session, input: { event: DailyLoopEvent; locale: "de" | "en" | "tr"; action?: "nutrition" | "training" | "recovery"; day?: number }) {
  const response = await fetch(`${apiBase()}/api/daily-loop/event`, {
    method: "POST",
    headers: nativeDayHeaders(session, { "Content-Type": "application/json", "Idempotency-Key": crypto.randomUUID() }),
    body: JSON.stringify({ ...input, dateKey: dayKeyAt(new Date(), runtimeTimeZone()), platform: "android" }),
  })
  if (!response.ok) throw new Error("daily_event_failed")
  return response.json()
}

function nutrition(item: Record<string, any>) {
  return { calories: Number(item.calories || 0), protein: Number(item.protein || 0), carbs: Number(item.carbs || 0), fat: Number(item.fat || 0), fiber: Number(item.fiber || 0), sugar: Number(item.sugar || 0), salt: Number(item.salt || 0) }
}

export async function loadRecipes(session: Session, locale: string) {
  const response = await fetch(`${apiBase()}/api/recipes?locale=${locale}`, { headers: { Authorization: `Bearer ${session.access_token}` } })
  const payload = await response.json()
  if (!response.ok) throw new Error(payload?.error || "recipes_failed")
  return payload as { recipes: Array<Record<string, any>>; entitlement: BootstrapPayload["entitlement"] }
}

export async function loadRecipeDetail(session: Session, slug: string, locale: string) {
  const response = await fetch(`${apiBase()}/api/recipes/${encodeURIComponent(slug)}?locale=${locale}`, { headers: { Authorization: `Bearer ${session.access_token}` } })
  const payload = await response.json()
  if (!response.ok) throw new Error(payload?.error || "recipe_failed")
  return payload.recipe as Record<string, any>
}

export async function loadRecipeFavorites(session: Session) {
  const response = await fetch(`${apiBase()}/api/recipes/favorites`, { headers: { Authorization: `Bearer ${session.access_token}` } })
  const payload = await response.json()
  if (!response.ok) throw new Error(payload?.error || "favorites_failed")
  return Array.isArray(payload.favorites) ? payload.favorites.map(String) : []
}

export async function setRecipeFavorite(session: Session, slug: string, favorite: boolean) {
  const response = await fetch(`${apiBase()}/api/recipes/favorites`, {
    method: favorite ? "POST" : "DELETE",
    headers: { Authorization: `Bearer ${session.access_token}`, "Content-Type": "application/json", "Idempotency-Key": crypto.randomUUID() },
    body: JSON.stringify({ slug }),
  })
  const payload = await response.json()
  if (!response.ok) throw new Error(payload?.error || "favorite_write_failed")
  return Boolean(payload.favorite)
}

export async function submitBetaFeedback(session: Session, input: { category: "bug" | "idea" | "confusing" | "praise"; message: string; route: string; locale: "de" | "en" | "tr"; screenshot?: Blob | null }) {
  const form = new FormData()
  form.set("category", input.category)
  form.set("message", input.message)
  form.set("platform", "android")
  form.set("appVersion", "42.0.0")
  form.set("route", input.route)
  form.set("locale", input.locale)
  if (input.screenshot) form.set("screenshot", input.screenshot, "feedback.png")
  const response = await fetch(`${apiBase()}/api/beta/feedback`, { method: "POST", headers: { Authorization: `Bearer ${session.access_token}`, "Idempotency-Key": crypto.randomUUID() }, body: form })
  const payload = await response.json().catch(() => null)
  if (!response.ok) throw new Error(payload?.error || "feedback_failed")
  return payload as { id: string; createdAt: string }
}

export async function updateMobileSettings(session: Session, values: Record<string, unknown>) {
  if (!supabase) throw new Error("not_configured")
  const result = await supabase.from("settings").upsert({ user_id: session.user.id, ...values, updated_at: new Date().toISOString() }, { onConflict: "user_id" })
  if (result.error) throw result.error
}

export async function updateMobileProfile(session: Session, values: Record<string, unknown>) {
  if (!supabase) throw new Error("not_configured")
  const result = await supabase.from("profiles").update({ ...values, updated_at: new Date().toISOString() }).eq("id", session.user.id)
  if (result.error) throw result.error
}

export async function addBodyWeight(session: Session, weightKg: number) {
  return apiJson<{ entry: BodyWeightEntry; energyExpenditure: EnergyExpenditureState | null }>(`${apiBase()}/api/body-weight`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${session.access_token}`,
      "Content-Type": "application/json",
      "Idempotency-Key": crypto.randomUUID(),
    },
    body: JSON.stringify({
      weightKg,
      measuredAt: new Date().toISOString(),
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || "Europe/Vienna",
    }),
  }, 15_000)
}

export async function setMobileHealthConsent(session: Session, accepted: boolean) {
  const response = await fetch(`${apiBase()}/api/privacy/health-consent`, {
    method: accepted ? "POST" : "DELETE",
    headers: {
      Authorization: `Bearer ${session.access_token}`,
      "Idempotency-Key": crypto.randomUUID(),
      ...(accepted ? { "Content-Type": "application/json" } : {}),
    },
    body: accepted ? JSON.stringify({ accepted: true }) : undefined,
  })
  const payload = await response.json().catch(() => null)
  if (!response.ok) throw new Error(payload?.error || "consent_update_failed")
  return payload.consent as { granted: boolean; version: string | null; consentedAt: string | null; withdrawnAt: string | null }
}

export async function setMobileWearableConsent(session: Session, accepted: boolean) {
  const response = await fetch(`${apiBase()}/api/privacy/wearable-consent`, {
    method: accepted ? "POST" : "DELETE",
    headers: { Authorization: `Bearer ${session.access_token}`, "Idempotency-Key": crypto.randomUUID(), ...(accepted ? { "Content-Type": "application/json" } : {}) },
    body: accepted ? JSON.stringify({ accepted: true }) : undefined,
  })
  const payload = await response.json().catch(() => null)
  if (!response.ok) throw new Error(payload?.error || "wearable_consent_update_failed")
  return payload.consent as { granted: boolean; version: string | null; consentedAt: string | null; withdrawnAt: string | null }
}

export async function loadMobilePrivacyExport(session: Session) {
  return apiJson<Record<string, unknown>>(`${apiBase()}/api/privacy/export`, {
    headers: { Authorization: `Bearer ${session.access_token}` },
  }, 30_000)
}

export async function loadMobilePersonalization(session: Session) {
  const payload = await apiJson<{ overview: MobilePersonalizationOverview }>(`${apiBase()}/api/intelligence/v1/personalization`, {
    headers: { Authorization: `Bearer ${session.access_token}` },
    cache: "no-store",
  }, 10_000)
  return payload.overview
}

export async function correctMobilePersonalMemory(session: Session, stableId: string, expectedResultVersion: number, value: MobilePersonalizationValue) {
  return apiJson<{ result: { memoryId: string; status: "corrected"; resultVersion: number; replayed: boolean } }>(`${apiBase()}/api/intelligence/v1/personalization/${encodeURIComponent(stableId)}`, {
    method: "PATCH",
    headers: { Authorization: `Bearer ${session.access_token}`, "Content-Type": "application/json", "Idempotency-Key": crypto.randomUUID() },
    body: JSON.stringify({ expectedResultVersion, value }),
  }, 10_000)
}

export async function forgetMobilePersonalMemory(session: Session, stableId: string, expectedResultVersion: number) {
  return apiJson<{ result: { memoryId: string; status: "forgotten"; resultVersion: number; replayed: boolean } }>(`${apiBase()}/api/intelligence/v1/personalization/${encodeURIComponent(stableId)}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${session.access_token}`, "Content-Type": "application/json", "Idempotency-Key": crypto.randomUUID() },
    body: JSON.stringify({ expectedResultVersion }),
  }, 10_000)
}

export async function setMobilePersonalizationEnabled(session: Session, enabled: boolean) {
  return apiJson<{ result: { enabled: boolean; resultVersion: number; replayed: boolean } }>(`${apiBase()}/api/intelligence/v1/personalization/state`, {
    method: "POST",
    headers: { Authorization: `Bearer ${session.access_token}`, "Content-Type": "application/json", "Idempotency-Key": crypto.randomUUID() },
    body: JSON.stringify({ enabled }),
  }, 10_000)
}

export async function resetMobilePersonalization(session: Session) {
  return apiJson<{ result: { status: "reset"; affected: number; replayed: boolean } }>(`${apiBase()}/api/intelligence/v1/personalization/reset`, {
    method: "POST",
    headers: { Authorization: `Bearer ${session.access_token}`, "Content-Type": "application/json", "Idempotency-Key": crypto.randomUUID() },
    body: JSON.stringify({ confirmation: "RESET PERSONALIZATION" }),
  }, 10_000)
}

export async function loadMobileRecoveryPrivacySummary(session: Session) {
  return apiJson<{ categories: Array<{ key: string; count: number; latestDate: string | null; retention: string }>; rawWearableRecordsStored: boolean; photosStored: boolean; advertisingUse: boolean }>(`${apiBase()}/api/privacy/recovery-summary`, {
    headers: { Authorization: `Bearer ${session.access_token}` },
  }, 15_000)
}

export async function deleteMobileAccount(session: Session, confirmation: "DELETE KRYVIO") {
  return apiJson<{ deleted: true; deletedAt: string }>(`${apiBase()}/api/privacy/account`, {
    method: "DELETE",
    headers: {
      Authorization: `Bearer ${session.access_token}`,
      "Content-Type": "application/json",
      "Idempotency-Key": crypto.randomUUID(),
    },
    body: JSON.stringify({ confirmation }),
  }, 45_000)
}

export async function completeMobileOnboarding(session: Session, draft: OnboardingDraft): Promise<OnboardingCompletion> {
  return apiJson<OnboardingCompletion>(`${apiBase()}/api/onboarding/complete`, {
    method: "POST",
    headers: { Authorization: `Bearer ${session.access_token}`, "Content-Type": "application/json", "Idempotency-Key": crypto.randomUUID() },
    body: JSON.stringify({ draft, timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || "Europe/Vienna" }),
  }, 15_000)
}

export async function createSupplementRoutine(session: Session, routine: Omit<SupplementRoutine, "createdAt" | "updatedAt" | "sortOrder">) {
  const response = await fetch(`${apiBase()}/api/supplements`, { method: "POST", headers: { Authorization: `Bearer ${session.access_token}`, "Content-Type": "application/json", "Idempotency-Key": crypto.randomUUID() }, body: JSON.stringify(routine) })
  const payload = await response.json().catch(() => null)
  if (!response.ok) throw new Error(payload?.error || "supplement_create_failed")
  return payload.routine as SupplementRoutine
}

export async function updateSupplementRoutine(session: Session, id: string, patch: Partial<SupplementRoutine>) {
  const response = await fetch(`${apiBase()}/api/supplements/${encodeURIComponent(id)}`, { method: "PATCH", headers: { Authorization: `Bearer ${session.access_token}`, "Content-Type": "application/json", "Idempotency-Key": crypto.randomUUID() }, body: JSON.stringify(patch) })
  const payload = await response.json().catch(() => null)
  if (!response.ok) throw new Error(payload?.error || "supplement_update_failed")
  return payload.routine as SupplementRoutine
}

export async function deleteSupplementRoutine(session: Session, id: string) {
  const response = await fetch(`${apiBase()}/api/supplements/${encodeURIComponent(id)}`, { method: "DELETE", headers: { Authorization: `Bearer ${session.access_token}`, "Idempotency-Key": crypto.randomUUID() } })
  const payload = await response.json().catch(() => null)
  if (!response.ok) throw new Error(payload?.error || "supplement_delete_failed")
}

export async function logSupplementRoutine(session: Session, id: string, status: SupplementLogStatus, dateKey = dayKeyAt(new Date(), runtimeTimeZone())) {
  const idempotencyKey = crypto.randomUUID()
  const body = { status, dateKey, timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || "Europe/Vienna" }
  const result = await persistOrQueue({ id: `supplement:${id}:${dateKey}`, operationType: "supplement_log", payload: { routineId: id, body, idempotencyKey }, idempotencyKey, createdAt: new Date().toISOString() }, session)
  return { queued: result.queued, value: result.value }
}

export async function loadCommunity(session: Session) {
  if (!supabase) throw new Error("not_configured")
  const [friends, challenges] = await Promise.all([
    supabase.from("friends").select("*").eq("user_id", session.user.id).order("created_at", { ascending: false }),
    supabase.from("challenges").select("*").eq("user_id", session.user.id).order("created_at", { ascending: false }),
  ])
  if (friends.error || challenges.error) throw friends.error || challenges.error
  return { friends: friends.data ?? [], challenges: challenges.data ?? [] }
}

export async function addCommunityFriend(session: Session, name: string) {
  if (!supabase) throw new Error("not_configured")
  const result = await supabase.from("friends").insert({ id: `friend-${crypto.randomUUID()}`, user_id: session.user.id, name: name.trim(), level: 0, streak: 0, steps: 0, aura: "New Aura" })
  if (result.error) throw result.error
}

export async function askCoach(session: Session, message: string, locale: string, contextRef: CanonicalCoachContextRef) {
  return apiJson<{ output: string; basis: string[]; confidence: number; safety: { disposition: "clear" | "stop"; trainingAllowed: boolean }; actions: Array<{ actionId: string; proposalId: string; title: string; summary: string; actionType: "open_nutrition" | "start_workout" | "adjust_targets" | "adjust_calorie_target" | "recovery_checkin"; route: string; payload: Record<string, string | number | boolean>; requiresConfirmation: true; status?: "pending" | "proposed"; expiresAt?: string; resultVersion?: number }>; dailyUsed?: number; dailyLimit?: number }>(`${apiBase()}/api/ai/coach`, { method: "POST", headers: { Authorization: `Bearer ${session.access_token}`, "Content-Type": "application/json", "Idempotency-Key": crypto.randomUUID() }, body: JSON.stringify({ message, locale, contextRef }) }, 24_000)
}

export async function reviewMealWithCoach(session: Session, image: string, locale: string, mealType: MealType) {
  const payload = await apiJson<{ review?: MealCoachReview }>(`${apiBase()}/api/coach/meal-review`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${session.access_token}`,
      "Content-Type": "application/json",
      "Idempotency-Key": crypto.randomUUID(),
    },
    body: JSON.stringify({ image, locale, mealType }),
  }, 30_000)
  if (!payload.review) throw new KryvioApiError("invalid_response")
  return payload.review as MealCoachReview
}

export async function reconcileMealCoachReview(session: Session, review: MealCoachReview, locale: string, mealType: MealType, answer: string) {
  if (!review.clarification) return review
  const optionId = review.assumption?.options.find((option) => option.label === answer)?.id
  const response = await fetch(`${apiBase()}/api/foods/reconcile`, {
    method: "POST",
    headers: { Authorization: `Bearer ${session.access_token}`, "Content-Type": "application/json", "Idempotency-Key": crypto.randomUUID() },
    body: JSON.stringify({
      locale,
      dishName: review.dishName,
      items: review.items,
      assumption: review.assumption,
      includeFit: true,
      mealType,
      clarification: { type: review.clarification.type, answer, optionId, customGrams: optionId ? undefined : Number(answer) || undefined },
    }),
  })
  const payload = await response.json().catch(() => null)
  if (!response.ok || !Array.isArray(payload?.items)) throw new Error(payload?.error || "reconciliation_failed")
  const fit = payload.fit
  return {
    ...review,
    items: payload.items,
    components: payload.components,
    assumption: null,
    compositionInsights: payload.compositionInsights || [],
    clarification: null,
    score: fit?.score ?? review.score,
    scoreRange: fit?.scoreRange ?? review.scoreRange,
    confidence: fit?.confidence ?? review.confidence,
    referenceCoverage: fit?.referenceCoverage ?? review.referenceCoverage,
    breakdown: fit?.breakdown ?? review.breakdown,
    totals: fit?.totals ?? review.totals,
    gaps: fit?.gaps ?? review.gaps,
  } as MealCoachReview
}

export async function confirmMealCoachReview(session: Session, review: MealCoachReview, mealType: MealType) {
  const response = await fetch(`${apiBase()}/api/coach/meal-review/confirm`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${session.access_token}`,
      "Content-Type": "application/json",
      "Idempotency-Key": crypto.randomUUID(),
    },
    body: JSON.stringify({
      reviewToken: review.reviewToken,
      mealType,
      items: review.items.map((item) => ({ name: item.name.trim(), grams: Number(item.estimatedGrams) })),
    }),
  })
  const payload = await response.json().catch(() => null)
  if (!response.ok) throw new Error(payload?.error || "meal_save_failed")
  return payload as { saved: number; reviewId: string }
}

export async function resolveCoachAction(session: Session, proposalId: string, status: "accepted" | "dismissed") {
  return apiJson<ProductiveCoachActionResult | { proposalId: string; status: "accepted" | "dismissed"; route: string; applied: boolean; before: Record<string, number> | null; after: Record<string, number> | null }>(`${apiBase()}/api/coach/actions/${encodeURIComponent(proposalId)}/resolve`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${session.access_token}`,
      "Content-Type": "application/json",
      "Idempotency-Key": crypto.randomUUID(),
    },
    body: JSON.stringify({ status }),
  }, 15_000)
}

export async function undoCoachAction(session: Session, proposalId: string) {
  return apiJson<ProductiveCoachActionResult>(`${apiBase()}/api/coach/actions/${encodeURIComponent(proposalId)}/undo`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${session.access_token}`,
      "Content-Type": "application/json",
      "Idempotency-Key": crypto.randomUUID(),
    },
    body: "{}",
  }, 15_000)
}

async function apiJson<T>(url: string, init: RequestInit, timeout = 20_000): Promise<T> {
  if (await isDeviceOffline()) throw new KryvioApiError("offline", { retryable: true })
  const controller = new AbortController()
  const timer = window.setTimeout(() => controller.abort("api_timeout"), timeout)
  let response: Response
  try {
    const headers = new Headers(init.headers)
    if (!headers.has("X-Kryvio-Timezone")) headers.set("X-Kryvio-Timezone", runtimeTimeZone())
    response = await fetch(url, { ...init, headers, signal: controller.signal })
  } catch (error) {
    if (await isDeviceOffline()) throw new KryvioApiError("offline", { retryable: true, cause: error })
    if (controller.signal.aborted) throw new KryvioApiError("timeout", { retryable: true, cause: error })
    throw new KryvioApiError("request_failed", { retryable: true, cause: error })
  } finally { window.clearTimeout(timer) }
  const payload = await response.json().catch(() => null)
  if (!response.ok) {
    const serverCode = typeof payload?.error === "string"
      ? payload.error
      : typeof payload?.fallbackReason === "string"
        ? payload.fallbackReason
        : typeof payload?.scan?.fallbackReason === "string"
          ? payload.scan.fallbackReason
          : "request_failed"
    const code = response.status === 401 ? "unauthorized"
      : serverCode === "health_consent_required" ? "health_consent_required"
        : serverCode === "upgrade_required" ? "upgrade_required"
          : response.status === 429 || /limit|quota|throttled/.test(serverCode) ? "limit_reached"
            : /unavailable|configuration|missing|not_configured|storage/.test(serverCode) ? "configuration_missing"
              : "request_failed"
    throw new KryvioApiError(code, { status: response.status, serverCode, retryable: response.status >= 500 || response.status === 429 })
  }
  if (!payload || typeof payload !== "object") throw new KryvioApiError("invalid_response", { status: response.status })
  return payload as T
}

function rowToTemplate(row: any): WorkoutTemplate { return { id: row.id, name: row.name, activityType: row.activityType ?? row.activity_type, type: row.type, durationMin: Number(row.durationMin ?? row.duration_min), exercises: row.exercises || [], favorite: Boolean(row.favorite), source: row.source || "user", createdAt: row.createdAt ?? row.created_at, updatedAt: row.updatedAt ?? row.updated_at } }
function rowToWorkout(row: any): WorkoutSession { return { id: row.id, templateId: row.templateId ?? row.template_id ?? undefined, name: row.name, type: row.type, activityType: row.activityType ?? row.activity_type, durationMin: Number(row.durationMin ?? row.duration_min), progress: Number(row.progress || 0), exercises: row.exercises || [], completed: Boolean(row.completed), status: row.status, startedAt: row.startedAt ?? row.started_at ?? undefined, pausedAt: row.pausedAt ?? row.paused_at ?? undefined, endedAt: row.endedAt ?? row.ended_at ?? undefined, elapsedSeconds: Number(row.elapsedSeconds ?? row.elapsed_seconds ?? 0), metrics: row.metrics || {}, recoverySnapshot: row.recoverySnapshot ?? row.recovery_snapshot ?? {}, source: row.source || "manual", createdAt: row.createdAt ?? row.created_at } }
function starterSets(count: number, reps: number) { return Array.from({ length: count }, (_, index) => ({ id: `set-${index + 1}`, weight: 0, reps, rpe: 7, done: false })) }
function createStarterFallback(input: { healthHistory: Array<Record<string, any>>; checkIns: Array<Record<string, any>>; templates: Array<Record<string, any>>; meals: Array<Record<string, any>> }): BootstrapPayload["starter"] {
  const nextAction = !input.healthHistory.length ? "connect_health" : !input.checkIns.length ? "check_in" : input.templates.length ? "open_training" : "log_meal"
  return { required: input.healthHistory.length < 7 || input.checkIns.length < 3, templateCreated: Boolean(input.templates.length), nextAction }
}
function isNetworkLike(error: unknown) {
  if (typeof navigator !== "undefined" && !navigator.onLine) return true
  const message = error instanceof Error ? error.message : String(error)
  return /fetch|network|timeout|offline|failed to send/i.test(message)
}

const offlineFeedback = {
  de: "Offline gespeichert. Kryvio synchronisiert die geprüfte Mahlzeit automatisch, sobald du wieder online bist.",
  en: "Saved offline. Kryvio will sync the reviewed meal automatically when you are online again.",
  tr: "Çevrimdışı kaydedildi. Kryvio tekrar çevrimiçi olduğunda kontrol edilen öğünü otomatik eşitler.",
} as const
