import "server-only"

import type { AuthenticatedRequest } from "@/lib/serverAuth"
import type { DietPreference, MealType } from "@/lib/types"
import {
  assessRecoverySafety,
  addDaysToDayKey,
  buildHealthDashboardSnapshot,
  buildHealthSignalStates,
  confidenceView,
  createDayContext,
  dayKeyAt,
  hourAt,
  normalizeRecommendationCandidate,
  type CanonicalCoachRecommendation,
  type EnergyExpenditureState,
  type HealthSignalState,
  type RankedRecommendation,
  type RecommendationEvidence,
  type RecoveryStateV2,
  type RecoverySafetyAssessment,
} from "@kryvio/core"
import { safetyInputFromRow } from "@/lib/recoverySafety"
import { recommendationRefFromRow } from "@/lib/coachActionResolution"

export type ServerCoachContext = {
  dayKey: string
  timeZone: string
  productTruthVersion: string
  profile: { age: number; goal: string; dietPreference: DietPreference; foodAllergies: string[] }
  today: { calories: number; protein: number; carbs: number; fat: number; fiber: number }
  targets: { calories: number; protein: number; carbs: number; fat: number }
  remaining: { calories: number; protein: number }
  recovery: { readiness: number | null; readinessRange: { low: number; high: number } | null; confidence: string; confidenceLevel: "low" | "medium" | "high"; inputCoverage: number; freshness: RecoveryStateV2["freshness"]; insufficientData: boolean; reasons: string[]; missingSignals: RecoveryStateV2["missingSignals"]; state: RecoveryStateV2["band"] | "missing" }
  healthSignals: HealthSignalState[]
  training: { status: "none" | "planned" | "active" | "completed"; name: string | null; planned: boolean; active: boolean; completed: boolean }
  decision: { action: string; route: string; reasons: string[] } | null
  recommendation: CanonicalCoachRecommendation | null
  rankedRecommendation: RankedRecommendation | null
  decisionConfidenceLevel: "low" | "medium" | "high"
  planAdjustmentPrepared: boolean
  expenditure: Pick<EnergyExpenditureState, "dateKey" | "status" | "estimatedTdee" | "previousTdee" | "confidence" | "algorithmVersion" | "calculatedAt"> | null
  safety: RecoverySafetyAssessment
}

export async function loadServerCoachContext(context: AuthenticatedRequest, options: { now?: Date } = {}): Promise<ServerCoachContext> {
  const now = options.now ?? new Date()
  const day = createDayContext({ now, timeZone: context.timeZone })
  const dateKey = day.dayKey
  const historyDateKey = addDaysToDayKey(dateKey, -30)
  const historyStart = createDayContext({ explicitDayKey: historyDateKey, timeZone: context.timeZone }).startAt
  const [profile, meals, recovery, workouts, templates, decision, checkIn, recommendation, planAdjustments, expenditure, health, device, weight] = await Promise.all([
    context.supabase.from("profiles").select("age,goal,diet_preference,food_allergies,calories_target,protein_target,carbs_target,fat_target").eq("id", context.user.id).maybeSingle(),
    context.supabase.from("meals").select("calories,protein,carbs,fat,fiber").eq("user_id", context.user.id).gte("created_at", day.startAt).lt("created_at", day.endAt),
    context.supabase.from("recovery_daily_states").select("*").eq("user_id", context.user.id).eq("date_key", dateKey).maybeSingle(),
    context.supabase.from("workouts").select("name,status,created_at,updated_at,ended_at").eq("user_id", context.user.id).gte("created_at", historyStart).order("created_at", { ascending: false }).limit(100),
    context.supabase.from("workout_templates").select("name,updated_at").eq("user_id", context.user.id).order("favorite", { ascending: false }).order("updated_at", { ascending: false }).limit(1),
    context.supabase.from("daily_decisions").select("action,route,reasons").eq("user_id", context.user.id).eq("date_key", dateKey).maybeSingle(),
    context.supabase.from("daily_checkins").select("*").eq("user_id", context.user.id).eq("date_key", dateKey).maybeSingle(),
    context.supabase.from("recommendations").select("id,date_key,category,title_key,summary_key,evidence,missing_signals,confidence,relevance,urgency,actionability,safety,priority_score,rank,state,primary_action,secondary_action,generated_at,expires_at,rule_version,model_version,source_event").eq("user_id", context.user.id).eq("date_key", dateKey).eq("state", "active").order("rank", { ascending: true }).limit(1).maybeSingle(),
    context.supabase.from("plan_adjustments").select("id,recommendation_id,status").eq("user_id", context.user.id).eq("status", "proposed").limit(20),
    context.supabase.from("energy_expenditure_states").select("date_key,status,estimated_tdee,previous_tdee,confidence,algorithm_version,calculated_at").eq("user_id", context.user.id).eq("date_key", dateKey).maybeSingle(),
    context.supabase.from("health_daily_summaries").select("*").eq("user_id", context.user.id).gte("date_key", historyDateKey).lte("date_key", dateKey).order("date_key", { ascending: false }).limit(100),
    context.supabase.from("device_connections").select("*").eq("user_id", context.user.id).in("provider", ["health_connect", "healthkit"]).order("updated_at", { ascending: false }).limit(1).maybeSingle(),
    context.supabase.from("body_weight_entries").select("weight_kg,measured_at").eq("user_id", context.user.id).gte("date_key", historyDateKey).order("measured_at", { ascending: false }).limit(1).maybeSingle(),
  ])
  if ([profile, meals, recovery, workouts, templates, decision, checkIn, recommendation, planAdjustments, expenditure, health, device, weight].some((result) => result.error)) throw new Error("coach_context_failed")
  const totals = (meals.data ?? []).reduce((sum, row) => ({
    calories: sum.calories + Number(row.calories || 0),
    protein: sum.protein + Number(row.protein || 0),
    carbs: sum.carbs + Number(row.carbs || 0),
    fat: sum.fat + Number(row.fat || 0),
    fiber: sum.fiber + Number(row.fiber || 0),
  }), { calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 })
  const workoutRows = workouts.data ?? []
  const active = workoutRows.find((row) => row.status === "active" || row.status === "paused")
  const completed = workoutRows.find((row) => row.status === "completed" && timestampMatchesDay(row.ended_at ?? row.updated_at ?? row.created_at, dateKey, context.timeZone))
  const rankedRecommendation = recommendation.data ? mapRankedRecommendation(recommendation.data) : null
  const template = templates.data?.[0]
  const plannedByDecision = rankedRecommendation?.category === "training" || String(decision.data?.route || "").startsWith("/workouts")
  const planned = !active && !completed && (Boolean(template) || plannedByDecision)
  const training = active
    ? { status: "active" as const, name: String(active.name), planned: true, active: true, completed: false }
    : completed
      ? { status: "completed" as const, name: String(completed.name), planned: false, active: false, completed: true }
      : planned
        ? { status: "planned" as const, name: template?.name ? String(template.name) : null, planned: true, active: false, completed: false }
        : { status: "none" as const, name: null, planned: false, active: false, completed: false }
  const caloriesTarget = Number(profile.data?.calories_target || 0)
  const proteinTarget = Number(profile.data?.protein_target || 0)
  const carbsTarget = Number(profile.data?.carbs_target || 0)
  const fatTarget = Number(profile.data?.fat_target || 0)
  const low = recovery.data?.readiness_low
  const high = recovery.data?.readiness_high
  const readiness = nullableNumber(recovery.data?.readiness)
  const readinessConfidenceLevel = recovery.data?.confidence_level === "high" || recovery.data?.confidence_level === "medium" ? recovery.data.confidence_level : "low"
  const inputCoverage = unitInterval(recovery.data?.input_coverage)
  const freshness = recoveryFreshness(recovery.data?.freshness)
  const insufficientData = Boolean(recovery.data?.insufficient_data)
  const recommendationConfidenceLevel = rankedRecommendation
    ? confidenceView(rankedRecommendation.confidence, {
        context: "adaptive",
        coverage: inputCoverage,
        freshness,
        insufficientData,
      }).level
    : readinessConfidenceLevel
  const recoveryMissing = arrayOfStrings(recovery.data?.missing_signals).filter(isRecoveryMissingSignal)
  const healthSnapshot = buildHealthDashboardSnapshot(health.data ?? [], now)
  const healthSignals = buildHealthSignalStates(healthSnapshot, device.data, weight.data, workoutRows.filter((row) => row.status === "completed").length)
  const safety = assessRecoverySafety(checkIn.data ? safetyInputFromRow(checkIn.data) : { bodyConcerns: [], urgentSignals: [] })
  const recommendationRef = recommendationRefFromRow(recommendation.data as Record<string, unknown> | null)
  const planAdjustmentPrepared = Boolean(recommendation.data?.id && (planAdjustments.data ?? []).some((row) => String(row.recommendation_id || "") === String(recommendation.data?.id)))
  const remaining = { calories: Math.max(0, caloriesTarget - totals.calories), protein: Math.max(0, proteinTarget - totals.protein) }
  const productTruthVersion = buildCoachProductTruthVersion(dateKey, recommendationRef?.version ?? null, recovery.data, training, healthSignals, remaining, safety, planAdjustmentPrepared)
  return {
    dayKey: dateKey,
    timeZone: context.timeZone,
    productTruthVersion,
    profile: {
      age: Number(profile.data?.age || 0),
      goal: String(profile.data?.goal || "Performance"),
      dietPreference: (profile.data?.diet_preference || "normal") as DietPreference,
      foodAllergies: Array.isArray(profile.data?.food_allergies) ? profile.data.food_allergies.map(String) : [],
    },
    today: totals,
    targets: { calories: caloriesTarget, protein: proteinTarget, carbs: carbsTarget, fat: fatTarget },
    remaining,
    recovery: {
      readiness,
      readinessRange: low === null || low === undefined || high === null || high === undefined ? null : { low: Number(low), high: Number(high) },
      confidence: String(recovery.data?.confidence_level || "low"),
      confidenceLevel: readinessConfidenceLevel,
      inputCoverage,
      freshness,
      insufficientData,
      reasons: Array.isArray(recovery.data?.reasons) ? recovery.data.reasons.map(String).slice(0, 3) : [],
      missingSignals: recoveryMissing,
      state: recovery.data?.band === "ready" || recovery.data?.band === "balanced" || recovery.data?.band === "recovery" ? recovery.data.band : "missing",
    },
    healthSignals,
    training,
    decision: decision.data ? { action: String(decision.data.action), route: String(decision.data.route), reasons: Array.isArray(decision.data.reasons) ? decision.data.reasons.map(String).slice(0, 3) : [] } : null,
    recommendation: recommendationRef && recommendation.data?.category && recommendation.data?.expires_at
      ? {
          ...recommendationRef,
          category: String(recommendation.data.category),
          ruleVersion: String(recommendation.data.rule_version),
          modelVersion: recommendation.data.model_version ? String(recommendation.data.model_version) : null,
          generatedAt: String(recommendation.data.generated_at),
          expiresAt: String(recommendation.data.expires_at),
        }
      : null,
    rankedRecommendation,
    decisionConfidenceLevel: recommendationConfidenceLevel,
    planAdjustmentPrepared,
    expenditure: expenditure.data ? {
      dateKey: String(expenditure.data.date_key),
      status: expenditure.data.status as EnergyExpenditureState["status"],
      estimatedTdee: expenditure.data.estimated_tdee === null ? null : Number(expenditure.data.estimated_tdee),
      previousTdee: expenditure.data.previous_tdee === null ? null : Number(expenditure.data.previous_tdee),
      confidence: expenditure.data.confidence as EnergyExpenditureState["confidence"],
      algorithmVersion: expenditure.data.algorithm_version as EnergyExpenditureState["algorithmVersion"],
      calculatedAt: String(expenditure.data.calculated_at),
    } : null,
    safety,
  }
}

function mapRankedRecommendation(row: Record<string, unknown>): RankedRecommendation {
  const mapped: RankedRecommendation = {
    id: String(row.id),
    triggerEvent: row.source_event === "meal" || row.source_event === "weight" || row.source_event === "workout" || row.source_event === "check_in" || row.source_event === "health_sync" || row.source_event === "supplement" ? row.source_event : "bootstrap",
    category: row.category as RankedRecommendation["category"],
    titleKey: String(row.title_key),
    summaryKey: String(row.summary_key),
    evidence: Array.isArray(row.evidence) ? row.evidence as RecommendationEvidence[] : [],
    missingSignals: arrayOfStrings(row.missing_signals) as RankedRecommendation["missingSignals"],
    confidence: unitInterval(row.confidence),
    relevance: unitInterval(row.relevance),
    urgency: unitInterval(row.urgency),
    actionability: unitInterval(row.actionability),
    safety: Boolean(row.safety),
    priorityScore: Number(row.priority_score || 0),
    rank: Number(row.rank || 1),
    state: "active",
    primaryAction: recordValue(row.primary_action) as unknown as RankedRecommendation["primaryAction"],
    secondaryAction: row.secondary_action ? recordValue(row.secondary_action) as unknown as RankedRecommendation["secondaryAction"] : undefined,
    generatedAt: String(row.generated_at),
    expiresAt: String(row.expires_at),
    ruleVersion: String(row.rule_version),
    modelVersion: row.model_version ? String(row.model_version) : undefined,
  }
  return { ...normalizeRecommendationCandidate(mapped), priorityScore: mapped.priorityScore, rank: mapped.rank }
}

function buildCoachProductTruthVersion(dateKey: string, recommendationVersion: string | null, recovery: Record<string, unknown> | null, training: ServerCoachContext["training"], healthSignals: HealthSignalState[], remaining: ServerCoachContext["remaining"], safety: RecoverySafetyAssessment, planAdjustmentPrepared: boolean) {
  const readiness = [recovery?.readiness ?? "missing", recovery?.readiness_low ?? "missing", recovery?.readiness_high ?? "missing", recovery?.confidence_level ?? "low"].join(":")
  const signals = healthSignals.map((signal) => `${signal.key}:${signal.status}:${signal.updatedAt ?? "none"}`).join("|")
  const nutrition = `${Math.round(remaining.calories)}:${Math.round(remaining.protein)}`
  const safetyState = `${safety.disposition}:${safety.reasons.slice().sort().join(",")}`
  return [`v8`, dateKey, recommendationVersion ?? "none", readiness, training.status, nutrition, safetyState, planAdjustmentPrepared ? "adjustment" : "no-adjustment", signals].join(":")
}

function timestampMatchesDay(value: unknown, dayKey: string, timeZone: string) {
  try { return dayKeyAt(String(value), timeZone) === dayKey } catch { return false }
}

function nullableNumber(value: unknown) {
  const number = Number(value)
  return value === null || value === undefined || !Number.isFinite(number) ? null : number
}

function arrayOfStrings(value: unknown) {
  return Array.isArray(value) ? value.map(String) : []
}

function isRecoveryMissingSignal(value: string): value is RecoveryStateV2["missingSignals"][number] {
  return ["sleep", "hrv", "restingHeartRate", "energy", "stress", "soreness"].includes(value)
}

function unitInterval(value: unknown) {
  const number = Number(value)
  return Number.isFinite(number) ? Math.min(1, Math.max(0, number)) : 0
}

function recoveryFreshness(value: unknown): RecoveryStateV2["freshness"] {
  return value === "current" || value === "aging" || value === "stale" ? value : "missing"
}

function recordValue(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {}
}

export function normalizeMealType(value: unknown, timeZone = "UTC"): MealType {
  return value === "Frühstück" || value === "Mittagessen" || value === "Abendessen" || value === "Snacks" ? value : defaultMealType(timeZone)
}

function defaultMealType(timeZone: string): MealType {
  const hour = hourAt(new Date(), timeZone)
  if (hour < 11) return "Frühstück"
  if (hour < 16) return "Mittagessen"
  if (hour < 21) return "Abendessen"
  return "Snacks"
}
