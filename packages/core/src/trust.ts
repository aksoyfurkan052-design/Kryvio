import type { RecoveryStateV2, ScoreRange } from "./contracts"

export type TrustConfidenceLevel = "low" | "medium" | "high"
export type ConfidenceContext = "adaptive" | "ai_estimate" | "reference_coverage"

export interface ConfidenceView {
  value: number
  level: TrustConfidenceLevel
  exactValueVisible: false
}

export interface ReadinessView {
  score: number | null
  scoreSource: "recovery_state" | "missing"
  range: ScoreRange | null
  forecastRange: ScoreRange | null
  band: RecoveryStateV2["band"] | "missing"
  confidence: ConfidenceView
  coverage: number
  freshness: RecoveryStateV2["freshness"]
  insufficientData: boolean
  baselineDays: number
  dataAgeHours: number | null
  reasons: string[]
  missingSignals: RecoveryStateV2["missingSignals"]
  dateKey: string | null
}

function clamp(value: number, min = 0, max = 1) {
  if (!Number.isFinite(value)) return min
  return Math.min(max, Math.max(min, value))
}

function clampScore(value: number) {
  return Math.round(clamp(value, 0, 100))
}

function normalizeRange(range: ScoreRange | null | undefined): ScoreRange | null {
  if (!range || !Number.isFinite(range.low) || !Number.isFinite(range.high)) return null
  const low = clampScore(Math.min(range.low, range.high))
  const high = clampScore(Math.max(range.low, range.high))
  return { low, high }
}

function lowerConfidence(current: TrustConfidenceLevel, maximum: TrustConfidenceLevel) {
  const order: TrustConfidenceLevel[] = ["low", "medium", "high"]
  return order[Math.min(order.indexOf(current), order.indexOf(maximum))]
}

export function confidenceView(value: number, options: {
  context?: ConfidenceContext
  coverage?: number
  freshness?: RecoveryStateV2["freshness"]
  insufficientData?: boolean
} = {}): ConfidenceView {
  const context = options.context ?? "adaptive"
  const maximum = context === "ai_estimate" ? 0.94 : context === "adaptive" ? 0.96 : 1
  const normalized = clamp(value, 0, maximum)
  let level: TrustConfidenceLevel = normalized >= 0.75 ? "high" : normalized >= 0.45 ? "medium" : "low"
  const coverage = options.coverage === undefined ? 1 : clamp(options.coverage)

  if (options.insufficientData || options.freshness === "missing" || options.freshness === "stale" || coverage < 0.35) {
    level = "low"
  } else if (options.freshness === "aging" || coverage < 0.7) {
    level = lowerConfidence(level, "medium")
  }

  return { value: normalized, level, exactValueVisible: false }
}

export function createReadinessView(recovery: RecoveryStateV2 | null | undefined): ReadinessView {
  if (!recovery) {
    return {
      score: null,
      scoreSource: "missing",
      range: null,
      forecastRange: null,
      band: "missing",
      confidence: confidenceView(0, { insufficientData: true, freshness: "missing", coverage: 0 }),
      coverage: 0,
      freshness: "missing",
      insufficientData: true,
      baselineDays: 0,
      dataAgeHours: null,
      reasons: [],
      missingSignals: [],
      dateKey: null,
    }
  }

  const range = normalizeRange(recovery.readinessRange)
  const storedScore = recovery.readiness !== null && Number.isFinite(recovery.readiness) ? clampScore(recovery.readiness) : null
  const coverage = clamp(recovery.inputCoverage)

  return {
    score: storedScore,
    scoreSource: storedScore !== null ? "recovery_state" : "missing",
    range,
    forecastRange: normalizeRange(recovery.forecastRange),
    band: recovery.insufficientData || (!range && storedScore === null) ? "missing" : recovery.band,
    confidence: confidenceView(recovery.confidence, {
      context: "adaptive",
      coverage,
      freshness: recovery.freshness,
      insufficientData: recovery.insufficientData,
    }),
    coverage,
    freshness: recovery.freshness,
    insufficientData: recovery.insufficientData,
    baselineDays: Math.max(0, Math.round(recovery.baselineDays)),
    dataAgeHours: recovery.dataAgeHours === null || !Number.isFinite(recovery.dataAgeHours) ? null : Math.max(0, recovery.dataAgeHours),
    reasons: [...recovery.reasons],
    missingSignals: [...recovery.missingSignals],
    dateKey: recovery.dateKey,
  }
}
