import "server-only"

import type { AuthenticatedRequest } from "@/lib/serverAuth"
import { buildDailyDecisionFromInput, type DailyDecisionTrigger } from "@/lib/dailyDecision"
import { buildRecoveryState } from "@/lib/recovery"
import type { DailyCheckIn, DailyDecision, HealthDailySummary, RecoveryState, UserProfile } from "@/lib/types"
import { getSupabaseAdmin } from "@/lib/supabaseAdmin"
import { addDaysToDayKey, assessRecoverySafety, dayBoundsUtc } from "@kryvio/core"
import { safetyInputFromRow } from "@/lib/recoverySafety"

export type DailyLoopResult = { recovery: RecoveryState; decision: DailyDecision }

export async function recalculateDailyLoop(context: AuthenticatedRequest, dateKey: string, sourceEvent: DailyDecisionTrigger): Promise<DailyLoopResult> {
  const historyDateKey = addDaysToDayKey(dateKey, -30)
  const historyStart = dayBoundsUtc(historyDateKey, context.timeZone).start.toISOString()
  const dayBounds = dayBoundsUtc(dateKey, context.timeZone)
  const dayStart = dayBounds.start.toISOString()
  const dayEnd = dayBounds.end.toISOString()

  const [profileResult, historyResult, checkInsResult, mealsResult, workoutsResult, templatesResult, existingDecisionResult] = await Promise.all([
    context.supabase.from("profiles").select("sleep_goal_hours,calories_target,protein_target,preferred_split").eq("id", context.user.id).maybeSingle(),
    context.supabase.from("health_daily_summaries").select("*").eq("user_id", context.user.id).gte("date_key", historyDateKey).order("date_key", { ascending: false }),
    context.supabase.from("daily_checkins").select("*").eq("user_id", context.user.id).gte("date_key", historyDateKey).order("date_key", { ascending: false }),
    context.supabase.from("meals").select("calories,protein").eq("user_id", context.user.id).gte("created_at", dayStart).lt("created_at", dayEnd),
    context.supabase.from("workouts").select("name,status,created_at").eq("user_id", context.user.id).gte("created_at", historyStart).order("created_at", { ascending: false }).limit(100),
    context.supabase.from("workout_templates").select("name,favorite,updated_at").eq("user_id", context.user.id).order("favorite", { ascending: false }).order("updated_at", { ascending: false }).limit(10),
    context.supabase.from("daily_decisions").select("id").eq("user_id", context.user.id).eq("date_key", dateKey).maybeSingle(),
  ])
  const results = [profileResult, historyResult, checkInsResult, mealsResult, workoutsResult, templatesResult, existingDecisionResult]
  if (results.some((result) => result.error)) throw new Error("daily_loop_inputs_failed")

  const checkIns = (checkInsResult.data ?? []).map(checkInRowToDomain)
  const recovery = buildRecoveryState(
    { sleepGoalHours: Number(profileResult.data?.sleep_goal_hours ?? 8) } as UserProfile,
    (historyResult.data ?? []).map(healthRowToDomain),
    checkIns,
    dateKey,
  )
  const meals = mealsResult.data ?? []
  const caloriesConsumed = meals.reduce((sum, row) => sum + Number(row.calories ?? 0), 0)
  const proteinConsumed = meals.reduce((sum, row) => sum + Number(row.protein ?? 0), 0)
  const activeWorkout = (workoutsResult.data ?? []).find((row) => row.status === "active" || row.status === "paused")
  const recommendedTemplate = templatesResult.data?.[0]
  const decision = buildDailyDecisionFromInput({
    id: existingDecisionResult.data?.id ? String(existingDecisionResult.data.id) : `decision-${context.user.id}-${dateKey}`,
    dateKey,
    recovery,
    checkIn: checkIns.find((item) => item.dateKey === dateKey) ?? null,
    caloriesConsumed,
    proteinConsumed,
    caloriesTarget: Number(profileResult.data?.calories_target ?? 0),
    proteinTarget: Number(profileResult.data?.protein_target ?? 0),
    workoutName: String(activeWorkout?.name ?? recommendedTemplate?.name ?? profileResult.data?.preferred_split ?? "Full Body"),
    sourceEvent,
  })

  const writer = getSupabaseAdmin()
  if (!writer) throw new Error("daily_loop_writer_unavailable")
  const [recoveryWrite, decisionWrite] = await Promise.all([
    writer.from("recovery_daily_states").upsert(recoveryToRow(context.user.id, recovery), { onConflict: "user_id,date_key" }),
    writer.from("daily_decisions").upsert(decisionToRow(context.user.id, decision), { onConflict: "user_id,date_key" }),
  ])
  if (recoveryWrite.error) throw new Error("recovery_state_failed")
  if (decisionWrite.error) throw new Error("daily_decision_failed")
  return { recovery, decision }
}

export async function recalculateRecoveryState(context: AuthenticatedRequest, dateKey: string): Promise<RecoveryState> {
  return (await recalculateDailyLoop(context, dateKey, "manual_recalculate")).recovery
}

function recoveryToRow(userId: string, recovery: RecoveryState) {
  return {
    user_id: userId,
    date_key: recovery.dateKey,
    readiness: recovery.readiness,
    readiness_low: recovery.readinessRange?.low ?? null,
    readiness_high: recovery.readinessRange?.high ?? null,
    confidence: recovery.confidence,
    confidence_level: recovery.confidenceLevel,
    band: recovery.band,
    carryover: recovery.carryover,
    tomorrow_forecast: recovery.tomorrowForecast,
    forecast_low: recovery.forecastRange?.low ?? null,
    forecast_high: recovery.forecastRange?.high ?? null,
    input_coverage: recovery.inputCoverage,
    freshness: recovery.freshness,
    insufficient_data: recovery.insufficientData,
    personalized: recovery.personalized,
    baseline_days: recovery.baselineDays,
    data_age_hours: recovery.dataAgeHours,
    reasons: recovery.reasons,
    missing_signals: recovery.missingSignals,
    signal_scores: recovery.signalScores,
    adaptive_energy_plan: {},
    algorithm_version: recovery.algorithmVersion,
    computed_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  }
}

function decisionToRow(userId: string, decision: DailyDecision) {
  return {
    id: decision.id,
    user_id: userId,
    date_key: decision.dateKey,
    action: decision.action,
    action_label_key: decision.actionLabelKey,
    route: decision.route,
    reasons: decision.reasons,
    alternatives: decision.alternatives,
    readiness: decision.readiness,
    food_gap: decision.foodGap,
    workout_suggestion: decision.workoutSuggestion,
    confidence: decision.confidence,
    confidence_level: decision.confidenceLevel,
    source_event: decision.sourceEvent,
    generated_at: decision.generatedAt,
  }
}

function healthRowToDomain(row: Record<string, unknown>): HealthDailySummary {
  return {
    id: String(row.id), dateKey: String(row.date_key), source: row.source as HealthDailySummary["source"], timezone: String(row.timezone || "UTC"),
    steps: Number(row.steps || 0), activeEnergyKcal: Number(row.active_energy_kcal || 0), sleepMinutes: Number(row.sleep_minutes || 0),
    deepSleepMinutes: Number(row.deep_sleep_minutes || 0), remSleepMinutes: Number(row.rem_sleep_minutes || 0),
    hrvMs: row.hrv_ms === null ? null : Number(row.hrv_ms), hrvMethod: (row.hrv_method || "unknown") as HealthDailySummary["hrvMethod"],
    restingHeartRate: row.resting_heart_rate === null ? null : Number(row.resting_heart_rate), workoutLoad: Number(row.workout_load || 0),
    coverage: Number(row.coverage || 0), sourceUpdatedAt: String(row.source_updated_at), createdAt: String(row.created_at),
  }
}

function checkInRowToDomain(row: Record<string, unknown>): DailyCheckIn {
  const eveningOutcome = row.evening_outcome === "followed" || row.evening_outcome === "adjusted" || row.evening_outcome === "missed" ? row.evening_outcome : undefined
  const safetyInput = safetyInputFromRow(row)
  return {
    id: String(row.id), dateKey: String(row.date_key), sleepHours: Number(row.sleep_hours || 0), energy: Number(row.energy || 0),
    sleepQuality: row.sleep_quality == null ? undefined : Number(row.sleep_quality), sleepRegularity: row.sleep_regularity == null ? undefined : Number(row.sleep_regularity),
    stress: Number(row.stress || 0), soreness: Number(row.soreness || 0), bodyConcerns: safetyInput.bodyConcerns, urgentSignals: safetyInput.urgentSignals,
    safetyAssessment: assessRecoverySafety(safetyInput), notes: String(row.notes || ""), source: "manual", createdAt: String(row.created_at),
    eveningOutcome, eveningRecordedAt: row.evening_recorded_at ? String(row.evening_recorded_at) : undefined,
  }
}
