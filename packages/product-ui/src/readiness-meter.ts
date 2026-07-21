import {
  formatNumber,
  type ProductLocale,
  type ReadinessView,
  type RecoveryStateV2,
  type TrustConfidenceLevel,
} from "@kryvio/core"
import { dailyCopy } from "./daily-copy"

export type ReadinessVisualZone = "ready" | "balanced" | "recovery" | "unknown"
export type ReadinessTrendDirection = "higher" | "lower" | "stable" | "unavailable"

export interface ReadinessMeterViewModel {
  statusLabel: string
  meaning: string
  guidance: string
  score: number | null
  scoreText: string | null
  rangeMin: number | null
  rangeMax: number | null
  rangeText: string | null
  rangeLabel: string
  estimateLabel: string
  value: string
  previousScore: number | null
  trend: ReadinessTrendDirection
  trendLabel: string | null
  confidence: TrustConfidenceLevel
  confidenceLabel: string
  freshness: RecoveryStateV2["freshness"]
  freshnessLabel: string
  missingSignals: string[]
  isStale: boolean
  isUnavailable: boolean
  insufficientData: boolean
  hasExactEstimate: boolean
  hasRange: boolean
  scoreOutsideRange: boolean
  accessibleSummary: string
  visualZone: ReadinessVisualZone
  updatedAt: string | null
  rangeStartDegrees: number | null
  rangeEndDegrees: number | null
  scoreDegrees: number | null
  previousScoreDegrees: number | null
  rangeStartPercent: number | null
  rangeEndPercent: number | null
  rangeWidthPercent: number | null
  scorePercent: number | null
  previousScorePercent: number | null
}

export interface BuildReadinessMeterViewInput {
  readiness: ReadinessView
  locale: ProductLocale
  confidence?: TrustConfidenceLevel
  previousScore?: number | null
  updatedAt?: string | null
}

const ARC_DEGREES = 260

function scoreAngle(value: number | null) {
  return value === null ? null : Number((ARC_DEGREES * Math.min(100, Math.max(0, value)) / 100).toFixed(2))
}

function scorePercent(value: number | null) {
  return value === null ? null : Math.min(100, Math.max(0, value))
}

function formatScore(value: number, locale: ProductLocale) {
  return formatNumber(value, locale, { maximumFractionDigits: 0 })
}

function visualZone(band: ReadinessView["band"]): ReadinessVisualZone {
  return band === "missing" ? "unknown" : band
}

function missingSignalLabels(readiness: ReadinessView, locale: ProductLocale) {
  const names = dailyCopy(locale).readinessMeter.missingSignalNames
  return readiness.missingSignals.map((signal) => names[signal])
}

export function buildReadinessMeterView(input: BuildReadinessMeterViewInput): ReadinessMeterViewModel {
  const { readiness, locale } = input
  const c = dailyCopy(locale)
  const score = readiness.scoreSource === "recovery_state" ? readiness.score : null
  const rangeMin = readiness.range?.low ?? null
  const rangeMax = readiness.range?.high ?? null
  const hasRange = rangeMin !== null && rangeMax !== null
  const hasExactEstimate = score !== null
  const scoreText = score === null ? null : formatScore(score, locale)
  const rangeText = hasRange ? `${formatScore(rangeMin, locale)}–${formatScore(rangeMax, locale)}` : null
  const isUnavailable = !hasExactEstimate && !hasRange
  const previousScore = Number.isFinite(input.previousScore) ? Math.min(100, Math.max(0, Math.round(input.previousScore as number))) : null
  const delta = score !== null && previousScore !== null ? score - previousScore : null
  const trend: ReadinessTrendDirection = delta === null ? "unavailable" : Math.abs(delta) < 2 ? "stable" : delta > 0 ? "higher" : "lower"
  const deltaText = delta === null ? null : formatScore(Math.abs(delta), locale)
  const trendLabel = trend === "higher" && deltaText
    ? c.readinessMeter.trendHigher(deltaText)
    : trend === "lower" && deltaText
      ? c.readinessMeter.trendLower(deltaText)
      : trend === "stable"
        ? c.readinessMeter.trendStable
        : null
  const missingSignals = missingSignalLabels(readiness, locale)
  const statusLabel = c.readinessStates[readiness.band]
  const guidance = c.readinessGuidance[readiness.band]
  const primaryValue = scoreText ?? rangeText ?? c.readinessMeter.moreDataRequired
  const accessibleParts = [
    c.readiness,
    statusLabel,
    scoreText ? `${c.readinessMeter.exactEstimate}: ${scoreText}.` : null,
    rangeText ? `${c.readinessMeter.possibleRange}: ${rangeText}.` : null,
    `${c.confidence}: ${c.confidenceLevels[input.confidence ?? readiness.confidence.level]}.`,
    readiness.freshness !== "current" ? c.readinessMeter.freshness[readiness.freshness] : null,
    missingSignals.length ? c.readinessMeter.missingSummary(missingSignals.join(", ")) : null,
    trendLabel,
  ].filter((part): part is string => Boolean(part))

  return {
    statusLabel,
    meaning: statusLabel,
    guidance,
    score,
    scoreText,
    rangeMin,
    rangeMax,
    rangeText,
    rangeLabel: c.readinessMeter.possibleRange,
    estimateLabel: c.readinessMeter.exactEstimate,
    value: primaryValue,
    previousScore,
    trend,
    trendLabel,
    confidence: input.confidence ?? readiness.confidence.level,
    confidenceLabel: c.confidenceLevels[input.confidence ?? readiness.confidence.level],
    freshness: readiness.freshness,
    freshnessLabel: c.readinessMeter.freshness[readiness.freshness],
    missingSignals,
    isStale: readiness.freshness === "stale",
    isUnavailable,
    insufficientData: readiness.insufficientData,
    hasExactEstimate,
    hasRange,
    scoreOutsideRange: score !== null && rangeMin !== null && rangeMax !== null && (score < rangeMin || score > rangeMax),
    accessibleSummary: accessibleParts.join(" "),
    visualZone: visualZone(readiness.band),
    updatedAt: input.updatedAt ?? null,
    rangeStartDegrees: scoreAngle(rangeMin),
    rangeEndDegrees: scoreAngle(rangeMax),
    scoreDegrees: scoreAngle(score),
    previousScoreDegrees: scoreAngle(previousScore),
    rangeStartPercent: scorePercent(rangeMin),
    rangeEndPercent: scorePercent(rangeMax),
    rangeWidthPercent: rangeMin === null || rangeMax === null ? null : Math.max(0, rangeMax - rangeMin),
    scorePercent: scorePercent(score),
    previousScorePercent: scorePercent(previousScore),
  }
}
