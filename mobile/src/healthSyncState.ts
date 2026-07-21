import {
  buildHealthDashboardSnapshot,
  buildHealthSignalStates,
  buildProductTruth,
  createDayContext,
  runtimeTimeZone,
  type DailyDecisionV2,
  type RecoveryStateV2,
} from "@kryvio/core"
import type { MobileData } from "./api"
import type { NativeHealthSummary, NativeHealthSyncResult, NativeWeightEntry } from "./health"

export function applyNativeHealthSync(current: MobileData, result: NativeHealthSyncResult): MobileData | null {
  if (!result.refresh) return null
  const recovery = recoveryFromSync(result.refresh.recovery)
  const decision = decisionFromSync(result.refresh.decision)
  if (!recovery || !decision) return null

  const generatedAt = result.refresh.generatedAt
  const healthHistory = mergeHealthRows(current.healthHistory, result.submittedSummaries ?? [])
  const weightHistory = mergeWeightRows(current.weightHistory, result.submittedWeights ?? [])
  const health = buildHealthDashboardSnapshot(healthHistory, new Date(generatedAt))
  const device = result.device ? {
    ...(current.device ?? {}),
    provider: result.device.provider,
    platform: result.device.platform,
    status: "connected",
    permission_status: result.device.permissionStatus,
    measurement_methods: result.device.measurementMethods,
    last_sync_at: generatedAt,
    updated_at: generatedAt,
  } : current.device
  const completedWorkouts = current.workouts.filter((workout) => workout.status === "completed").length
  const healthSignals = buildHealthSignalStates(health, device, weightHistory[0] ? weightToRow(weightHistory[0]) : null, completedWorkouts)
  const recommendations = result.refresh.intelligence.recommendations
  if (!recommendations.length) return null
  const dashboard = { ...current.dashboard, recovery, decision, healthSignals }
  const truth = buildProductTruth({
    dayContext: createDayContext({ now: generatedAt, timeZone: runtimeTimeZone() }),
    currentUser: current.truth.currentUser,
    profile: current.profile,
    locale: current.truth.locale,
    capabilities: current.capabilities,
    entitlement: current.entitlement,
    nutritionToday: current.nutritionToday,
    currentCheckin: current.checkIn,
    currentWorkout: current.activeSession,
    readiness: recovery,
    recommendations,
    planAdjustments: current.truth.planAdjustments,
    healthSignals,
    syncDiagnostics: current.syncDiagnostics,
    notificationState: current.truth.notificationState,
    lastUpdatedAt: generatedAt,
  })

  return {
    ...current,
    health: health.has_data ? health : null,
    healthHistory,
    weightHistory,
    recovery: result.refresh.recovery,
    recoveryHistory: mergeByDay(current.recoveryHistory, result.refresh.recovery),
    decision: result.refresh.decision,
    decisions: mergeByDay(current.decisions, result.refresh.decision),
    device,
    devices: device ? [device, ...current.devices.filter((item) => item.provider !== device.provider)] : current.devices,
    energyExpenditure: result.refresh.energyExpenditure ?? current.energyExpenditure,
    activeEnergyFuel: {
      currentKcal: Math.min(600, Math.max(0, Number(health.active_energy_kcal ?? 0))),
      capKcal: 600,
      source: health.active_energy_kcal ? "health" : "none",
    },
    dashboard,
    healthSignals,
    recommendations,
    intelligenceActivity: result.refresh.intelligence.activity,
    weeklyIntelligence: result.refresh.intelligence.weeklyReview,
    truth,
  }
}

function recoveryFromSync(row: Record<string, unknown>): RecoveryStateV2 | null {
  if (typeof row.dateKey !== "string") return null
  const confidenceLevel = confidence(row.confidenceLevel)
  const freshness = row.freshness === "current" || row.freshness === "aging" || row.freshness === "stale" ? row.freshness : "missing"
  const band = row.band === "ready" || row.band === "balanced" ? row.band : "recovery"
  return {
    dateKey: row.dateKey,
    readiness: nullableNumber(row.readiness),
    readinessRange: scoreRange(row.readinessRange),
    forecastRange: scoreRange(row.forecastRange),
    confidence: finiteNumber(row.confidence),
    confidenceLevel,
    inputCoverage: finiteNumber(row.inputCoverage),
    freshness,
    insufficientData: Boolean(row.insufficientData),
    band,
    baselineDays: finiteNumber(row.baselineDays),
    dataAgeHours: nullableNumber(row.dataAgeHours),
    reasons: stringArray(row.reasons),
    missingSignals: stringArray(row.missingSignals).filter(isRecoverySignal),
    signalScores: numberRecord(row.signalScores),
  }
}

function decisionFromSync(row: Record<string, unknown>): DailyDecisionV2 | null {
  if (typeof row.id !== "string" || typeof row.dateKey !== "string") return null
  const action = row.action === "nutrition" || row.action === "training" ? row.action : "recovery"
  return {
    id: row.id,
    dateKey: row.dateKey,
    action,
    primaryAction: typeof row.actionLabelKey === "string" ? row.actionLabelKey : action,
    route: typeof row.route === "string" ? row.route : "/recovery",
    reasons: stringArray(row.reasons),
    alternatives: stringArray(row.alternatives),
    confidence: finiteNumber(row.confidence),
    confidenceLevel: confidence(row.confidenceLevel),
    createdAt: typeof row.generatedAt === "string" ? row.generatedAt : new Date().toISOString(),
  }
}

function mergeHealthRows(current: Array<Record<string, unknown>>, incoming: NativeHealthSummary[]) {
  const incomingRows = incoming.map(nativeSummaryToRow)
  const keys = new Set(incomingRows.map(healthKey))
  return [...incomingRows, ...current.filter((row) => !keys.has(healthKey(row)))].sort((left, right) => rowTime(right) - rowTime(left))
}

function mergeWeightRows(current: MobileData["weightHistory"], incoming: NativeWeightEntry[]) {
  const keys = new Set(incoming.map((row) => row.sourceRecordId))
  const incomingRows = incoming.map(({ dateKey, measuredAt, weightKg, source, sourceRecordId }) => ({ dateKey, measuredAt, weightKg, source, sourceRecordId }))
  return [...incomingRows, ...current.filter((row) => !keys.has(String(row.sourceRecordId ?? "")))].sort((left, right) => Date.parse(right.measuredAt) - Date.parse(left.measuredAt))
}

function mergeByDay(current: Array<Record<string, unknown>>, incoming: Record<string, unknown>) {
  const dayKey = String(incoming.dateKey ?? incoming.date_key ?? "")
  return [incoming, ...current.filter((row) => String(row.dateKey ?? row.date_key ?? "") !== dayKey)]
}

function nativeSummaryToRow(row: NativeHealthSummary): Record<string, unknown> {
  return {
    date_key: row.dateKey,
    source: row.source,
    source_record_id: row.sourceRecordId,
    timezone: row.timezone,
    steps: row.steps,
    active_energy_kcal: row.activeEnergyKcal,
    sleep_minutes: row.sleepMinutes,
    deep_sleep_minutes: row.deepSleepMinutes,
    rem_sleep_minutes: row.remSleepMinutes,
    hrv_ms: row.hrvMs,
    hrv_method: row.hrvMethod,
    resting_heart_rate: row.restingHeartRate,
    workout_load: row.workoutLoad,
    coverage: row.coverage,
    source_updated_at: row.sourceUpdatedAt,
  }
}

function weightToRow(row: MobileData["weightHistory"][number]): Record<string, unknown> {
  return {
    dateKey: row.dateKey,
    measuredAt: row.measuredAt,
    weightKg: row.weightKg,
    source: row.source,
  }
}

function healthKey(row: Record<string, unknown>) {
  return [row.dateKey ?? row.date_key, row.source, row.hrvMethod ?? row.hrv_method].map((value) => String(value ?? "")).join(":")
}

function rowTime(row: Record<string, unknown>) {
  const value = row.sourceUpdatedAt ?? row.source_updated_at ?? row.dateKey ?? row.date_key
  const parsed = Date.parse(String(value ?? ""))
  return Number.isFinite(parsed) ? parsed : 0
}

function scoreRange(value: unknown) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null
  const row = value as Record<string, unknown>
  const low = nullableNumber(row.low)
  const high = nullableNumber(row.high)
  return low === null || high === null ? null : { low, high }
}

function confidence(value: unknown): RecoveryStateV2["confidenceLevel"] {
  return value === "high" || value === "medium" ? value : "low"
}

function nullableNumber(value: unknown) {
  const parsed = Number(value)
  return value === null || value === undefined || !Number.isFinite(parsed) ? null : parsed
}

function finiteNumber(value: unknown) {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : 0
}

function stringArray(value: unknown) {
  return Array.isArray(value) ? value.map(String) : []
}

function numberRecord(value: unknown) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {}
  return Object.fromEntries(Object.entries(value).flatMap(([key, item]) => Number.isFinite(Number(item)) ? [[key, Number(item)]] : []))
}

function isRecoverySignal(value: string): value is RecoveryStateV2["missingSignals"][number] {
  return ["sleep", "hrv", "restingHeartRate", "energy", "stress", "soreness"].includes(value)
}
