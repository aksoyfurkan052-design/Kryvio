import { describe, expect, it, vi } from "vitest"

vi.mock("server-only", () => ({}))

import { buildBodyCompositionTruth } from "./bodyTrainingTruthServer"

const now = "2026-07-31T10:00:00.000Z"

describe("body and training Product Truth integration", () => {
  it("builds BMI and resting energy only from real profile and weight values", () => {
    const truth = buildBodyCompositionTruth({
      schemaAvailable: false,
      profile: { age: 30, sex: "male", height_cm: 180, calories_target: 2300 },
      latestWeight: { id: "weight-1", dateKey: "2026-07-31", measuredAt: now, weightKg: 80, source: "manual", sourceRecordId: null },
      currentMeasurement: null,
      observedExpenditure: null,
      calculatedAt: now,
    })
    expect(truth.bmi).toMatchObject({ status: "available", value: 24.7 })
    expect(truth.energyModel).toMatchObject({ authority: "profile_estimate", nutritionTargetKcal: 2300, targetMutationRequired: false })
    expect(truth.schemaAvailable).toBe(false)
  })

  it("does not fabricate BMI, composition, or adult REE when inputs are missing", () => {
    const truth = buildBodyCompositionTruth({ schemaAvailable: true, profile: null, latestWeight: null, currentMeasurement: null, observedExpenditure: null, calculatedAt: now })
    expect(truth.bmi.status).toBe("missing_height")
    expect(truth.derived).toBeNull()
    expect(truth.energyModel.authority).toBe("unavailable")
  })

  it("keeps observed expenditure authoritative and never mutates the nutrition target", () => {
    const truth = buildBodyCompositionTruth({
      schemaAvailable: true,
      profile: { age: 30, sex: "female", height_cm: 165, calories_target: 2000 },
      latestWeight: { id: "weight-1", dateKey: "2026-07-31", measuredAt: now, weightKg: 65, source: "manual", sourceRecordId: null },
      currentMeasurement: null,
      observedExpenditure: { dateKey: "2026-07-31", status: "adapting", estimatedTdee: 2200, previousTdee: 2150, trendWeightKg: 65, trendRateKgPerDay: 0, confidence: "medium", coverage: 0.8, weightDays: 8, completeNutritionDays: 8, elapsedDays: 15, reasons: [], algorithmVersion: "v42.1", calculatedAt: now },
      calculatedAt: now,
    })
    expect(truth.energyModel).toMatchObject({ authority: "observed_expenditure", nutritionTargetKcal: 2000, targetMutationRequired: false })
  })
})
