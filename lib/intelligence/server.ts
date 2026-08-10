import "server-only"

import {
  buildIntelligenceActivity,
  buildPersonalBaseline,
  buildWeeklyReview,
  addDaysToDayKey,
  dayBoundsUtc,
  dayKeyAt,
  hourAt,
  invalidationScopesForEvent,
  normalizeRecommendationCandidate,
  rankRecommendations,
  type IntelligenceEvent,
  type IntelligenceActivityItem,
  type IntelligenceRefreshResult,
  type PersonalBaseline,
  type PlanAdjustment,
  type RankedRecommendation,
  type RecommendationCandidate,
  type RecommendationEvidence,
  type SignalKey,
  type WeeklyReview,
} from "@kryvio/core"
import { createHash } from "node:crypto"
import type { AuthenticatedRequest } from "@/lib/serverAuth"
import { getSupabaseAdmin } from "@/lib/supabaseAdmin"
import { recalculateDailyLoop } from "@/lib/recoveryServer"
import { recalculateEnergyExpenditure } from "@/lib/expenditureServer"
import { materializeProductTruthRefreshV1 } from "@/lib/intelligenceCanonicalEventsServer"
import { resolveIntelligenceV1Runtime } from "@/lib/intelligenceRuntime"

type Snapshot = {
  recommendations: RankedRecommendation[]
  baselines: PersonalBaseline[]
  weeklyReview: WeeklyReview | null
  activity: IntelligenceActivityItem[]
  planAdjustments: PlanAdjustment[]
}

export async function ensureIntelligenceSnapshot(
  context: AuthenticatedRequest,
  dateKey: string,
  options: { domainRefreshCompleted?: boolean; materialize?: boolean } = {},
): Promise<Snapshot> {
  const current = await loadIntelligenceSnapshot(context, dateKey)
  const requestId = deterministicUuid(`${context.user.id}:${dateKey}:bootstrap:v47.1`)
  if (!current.recommendations.length) {
    await refreshIntelligence(context, "bootstrap", requestId, dateKey, {
      skipDomainRecalculation: options.domainRefreshCompleted === true,
    })
  }
  const snapshot = current.recommendations.length ? current : await loadIntelligenceSnapshot(context, dateKey)
  if (options.materialize !== false) await materializeBootstrapV1(context, dateKey, snapshot, requestId).catch(() => null)
  return snapshot
}

async function materializeBootstrapV1(context: AuthenticatedRequest, dateKey: string, snapshot: Snapshot, fallbackRequestId: string) {
  const environment = resolveIntelligenceV1Runtime()
  const admin = getSupabaseAdmin()
  if (!environment || !admin) return null
  const primary = snapshot.recommendations[0]
  const requestId = primary
    ? intelligenceBootstrapMaterializationRequestId(context.user.id, dateKey, primary.id, primary.ruleVersion)
    : fallbackRequestId
  return materializeProductTruthRefreshV1({
    admin,
    userId: context.user.id,
    environment,
    dateKey,
    requestId,
    timeZone: context.timeZone,
    trigger: "bootstrap",
  })
}

export function intelligenceBootstrapMaterializationRequestId(
  userId: string,
  dateKey: string,
  recommendationId?: string,
  recommendationVersion?: string,
) {
  return recommendationId && recommendationVersion
    ? deterministicUuid(`${userId}:${dateKey}:intelligence-v1:${recommendationId}:${recommendationVersion}`)
    : deterministicUuid(`${userId}:${dateKey}:bootstrap:v47.1`)
}

export async function refreshIntelligence(
  context: AuthenticatedRequest,
  event: IntelligenceEvent,
  requestId: string,
  dateKey = dayKeyAt(new Date(), context.timeZone),
  options: { skipDomainRecalculation?: boolean } = {},
): Promise<IntelligenceRefreshResult> {
  const admin = getSupabaseAdmin()
  if (!admin) throw new Error("intelligence_storage_unavailable")

  const existing = await admin
    .from("recommendations")
    .select("id")
    .eq("user_id", context.user.id)
    .eq("idempotency_key", requestId)
    .maybeSingle()
  if (existing.error) throw new Error("intelligence_storage_unavailable")
  if (existing.data) {
    const snapshot = await loadIntelligenceSnapshot(context, dateKey)
    return {
      event,
      refreshedScopes: invalidationScopesForEvent(event),
      recommendations: snapshot.recommendations,
      primaryRecommendation: snapshot.recommendations[0] ?? null,
      weeklyReview: snapshot.weeklyReview,
      activity: snapshot.activity,
      generatedAt: new Date().toISOString(),
      idempotentReplay: true,
    }
  }

  if (!options.skipDomainRecalculation && ["bootstrap", "meal", "workout", "check_in", "health_sync"].includes(event)) {
    await recalculateDailyLoop(context, dateKey, dailyLoopTrigger(event))
  }
  if (!options.skipDomainRecalculation && (event === "weight" || event === "bootstrap")) await recalculateEnergyExpenditure(context, dateKey)

  const [decision, recovery, health, checkIn, profile] = await Promise.all([
    context.supabase.from("daily_decisions").select("*").eq("user_id", context.user.id).eq("date_key", dateKey).maybeSingle(),
    context.supabase.from("recovery_daily_states").select("*").eq("user_id", context.user.id).eq("date_key", dateKey).maybeSingle(),
    context.supabase.from("health_daily_summaries").select("*").eq("user_id", context.user.id).lte("date_key", dateKey).order("date_key", { ascending: false }).limit(120),
    context.supabase.from("daily_checkins").select("*").eq("user_id", context.user.id).eq("date_key", dateKey).order("created_at", { ascending: false }).limit(1).maybeSingle(),
    context.supabase.from("profiles").select("protein_target,training_days_per_week").eq("id", context.user.id).maybeSingle(),
  ])
  if (decision.error || recovery.error || health.error || checkIn.error || profile.error || !decision.data) throw new Error("intelligence_inputs_failed")

  const now = new Date()
  const baselineSummary = buildBaselineSummary(health.data ?? [], now)
  const candidates = buildRecommendationCandidates({
    requestId,
    event,
    dateKey,
    decision: decision.data,
    recovery: recovery.data,
    health: health.data?.[0] ?? null,
    checkIn: checkIn.data,
    now,
    timeZone: context.timeZone,
  })
  const ranked = rankRecommendations(candidates, now)
  const weeklyReview = await calculateWeeklyReview(context, dateKey, Number(profile.data?.protein_target || 0), Number(profile.data?.training_days_per_week || 3))

  const baselineRows = baselineSummary.map((baseline) => ({
    user_id: context.user.id,
    signal_key: baseline.signal,
    unit: baseline.unit,
    measurement_method: baseline.method || "unknown",
    window_days: baseline.windowDays,
    sample_count: baseline.sampleCount,
    center: baseline.center,
    normal_low: baseline.normalLow,
    normal_high: baseline.normalHigh,
    status: baseline.status,
    algorithm_version: baseline.version,
    calculated_at: baseline.calculatedAt,
  }))
  if (baselineRows.length) {
    const baselineWrite = await admin.from("personal_baselines").upsert(baselineRows, { onConflict: "user_id,signal_key,measurement_method" })
    if (baselineWrite.error) throw new Error("baseline_persist_failed")
  }

  const reviewWrite = await admin.from("weekly_reviews").upsert({
    user_id: context.user.id,
    period_start: weeklyReview.periodStart,
    period_end: weeklyReview.periodEnd,
    coverage: weeklyReview.coverage,
    insufficient_data: weeklyReview.insufficientData,
    focus: weeklyReview.focus,
    headline_key: weeklyReview.headlineKey,
    insights: weeklyReview.insights,
    algorithm_version: weeklyReview.version,
    generated_at: weeklyReview.generatedAt,
  }, { onConflict: "user_id,period_start,period_end,algorithm_version" })
  if (reviewWrite.error) throw new Error("weekly_review_persist_failed")

  if (ranked.length) {
    const supersede = await admin.from("recommendations").update({ state: "superseded", resolved_at: now.toISOString() }).eq("user_id", context.user.id).eq("date_key", dateKey).eq("state", "active")
    if (supersede.error) throw new Error("recommendation_persist_failed")
    const recommendationRows = ranked.map((item) => ({
      user_id: context.user.id,
      date_key: dateKey,
      category: item.category,
      title_key: item.titleKey,
      summary_key: item.summaryKey,
      evidence: item.evidence,
      missing_signals: item.missingSignals,
      confidence: item.confidence,
      relevance: item.relevance,
      urgency: item.urgency,
      actionability: item.actionability,
      safety: item.safety,
      priority_score: item.priorityScore,
      rank: item.rank,
      state: item.state,
      primary_action: item.primaryAction,
      secondary_action: item.secondaryAction ?? null,
      generated_at: item.generatedAt,
      expires_at: item.expiresAt,
      rule_version: item.ruleVersion,
      model_version: item.modelVersion ?? null,
      source_event: item.triggerEvent,
      idempotency_key: item.id,
    }))
    const write = await admin.from("recommendations").insert(recommendationRows)
    if (write.error) throw new Error("recommendation_persist_failed")
  }

  const snapshot = await loadIntelligenceSnapshot(context, dateKey)
  return {
    event,
    refreshedScopes: invalidationScopesForEvent(event),
    recommendations: snapshot.recommendations,
    primaryRecommendation: snapshot.recommendations[0] ?? null,
    weeklyReview: snapshot.weeklyReview,
    activity: snapshot.activity,
    generatedAt: now.toISOString(),
    idempotentReplay: false,
  }
}

export async function loadIntelligenceSnapshot(context: AuthenticatedRequest, dateKey: string): Promise<Snapshot> {
  const admin = getSupabaseAdmin()
  if (!admin) throw new Error("intelligence_storage_unavailable")
  const now = new Date().toISOString()
  const historyStart = new Date(Date.now() - 7 * 86_400_000).toISOString()
  const [recommendations, baselines, weeklyReview, recommendationHistory, adjustments] = await Promise.all([
    admin.from("recommendations").select("*").eq("user_id", context.user.id).eq("date_key", dateKey).eq("state", "active").gt("expires_at", now).order("rank"),
    admin.from("personal_baselines").select("*").eq("user_id", context.user.id).order("signal_key"),
    admin.from("weekly_reviews").select("*").eq("user_id", context.user.id).order("period_end", { ascending: false }).limit(1).maybeSingle(),
    admin.from("recommendations").select("*").eq("user_id", context.user.id).gte("generated_at", historyStart).order("generated_at", { ascending: true }).limit(80),
    admin.from("plan_adjustments").select("*").eq("user_id", context.user.id).gte("created_at", historyStart).order("created_at", { ascending: true }).limit(40),
  ])
  if (recommendations.error || baselines.error || weeklyReview.error || recommendationHistory.error || adjustments.error) throw new Error("intelligence_storage_unavailable")
  const mappedWeeklyReview = weeklyReview.data ? mapWeeklyReview(weeklyReview.data) : null
  const mappedAdjustments = (adjustments.data ?? []).map(mapPlanAdjustment)
  return {
    recommendations: (recommendations.data ?? []).map(mapRecommendation),
    baselines: (baselines.data ?? []).map(mapBaseline),
    weeklyReview: mappedWeeklyReview,
    planAdjustments: mappedAdjustments,
    activity: buildIntelligenceActivity({
      recommendations: (recommendationHistory.data ?? []).map(mapRecommendation),
      adjustments: mappedAdjustments,
      weeklyReviews: mappedWeeklyReview ? [mappedWeeklyReview] : [],
    }),
  }
}

function buildRecommendationCandidates(input: {
  requestId: string
  event: IntelligenceEvent
  dateKey: string
  decision: Record<string, unknown>
  recovery: Record<string, unknown> | null
  health: Record<string, unknown> | null
  checkIn: Record<string, unknown> | null
  now: Date
  timeZone: string
}): RecommendationCandidate[] {
  const missingSignals = arrayOfStrings(input.recovery?.missing_signals).filter(isSignalKey)
  const workoutSuggestion = objectValue(input.decision.workout_suggestion)
  const safetyDisposition = String(workoutSuggestion.safetyDisposition || workoutSuggestion.safety_disposition || "proceed")
  const insufficientData = Boolean(input.recovery?.insufficient_data)
  const action = String(input.decision.action)
  const category = safetyDisposition === "stop" ? "safety" : insufficientData ? "data" : action === "nutrition" || action === "training" ? action : "recovery"
  const evidence = buildEvidence(input.health, input.checkIn, objectValue(input.decision.food_gap))
  const generatedAt = input.now.toISOString()
  const expiresAt = dayBoundsUtc(input.dateKey, input.timeZone).end
  const alternatives = arrayOfStrings(input.decision.alternatives)
  const route = String(input.decision.route || "/recovery")
  const reasons = arrayOfStrings(input.decision.reasons)

  return [{
    id: input.requestId,
    triggerEvent: input.event,
    category,
    titleKey: String(input.decision.action_label_key || "decisionReviewToday"),
    summaryKey: reasons[0] || "decisionEvidenceSummary",
    evidence,
    missingSignals,
    confidence: unitInterval(input.decision.confidence),
    relevance: 1,
    urgency: category === "safety" ? 1 : category === "data" ? 0.9 : action === "nutrition" && hourAt(input.now, input.timeZone) >= 14 ? 0.85 : 0.7,
    actionability: 1,
    safety: category === "safety",
    state: "active",
    primaryAction: { id: actionId(route), route, labelKey: String(input.decision.action_label_key || "open"), requiresConfirmation: false },
    secondaryAction: alternatives[0] ? { id: actionId(alternatives[0]), route: alternatives[0], labelKey: "viewAlternative", requiresConfirmation: false } : undefined,
    generatedAt,
    expiresAt: expiresAt.toISOString(),
    ruleVersion: "v47.1",
  }]
}

function buildEvidence(health: Record<string, unknown> | null, checkIn: Record<string, unknown> | null, foodGap: Record<string, unknown>): RecommendationEvidence[] {
  const evidence: RecommendationEvidence[] = []
  if (health && Number(health.sleep_minutes) > 0) evidence.push(signalEvidence("sleep", Number(health.sleep_minutes), "min", "recoverySleepEvidence", health))
  if (health && health.hrv_ms !== null && health.hrv_ms !== undefined) evidence.push(signalEvidence("hrv", Number(health.hrv_ms), "ms", "recoveryHrvEvidence", health))
  if (health && health.resting_heart_rate !== null && health.resting_heart_rate !== undefined) evidence.push(signalEvidence("restingHeartRate", Number(health.resting_heart_rate), "bpm", "recoveryRestingHeartRateEvidence", health))
  if (checkIn && checkIn.stress !== null && checkIn.stress !== undefined) evidence.push({ signal: "stress", value: Number(checkIn.stress), unit: "score", direction: Number(checkIn.stress) >= 4 ? "limiting" : "neutral", summaryKey: "recoveryStressEvidence", source: "manual_check_in", measuredAt: stringOrNull(checkIn.created_at) })
  if (checkIn && checkIn.soreness !== null && checkIn.soreness !== undefined) evidence.push({ signal: "soreness", value: Number(checkIn.soreness), unit: "score", direction: Number(checkIn.soreness) >= 4 ? "limiting" : "neutral", summaryKey: "recoverySorenessEvidence", source: "manual_check_in", measuredAt: stringOrNull(checkIn.created_at) })
  if (Number(foodGap.protein) > 0) evidence.push({ signal: "protein", value: Number(foodGap.protein), unit: "g", direction: "limiting", summaryKey: "nutritionProteinGapEvidence", source: "meal_log", measuredAt: null })
  return evidence
}

function signalEvidence(signal: SignalKey, value: number, unit: string, summaryKey: string, row: Record<string, unknown>): RecommendationEvidence {
  return { signal, value, unit, direction: "neutral", summaryKey, source: String(row.source || "health"), measuredAt: stringOrNull(row.source_updated_at || row.updated_at) }
}

function buildBaselineSummary(rows: Record<string, unknown>[], now: Date): PersonalBaseline[] {
  const common = [
    baselineFromRows(rows, "sleep", "min", "daily_total", "sleep_minutes", now),
    baselineFromRows(rows, "restingHeartRate", "bpm", "daily_average", "resting_heart_rate", now),
    baselineFromRows(rows, "steps", "steps", "daily_total", "steps", now),
    baselineFromRows(rows, "activeEnergy", "kcal", "daily_total", "active_energy_kcal", now),
  ]
  const hrvMethods = [...new Set(rows.map((row) => String(row.hrv_method || "unknown")))]
  const hrv = hrvMethods.map((method) => baselineFromRows(rows.filter((row) => String(row.hrv_method || "unknown") === method), "hrv", "ms", method, "hrv_ms", now))
  return [...common, ...hrv].filter((baseline) => baseline.sampleCount > 0)
}

function baselineFromRows(rows: Record<string, unknown>[], signal: SignalKey, unit: string, method: string, column: string, now: Date) {
  const bestByDate = new Map<string, Record<string, unknown>>()
  for (const row of rows) {
    const dateKey = String(row.date_key || "")
    const value = nullablePositiveNumber(row[column])
    if (!dateKey || value === null) continue
    const current = bestByDate.get(dateKey)
    if (!current || Number(row.coverage || 0) > Number(current.coverage || 0)) bestByDate.set(dateKey, row)
  }
  return buildPersonalBaseline({
    signal,
    unit,
    method,
    points: [...bestByDate.values()].map((row) => ({ dateKey: String(row.date_key), value: nullablePositiveNumber(row[column]) })),
    calculatedAt: now.toISOString(),
  })
}

async function calculateWeeklyReview(context: AuthenticatedRequest, dateKey: string, proteinTarget: number, workoutsPlanned: number) {
  const periodStartKey = addDaysToDayKey(dateKey, -6)
  const since = dayBoundsUtc(periodStartKey, context.timeZone).start.toISOString()
  const until = dayBoundsUtc(dateKey, context.timeZone).end.toISOString()
  const [meals, workouts, checkIns] = await Promise.all([
    context.supabase.from("meals").select("protein,created_at").eq("user_id", context.user.id).gte("created_at", since).lt("created_at", until),
    context.supabase.from("workouts").select("status,created_at,ended_at").eq("user_id", context.user.id).gte("created_at", since).lt("created_at", until),
    context.supabase.from("daily_checkins").select("date_key").eq("user_id", context.user.id).gte("date_key", periodStartKey).lte("date_key", dateKey),
  ])
  if (meals.error || workouts.error || checkIns.error) throw new Error("weekly_review_inputs_failed")
  const proteinByDay = new Map<string, number>()
  for (const meal of meals.data ?? []) {
    const day = dayKeyAt(String(meal.created_at), context.timeZone)
    proteinByDay.set(day, (proteinByDay.get(day) || 0) + Number(meal.protein || 0))
  }
  return buildWeeklyReview({
    periodStart: periodStartKey,
    periodEnd: dateKey,
    nutritionDays: proteinByDay.size,
    proteinTargetDays: [...proteinByDay.values()].filter((protein) => proteinTarget > 0 && protein >= proteinTarget * 0.9).length,
    workoutsCompleted: (workouts.data ?? []).filter((workout) => workout.status === "completed").length,
    workoutsPlanned: Math.max(1, Math.min(7, Math.round(workoutsPlanned || 3))),
    checkInDays: new Set((checkIns.data ?? []).map((checkIn) => String(checkIn.date_key))).size,
    eligibleDays: 7,
  })
}

function mapRecommendation(row: Record<string, unknown>): RankedRecommendation {
  const mapped: RankedRecommendation = {
    id: String(row.id),
    triggerEvent: isIntelligenceEvent(String(row.source_event)) ? String(row.source_event) as IntelligenceEvent : "bootstrap",
    category: row.category as RankedRecommendation["category"],
    titleKey: String(row.title_key),
    summaryKey: String(row.summary_key),
    evidence: Array.isArray(row.evidence) ? row.evidence as RecommendationEvidence[] : [],
    missingSignals: arrayOfStrings(row.missing_signals).filter(isSignalKey),
    confidence: unitInterval(row.confidence),
    relevance: unitInterval(row.relevance),
    urgency: unitInterval(row.urgency),
    actionability: unitInterval(row.actionability),
    safety: Boolean(row.safety),
    priorityScore: Number(row.priority_score || 0),
    rank: Number(row.rank || 1),
    state: row.state as RankedRecommendation["state"],
    primaryAction: objectValue(row.primary_action) as unknown as RankedRecommendation["primaryAction"],
    secondaryAction: row.secondary_action ? objectValue(row.secondary_action) as unknown as RankedRecommendation["secondaryAction"] : undefined,
    generatedAt: String(row.generated_at),
    expiresAt: String(row.expires_at),
    ruleVersion: String(row.rule_version),
    modelVersion: row.model_version ? String(row.model_version) : undefined,
  }
  return {
    ...normalizeRecommendationCandidate(mapped),
    priorityScore: mapped.priorityScore,
    rank: mapped.rank,
  }
}

function mapPlanAdjustment(row: Record<string, unknown>): PlanAdjustment {
  return {
    id: String(row.id),
    recommendationId: row.recommendation_id ? String(row.recommendation_id) : null,
    area: row.area as PlanAdjustment["area"],
    previousValue: row.previous_value,
    proposedValue: row.proposed_value,
    reasonKeys: arrayOfStrings(row.reason_keys),
    source: row.source as PlanAdjustment["source"],
    status: row.status as PlanAdjustment["status"],
    requiresConfirmation: true,
    reversible: Boolean(row.reversible),
    createdAt: String(row.created_at),
    resolvedAt: stringOrNull(row.resolved_at),
  }
}

function mapBaseline(row: Record<string, unknown>): PersonalBaseline {
  return {
    signal: row.signal_key as PersonalBaseline["signal"],
    unit: String(row.unit),
    method: String(row.measurement_method || "unknown"),
    windowDays: 28,
    sampleCount: Number(row.sample_count || 0),
    center: nullableNumber(row.center),
    normalLow: nullableNumber(row.normal_low),
    normalHigh: nullableNumber(row.normal_high),
    status: row.status as PersonalBaseline["status"],
    calculatedAt: String(row.calculated_at),
    version: "v47.1",
  }
}

function mapWeeklyReview(row: Record<string, unknown>): WeeklyReview {
  return {
    periodStart: String(row.period_start),
    periodEnd: String(row.period_end),
    coverage: unitInterval(row.coverage),
    insufficientData: Boolean(row.insufficient_data),
    focus: row.focus as WeeklyReview["focus"],
    headlineKey: String(row.headline_key),
    insights: Array.isArray(row.insights) ? row.insights as WeeklyReview["insights"] : [],
    generatedAt: String(row.generated_at),
    version: "v47.1",
  }
}

function dailyLoopTrigger(event: IntelligenceEvent) {
  if (event === "meal") return "meal_changed" as const
  if (event === "workout") return "workout_completed" as const
  if (event === "check_in") return "check_in" as const
  if (event === "health_sync") return "health_sync" as const
  return "bootstrap" as const
}

function deterministicUuid(value: string) {
  const hash = createHash("sha256").update(value).digest("hex")
  return `${hash.slice(0, 8)}-${hash.slice(8, 12)}-4${hash.slice(13, 16)}-8${hash.slice(17, 20)}-${hash.slice(20, 32)}`
}

function actionId(route: string) {
  if (route.startsWith("/nutrition")) return "open_nutrition"
  if (route.startsWith("/workouts")) return "open_training"
  if (route.startsWith("/connect")) return "connect_health"
  return "open_recovery"
}

function unitInterval(value: unknown) {
  const number = Number(value)
  return Number.isFinite(number) ? Math.min(1, Math.max(0, number)) : 0
}

function nullableNumber(value: unknown) {
  const number = Number(value)
  return value === null || value === undefined || !Number.isFinite(number) ? null : number
}

function nullablePositiveNumber(value: unknown) {
  const number = nullableNumber(value)
  return number !== null && number > 0 ? number : null
}

function objectValue(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {}
}

function arrayOfStrings(value: unknown) {
  return Array.isArray(value) ? value.map(String) : []
}

function stringOrNull(value: unknown) {
  return typeof value === "string" && value ? value : null
}

function isSignalKey(value: string): value is SignalKey {
  return ["sleep", "hrv", "restingHeartRate", "steps", "activeEnergy", "weight", "trainingLoad", "energy", "stress", "soreness", "calories", "protein"].includes(value)
}

function isIntelligenceEvent(value: string): value is IntelligenceEvent {
  return ["bootstrap", "meal", "weight", "workout", "check_in", "health_sync", "supplement"].includes(value)
}
