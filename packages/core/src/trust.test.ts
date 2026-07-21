import { describe, expect, it } from "vitest"
import type { RecoveryStateV2 } from "./contracts"
import { confidenceView, createReadinessView } from "./trust"

function recovery(overrides: Partial<RecoveryStateV2> = {}): RecoveryStateV2 {
  return {
    dateKey: "2026-07-18",
    readiness: 67,
    readinessRange: { low: 58, high: 64 },
    forecastRange: { low: 54, high: 67 },
    confidence: 0.82,
    confidenceLevel: "high",
    inputCoverage: 0.86,
    freshness: "current",
    insufficientData: false,
    band: "balanced",
    baselineDays: 18,
    dataAgeHours: 2,
    reasons: ["reasonSleepSupport"],
    missingSignals: [],
    signalScores: {},
    ...overrides,
  }
}

describe("data trust views", () => {
  it("uses the canonical stored readiness instead of recomputing a midpoint in the UI", () => {
    const view = createReadinessView(recovery())

    expect(view.score).toBe(67)
    expect(view.scoreSource).toBe("recovery_state")
    expect(view.range).toEqual({ low: 58, high: 64 })
  })

  it("keeps a range uncertain instead of inventing a midpoint score", () => {
    const view = createReadinessView(recovery({ readiness: null }))

    expect(view.score).toBeNull()
    expect(view.scoreSource).toBe("missing")
    expect(view.range).toEqual({ low: 58, high: 64 })
  })

  it("downgrades confidence when coverage is insufficient or data is stale", () => {
    expect(createReadinessView(recovery({ insufficientData: true })).confidence.level).toBe("low")
    expect(createReadinessView(recovery({ freshness: "stale" })).confidence.level).toBe("low")
    expect(createReadinessView(recovery({ inputCoverage: 0.5 })).confidence.level).toBe("medium")
  })

  it("never exposes an estimated AI result as exact 100 percent", () => {
    expect(confidenceView(1, { context: "ai_estimate" })).toEqual({
      value: 0.94,
      level: "high",
      exactValueVisible: false,
    })
  })
})
