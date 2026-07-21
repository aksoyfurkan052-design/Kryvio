import { describe, expect, it } from "vitest"
import { collapseWeightDays, estimateEnergyExpenditure, type BodyWeightEntry, type NutritionDay } from "./expenditure"

function series(days: number, startWeight = 80, dailyChange = 0): { weights: BodyWeightEntry[]; nutrition: NutritionDay[] } {
  const weights: BodyWeightEntry[] = []
  const nutrition: NutritionDay[] = []
  for (let day = 0; day < days; day += 1) {
    const dateKey = new Date(Date.UTC(2026, 5, 1 + day)).toISOString().slice(0, 10)
    weights.push({ dateKey, measuredAt: `${dateKey}T07:00:00.000Z`, weightKg: startWeight + dailyChange * day, source: "manual" })
    nutrition.push({ dateKey, calories: 2_400, complete: true })
  }
  return { weights, nutrition }
}

describe("V42 adaptive expenditure", () => {
  it("uses a same-day median and ignores invalid readings", () => {
    const entries: BodyWeightEntry[] = [
      { dateKey: "2026-06-01", measuredAt: "2026-06-01T07:00:00Z", weightKg: 80, source: "manual" },
      { dateKey: "2026-06-01", measuredAt: "2026-06-01T08:00:00Z", weightKg: 82, source: "health_connect" },
      { dateKey: "2026-06-01", measuredAt: "2026-06-01T09:00:00Z", weightKg: 81, source: "manual" },
      { dateKey: "bad", measuredAt: "2026-06-01T09:00:00Z", weightKg: 0, source: "manual" },
    ]
    expect(collapseWeightDays(entries)).toHaveLength(1)
    expect(collapseWeightDays(entries)[0].weightKg).toBe(81)
  })

  it("stays calibrating before seven elapsed days", () => {
    const input = series(6)
    const state = estimateEnergyExpenditure({ dateKey: "2026-06-06", ...input, nutritionDays: input.nutrition, profileEstimate: 2_300 })
    expect(state.status).toBe("calibrating")
    expect(state.estimatedTdee).toBeNull()
  })

  it("estimates expenditure from intake and a robust weight trend", () => {
    const input = series(15, 80, -0.02)
    const state = estimateEnergyExpenditure({ dateKey: "2026-06-15", weights: input.weights, nutritionDays: input.nutrition, profileEstimate: 2_300, previousState: { estimatedTdee: 2_450 }, calculatedAt: "2026-06-15T12:00:00Z" })
    expect(state.status).toBe("adapting")
    expect(state.estimatedTdee).toBeGreaterThanOrEqual(2_450)
    expect(state.estimatedTdee).toBeLessThanOrEqual(2_525)
    expect(state.trendRateKgPerDay).toBeCloseTo(-0.02, 2)
  })

  it("limits daily target movement to 75 kcal", () => {
    const input = series(21, 80, -0.08)
    const state = estimateEnergyExpenditure({ dateKey: "2026-06-21", weights: input.weights, nutritionDays: input.nutrition, profileEstimate: 2_100, previousState: { estimatedTdee: 2_100 } })
    expect(state.estimatedTdee).toBe(2_175)
  })

  it("holds the previous estimate when current data is stale", () => {
    const input = series(14)
    const state = estimateEnergyExpenditure({ dateKey: "2026-06-22", weights: input.weights, nutritionDays: input.nutrition, profileEstimate: 2_300, previousState: { estimatedTdee: 2_350 } })
    expect(state.status).toBe("holding")
    expect(state.estimatedTdee).toBe(2_350)
  })
})
