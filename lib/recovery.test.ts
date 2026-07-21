import { describe, expect, it } from "vitest"
import { initialState } from "@/lib/demo"
import { mifflinStJeor, preciseGoalCalories } from "@/lib/body"
import { buildAdaptiveEnergyPlan, buildRecoveryState } from "@/lib/recovery"
import type { DailyCheckIn, HealthDailySummary } from "@/lib/types"

const profile = {
  ...initialState.user,
  age: 28,
  heightCm: 182,
  weightKg: 84,
  targetWeightKg: 80,
  activityLevel: "medium" as const,
  goal: "Recomp" as const,
  sleepGoalHours: 8,
}

function summary(dateKey: string, overrides: Partial<HealthDailySummary> = {}): HealthDailySummary {
  return {
    id: `health-${dateKey}`,
    dateKey,
    source: "healthkit",
    timezone: "Europe/Vienna",
    steps: 8_000,
    activeEnergyKcal: 400,
    sleepMinutes: 480,
    deepSleepMinutes: 90,
    remSleepMinutes: 100,
    hrvMs: 50,
    hrvMethod: "sdnn",
    restingHeartRate: 56,
    workoutLoad: 0,
    coverage: 0.9,
    sourceUpdatedAt: new Date().toISOString(),
    createdAt: new Date().toISOString(),
    ...overrides,
  }
}

function checkIn(dateKey: string, overrides: Partial<DailyCheckIn> = {}): DailyCheckIn {
  return {
    id: `checkin-${dateKey}`,
    dateKey,
    sleepHours: 8,
    energy: 4,
    stress: 2,
    soreness: 2,
    notes: "",
    source: "manual",
    createdAt: `${dateKey}T07:00:00.000Z`,
    ...overrides,
  }
}

describe("recovery engine", () => {
  it("keeps resting energy stable and only adds verified activity", () => {
    const dateKey = new Date().toISOString().slice(0, 10)
    const plan = buildAdaptiveEnergyPlan(
      profile,
      [summary(dateKey, { activeEnergyKcal: 900 })],
      [checkIn(dateKey)],
      [],
      initialState.settings,
    )

    expect(plan.baseBmr).toBe(mifflinStJeor(profile))
    expect(plan.morningTarget).toBe(preciseGoalCalories(profile))
    expect(plan.currentTarget).toBeGreaterThanOrEqual(plan.morningTarget)
    expect(plan.activityAddition).toBeLessThanOrEqual(600)
  })

  it("personalizes HRV and resting heart rate after seven baseline days", () => {
    const current = "2026-07-01"
    const history = Array.from({ length: 8 }, (_, index) => {
      const date = new Date(`${current}T12:00:00`)
      date.setDate(date.getDate() - index)
      return summary(date.toISOString().slice(0, 10), { hrvMs: index === 0 ? 58 : 50, restingHeartRate: index === 0 ? 53 : 56 })
    })
    const recovery = buildRecoveryState(profile, history, [checkIn(current)], current)

    expect(recovery.personalized).toBe(true)
    expect(recovery.baselineDays).toBeGreaterThanOrEqual(7)
    expect(recovery.signalScores.hrv).toBeGreaterThan(70)
    expect(recovery.signalScores.restingHeartRate).toBeGreaterThan(70)
  })

  it("carries recovery debt for 48 hours", () => {
    const current = "2026-07-01"
    const recovery = buildRecoveryState(profile, [], [
      checkIn(current),
      checkIn("2026-06-30", { sleepHours: 4.5, energy: 1, stress: 5, soreness: 5 }),
      checkIn("2026-06-29", { sleepHours: 5, energy: 2, stress: 5, soreness: 4 }),
    ], current)

    expect(recovery.carryover).toBeGreaterThan(0)
    expect(recovery.readiness).toBeLessThan(80)
  })

  it("marks sparse input as low confidence instead of inventing precision", () => {
    const recovery = buildRecoveryState(profile, [], [], "2026-07-01")
    expect(recovery.readiness).toBeNull()
    expect(recovery.readinessRange).toBeNull()
    expect(recovery.insufficientData).toBe(true)
    expect(recovery.confidence).toBe(0)
    expect(recovery.confidenceLevel).toBe("low")
    expect(recovery.missingSignals).toEqual(["sleep", "hrv", "restingHeartRate", "energy", "stress", "soreness"])
    expect(recovery.personalized).toBe(false)
  })

  it("uses a manual check-in without pretending objective coverage", () => {
    const recovery = buildRecoveryState(profile, [], [checkIn("2026-07-01")], "2026-07-01")

    expect(recovery.readinessRange).not.toBeNull()
    expect(recovery.insufficientData).toBe(false)
    expect(recovery.confidenceLevel).toBe("low")
    expect(recovery.missingSignals).toContain("hrv")
    expect(recovery.missingSignals).toContain("restingHeartRate")
    expect(recovery.readinessRange!.high - recovery.readinessRange!.low).toBeGreaterThanOrEqual(18)
  })

  it("returns an uncertainty range that narrows as confidence improves", () => {
    const current = "2026-07-01"
    const sparse = buildRecoveryState(profile, [summary(current, { hrvMs: null, restingHeartRate: null })], [], current)
    const history = Array.from({ length: 10 }, (_, index) => {
      const date = new Date(`${current}T12:00:00`)
      date.setDate(date.getDate() - index)
      return summary(date.toISOString().slice(0, 10), { hrvMs: index === 0 ? 52 : 50, restingHeartRate: index === 0 ? 55 : 56 })
    })
    const personalized = buildRecoveryState(profile, history, [checkIn(current)], current)

    expect(sparse.readinessRange).not.toBeNull()
    expect(personalized.readinessRange).not.toBeNull()
    expect((personalized.readinessRange!.high - personalized.readinessRange!.low)).toBeLessThan(
      sparse.readinessRange!.high - sparse.readinessRange!.low,
    )
    expect(personalized.inputCoverage).toBeGreaterThan(sparse.inputCoverage)
  })

  it("keeps incompatible HRV methods out of the personal baseline", () => {
    const current = "2026-07-01"
    const history = Array.from({ length: 9 }, (_, index) => {
      const date = new Date(`${current}T12:00:00`)
      date.setDate(date.getDate() - index)
      return summary(date.toISOString().slice(0, 10), {
        hrvMethod: index === 0 ? "sdnn" : "rmssd",
        hrvMs: 50,
        restingHeartRate: null,
      })
    })

    const recovery = buildRecoveryState(profile, history, [], current)
    expect(recovery.signalScores.hrv).toBeUndefined()
    expect(recovery.personalized).toBe(false)
  })
})
