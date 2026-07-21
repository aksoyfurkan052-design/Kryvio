import { mifflinStJeor, preciseGoalCalories } from "@/lib/body"
import type { AdaptiveEnergyPlan, DailyCheckIn, HealthDailySummary, HealthProvider, RecoveryState, Settings, UserProfile } from "@/lib/types"
import { clamp, todayKey } from "@/lib/utils"
import { addDaysToDayKey } from "@kryvio/core"

const weights = {
  sleep: 0.35,
  hrv: 0.25,
  restingHeartRate: 0.15,
  energy: 0.1,
  stress: 0.08,
  soreness: 0.07,
} as const

type SignalKey = keyof typeof weights
const signalKeys = Object.keys(weights) as SignalKey[]

export function confidenceLevelFor(confidence: number): "low" | "medium" | "high" {
  return confidence >= 0.75 ? "high" : confidence >= 0.55 ? "medium" : "low"
}

function median(values: number[]) {
  if (!values.length) return 0
  const sorted = [...values].sort((a, b) => a - b)
  const middle = Math.floor(sorted.length / 2)
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2
}

function dateOffset(dateKey: string, days: number) {
  return addDaysToDayKey(dateKey, days)
}

function latestSummaryForDate(summaries: HealthDailySummary[], dateKey: string) {
  return summaries
    .filter((summary) => summary.dateKey === dateKey)
    .sort((a, b) => b.sourceUpdatedAt.localeCompare(a.sourceUpdatedAt))[0] ?? null
}

function checkInForDate(checkIns: DailyCheckIn[], dateKey: string) {
  return checkIns.find((checkIn) => checkIn.dateKey === dateKey) ?? null
}

function baselineFor(summaries: HealthDailySummary[], current: HealthDailySummary | null, field: "hrvMs" | "restingHeartRate") {
  if (!current) return { value: 0, deviation: 0, days: 0 }
  const currentDate = new Date(`${current.dateKey}T23:59:59`).getTime()
  const start = currentDate - 28 * 24 * 60 * 60 * 1000
  const values = summaries
    .filter((summary) => {
      const time = new Date(`${summary.dateKey}T12:00:00`).getTime()
      if (time >= currentDate || time < start || summary.source !== current.source) return false
      if (field === "hrvMs" && summary.hrvMethod !== current.hrvMethod) return false
      return Number(summary[field] ?? 0) > 0
    })
    .map((summary) => Number(summary[field]))
  const value = median(values)
  const deviation = median(values.map((entry) => Math.abs(entry - value)))
  return { value, deviation, days: values.length }
}

function robustSignalScore(current: number, baseline: { value: number; deviation: number }, inverse = false) {
  const fallbackDeviation = Math.max(1, baseline.value * 0.08)
  const spread = Math.max(baseline.deviation * 1.4826, fallbackDeviation)
  const zScore = clamp((current - baseline.value) / spread, -2.5, 2.5)
  return clamp(Math.round(72 + (inverse ? -1 : 1) * zScore * 9), 30, 96)
}

function scoreSignals(profile: UserProfile, summaries: HealthDailySummary[], checkIns: DailyCheckIn[], dateKey: string) {
  const summary = latestSummaryForDate(summaries, dateKey)
  const checkIn = checkInForDate(checkIns, dateKey)
  const signalScores: Partial<Record<SignalKey, number>> = {}
  const sleepHours = summary?.sleepMinutes ? summary.sleepMinutes / 60 : checkIn?.sleepHours

  if (sleepHours) {
    const goal = clamp(profile.sleepGoalHours || 8, 6, 10)
    const deficit = Math.max(0, goal - sleepHours)
    const oversleep = Math.max(0, sleepHours - goal - 1)
    signalScores.sleep = clamp(Math.round(92 - deficit * 18 - oversleep * 6), 25, 96)
  }

  const hrvBaseline = baselineFor(summaries, summary, "hrvMs")
  const rhrBaseline = baselineFor(summaries, summary, "restingHeartRate")
  if (summary?.hrvMs && hrvBaseline.days >= 7 && hrvBaseline.value > 0) {
    signalScores.hrv = robustSignalScore(summary.hrvMs, hrvBaseline)
  }
  if (summary?.restingHeartRate && rhrBaseline.days >= 7 && rhrBaseline.value > 0) {
    signalScores.restingHeartRate = robustSignalScore(summary.restingHeartRate, rhrBaseline, true)
  }
  if (checkIn) {
    signalScores.energy = checkIn.energy * 20
    signalScores.stress = clamp(110 - checkIn.stress * 18, 20, 96)
    signalScores.soreness = clamp(110 - checkIn.soreness * 18, 20, 96)
  }

  const entries = Object.entries(signalScores) as Array<[SignalKey, number]>
  const totalWeight = entries.reduce((sum, [key]) => sum + weights[key], 0)
  const raw = totalWeight
    ? Math.round(entries.reduce((sum, [key, score]) => sum + score * weights[key], 0) / totalWeight)
    : null
  const baselineDays = Math.max(hrvBaseline.days, rhrBaseline.days)
  const objectiveWeight = entries.reduce((sum, [key]) => sum + (key === "energy" || key === "stress" || key === "soreness" ? 0 : weights[key]), 0)
  const sourceTimes = [summary?.sourceUpdatedAt, checkIn?.createdAt]
    .filter((value): value is string => Boolean(value && !Number.isNaN(Date.parse(value))))
    .map((value) => new Date(value).getTime())
  const latestSourceTime = sourceTimes.length ? Math.max(...sourceTimes) : null
  const dataAgeHours = latestSourceTime === null ? null : Math.max(0, (Date.now() - latestSourceTime) / 3_600_000)
  const freshnessScore = dataAgeHours === null ? 0 : dataAgeHours <= 18 ? 1 : dataAgeHours <= 36 ? 0.65 : dataAgeHours <= 72 ? 0.3 : 0
  const confidence = totalWeight
    ? clamp(totalWeight * 0.55 + objectiveWeight * 0.2 + Math.min(1, baselineDays / 7) * 0.15 + freshnessScore * 0.1, 0.12, 0.96)
    : 0

  return { raw, summary, checkIn, signalScores, baselineDays, confidence, inputCoverage: clamp(totalWeight, 0, 1), dataAgeHours }
}

export function buildRecoveryState(profile: UserProfile, summaries: HealthDailySummary[], checkIns: DailyCheckIn[], dateKey = todayKey()): RecoveryState {
  const current = scoreSignals(profile, summaries, checkIns, dateKey)
  const previous = scoreSignals(profile, summaries, checkIns, dateOffset(dateKey, -1))
  const twoDaysAgo = scoreSignals(profile, summaries, checkIns, dateOffset(dateKey, -2))
  const carryover = Math.round(
    (previous.raw === null ? 0 : Math.max(0, 70 - previous.raw) * 0.25)
    + (twoDaysAgo.raw === null ? 0 : Math.max(0, 70 - twoDaysAgo.raw) * 0.1),
  )
  const readiness = current.raw === null ? null : clamp(current.raw - carryover, 25, 96)
  const workoutLoad = current.summary?.workoutLoad ?? 0
  const tomorrowDebt = readiness === null ? 0 : Math.max(0, 70 - readiness) * 0.25 + Math.min(12, workoutLoad * 0.08)
  const tomorrowForecast = readiness === null ? null : clamp(Math.round(readiness - tomorrowDebt), 25, 96)
  const halfWidth = readiness === null ? 0 : Math.round(4 + (1 - current.confidence) * 18)
  const readinessRange = readiness === null ? null : { low: clamp(readiness - halfWidth, 0, 100), high: clamp(readiness + halfWidth, 0, 100) }
  const forecastHalfWidth = tomorrowForecast === null ? 0 : halfWidth + 3
  const forecastRange = tomorrowForecast === null ? null : { low: clamp(tomorrowForecast - forecastHalfWidth, 0, 100), high: clamp(tomorrowForecast + forecastHalfWidth, 0, 100) }
  const freshness = current.dataAgeHours === null ? "missing" : current.dataAgeHours <= 18 ? "current" : current.dataAgeHours <= 36 ? "aging" : "stale"
  const missingSignals = signalKeys.filter((key) => current.signalScores[key] === undefined)
  const reasons = uniqueReasons([
    current.signalScores.sleep !== undefined ? (current.signalScores.sleep >= 70 ? "recoverySleepSupport" : "recoverySleepDebt") : "recoverySleepMissing",
    current.signalScores.hrv !== undefined ? (current.signalScores.hrv >= 68 ? "recoveryHrvSupport" : "recoveryHrvBelowBaseline") : "recoveryHrvLearning",
    current.signalScores.restingHeartRate === undefined ? "recoveryRhrMissing" : current.signalScores.restingHeartRate >= 68 ? "recoveryRhrSupport" : "recoveryRhrElevated",
    current.checkIn ? (current.checkIn.stress >= 4 ? "reasonStressHigh" : "reasonStressStable") : "reasonCheckInMissing",
    current.checkIn && current.checkIn.soreness >= 4 ? "reasonSorenessHigh" : "",
    carryover > 0 ? "recoveryCarryoverActive" : "recoveryCarryoverClear",
  ]).slice(0, 6)
  const confidence = Number(current.confidence.toFixed(2))

  return {
    dateKey,
    readiness,
    readinessRange,
    confidence,
    confidenceLevel: confidenceLevelFor(confidence),
    band: readiness === null ? "balanced" : readiness >= 78 ? "ready" : readiness >= 55 ? "balanced" : "recovery",
    carryover,
    tomorrowForecast,
    forecastRange,
    inputCoverage: Number(current.inputCoverage.toFixed(2)),
    freshness,
    insufficientData: readiness === null,
    personalized: current.baselineDays >= 7,
    baselineDays: current.baselineDays,
    dataAgeHours: current.dataAgeHours === null ? null : Number(current.dataAgeHours.toFixed(1)),
    reasons,
    missingSignals,
    signalScores: current.signalScores,
    algorithmVersion: "recovery-v2",
  }
}

function uniqueReasons(reasons: string[]) {
  return [...new Set(reasons.filter(Boolean))]
}

function providerSummary(providers: HealthProvider[], dateKey: string): HealthDailySummary[] {
  return providers
    .filter((provider) => provider.connected && provider.selected)
    .map((provider) => ({
      id: `${provider.id}-${dateKey}`,
      dateKey,
      source: "provider" as const,
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC",
      steps: provider.steps,
      activeEnergyKcal: provider.activeCalories,
      sleepMinutes: Math.round(provider.sleepHours * 60),
      deepSleepMinutes: Math.round(provider.sleepDeepHours * 60),
      remSleepMinutes: Math.round(provider.sleepRemHours * 60),
      hrvMs: provider.hrv || null,
      hrvMethod: "unknown" as const,
      restingHeartRate: provider.restingHeartRate || null,
      workoutLoad: 0,
      coverage: 0.72,
      sourceUpdatedAt: provider.lastSync && !Number.isNaN(Date.parse(provider.lastSync)) ? provider.lastSync : new Date().toISOString(),
      createdAt: new Date().toISOString(),
    }))
}

export function buildAdaptiveEnergyPlan(
  user: UserProfile,
  summaries: HealthDailySummary[],
  checkIns: DailyCheckIn[],
  providers: HealthProvider[],
  settings: Settings,
): AdaptiveEnergyPlan {
  const dateKey = todayKey()
  const providerFallback = summaries.some((summary) => summary.dateKey === dateKey) ? [] : providerSummary(providers, dateKey)
  const allSummaries = [...summaries, ...providerFallback]
  const recovery = buildRecoveryState(user, allSummaries, checkIns, dateKey)
  const morningTarget = preciseGoalCalories(user)
  const currentSummary = latestSummaryForDate(allSummaries, dateKey)
  const expectedActiveEnergy = { low: 250, medium: 400, high: 600, athlete: 850 }[user.activityLevel]
  const activityAddition = settings.wearableSync && currentSummary && currentSummary.coverage >= 0.5
    ? clamp(Math.round(Math.max(0, currentSummary.activeEnergyKcal - expectedActiveEnergy) * 0.7), 0, 600)
    : 0
  const currentTarget = morningTarget ? clamp(morningTarget + activityAddition, 1500, 4600) : 0
  const proteinTarget = user.weightKg ? Math.round(user.weightKg * (user.goal === "Muskelaufbau" ? 2.1 : 2)) : 0
  const fatRatio = recovery.readiness !== null && recovery.readiness < 55 ? 0.28 : recovery.readiness !== null && recovery.readiness >= 78 ? 0.22 : 0.24
  const fatTarget = currentTarget ? Math.round(Math.max(50, (currentTarget * fatRatio) / 9)) : 0
  const carbsTarget = currentTarget ? Math.round(Math.max(90, (currentTarget - proteinTarget * 4 - fatTarget * 9) / 4)) : 0

  return {
    baseBmr: mifflinStJeor(user),
    morningTarget,
    currentTarget,
    activityAddition,
    maxActivityAddition: 600,
    proteinTarget,
    carbsTarget,
    fatTarget,
    recovery,
    source: currentSummary ? currentSummary.source : "profile",
    generatedAt: new Date().toISOString(),
  }
}
