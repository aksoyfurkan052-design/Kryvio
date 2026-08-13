import { addDaysToDayKey, buildAnalyticsPayload, buildHealthDashboardSnapshot, buildHealthSignalStates, buildProductTruth, createDayContext, createNutritionTodayV4, dayKeyAt, resolveProductCapabilities, type BootstrapPayloadV6, type BootstrapPayloadV8, type DailyDecisionV2, type DashboardViewModel, type NutrientKey, type RecoveryStateV2, type StarterState, type SyncStatus, type WeeklyReviewSnapshot } from "@kryvio/core"
import { nativeJson, nativePreflight } from "@/lib/nativeCors"
import { authenticateRequest, getBetaAccess, getEntitlement } from "@/lib/serverAuth"
import { buildStarterTemplateRow } from "@/lib/starterPlan"
import { exerciseMediaCatalog } from "@/lib/exerciseMedia"
import { recalculateDailyLoop } from "@/lib/recoveryServer"
import { validateApiRequest } from "@/lib/apiSecurity"
import { buildSupplementToday, rowToSupplementRoutine } from "@/lib/supplementServer"
import { getHealthConsentState } from "@/lib/healthConsent"
import { getWearableConsentState } from "@/lib/wearableConsent"
import { currentActiveFuel, recalculateEnergyExpenditure, rowToBodyWeight, rowToEnergyExpenditure } from "@/lib/expenditureServer"
import { getLegalGateState } from "@/lib/legalAcceptance"
import { ensureIntelligenceSnapshot } from "@/lib/intelligence/server"
import { getAiQuotaSnapshot } from "@/lib/ai/server"
import { billingProviderFromRequest, getBillingCatalog } from "@/lib/billing/catalog"
import { normalizeBillingLocale } from "@/lib/billing/stripeCore"
import { resolveQaRequestClock } from "@/lib/qa/testClock"
import { resolveRuntimeUsageEnvironment } from "@/lib/ai/usagePolicy"
import { getSupabaseAdmin } from "@/lib/supabaseAdmin"
import { buildBodyCompositionTruth, loadBodyTrainingTruth } from "@/lib/bodyTrainingTruthServer"
import { performanceNow, serverTiming, timedOperation } from "@/lib/bootstrapPerformance"

export async function GET(request: Request) {
  const bootstrapStartedAt = performanceNow()
  const guard = validateApiRequest(request, { methods: "GET" })
  if (!guard.ok) return nativeJson(request, { error: guard.error }, { status: guard.status })
  const authStartedAt = performanceNow()
  const context = await authenticateRequest(request, { allowOwnerAal1: true })
  if (!context) return nativeJson(request, { error: "unauthorized" }, { status: 401 })

  const betaAccess = await getBetaAccess(context)
  if (!betaAccess.granted) return nativeJson(request, { error: "beta_access_required", betaAccess }, { status: 403 })
  if (betaAccess.source === "owner" && context.security.currentLevel !== "aal2") {
    return nativeJson(request, { error: "mfa_required", betaAccess: { ...betaAccess, mfaRequired: true, assuranceLevel: context.security.currentLevel } }, { status: 403 })
  }
  const authDuration = performanceNow() - authStartedAt

  const userId = context.user.id
  const qaClock = resolveQaRequestClock(request)
  const now = qaClock.now
  const dayContext = createDayContext({ now, timeZone: context.timeZone })
  const dateKey = dayContext.dayKey
  const historyDate = addDaysToDayKey(dateKey, -30)
  const historyIso = createDayContext({ explicitDayKey: historyDate, timeZone: context.timeZone }).startAt

  let healthConsent
  let wearableConsent
  let legal
  const contractStartedAt = performanceNow()
  try {
    [healthConsent, wearableConsent, legal] = await Promise.all([getHealthConsentState(context), getWearableConsentState(context), getLegalGateState(context)])
  } catch {
    return nativeJson(request, { error: "bootstrap_contract_unavailable" }, { status: 503 })
  }
  const contractDuration = performanceNow() - contractStartedAt

  // Bootstrap is the shared repair path for Web and Native. A failed refresh must
  // never hide the last valid state. Independent reads begin while current-day
  // derived state is repaired; current-day derived reads wait for that repair.
  const domainRefreshTask = timedOperation(async () => {
    if (!healthConsent.granted) return
    await Promise.all([
      recalculateDailyLoop(context, dateKey, "bootstrap").catch(() => null),
      recalculateEnergyExpenditure(context, dateKey).catch(() => null),
    ])
  })
  const independentReadsTask = timedOperation(() => Promise.all([
    context.supabase.from("profiles").select("*").eq("id", userId).maybeSingle(),
    context.supabase.from("settings").select("*").eq("user_id", userId).maybeSingle(),
    getEntitlement(context, betaAccess),
    context.supabase.from("meals").select("*").eq("user_id", userId).gte("created_at", historyIso).order("created_at", { ascending: false }).limit(300),
    context.supabase.from("coach_meal_reviews").select("id,date_key,meal_type,score,confidence,reference_coverage,totals,gaps,reasons,suggestions,composition_insights,meal_ids,created_at,updated_at").eq("user_id", userId).gte("date_key", historyDate).order("created_at", { ascending: false }).limit(100),
    context.supabase.from("workout_templates").select("*").eq("user_id", userId).order("favorite", { ascending: false }).order("updated_at", { ascending: false }).limit(50),
    context.supabase.from("workouts").select("*").eq("user_id", userId).gte("created_at", historyIso).order("created_at", { ascending: false }).limit(100),
    context.supabase.from("health_daily_summaries").select("*").eq("user_id", userId).gte("date_key", historyDate).order("date_key", { ascending: false }).limit(100),
    context.supabase.from("daily_checkins").select("*").eq("user_id", userId).gte("date_key", historyDate).order("created_at", { ascending: false }).limit(31),
    context.supabase.from("device_connections").select("*").eq("user_id", userId).in("provider", ["health_connect", "healthkit"]).order("updated_at", { ascending: false }),
    context.supabase.from("coach_action_proposals").select("*").eq("user_id", userId).order("created_at", { ascending: false }).limit(30),
    context.supabase.from("user_events").select("created_at").eq("user_id", userId).eq("event_type", "beta_review_submitted").order("created_at", { ascending: false }).limit(1).maybeSingle(),
    context.supabase.from("onboarding_calibrations").select("version,phases_completed,completed_at,health_data_consent,health_data_consent_version,health_data_consented_at,health_data_consent_withdrawn_at,wearable_data_consent,wearable_data_consent_version,wearable_data_consented_at,wearable_data_consent_withdrawn_at").eq("user_id", userId).maybeSingle(),
    context.supabase.from("supplement_routines").select("*").eq("user_id", userId).order("sort_order").order("created_at"),
    context.supabase.from("supplement_logs").select("*").eq("user_id", userId).eq("date_key", dateKey),
    context.supabase.from("body_weight_entries").select("id,date_key,measured_at,weight_kg,source,source_record_id").eq("user_id", userId).gte("date_key", historyDate).order("measured_at", { ascending: false }).limit(60),
    context.supabase.from("energy_expenditure_states").select("date_key,estimated_tdee,status,confidence,coverage").eq("user_id", userId).gte("date_key", historyDate).order("date_key"),
  ]))
  const domainRefresh = await domainRefreshTask
  const currentReadsTask = timedOperation(() => Promise.all([
    context.supabase.from("recovery_daily_states").select("*").eq("user_id", userId).gte("date_key", historyDate).order("date_key", { ascending: false }).limit(31),
    context.supabase.from("daily_decisions").select("*").eq("user_id", userId).gte("date_key", historyDate).order("generated_at", { ascending: false }).limit(31),
    context.supabase.from("energy_expenditure_states").select("*").eq("user_id", userId).eq("date_key", dateKey).maybeSingle(),
  ]))
  const [independentReads, currentReads] = await Promise.all([independentReadsTask, currentReadsTask])
  const [profile, settings, entitlement, mealHistory, mealReviews, templates, workouts, healthHistory, checkIns, devices, coachProposals, betaReviewEvent, onboarding, supplements, supplementLogs, weightHistory, expenditureHistory] = independentReads.value
  const [recoveryHistory, decisions, energyExpenditure] = currentReads.value

  const queryResults = [profile, settings, mealHistory, mealReviews, templates, workouts, healthHistory, recoveryHistory, checkIns, decisions, devices, coachProposals, betaReviewEvent, onboarding, supplements, supplementLogs, weightHistory, energyExpenditure, expenditureHistory]
  const failure = queryResults.find((result) => result.error)?.error
  if (failure) return nativeJson(request, { error: "bootstrap_failed" }, { status: 500 })

  let templateRows = templates.data ?? []
  const starterRequired = Boolean(profile.data?.onboarding_done) && templateRows.length === 0
  if (starterRequired) {
    const starterTemplate = buildStarterTemplateRow(userId, profile.data ?? {})
    const { data, error } = await context.supabase.from("workout_templates").upsert(starterTemplate, { onConflict: "id" }).select("*").single()
    if (!error && data) templateRows = [data]
  }

  const mealsToday = (mealHistory.data ?? []).filter((meal) => {
    const createdAt = String(meal.created_at)
    return createdAt >= dayContext.startAt && createdAt < dayContext.endAt
  })
  const workoutRows = workouts.data ?? []
  const healthRows = healthHistory.data ?? []
  const healthSnapshot = buildHealthDashboardSnapshot(healthRows, now)
  const recoveryRows = recoveryHistory.data ?? []
  const checkInRows = checkIns.data ?? []
  const decisionRows = decisions.data ?? []
  const deviceRows = devices.data ?? []
  const currentRecovery = recoveryRows.find((row) => String(row.date_key) === dateKey) ?? null
  const currentCheckIn = checkInRows.find((row) => String(row.date_key) === dateKey) ?? null
  const currentDecision = decisionRows.find((row) => String(row.date_key) === dateKey) ?? null
  const activeSession = workoutRows.find((workout) => workout.status === "active" || workout.status === "paused") ?? null
  const starter = buildStarterState({ healthRows, healthSnapshot, checkInRows, templateRows, mealsToday })
  const betaStartedAt = betaAccess.acceptedAt || String(profile.data?.created_at || now.toISOString())
  const betaStartedTime = Date.parse(betaStartedAt)
  const betaDay = Number.isFinite(betaStartedTime) ? Math.max(0, Math.floor((now.getTime() - betaStartedTime) / 86_400_000)) : 0
  const betaReviewCompleted = Boolean(betaReviewEvent.data)

  const consumed = mealsToday.reduce((sum, meal) => ({ calories: sum.calories + Number(meal.calories || 0), protein: sum.protein + Number(meal.protein || 0), carbs: sum.carbs + Number(meal.carbs || 0), fat: sum.fat + Number(meal.fat || 0) }), { calories: 0, protein: 0, carbs: 0, fat: 0 })
  const nutritionToday = createNutritionTodayV4(consumed, {
    calories: Number(profile.data?.calories_target || 0), protein: Number(profile.data?.protein_target || 0),
    carbs: Number(profile.data?.carbs_target || 0), fat: Number(profile.data?.fat_target || 0),
  }, mealsToday.map((meal) => ({
    micros: meal.micros && typeof meal.micros === "object" ? meal.micros : {},
    availableNutrients: Array.isArray(meal.nutrition_reference?.availableNutrients)
      ? meal.nutrition_reference.availableNutrients as NutrientKey[]
      : Object.keys(meal.micros && typeof meal.micros === "object" ? meal.micros : {}) as NutrientKey[],
  })), now.toISOString())

  const supplementRows = supplements.data ?? []
  const bodyWeightRows = weightHistory.data ?? []
  const observedExpenditure = rowToEnergyExpenditure(energyExpenditure.data)
  const environment = resolveRuntimeUsageEnvironment()
  const admin = getSupabaseAdmin()
  const bodyTrainingFallback = {
    bodyComposition: buildBodyCompositionTruth({
      schemaAvailable: false,
      profile: profile.data,
      latestWeight: bodyWeightRows[0] ? rowToBodyWeight(bodyWeightRows[0]) : null,
      currentMeasurement: null,
      observedExpenditure,
      calculatedAt: now.toISOString(),
    }),
    adaptiveTraining: { schemaAvailable: false, profile: null, activePlan: null, receipt: null },
  }
  const bodyTruthTask = timedOperation(async () => admin && environment
    ? loadBodyTrainingTruth({
        admin,
        userId,
        environment,
        profile: profile.data,
        latestWeight: bodyWeightRows[0] ? rowToBodyWeight(bodyWeightRows[0]) : null,
        observedExpenditure,
        calculatedAt: now.toISOString(),
      }).catch(() => bodyTrainingFallback)
    : bodyTrainingFallback)
  const healthSignals = buildHealthSignalStates(healthSnapshot, deviceRows[0] ?? null, bodyWeightRows[0] ?? null, workoutRows.filter((row) => row.status === "completed").length)
  const compactTrends = buildAnalyticsPayload({
    range: "7d",
    now,
    timeZone: context.timeZone,
    weights: bodyWeightRows,
    expenditure: expenditureHistory.data ?? [],
    health: healthRows,
    recovery: recoveryRows,
    workouts: workoutRows,
  })
  const supplementToday = buildSupplementToday(supplementRows, supplementLogs.data ?? [])
  const dashboard = buildDashboardViewModel({
    decision: currentDecision,
    recovery: currentRecovery,
    healthSignals,
    nutritionToday,
    templates: templateRows,
    workouts: workoutRows,
    checkIns: checkInRows,
    supplements: supplementToday,
    dateKey,
    timeZone: context.timeZone,
  })

  let intelligenceResult
  try {
    intelligenceResult = await timedOperation(() => ensureIntelligenceSnapshot(context, dateKey))
  } catch {
    return nativeJson(request, { error: "intelligence_contract_unavailable" }, { status: 503 })
  }
  const intelligence = intelligenceResult.value
  const commercial = await timedOperation(() => Promise.all([
    getAiQuotaSnapshot(context, now),
    getBillingCatalog(billingProviderFromRequest(request), normalizeBillingLocale(profile.data?.locale ?? settings.data?.locale)),
  ]))
  const [aiQuota, billingCatalog] = commercial.value
  const bodyTruthResult = await bodyTruthTask
  const bodyTrainingTruth = bodyTruthResult.value
  const capabilities = resolveProductCapabilities(entitlement)
  const syncDiagnostics = buildSyncDiagnostics(deviceRows)
  const truth = buildProductTruth({
    dayContext,
    currentUser: {
      id: userId,
      displayName: typeof profile.data?.name === "string"
        ? profile.data.name
        : typeof context.user.user_metadata?.name === "string" ? context.user.user_metadata.name : null,
    },
    profile: profile.data,
    locale: profile.data?.locale ?? settings.data?.locale,
    capabilities,
    entitlement,
    nutritionToday,
    currentCheckin: currentCheckIn,
    currentWorkout: activeSession,
    readiness: dashboard.recovery,
    recommendations: intelligence.recommendations,
    planAdjustments: intelligence.planAdjustments,
    healthSignals,
    syncDiagnostics,
    notificationState: {
      morningBriefingEnabled: Boolean(settings.data?.morning_briefing_enabled),
      morningBriefingTime: typeof settings.data?.morning_briefing_time === "string" ? settings.data.morning_briefing_time : null,
      runtimePermission: "unknown",
    },
    bodyComposition: bodyTrainingTruth.bodyComposition,
    adaptiveTraining: bodyTrainingTruth.adaptiveTraining,
    lastUpdatedAt: now.toISOString(),
  })

  const payload: BootstrapPayloadV8 = {
    version: 8,
    generatedAt: now.toISOString(),
    profile: profile.data,
    settings: settings.data,
    entitlement,
    betaAccess,
    exerciseMedia: exerciseMediaCatalog,
    meals: mealsToday,
    mealHistory: mealHistory.data ?? [],
    nutritionToday,
    mealReviews: (mealReviews.data ?? []).filter((review) => String(review.date_key) === dateKey),
    onboarding: onboarding.data ? {
      version: Number(onboarding.data.version || 1), phasesCompleted: Number(onboarding.data.phases_completed || 0),
      completedAt: onboarding.data.completed_at ? String(onboarding.data.completed_at) : null,
      healthDataConsent: healthConsent.granted,
      healthDataConsentVersion: healthConsent.version,
      healthDataConsentedAt: healthConsent.consentedAt,
      healthDataConsentWithdrawnAt: healthConsent.withdrawnAt,
      wearableDataConsent: wearableConsent.granted,
      wearableDataConsentVersion: wearableConsent.version,
      wearableDataConsentedAt: wearableConsent.consentedAt,
      wearableDataConsentWithdrawnAt: wearableConsent.withdrawnAt,
    } : null,
    healthConsent,
    wearableConsent,
    weightHistory: bodyWeightRows.map(rowToBodyWeight),
    energyExpenditure: observedExpenditure,
    activeEnergyFuel: currentActiveFuel(healthRows[0]),
    supplements: supplementRows.map(rowToSupplementRoutine),
    supplementToday,
    templates: templateRows,
    workouts: workoutRows,
    activeSession,
    health: healthSnapshot.has_data ? healthSnapshot : null,
    healthHistory: healthRows,
    recovery: currentRecovery,
    recoveryHistory: recoveryRows,
    checkIn: currentCheckIn,
    checkIns: checkInRows,
    decision: currentDecision,
    decisions: decisionRows,
    device: deviceRows[0] ?? null,
    devices: deviceRows,
    coachProposals: coachProposals.data ?? [],
    weeklyReview: buildWeeklyReview(mealHistory.data ?? [], workoutRows, checkInRows, dateKey, context.timeZone),
    betaReview: { eligible: betaAccess.source !== "public" && betaDay >= 14 && !betaReviewCompleted, day: betaDay, completed: betaReviewCompleted },
    starter,
    legal,
    dashboard,
    healthSignals,
    compactTrends,
    capabilities,
    aiQuota,
    recommendations: intelligence.recommendations,
    intelligenceActivity: intelligence.activity,
    baselineSummary: intelligence.baselines,
    weeklyIntelligence: intelligence.weeklyReview,
    billingCatalog,
    syncDiagnostics,
    truth,
  }
  const serializationStartedAt = performanceNow()
  const response = nativeJson(request, payload, {
    headers: qaClock.active ? { "X-Kryvio-Test-Clock": "active" } : undefined,
  })
  const serializationDuration = performanceNow() - serializationStartedAt
  response.headers.set("Server-Timing", [
    serverTiming("auth", authDuration),
    serverTiming("contracts", contractDuration),
    serverTiming("domain_refresh", domainRefresh.durationMs),
    serverTiming("independent_reads", independentReads.durationMs),
    serverTiming("current_reads", currentReads.durationMs),
    serverTiming("intelligence", intelligenceResult.durationMs),
    serverTiming("commercial", commercial.durationMs),
    serverTiming("body_truth", bodyTruthResult.durationMs),
    serverTiming("serialization", serializationDuration),
    serverTiming("total", performanceNow() - bootstrapStartedAt),
  ].join(", "))
  response.headers.set("X-Kryvio-Base-Read-Count", "19")
  response.headers.set("Access-Control-Expose-Headers", "Server-Timing, X-Kryvio-Base-Read-Count, X-Kryvio-Test-Clock")
  return response
}

function buildSyncDiagnostics(rows: Record<string, unknown>[]): SyncStatus[] {
  return rows.map((row) => {
    const permissions = row.permission_status && typeof row.permission_status === "object" ? Object.values(row.permission_status as Record<string, unknown>).map(String) : []
    const granted = permissions.filter((permission) => permission === "granted").length
    const permission: SyncStatus["permission"] = permissions.length === 0 ? "not_requested" : granted === permissions.length ? "granted" : granted > 0 ? "partial" : "denied"
    const lastSyncedAt = typeof row.last_sync_at === "string" ? row.last_sync_at : undefined
    const syncTime = lastSyncedAt ? Date.parse(lastSyncedAt) : Number.NaN
    const freshnessHours = Number.isFinite(syncTime) ? Math.max(0, (Date.now() - syncTime) / 3_600_000) : undefined
    const hasError = Boolean(row.last_error)
    const stale = typeof freshnessHours === "number" && freshnessHours > 24
    return {
      phase: hasError ? "error" : stale ? "blocked" : row.status === "connected" ? "current" : "idle",
      source: String(row.provider || "health"),
      permission,
      lastSyncedAt,
      freshnessHours,
      errorCode: hasError ? "unknown" : stale ? "stale_data" : permission === "denied" || permission === "partial" ? "permission_required" : undefined,
      pendingOperations: 0,
    }
  })
}

export function OPTIONS(request: Request) {
  return nativePreflight(request, "GET, OPTIONS")
}

function buildStarterState(input: { healthRows: Record<string, unknown>[]; healthSnapshot: { has_data: boolean }; checkInRows: Record<string, unknown>[]; templateRows: Record<string, unknown>[]; mealsToday: Record<string, unknown>[] }): StarterState {
  const nextAction: StarterState["nextAction"] = !input.healthSnapshot.has_data ? "connect_health" : !input.checkInRows.length ? "check_in" : input.templateRows.length ? "open_training" : "log_meal"
  return { required: input.healthRows.length < 7 || input.checkInRows.length < 3, templateCreated: input.templateRows.some((row) => row.source === "onboarding"), nextAction }
}

function buildWeeklyReview(meals: Record<string, unknown>[], workouts: Record<string, unknown>[], checkIns: Record<string, unknown>[], dateKey: string, timeZone: string): WeeklyReviewSnapshot {
  const periodStartKey = addDaysToDayKey(dateKey, -6)
  const periodStart = createDayContext({ explicitDayKey: periodStartKey, timeZone }).startAt
  const periodEnd = createDayContext({ explicitDayKey: dateKey, timeZone }).endAt
  const recentMeals = meals.filter((row) => String(row.created_at) >= periodStart && String(row.created_at) < periodEnd)
  const recentWorkouts = workouts.filter((row) => row.status === "completed" && String(row.ended_at ?? row.created_at) >= periodStart && String(row.ended_at ?? row.created_at) < periodEnd)
  const recentCheckIns = checkIns.filter((row) => String(row.date_key) >= periodStartKey && String(row.date_key) <= dateKey)
  const loggedDays = new Set(recentMeals.map((row) => dayKeyAt(String(row.created_at), timeZone))).size
  const consistency = Math.min(100, Math.round(((loggedDays + recentWorkouts.length + recentCheckIns.length) / 17) * 100))
  const focus: WeeklyReviewSnapshot["focus"] = recentCheckIns.length < 4 ? "check_in" : recentWorkouts.length < 2 ? "training" : loggedDays < 4 ? "nutrition" : "consistency"
  return { workouts: recentWorkouts.length, mealsLogged: recentMeals.length, checkIns: recentCheckIns.length, consistency, focus }
}

function buildDashboardViewModel(input: {
  decision: Record<string, unknown> | null
  recovery: Record<string, unknown> | null
  healthSignals: DashboardViewModel["healthSignals"]
  nutritionToday: BootstrapPayloadV6["nutritionToday"]
  templates: Record<string, unknown>[]
  workouts: Record<string, unknown>[]
  checkIns: Record<string, unknown>[]
  supplements: BootstrapPayloadV6["supplementToday"]
  dateKey: string
  timeZone: string
}): DashboardViewModel {
  const completedToday = input.workouts.some((row) => {
    if (row.status !== "completed") return false
    const timestamp = String(row.ended_at ?? row.updated_at ?? row.created_at)
    try { return dayKeyAt(timestamp, input.timeZone) === input.dateKey } catch { return false }
  })
  const nextTemplate = input.templates[0]
  const completedSupplements = input.supplements.filter((item) => item.log?.status === "taken").length
  return {
    decision: mapDecision(input.decision),
    recovery: mapRecovery(input.recovery),
    healthSignals: input.healthSignals,
    calories: {
      consumed: input.nutritionToday.consumed.calories,
      target: input.nutritionToday.targets.calories,
      remaining: input.nutritionToday.remaining.calories,
    },
    macros: {
      protein: { consumed: input.nutritionToday.consumed.protein, target: input.nutritionToday.targets.protein, remaining: input.nutritionToday.remaining.protein },
      carbs: { consumed: input.nutritionToday.consumed.carbs, target: input.nutritionToday.targets.carbs, remaining: input.nutritionToday.remaining.carbs },
      fat: { consumed: input.nutritionToday.consumed.fat, target: input.nutritionToday.targets.fat, remaining: input.nutritionToday.remaining.fat },
    },
    nextWorkout: nextTemplate ? {
      id: String(nextTemplate.id),
      name: String(nextTemplate.name || "Training"),
      durationMinutes: Number(nextTemplate.duration_min || 45),
      route: "/workouts",
    } : null,
    habits: {
      checkIn: input.checkIns.some((row) => String(row.date_key) === input.dateKey),
      nutritionLogged: input.nutritionToday.consumed.calories > 0,
      trainingCompleted: completedToday,
      supplementsCompleted: completedSupplements,
      supplementsTotal: input.supplements.length,
    },
  }
}

function mapDecision(row: Record<string, unknown> | null): DailyDecisionV2 | null {
  if (!row) return null
  const confidence = Number(row.confidence || 0)
  const action = row.action === "nutrition" || row.action === "training" || row.action === "recovery" ? row.action : "recovery"
  return {
    id: String(row.id),
    dateKey: String(row.date_key),
    action,
    primaryAction: String(row.action_label_key || action),
    route: String(row.route || "/recovery"),
    reasons: Array.isArray(row.reasons) ? row.reasons.map(String) : [],
    alternatives: Array.isArray(row.alternatives) ? row.alternatives.map(String) : [],
    confidence,
    confidenceLevel: row.confidence_level === "high" || row.confidence_level === "medium" ? row.confidence_level : "low",
    createdAt: String(row.generated_at || new Date().toISOString()),
  }
}

function mapRecovery(row: Record<string, unknown> | null): RecoveryStateV2 | null {
  if (!row) return null
  const low = nullableNumber(row.readiness_low)
  const high = nullableNumber(row.readiness_high)
  const forecastLow = nullableNumber(row.forecast_low)
  const forecastHigh = nullableNumber(row.forecast_high)
  const band = row.band === "ready" || row.band === "balanced" ? row.band : "recovery"
  return {
    dateKey: String(row.date_key),
    readiness: nullableNumber(row.readiness),
    readinessRange: low !== null && high !== null ? { low, high } : null,
    forecastRange: forecastLow !== null && forecastHigh !== null ? { low: forecastLow, high: forecastHigh } : null,
    confidence: Number(row.confidence || 0),
    confidenceLevel: row.confidence_level === "high" || row.confidence_level === "medium" ? row.confidence_level : "low",
    inputCoverage: Number(row.input_coverage || 0),
    freshness: row.freshness === "current" || row.freshness === "aging" || row.freshness === "stale" ? row.freshness : "missing",
    insufficientData: Boolean(row.insufficient_data),
    band,
    baselineDays: Number(row.baseline_days || 0),
    dataAgeHours: nullableNumber(row.data_age_hours),
    reasons: Array.isArray(row.reasons) ? row.reasons.map(String) : [],
    missingSignals: Array.isArray(row.missing_signals) ? row.missing_signals.filter((value): value is RecoveryStateV2["missingSignals"][number] => ["sleep", "hrv", "restingHeartRate", "energy", "stress", "soreness"].includes(String(value))) : [],
    signalScores: row.signal_scores && typeof row.signal_scores === "object" ? row.signal_scores as Record<string, number> : {},
  }
}

function nullableNumber(value: unknown) {
  const number = Number(value)
  return value === null || value === undefined || !Number.isFinite(number) ? null : number
}
