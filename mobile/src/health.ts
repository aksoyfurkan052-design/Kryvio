import { Capacitor } from "@capacitor/core"
import { Health, type AuthorizationStatus, type HealthDataType, type HealthSample, type Workout } from "@capgo/capacitor-health"
import { dayKeyAt, runtimeTimeZone, type EnergyExpenditureState, type HealthSignalState, type IntelligenceRefreshResult, type StoragePort } from "@kryvio/core"
import { createAccountStorageScope } from "./accountScope"
import { HealthRetryStore } from "./healthRetryStore"

export const healthReadScopes: HealthDataType[] = ["sleep", "steps", "calories", "heartRate", "heartRateVariability", "restingHeartRate", "workouts", "distance", "totalCalories", "weight"]

export type NativeHealthSignal = "sleep" | "steps" | "calories" | "heartRate" | "heartRateVariability" | "restingHeartRate" | "workouts"
export type NativeHealthSignalStatus = "loaded" | "empty" | "denied" | "timeout" | "error"

export type NativeHealthSignalDiagnostic = {
  signal: NativeHealthSignal
  status: NativeHealthSignalStatus
  recordCount: number
  latestAt: string | null
  errorCode?: "permission_denied" | "health_timeout" | "provider_unavailable" | "read_failed"
}

export type NativeHealthSnapshot = {
  rangeStart: string
  rangeEnd: string
  hasData: boolean
  steps: number | null
  activeEnergyKcal: number | null
  averageHeartRate: number | null
  restingHeartRate: number | null
  sleepMinutes: number | null
  hrvMs: number | null
  workoutCount: number | null
  diagnostics: Record<NativeHealthSignal, NativeHealthSignalDiagnostic>
}

export type NativeHealthReadPhase = "idle" | "checking" | "requesting" | "reading" | "syncing" | "current" | "empty" | "denied" | "unavailable" | "error"

export type NativeHealthReadState = {
  phase: NativeHealthReadPhase
  snapshot: NativeHealthSnapshot | null
  errorCode?: string
  updatedAt?: string
}

export type NativeHealthSummary = {
  dateKey: string
  source: "healthkit" | "health_connect"
  sourceRecordId: string
  timezone: string
  steps: number
  activeEnergyKcal: number
  sleepMinutes: number
  deepSleepMinutes: number
  remSleepMinutes: number
  hrvMs: number | null
  hrvMethod: "sdnn" | "rmssd"
  restingHeartRate: number | null
  workoutLoad: number
  coverage: number
  sourceUpdatedAt: string
}

export type NativeWeightEntry = {
  dateKey: string
  measuredAt: string
  weightKg: number
  source: "healthkit" | "health_connect"
  sourceRecordId: string
  timezone: string
  measurementMethod: "scale"
}

export type NativeHealthSyncRefresh = {
  generatedAt: string
  recovery: Record<string, unknown>
  decision: Record<string, unknown>
  intelligence: IntelligenceRefreshResult
  energyExpenditure: EnergyExpenditureState | null
}

export type NativeHealthSyncResult = {
  synced: number
  weightSynced: number
  queued: number
  error?: string
  refresh?: NativeHealthSyncRefresh
  submittedSummaries?: NativeHealthSummary[]
  submittedWeights?: NativeWeightEntry[]
  device?: ReturnType<typeof devicePayload>
}

export type NativePermissionState = "unavailable" | "not_requested" | "partial" | "granted" | "denied"

export type CurrentHealthMetrics = {
  sleepMinutes: number | null
  hrvMs: number | null
  restingHeartRate: number | null
  steps: number | null
  activeEnergyKcal: number | null
  averageHeartRate: number | null
}

export async function healthAvailability() {
  return Health.isAvailable()
}

export async function requestHealthAccess() {
  return Health.requestAuthorization({ read: healthReadScopes, write: [] })
}

export async function checkHealthAccess() {
  return Health.checkAuthorization({ read: healthReadScopes, write: [] })
}

export async function buildNativeSummaries(status: AuthorizationStatus): Promise<NativeHealthSummary[]> {
  return (await buildNativeHealthData(status)).summaries
}

export async function readNativeHealthSnapshot(status: AuthorizationStatus, now = new Date()): Promise<NativeHealthSnapshot> {
  const rangeEnd = now.toISOString()
  const rangeStart = new Date(now.getTime() - 24 * 60 * 60 * 1000).toISOString()
  const allowed = new Set(status.readAuthorized)
  const [stepsResult, caloriesResult, heartRateResult, restingResult, sleepResult, hrvResult, workoutResult] = await Promise.all([
    readHealthSignal("steps", allowed.has("steps"), () => Health.queryAggregated({ dataType: "steps", startDate: rangeStart, endDate: rangeEnd, bucket: "day", aggregation: "sum" }).then((result) => result.samples)),
    readHealthSignal("calories", allowed.has("calories"), () => Health.queryAggregated({ dataType: "calories", startDate: rangeStart, endDate: rangeEnd, bucket: "day", aggregation: "sum" }).then((result) => result.samples)),
    readHealthSignal("heartRate", allowed.has("heartRate"), () => Health.queryAggregated({ dataType: "heartRate", startDate: rangeStart, endDate: rangeEnd, bucket: "hour", aggregation: "average" }).then((result) => result.samples)),
    readHealthSignal("restingHeartRate", allowed.has("restingHeartRate"), () => Health.queryAggregated({ dataType: "restingHeartRate", startDate: rangeStart, endDate: rangeEnd, bucket: "day", aggregation: "average" }).then((result) => result.samples)),
    readHealthSignal("sleep", allowed.has("sleep"), () => Health.readSamples({ dataType: "sleep", startDate: rangeStart, endDate: rangeEnd, limit: 500, ascending: true }).then((result) => result.samples)),
    readHealthSignal("heartRateVariability", allowed.has("heartRateVariability"), () => Health.readSamples({ dataType: "heartRateVariability", startDate: rangeStart, endDate: rangeEnd, limit: 500, ascending: true }).then((result) => result.samples)),
    readHealthSignal("workouts", allowed.has("workouts"), () => readAllWorkouts(rangeStart, rangeEnd)),
  ])
  const sleepTotals = summarizeSleep(uniqueSamples(sleepResult.values as HealthSample[]))
  const hrvValues = preferredSourceValues(hrvResult.values as HealthSample[])
  const steps = stepsResult.values.length ? Math.round(sumValues(stepsResult.values)) : null
  const activeEnergyKcal = caloriesResult.values.length ? Math.round(sumValues(caloriesResult.values)) : null
  const averageHeartRate = positiveAverage(heartRateResult.values)
  const restingHeartRate = positiveAverage(restingResult.values)
  const sleepMinutes = sleepResult.values.length ? Math.round(sleepTotals.total) : null
  const hrvMs = hrvValues.length ? roundOne(average(hrvValues)) : null
  const workoutCount = workoutResult.diagnostic.status === "loaded" ? workoutResult.values.length : null
  const diagnostics = {
    steps: stepsResult.diagnostic,
    calories: caloriesResult.diagnostic,
    heartRate: heartRateResult.diagnostic,
    restingHeartRate: restingResult.diagnostic,
    sleep: sleepResult.diagnostic,
    heartRateVariability: hrvResult.diagnostic,
    workouts: workoutResult.diagnostic,
  }
  return {
    rangeStart,
    rangeEnd,
    hasData: [steps, activeEnergyKcal, averageHeartRate, restingHeartRate, sleepMinutes, hrvMs, workoutCount].some((value) => value !== null),
    steps,
    activeEnergyKcal,
    averageHeartRate,
    restingHeartRate,
    sleepMinutes,
    hrvMs,
    workoutCount,
    diagnostics,
  }
}

export async function buildNativeHealthData(status: AuthorizationStatus, currentSnapshot?: NativeHealthSnapshot): Promise<{ summaries: NativeHealthSummary[]; weights: NativeWeightEntry[]; snapshot: NativeHealthSnapshot }> {
  const now = new Date()
  const start = new Date(now)
  start.setHours(0, 0, 0, 0)
  start.setDate(start.getDate() - 27)
  const startDate = start.toISOString()
  const endDate = now.toISOString()
  const allowed = new Set(status.readAuthorized)
  const [steps, calories, restingHeartRate, sleep, hrv, workouts, weightSamples] = await Promise.all([
    allowed.has("steps") ? readOrEmpty(Health.queryAggregated({ dataType: "steps", startDate, endDate, bucket: "day", aggregation: "sum" }).then((result) => result.samples)) : [],
    allowed.has("calories") ? readOrEmpty(Health.queryAggregated({ dataType: "calories", startDate, endDate, bucket: "day", aggregation: "sum" }).then((result) => result.samples)) : [],
    allowed.has("restingHeartRate") ? readOrEmpty(Health.queryAggregated({ dataType: "restingHeartRate", startDate, endDate, bucket: "day", aggregation: "average" }).then((result) => result.samples)) : [],
    allowed.has("sleep") ? readOrEmpty(Health.readSamples({ dataType: "sleep", startDate, endDate, limit: 1500, ascending: true }).then((result) => result.samples)) : [],
    allowed.has("heartRateVariability") ? readOrEmpty(Health.readSamples({ dataType: "heartRateVariability", startDate, endDate, limit: 1500, ascending: true }).then((result) => result.samples)) : [],
    allowed.has("workouts") ? readOrEmpty(readAllWorkouts(startDate, endDate)) : [],
    allowed.has("weight") ? readOrEmpty(Health.readSamples({ dataType: "weight", startDate, endDate, limit: 500, ascending: true }).then((result) => result.samples)) : [],
  ])
  const platform = Capacitor.getPlatform()
  const source: NativeHealthSummary["source"] = platform === "ios" ? "healthkit" : "health_connect"
  const hrvMethod: NativeHealthSummary["hrvMethod"] = platform === "ios" ? "sdnn" : "rmssd"
  const timezone = runtimeTimeZone()
  const keys = Array.from({ length: 28 }, (_, index) => {
    const date = new Date(start)
    date.setDate(start.getDate() + index)
    return dayKeyAt(date, timezone)
  })
  const summaries = keys.map((dateKey) => {
    const sleepForDay = uniqueSamples(sleep.filter((sample) => dayKeyAt(sample.endDate, timezone) === dateKey))
    const hrvValues = preferredSourceValues(hrv.filter((sample) => dayKeyAt(sample.startDate, timezone) === dateKey))
    const dailyWorkouts = uniqueWorkouts(workouts.filter((workout) => dayKeyAt(workout.startDate, timezone) === dateKey))
    const sleepTotals = summarizeSleep(sleepForDay)
    const stepsValue = dailyAggregate(steps, dateKey, timezone, "sum")
    const caloriesValue = dailyAggregate(calories, dateKey, timezone, "sum")
    const restingValue = dailyAggregate(restingHeartRate, dateKey, timezone, "average")
    const workoutLoad = dailyWorkouts.reduce((sum, workout) => sum + workout.duration / 60 + Number(workout.totalEnergyBurned ?? 0) * 0.08, 0)
    const observedSignals = [stepsValue > 0, caloriesValue > 0, sleepTotals.total > 0, hrvValues.length > 0, restingValue > 0, dailyWorkouts.length > 0].filter(Boolean).length
    const sourceUpdatedAt = latestTimestamp([
      ...steps.filter((sample) => dayKeyAt(sample.startDate, timezone) === dateKey).map((sample) => sample.endDate),
      ...calories.filter((sample) => dayKeyAt(sample.startDate, timezone) === dateKey).map((sample) => sample.endDate),
      ...restingHeartRate.filter((sample) => dayKeyAt(sample.startDate, timezone) === dateKey).map((sample) => sample.endDate),
      ...sleepForDay.map((sample) => sample.endDate),
      ...hrv.filter((sample) => dayKeyAt(sample.startDate, timezone) === dateKey).map((sample) => sample.endDate),
      ...dailyWorkouts.map((workout) => workout.endDate),
    ]) || endDate
    return {
      dateKey,
      source,
      sourceRecordId: `${source}:${dateKey}`,
      timezone,
      steps: Math.round(stepsValue),
      activeEnergyKcal: Math.round(caloriesValue),
      sleepMinutes: Math.round(sleepTotals.total),
      deepSleepMinutes: Math.round(sleepTotals.deep),
      remSleepMinutes: Math.round(sleepTotals.rem),
      hrvMs: hrvValues.length ? roundOne(average(hrvValues)) : null,
      hrvMethod,
      restingHeartRate: restingValue > 0 ? roundOne(restingValue) : null,
      workoutLoad: roundOne(workoutLoad),
      coverage: roundOne(observedSignals / 6),
      sourceUpdatedAt,
    }
  }).filter((summary) => summary.steps > 0 || summary.activeEnergyKcal > 0 || summary.sleepMinutes > 0 || summary.hrvMs !== null || summary.restingHeartRate !== null || summary.workoutLoad > 0)
  const weights = uniqueSamples(weightSamples).filter((sample) => sample.value >= 30 && sample.value <= 350).map((sample) => ({
    dateKey: dayKeyAt(sample.startDate, timezone),
    measuredAt: sample.startDate,
    weightKg: roundOne(sample.value),
    source,
    sourceRecordId: sample.platformId || `${sample.sourceId || sample.sourceName || "platform"}:${sample.startDate}:${roundOne(sample.value)}`,
    timezone,
    measurementMethod: "scale" as const,
  }))
  return { summaries, weights, snapshot: currentSnapshot ?? await readNativeHealthSnapshot(status, now) }
}

export async function syncSummaries(apiUrl: string, accessToken: string, userId: string, summaries: NativeHealthSummary[], status?: AuthorizationStatus, weights: NativeWeightEntry[] = []): Promise<NativeHealthSyncResult> {
  let retryStore: HealthRetryStore<NativeHealthSummary, NativeWeightEntry>
  try {
    retryStore = await nativeHealthRetryStore(userId, apiUrl)
    await retryStore.discardLegacy()
  } catch {
    return { synced: 0, weightSynced: 0, queued: summaries.length + weights.length, error: "secure_storage_unavailable" }
  }
  let queued: NativeHealthSummary[]
  let queuedWeights: NativeWeightEntry[]
  try {
    queued = await retryStore.readHealth()
    queuedWeights = await retryStore.readWeights()
  } catch {
    return { synced: 0, weightSynced: 0, queued: summaries.length + weights.length, error: "secure_storage_unavailable" }
  }
  const merged = dedupe([...queued, ...summaries])
  const mergedWeights = dedupeWeights([...queuedWeights, ...weights])
  try {
    await retryStore.writeHealth(merged)
    await retryStore.writeWeights(mergedWeights)
  } catch {
    return { synced: 0, weightSynced: 0, queued: merged.length + mergedWeights.length, error: "secure_storage_unavailable" }
  }
  if (!merged.length && !mergedWeights.length && !status) return { synced: 0, weightSynced: 0, queued: 0 }
  try {
    const device = devicePayload(status)
    const response = await withHealthDeadline(fetch(`${apiUrl.replace(/\/$/, "")}/api/health/summaries`, {
      method: "PUT",
      headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json", "Idempotency-Key": crypto.randomUUID(), "X-Kryvio-Timezone": runtimeTimeZone() },
      body: JSON.stringify({ summaries: merged, weights: mergedWeights, device }),
    }), 12_000)
    if (!response.ok) return { synced: 0, weightSynced: 0, queued: merged.length + mergedWeights.length, error: response.status === 403 ? "upgrade_required" : response.status === 401 ? "unauthorized" : "sync_failed" }
    const payload = await response.json() as Record<string, unknown>
    await retryStore.clear()
    const refresh = syncRefreshFromPayload(payload)
    return {
      synced: Number(payload.synced ?? merged.length),
      weightSynced: Number(payload.weightSynced ?? mergedWeights.length),
      queued: 0,
      refresh,
      submittedSummaries: merged,
      submittedWeights: mergedWeights,
      device,
    }
  } catch {
    return { synced: 0, weightSynced: 0, queued: merged.length + mergedWeights.length, error: "offline" }
  }
}

function syncRefreshFromPayload(payload: Record<string, unknown>): NativeHealthSyncRefresh | undefined {
  const recovery = objectRecord(payload.recovery)
  const decision = objectRecord(payload.decision)
  const intelligence = objectRecord(payload.intelligence)
  if (!recovery || !decision || !intelligence || !Array.isArray(intelligence.recommendations) || !Array.isArray(intelligence.activity)) return undefined
  return {
    generatedAt: typeof intelligence.generatedAt === "string" ? intelligence.generatedAt : new Date().toISOString(),
    recovery,
    decision,
    intelligence: intelligence as unknown as IntelligenceRefreshResult,
    energyExpenditure: objectRecord(payload.energyExpenditure) as unknown as EnergyExpenditureState | null,
  }
}

function objectRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : null
}

export async function clearHealthRetryData(userId: string, apiUrl = __KRYVIO_API_URL__) {
  const store = await nativeHealthRetryStore(userId, apiUrl, false)
  await store.clear()
  await store.discardLegacy()
}

function summarizeSleep(samples: HealthSample[]) {
  const staged = samples.flatMap((sample) => sample.hasStageData && sample.stages ? sample.stages : [])
  if (staged.length) {
    const unique = new Map(staged.map((stage) => [`${stage.startDate}:${stage.endDate}:${stage.stage}`, stage]))
    const values = [...unique.values()]
    return {
      total: values.filter((stage) => stage.stage !== "awake" && stage.stage !== "inBed").reduce((sum, stage) => sum + stage.durationMinutes, 0),
      deep: values.filter((stage) => stage.stage === "deep").reduce((sum, stage) => sum + stage.durationMinutes, 0),
      rem: values.filter((stage) => stage.stage === "rem").reduce((sum, stage) => sum + stage.durationMinutes, 0),
    }
  }
  const unique = new Map(samples.map((sample) => [sample.platformId || `${sample.startDate}:${sample.endDate}:${sample.sleepState}`, sample]))
  const values = [...unique.values()]
  return {
    total: values.filter((sample) => sample.sleepState !== "awake" && sample.sleepState !== "inBed").reduce((sum, sample) => sum + sample.value, 0),
    deep: values.filter((sample) => sample.sleepState === "deep").reduce((sum, sample) => sum + sample.value, 0),
    rem: values.filter((sample) => sample.sleepState === "rem").reduce((sum, sample) => sum + sample.value, 0),
  }
}

async function readAllWorkouts(startDate: string, endDate: string) {
  const workouts: Workout[] = []
  let anchor: string | undefined
  do {
    const result = await Health.queryWorkouts({ startDate, endDate, limit: 200, ascending: true, anchor })
    workouts.push(...result.workouts)
    anchor = result.anchor
  } while (anchor && workouts.length < 1000)
  return workouts
}

function dailyAggregate(samples: Array<{ startDate: string; value: number; sourceId?: string; sourceName?: string }>, dateKey: string, timezone: string, mode: "sum" | "average") {
  const groups = new Map<string, number[]>()
  for (const sample of samples.filter((item) => dayKeyAt(item.startDate, timezone) === dateKey && Number.isFinite(item.value))) {
    const key = sample.sourceId || sample.sourceName || "platform"
    groups.set(key, [...(groups.get(key) || []), sample.value])
  }
  const values = [...groups.values()].map((group) => mode === "sum" ? group.reduce((sum, value) => sum + value, 0) : average(group))
  if (!values.length) return 0
  return mode === "sum" ? Math.max(...values) : average(values)
}

function dedupe(summaries: NativeHealthSummary[]) {
  const map = new Map<string, NativeHealthSummary>()
  for (const summary of summaries) map.set(`${summary.dateKey}:${summary.source}:${summary.hrvMethod}`, summary)
  return [...map.values()].sort((a, b) => a.dateKey.localeCompare(b.dateKey)).slice(-35)
}

export function healthPermissionState(status?: AuthorizationStatus | null): NativePermissionState {
  if (!status) return "not_requested"
  const granted = status.readAuthorized.length
  if (granted === healthReadScopes.length) return "granted"
  if (granted > 0) return "partial"
  return "denied"
}

export function resolveCurrentHealthMetrics(signals: HealthSignalState[] = [], snapshot: NativeHealthSnapshot | null = null): CurrentHealthMetrics {
  const currentServerValue = (key: HealthSignalState["key"]) => {
    const signal = signals.find((item) => item.key === key)
    return signal?.status === "current" ? positiveNumber(signal.value) : null
  }
  const currentLiveValue = (signal: NativeHealthSignal, value: unknown) => snapshot?.diagnostics[signal]?.status === "loaded" ? positiveNumber(value) : null
  return {
    sleepMinutes: currentServerValue("sleep") ?? currentLiveValue("sleep", snapshot?.sleepMinutes),
    hrvMs: currentServerValue("hrv") ?? currentLiveValue("heartRateVariability", snapshot?.hrvMs),
    restingHeartRate: currentServerValue("restingHeartRate") ?? currentLiveValue("restingHeartRate", snapshot?.restingHeartRate),
    steps: currentServerValue("steps") ?? currentLiveValue("steps", snapshot?.steps),
    activeEnergyKcal: currentServerValue("activeEnergy") ?? currentLiveValue("calories", snapshot?.activeEnergyKcal),
    averageHeartRate: currentLiveValue("heartRate", snapshot?.averageHeartRate),
  }
}

export function countAvailableCurrentHealthSignals(signals: HealthSignalState[] = [], snapshot: NativeHealthSnapshot | null = null) {
  const pairs: Array<[HealthSignalState["key"], NativeHealthSignal]> = [
    ["sleep", "sleep"],
    ["hrv", "heartRateVariability"],
    ["restingHeartRate", "restingHeartRate"],
    ["steps", "steps"],
    ["activeEnergy", "calories"],
    ["workouts", "workouts"],
  ]
  return pairs.filter(([key, nativeSignal]) => {
    const serverSignal = signals.find((item) => item.key === key)
    return (serverSignal?.status === "current" && positiveNumber(serverSignal.value) !== null)
      || snapshot?.diagnostics[nativeSignal]?.status === "loaded"
  }).length
}

function devicePayload(status?: AuthorizationStatus) {
  const platform = Capacitor.getPlatform() === "ios" ? "ios" as const : "android" as const
  const provider = platform === "ios" ? "healthkit" as const : "health_connect" as const
  const authorized = new Set(status?.readAuthorized || [])
  return {
    provider,
    platform,
    permissionStatus: Object.fromEntries(healthReadScopes.map((scope) => [scope, authorized.has(scope) ? "granted" : "denied"])),
    measurementMethods: { hrv: platform === "ios" ? "sdnn" : "rmssd", aggregation: "daily_preferred_source" },
  }
}

function uniqueSamples(samples: HealthSample[]) {
  const map = new Map<string, HealthSample>()
  for (const sample of samples) {
    const key = sample.platformId || `${sample.sourceId || sample.sourceName || "unknown"}:${sample.startDate}:${sample.endDate}:${sample.value}`
    if (!map.has(key)) map.set(key, sample)
  }
  return [...map.values()]
}

function preferredSourceValues(samples: HealthSample[]) {
  const groups = new Map<string, number[]>()
  for (const sample of uniqueSamples(samples)) {
    if (!validPositive(sample.value)) continue
    const source = sample.sourceId || sample.sourceName || "platform"
    groups.set(source, [...(groups.get(source) || []), sample.value])
  }
  return [...groups.values()].sort((a, b) => b.length - a.length)[0] || []
}

function uniqueWorkouts(workouts: Workout[]) {
  const map = new Map<string, Workout>()
  for (const workout of workouts) {
    const item = workout as Workout & { platformId?: string; sourceId?: string }
    const key = item.platformId || `${item.sourceId || "unknown"}:${item.startDate}:${item.endDate}:${item.duration}`
    if (!map.has(key)) map.set(key, workout)
  }
  return [...map.values()]
}

function dedupeWeights(entries: NativeWeightEntry[]) {
  const map = new Map<string, NativeWeightEntry>()
  for (const entry of entries) map.set(`${entry.source}:${entry.sourceRecordId}`, entry)
  return [...map.values()].sort((a, b) => a.measuredAt.localeCompare(b.measuredAt)).slice(-200)
}

async function readOrEmpty<T>(promise: Promise<T[]>, timeout = 10_000): Promise<T[]> {
  try { return await withHealthDeadline(promise, timeout) } catch { return [] }
}

async function readHealthSignal<T extends { startDate: string; endDate: string }>(signal: NativeHealthSignal, authorized: boolean, read: () => Promise<T[]>): Promise<{ values: T[]; diagnostic: NativeHealthSignalDiagnostic }> {
  if (!authorized) return { values: [], diagnostic: { signal, status: "denied", recordCount: 0, latestAt: null, errorCode: "permission_denied" } }
  try {
    const values = await withHealthDeadline(read(), 10_000)
    return {
      values,
      diagnostic: {
        signal,
        status: values.length ? "loaded" : "empty",
        recordCount: values.length,
        latestAt: latestTimestamp(values.map((value) => value.endDate)),
      },
    }
  } catch (error) {
    const errorCode = classifyHealthError(error)
    return {
      values: [],
      diagnostic: { signal, status: errorCode === "health_timeout" ? "timeout" : "error", recordCount: 0, latestAt: null, errorCode },
    }
  }
}

function withHealthDeadline<T>(promise: Promise<T>, timeout: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = globalThis.setTimeout(() => reject(new Error("health_timeout")), timeout)
    promise.then((value) => { globalThis.clearTimeout(timer); resolve(value) }, (error) => { globalThis.clearTimeout(timer); reject(error) })
  })
}

function classifyHealthError(error: unknown): NativeHealthSignalDiagnostic["errorCode"] {
  const message = error instanceof Error ? error.message.toLowerCase() : String(error).toLowerCase()
  if (message.includes("timeout")) return "health_timeout"
  if (message.includes("permission") || message.includes("authoriz") || message.includes("denied")) return "permission_denied"
  if (message.includes("unavailable") || message.includes("not available") || message.includes("provider")) return "provider_unavailable"
  return "read_failed"
}

function latestTimestamp(values: string[]) {
  const timestamps = values.map((value) => Date.parse(value)).filter(Number.isFinite)
  return timestamps.length ? new Date(Math.max(...timestamps)).toISOString() : null
}

function sumValues(values: Array<{ value?: number }>) {
  return values.reduce((sum, value) => sum + (Number.isFinite(value.value) ? Number(value.value) : 0), 0)
}

function positiveAverage(values: Array<{ value?: number }>) {
  const valid = values.map((value) => Number(value.value)).filter(validPositive)
  return valid.length ? roundOne(average(valid)) : null
}

function validPositive(value: number) { return Number.isFinite(value) && value > 0 }
function positiveNumber(value: unknown) { const parsed = Number(value); return Number.isFinite(parsed) && parsed > 0 ? parsed : null }
function average(values: number[]) { return values.reduce((sum, value) => sum + value, 0) / values.length }
function roundOne(value: number) { return Math.round(value * 10) / 10 }

async function nativeHealthRetryStore(userId: string, apiUrl: string, requireNative = true) {
  if (requireNative && !Capacitor.isNativePlatform()) throw new Error("secure_storage_unavailable")
  const { secureStorage } = await import("./secureStorage")
  const storage: StoragePort = {
    get: (key) => secureStorage.getItem(key),
    set: async (key, value) => { await secureStorage.setItem(key, value) },
    remove: async (key) => { await secureStorage.removeItem(key) },
  }
  const legacyStorage = typeof localStorage === "undefined" ? undefined : { removeItem: (key: string) => localStorage.removeItem(key) }
  return new HealthRetryStore<NativeHealthSummary, NativeWeightEntry>(
    storage,
    createAccountStorageScope(userId, apiUrl, __SUPABASE_URL__),
    { legacyStorage },
  )
}
