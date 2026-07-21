import { describe, expect, it } from "vitest"
import type { ReadinessView } from "@kryvio/core"
import { buildReadinessMeterView } from "./readiness-meter"

function readiness(overrides: Partial<ReadinessView> = {}): ReadinessView {
  return {
    score: 63,
    scoreSource: "recovery_state",
    range: { low: 52, high: 74 },
    forecastRange: null,
    band: "balanced",
    confidence: { value: 0.7, level: "medium", exactValueVisible: false },
    coverage: 0.7,
    freshness: "current",
    insufficientData: false,
    baselineDays: 14,
    dataAgeHours: 1,
    reasons: [],
    missingSignals: [],
    dateKey: "2026-07-21",
    ...overrides,
  }
}

describe("ReadinessMeterViewModel", () => {
  it("keeps an exact server estimate distinct from its uncertainty range", () => {
    const view = buildReadinessMeterView({ readiness: readiness(), locale: "de" })

    expect(view).toMatchObject({ score: 63, scoreText: "63", rangeMin: 52, rangeMax: 74, rangeText: "52–74", hasExactEstimate: true, hasRange: true })
    expect(view.accessibleSummary.indexOf("Solide Basis")).toBeLessThan(view.accessibleSummary.indexOf("Aktuelle Schätzung"))
  })

  it("renders only the range when no exact estimate exists", () => {
    const view = buildReadinessMeterView({ readiness: readiness({ score: null, scoreSource: "missing" }), locale: "de" })

    expect(view.score).toBeNull()
    expect(view.value).toBe("52–74")
    expect(view.hasExactEstimate).toBe(false)
    expect(view.scoreDegrees).toBeNull()
  })

  it("never manufactures a score or zero when score and range are unavailable", () => {
    const view = buildReadinessMeterView({ readiness: readiness({ score: null, scoreSource: "missing", range: null, band: "missing", insufficientData: true }), locale: "en" })

    expect(view.isUnavailable).toBe(true)
    expect(view.value).toBe("More data required")
    expect(view.accessibleSummary).not.toContain("0")
  })

  it("names missing HRV without turning it into a score", () => {
    const view = buildReadinessMeterView({ readiness: readiness({ missingSignals: ["hrv"] }), locale: "de" })

    expect(view.missingSignals).toEqual(["HRV"])
    expect(view.accessibleSummary).toContain("Fehlt: HRV.")
  })

  it("keeps stale data visibly stale and ineligible for a fresh reveal", () => {
    const view = buildReadinessMeterView({ readiness: readiness({ freshness: "stale" }), locale: "en" })

    expect(view.isStale).toBe(true)
    expect(view.freshnessLabel).toBe("Stale")
    expect(view.accessibleSummary).toContain("Stale")
  })

  it.each(["low", "medium", "high"] as const)("uses the central %s confidence label without a percentage", (confidence) => {
    const view = buildReadinessMeterView({ readiness: readiness(), locale: "en", confidence })

    expect(view.confidence).toBe(confidence)
    expect(view.confidenceLabel).toMatch(/Low|Medium|High/)
    expect(view.accessibleSummary).not.toContain("%")
  })

  it("derives a trend only from two real scores", () => {
    const higher = buildReadinessMeterView({ readiness: readiness(), locale: "en", previousScore: 58 })
    const rangeOnly = buildReadinessMeterView({ readiness: readiness({ score: null, scoreSource: "missing" }), locale: "en", previousScore: 58 })

    expect(higher).toMatchObject({ trend: "higher", trendLabel: "5 higher than yesterday" })
    expect(rangeOnly).toMatchObject({ trend: "unavailable", trendLabel: null })
  })

  it("does not conceal a real score outside the supplied range", () => {
    const view = buildReadinessMeterView({ readiness: readiness({ score: 82, range: { low: 52, high: 74 } }), locale: "en" })

    expect(view.scoreOutsideRange).toBe(true)
    expect(view.score).toBe(82)
    expect(view.rangeText).toBe("52–74")
  })

  it("localizes the same Product Truth for English, German and Turkish", () => {
    expect(buildReadinessMeterView({ readiness: readiness(), locale: "en" }).rangeLabel).toBe("Possible range")
    expect(buildReadinessMeterView({ readiness: readiness(), locale: "de" }).rangeLabel).toBe("Möglicher Bereich")
    expect(buildReadinessMeterView({ readiness: readiness(), locale: "tr" }).rangeLabel).toBe("Olası aralık")
  })
})
