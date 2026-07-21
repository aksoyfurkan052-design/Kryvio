import { describe, expect, it } from "vitest"
import type { HealthSignalState, RankedRecommendation } from "@kryvio/core"
import { prioritizeTodaySignals } from "./signal-priority"

function signal(key: HealthSignalState["key"], status: HealthSignalState["status"]): HealthSignalState {
  return { key, status, value: status === "current" ? 1 : null, unit: key === "sleep" ? "min" : key === "steps" ? "steps" : key === "activeEnergy" ? "kcal" : key === "weight" ? "kg" : key === "workouts" ? "sessions" : key === "hrv" ? "ms" : "bpm", source: status === "current" ? "health_connect" : null, updatedAt: null, ageHours: null, repairAction: status === "current" ? null : "sync_now" }
}

describe("prioritizeTodaySignals", () => {
  it("surfaces actionable stale or missing signals before unrelated current metrics", () => {
    const result = prioritizeTodaySignals([
      signal("hrv", "missing"),
      signal("steps", "current"),
      signal("sleep", "current"),
      signal("activeEnergy", "current"),
      signal("restingHeartRate", "stale"),
    ])

    expect(result.primary.map((item) => item.key)).toEqual(["restingHeartRate", "hrv", "sleep"])
    expect(result.secondary.map((item) => item.key)).toEqual(["steps", "activeEnergy"])
  })

  it("keeps evidence for the canonical recommendation above unrelated repair states", () => {
    const recommendation = {
      evidence: [{ signal: "sleep" }],
      missingSignals: ["hrv"],
    } as unknown as RankedRecommendation
    const result = prioritizeTodaySignals([
      signal("activeEnergy", "permission_required"),
      signal("sleep", "current"),
      signal("hrv", "missing"),
      signal("steps", "current"),
    ], 3, recommendation)

    expect(result.primary.map((item) => item.key)).toEqual(["hrv", "sleep", "activeEnergy"])
  })

  it("does not mutate the server signal order", () => {
    const signals = [signal("weight", "missing"), signal("sleep", "current")]
    prioritizeTodaySignals(signals, 1)
    expect(signals.map((item) => item.key)).toEqual(["weight", "sleep"])
  })
})
