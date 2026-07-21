export type BodyWeightSource = "manual" | "profile" | "health_connect" | "healthkit"
export type ExpenditureStatus = "calibrating" | "adapting" | "holding"
export type ExpenditureConfidence = "low" | "medium" | "high"

export interface BodyWeightEntry {
  id?: string
  dateKey: string
  measuredAt: string
  weightKg: number
  source: BodyWeightSource
  sourceRecordId?: string | null
}

export interface NutritionDay {
  dateKey: string
  calories: number
  complete: boolean
}

export interface EnergyExpenditureState {
  dateKey: string
  status: ExpenditureStatus
  estimatedTdee: number | null
  previousTdee: number | null
  trendWeightKg: number | null
  trendRateKgPerDay: number | null
  confidence: ExpenditureConfidence
  coverage: number
  weightDays: number
  completeNutritionDays: number
  elapsedDays: number
  reasons: string[]
  algorithmVersion: "v42.1"
  calculatedAt: string
}

export interface EstimateEnergyInput {
  dateKey: string
  weights: BodyWeightEntry[]
  nutritionDays: NutritionDay[]
  profileEstimate: number
  previousState?: Pick<EnergyExpenditureState, "estimatedTdee"> | null
  calculatedAt?: string
}

const DAY_MS = 86_400_000
const KCAL_PER_KG = 7_700

export function estimateEnergyExpenditure(input: EstimateEnergyInput): EnergyExpenditureState {
  const weights = collapseWeightDays(input.weights)
  const completeNutrition = input.nutritionDays
    .filter((day) => day.complete && Number.isFinite(day.calories) && day.calories >= 800 && day.calories <= 8_000)
    .sort((a, b) => a.dateKey.localeCompare(b.dateKey))
  const elapsedDays = weights.length > 1 ? Math.max(0, dayNumber(weights.at(-1)!.dateKey) - dayNumber(weights[0].dateKey)) : 0
  const trend = weights.length >= 2 ? robustWeightTrend(weights) : null
  const eligible = elapsedDays >= 7 && weights.length >= 3 && completeNutrition.length >= 4 && trend !== null
  const previousTdee = validCalories(input.previousState?.estimatedTdee) ? Math.round(input.previousState!.estimatedTdee!) : null
  const profileEstimate = clamp(Math.round(input.profileEstimate || 0), 1_200, 5_000)
  const coverage = clamp01(Math.min(weights.length / 14, completeNutrition.length / 14, elapsedDays / 21))

  if (!eligible) {
    return {
      dateKey: input.dateKey,
      status: "calibrating",
      estimatedTdee: previousTdee ?? null,
      previousTdee,
      trendWeightKg: trend ? round(trend.weightKg, 2) : weights.at(-1)?.weightKg ?? null,
      trendRateKgPerDay: trend ? round(trend.rateKgPerDay, 4) : null,
      confidence: "low",
      coverage,
      weightDays: weights.length,
      completeNutritionDays: completeNutrition.length,
      elapsedDays,
      reasons: calibrationReasons(elapsedDays, weights.length, completeNutrition.length),
      algorithmVersion: "v42.1",
      calculatedAt: input.calculatedAt ?? new Date().toISOString(),
    }
  }

  const relevantDates = new Set(weights.map((entry) => entry.dateKey))
  const matchedNutrition = completeNutrition.filter((day) => relevantDates.has(day.dateKey) || withinTrendWindow(day.dateKey, weights))
  const averageCalories = mean((matchedNutrition.length >= 4 ? matchedNutrition : completeNutrition).map((day) => day.calories))
  const rawTdee = clamp(averageCalories - trend.rateKgPerDay * KCAL_PER_KG, 1_200, 5_000)
  const anchor = previousTdee ?? profileEstimate
  const maxDailyChange = 75
  const estimatedTdee = Math.round(clamp(rawTdee, anchor - maxDailyChange, anchor + maxDailyChange))
  const latestWeightAge = Math.max(0, dayNumber(input.dateKey) - dayNumber(weights.at(-1)!.dateKey))
  const latestNutritionAge = Math.max(0, dayNumber(input.dateKey) - dayNumber(completeNutrition.at(-1)!.dateKey))
  const holding = latestWeightAge > 4 || latestNutritionAge > 3
  const confidence: ExpenditureConfidence = holding ? "low" : elapsedDays >= 21 && weights.length >= 10 && completeNutrition.length >= 12 ? "high" : elapsedDays >= 14 && weights.length >= 6 && completeNutrition.length >= 8 ? "medium" : "low"

  return {
    dateKey: input.dateKey,
    status: holding ? "holding" : "adapting",
    estimatedTdee: holding ? previousTdee ?? estimatedTdee : estimatedTdee,
    previousTdee,
    trendWeightKg: round(trend.weightKg, 2),
    trendRateKgPerDay: round(trend.rateKgPerDay, 4),
    confidence,
    coverage,
    weightDays: weights.length,
    completeNutritionDays: completeNutrition.length,
    elapsedDays,
    reasons: holding
      ? ["Recent weight or nutrition data is incomplete. The last stable estimate is held."]
      : ["Estimate uses confirmed intake and the robust 21-day weight trend.", "Daily target movement is limited to 75 kcal."],
    algorithmVersion: "v42.1",
    calculatedAt: input.calculatedAt ?? new Date().toISOString(),
  }
}

export function collapseWeightDays(entries: BodyWeightEntry[]): BodyWeightEntry[] {
  const byDay = new Map<string, BodyWeightEntry[]>()
  for (const entry of entries) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(entry.dateKey) || !Number.isFinite(entry.weightKg) || entry.weightKg < 30 || entry.weightKg > 350) continue
    const rows = byDay.get(entry.dateKey) ?? []
    rows.push(entry)
    byDay.set(entry.dateKey, rows)
  }
  return [...byDay.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([dateKey, rows]) => {
    const sorted = rows.map((row) => row.weightKg).sort((a, b) => a - b)
    const weightKg = median(sorted)
    const representative = [...rows].sort((a, b) => a.measuredAt.localeCompare(b.measuredAt)).at(-1)!
    return { ...representative, dateKey, weightKg }
  }).slice(-21)
}

function robustWeightTrend(entries: BodyWeightEntry[]) {
  const origin = dayNumber(entries[0].dateKey)
  const points = entries.map((entry) => ({ x: dayNumber(entry.dateKey) - origin, y: entry.weightKg }))
  let fit = weightedRegression(points, points.map(() => 1))
  for (let pass = 0; pass < 3; pass += 1) {
    const residuals = points.map((point) => Math.abs(point.y - (fit.intercept + fit.slope * point.x)))
    const scale = Math.max(0.15, median(residuals) * 1.4826)
    const weights = residuals.map((residual, index) => {
      const huber = residual <= 1.5 * scale ? 1 : (1.5 * scale) / residual
      const recency = 0.55 + 0.45 * ((index + 1) / points.length)
      return huber * recency
    })
    fit = weightedRegression(points, weights)
  }
  const latestX = points.at(-1)!.x
  return { weightKg: fit.intercept + fit.slope * latestX, rateKgPerDay: clamp(fit.slope, -0.18, 0.18) }
}

function weightedRegression(points: Array<{ x: number; y: number }>, weights: number[]) {
  const total = weights.reduce((sum, weight) => sum + weight, 0) || 1
  const meanX = points.reduce((sum, point, index) => sum + point.x * weights[index], 0) / total
  const meanY = points.reduce((sum, point, index) => sum + point.y * weights[index], 0) / total
  const numerator = points.reduce((sum, point, index) => sum + weights[index] * (point.x - meanX) * (point.y - meanY), 0)
  const denominator = points.reduce((sum, point, index) => sum + weights[index] * (point.x - meanX) ** 2, 0)
  const slope = denominator > 0 ? numerator / denominator : 0
  return { slope, intercept: meanY - slope * meanX }
}

function calibrationReasons(elapsedDays: number, weights: number, nutrition: number) {
  const reasons: string[] = []
  if (elapsedDays < 7) reasons.push(`At least ${7 - elapsedDays} more elapsed days are needed.`)
  if (weights < 3) reasons.push(`${3 - weights} more weight day${3 - weights === 1 ? "" : "s"} needed.`)
  if (nutrition < 4) reasons.push(`${4 - nutrition} more complete nutrition day${4 - nutrition === 1 ? "" : "s"} needed.`)
  return reasons
}

function withinTrendWindow(dateKey: string, weights: BodyWeightEntry[]) {
  const day = dayNumber(dateKey)
  return day >= dayNumber(weights[0].dateKey) && day <= dayNumber(weights.at(-1)!.dateKey)
}

function dayNumber(dateKey: string) { return Math.floor(Date.parse(`${dateKey}T00:00:00.000Z`) / DAY_MS) }
function median(values: number[]) { const mid = Math.floor(values.length / 2); return values.length % 2 ? values[mid] : (values[mid - 1] + values[mid]) / 2 }
function mean(values: number[]) { return values.reduce((sum, value) => sum + value, 0) / Math.max(1, values.length) }
function clamp(value: number, low: number, high: number) { return Math.max(low, Math.min(high, value)) }
function clamp01(value: number) { return round(clamp(value, 0, 1), 3) }
function round(value: number, digits: number) { const factor = 10 ** digits; return Math.round(value * factor) / factor }
function validCalories(value: number | null | undefined) { return typeof value === "number" && Number.isFinite(value) && value >= 1_200 && value <= 5_000 }
