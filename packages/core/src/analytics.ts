import type {
  AnalyticsPayload,
  AnalyticsRange,
  HealthSignalState,
  TrendMetric,
  TrendPoint,
  TrendSeries,
} from "./contracts"
import type { HealthDashboardSnapshot, HealthSignalKey } from "./health"
import { addDaysToDayKey, dayKeyAt, normalizeTimeZone } from "./day-key"

type Row = Record<string, unknown>

export const dailyLoopEventValues = [
  "daily_active",
  "daily_decision_opened",
  "daily_decision_started",
  "daily_decision_completed",
  "beta_review_viewed",
  "beta_review_submitted",
  "morning_briefing_viewed",
  "morning_briefing_skipped",
  "morning_briefing_completed",
  "today_primary_action_opened",
  "recommendation_explanation_opened",
  "recovery_opened",
  "recovery_driver_opened",
  "signal_repair_opened",
  "plan_updated_notice_viewed",
  "prepared_by_kryvio_opened",
] as const

export type DailyLoopEvent = typeof dailyLoopEventValues[number]

export interface BuildAnalyticsInput {
  range: AnalyticsRange
  now?: Date
  timeZone?: string
  weights?: Row[]
  expenditure?: Row[]
  health?: Row[]
  recovery?: Row[]
  workouts?: Row[]
}

const RANGE_DAYS: Record<AnalyticsRange, number> = { "7d": 7, "30d": 30, "90d": 90 }

const SERIES_META: Record<TrendMetric, TrendSeries["unit"]> = {
  weight: "kg",
  expenditure: "kcal",
  sleep: "min",
  hrv: "ms",
  restingHeartRate: "bpm",
  readiness: "score",
  trainingLoad: "load",
}

export function buildAnalyticsPayload(input: BuildAnalyticsInput): AnalyticsPayload {
  const now = input.now ?? new Date()
  const timeZone = normalizeTimeZone(input.timeZone)
  const dates = dateKeys(input.range, now, timeZone)
  const dateFromRow = (row: Row) => rowDate(row, timeZone)
  const series: AnalyticsPayload["series"] = {
    weight: seriesFromRows("weight", dates, input.weights ?? [], dateFromRow, (row) => finite(row.weight_kg ?? row.weightKg)),
    expenditure: seriesFromRows("expenditure", dates, input.expenditure ?? [], dateFromRow, (row) => finite(row.estimated_tdee ?? row.estimatedTdee)),
    sleep: seriesFromRows("sleep", dates, input.health ?? [], dateFromRow, (row) => positive(row.sleep_minutes ?? row.sleepMinutes)),
    hrv: seriesFromRows("hrv", dates, input.health ?? [], dateFromRow, (row) => positive(row.hrv_ms ?? row.hrvMs)),
    restingHeartRate: seriesFromRows("restingHeartRate", dates, input.health ?? [], dateFromRow, (row) => positive(row.resting_heart_rate ?? row.restingHeartRate)),
    readiness: seriesFromRows("readiness", dates, input.recovery ?? [], dateFromRow, recoveryScore),
    trainingLoad: trainingLoadSeries(dates, input.workouts ?? [], timeZone),
  }
  return { range: input.range, generatedAt: now.toISOString(), series }
}

export function buildHealthSignalStates(snapshot: HealthDashboardSnapshot, device?: Row | null, weight?: Row | null, workoutCount = 0): HealthSignalState[] {
  const source = snapshot.source
  const signal = (key: HealthSignalKey, value: number | null, unit: HealthSignalState["unit"]): HealthSignalState => {
    const freshness = snapshot.signal_freshness[key]
    const permission = permissionForSignal(device, key)
    const permissionRequired = permission === "denied" || permission === "not_requested"
    const status: HealthSignalState["status"] = value !== null
      ? freshness.stale ? "stale" : "current"
      : permissionRequired ? "permission_required" : "missing"
    return {
      key,
      status,
      value,
      unit,
      source: freshness.source ?? source,
      updatedAt: freshness.updatedAt,
      ageHours: freshness.ageHours,
      repairAction: status === "permission_required"
        ? device ? "grant_permission" : "connect_health"
        : status === "missing" || status === "stale" ? "sync_now" : null,
    }
  }

  const weightValue = positive(weight?.weight_kg ?? weight?.weightKg)
  const weightUpdatedAt = stringOrNull(weight?.measured_at ?? weight?.measuredAt)
  const weightAge = ageHours(weightUpdatedAt)
  return [
    signal("sleep", snapshot.sleep_minutes, "min"),
    signal("hrv", snapshot.hrv_ms, "ms"),
    signal("restingHeartRate", snapshot.resting_heart_rate, "bpm"),
    signal("steps", snapshot.steps, "steps"),
    signal("activeEnergy", snapshot.active_energy_kcal, "kcal"),
    {
      key: "weight",
      status: weightValue === null ? "missing" : weightAge !== null && weightAge > 168 ? "stale" : "current",
      value: weightValue,
      unit: "kg",
      source: stringOrNull(weight?.source),
      updatedAt: weightUpdatedAt,
      ageHours: weightAge,
      repairAction: weightValue === null ? "add_weight" : weightAge !== null && weightAge > 168 ? "add_weight" : null,
    },
    {
      key: "workouts",
      status: workoutCount > 0 ? "current" : "missing",
      value: workoutCount || null,
      unit: "sessions",
      source: workoutCount > 0 ? "kryvio" : null,
      updatedAt: null,
      ageHours: null,
      repairAction: null,
    },
  ]
}

function permissionForSignal(device: Row | null | undefined, key: HealthSignalKey) {
  const raw = device?.permission_status ?? device?.permission
  if (typeof raw === "string") return normalizePermission(raw)
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return "not_requested"
  const permissions = raw as Record<string, unknown>
  const aliases: Record<HealthSignalKey, string[]> = {
    sleep: ["sleep"],
    hrv: ["heartRateVariability", "hrv"],
    restingHeartRate: ["restingHeartRate", "heartRate"],
    steps: ["steps"],
    activeEnergy: ["calories", "activeEnergy", "activeEnergyBurned", "totalCalories"],
  }
  const value = aliases[key].map((alias) => permissions[alias]).find((item) => item !== undefined)
  return normalizePermission(value)
}

function normalizePermission(value: unknown): "granted" | "denied" | "not_requested" | "unknown" {
  if (value === "granted" || value === "denied" || value === "not_requested") return value
  return value === undefined || value === null || value === "" ? "not_requested" : "unknown"
}

export function sessionTrainingLoad(row: Row): { value: number | null; complete: boolean } {
  const metrics = objectValue(row.metrics)
  const durationMinutes = positive(row.elapsed_seconds) !== null
    ? positive(row.elapsed_seconds)! / 60
    : positive(row.duration_min ?? row.durationMinutes)
  const explicitRpe = finite(metrics.sessionRpe ?? metrics.session_rpe ?? metrics.rpe ?? row.rpe)
  const setRpes = collectSetRpes(row.exercises)
  const rpe = explicitRpe !== null && explicitRpe > 0 && explicitRpe <= 10
    ? explicitRpe
    : setRpes.length ? mean(setRpes) : null
  if (durationMinutes === null || rpe === null) return { value: null, complete: false }
  return { value: round(durationMinutes * rpe, 1), complete: true }
}

function trainingLoadSeries(dates: string[], rows: Row[], timeZone: string) {
  const byDate = new Map<string, { value: number; complete: boolean }>()
  for (const row of rows) {
    if (String(row.status ?? "") !== "completed" && row.completed !== true) continue
    const date = rowDate(row, timeZone)
    if (!date || !dates.includes(date)) continue
    const load = sessionTrainingLoad(row)
    const current = byDate.get(date) ?? { value: 0, complete: true }
    byDate.set(date, { value: current.value + (load.value ?? 0), complete: current.complete && load.complete })
  }
  const points = dates.map((dateKey) => {
    const day = byDate.get(dateKey)
    return { dateKey, value: day?.complete ? round(day.value, 1) : null, complete: Boolean(day?.complete) }
  })
  return finalizeSeries("trainingLoad", points)
}

function seriesFromRows(metric: TrendMetric, dates: string[], rows: Row[], date: (row: Row) => string | null, value: (row: Row) => number | null) {
  const byDate = new Map<string, number[]>()
  for (const row of rows) {
    const dateKey = date(row)
    const numeric = value(row)
    if (!dateKey || !dates.includes(dateKey) || numeric === null) continue
    const values = byDate.get(dateKey) ?? []
    values.push(numeric)
    byDate.set(dateKey, values)
  }
  const points = dates.map((dateKey) => {
    const values = byDate.get(dateKey)
    return { dateKey, value: values?.length ? round(mean(values), 2) : null, complete: Boolean(values?.length) }
  })
  return finalizeSeries(metric, points)
}

function finalizeSeries(metric: TrendMetric, points: TrendPoint[]): TrendSeries {
  const available = points.filter((point) => point.value !== null)
  const current = available.at(-1)?.value ?? null
  const previous = available.length > 1 ? available.at(-2)?.value ?? null : null
  const coverage = round(available.length / Math.max(1, points.length), 3)
  return {
    metric,
    unit: SERIES_META[metric],
    points,
    current,
    previous,
    delta: current !== null && previous !== null ? round(current - previous, 2) : null,
    coverage,
    status: available.length === 0 ? "empty" : coverage >= 0.7 ? "ready" : "partial",
  }
}

function recoveryScore(row: Row) {
  const direct = finite(row.readiness)
  if (direct !== null && direct > 0) return direct
  return null
}

function collectSetRpes(exercises: unknown) {
  if (!Array.isArray(exercises)) return []
  return exercises.flatMap((exercise) => {
    const row = objectValue(exercise)
    const sets = Array.isArray(row.sets) ? row.sets : []
    return sets.map((set) => finite(objectValue(set).rpe)).filter((value): value is number => value !== null && value > 0 && value <= 10)
  })
}

function dateKeys(range: AnalyticsRange, now: Date, timeZone: string) {
  const days = RANGE_DAYS[range]
  const current = dayKeyAt(now, timeZone)
  return Array.from({ length: days }, (_, index) => addDaysToDayKey(current, -(days - 1 - index)))
}

function rowDate(row: Row, timeZone: string) {
  const direct = String(row.date_key ?? row.dateKey ?? "").slice(0, 10)
  if (/^\d{4}-\d{2}-\d{2}$/.test(direct)) return direct
  const timestamp = Date.parse(String(row.ended_at ?? row.endedAt ?? row.created_at ?? row.createdAt ?? row.measured_at ?? row.measuredAt ?? ""))
  return Number.isFinite(timestamp) ? dayKeyAt(timestamp, timeZone) : null
}

function objectValue(value: unknown): Row { return value && typeof value === "object" && !Array.isArray(value) ? value as Row : {} }
function finite(value: unknown) { const number = Number(value); return Number.isFinite(number) ? number : null }
function positive(value: unknown) { const number = finite(value); return number !== null && number > 0 ? number : null }
function mean(values: number[]) { return values.reduce((sum, value) => sum + value, 0) / Math.max(1, values.length) }
function round(value: number, digits: number) { const factor = 10 ** digits; return Math.round(value * factor) / factor }
function stringOrNull(value: unknown) { const result = String(value ?? "").trim(); return result || null }
function ageHours(value: string | null) { if (!value) return null; const parsed = Date.parse(value); return Number.isFinite(parsed) ? Math.max(0, round((Date.now() - parsed) / 3_600_000, 1)) : null }
