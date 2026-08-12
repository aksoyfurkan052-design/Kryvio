import { describe, expect, it } from "vitest"
import {
  bodyCompositionSourceConfidence,
  bodyCompositionValueWarnings,
  buildEnergyModelSnapshot,
  calculateBmiSnapshot,
  deriveBodyComposition,
  estimateRestingEnergy,
  isEstimatedBodyCompositionSource,
  roundRestingEnergyForDisplay,
  validateBodyCompositionMeasurement,
  type BodyCompositionMeasurement,
} from "./body-composition"
import type { EnergyExpenditureState } from "./expenditure"

const measuredAt = "2026-07-31T07:00:00.000Z"

function measurement(patch: Partial<BodyCompositionMeasurement> = {}): BodyCompositionMeasurement {
  return {
    id: "measurement-1",
    accountId: "account-a",
    environment: "preview",
    bodyFatPercent: 20,
    measuredAt,
    source: "smart_scale_bia",
    deviceProvider: "QA scale",
    note: null,
    confidenceClass: "medium",
    isEstimate: true,
    requestId: "request-1234",
    idempotencyKey: "idempotency-1234",
    createdAt: measuredAt,
    updatedAt: measuredAt,
    ...patch,
  }
}

describe("body composition contract", () => {
  it("calculates BMI from real weight and height inputs", () => {
    expect(calculateBmiSnapshot({ weightKg: 81, heightCm: 180, age: 28 })).toMatchObject({ value: 25, status: "available", adultBand: "above_reference" })
  })

  it("keeps BMI unavailable when weight or height is missing", () => {
    expect(calculateBmiSnapshot({ weightKg: 81, heightCm: null, age: 28 }).status).toBe("missing_height")
    expect(calculateBmiSnapshot({ weightKg: null, heightCm: 180, age: 28 }).status).toBe("missing_weight")
  })

  it("does not apply adult BMI interpretation to minors", () => {
    expect(calculateBmiSnapshot({ weightKg: 60, heightCm: 170, age: 17 })).toMatchObject({ status: "minor_no_adult_interpretation", adultBand: null })
  })

  it("does not infer an adult BMI band when age is unavailable", () => {
    expect(calculateBmiSnapshot({ weightKg: 60, heightCm: 170, age: null })).toMatchObject({ value: 20.8, status: "age_unknown_no_adult_interpretation", adultBand: null })
  })

  it("requires a source and safe technical value", () => {
    const invalid = validateBodyCompositionMeasurement({ bodyFatPercent: 90, measuredAt, source: "" as never, requestId: "request-1234", idempotencyKey: "idempotency-1234" })
    expect(invalid.valid).toBe(false)
    expect(invalid.errors).toEqual(expect.arrayContaining(["body_fat_out_of_range", "source_required"]))
  })

  it("warns about extreme values without diagnosing them", () => {
    expect(validateBodyCompositionMeasurement({ bodyFatPercent: 4, measuredAt, source: "dexa", requestId: "request-1234", idempotencyKey: "idempotency-1234" }).warnings).toContain("extreme_low_value")
    expect(validateBodyCompositionMeasurement({ bodyFatPercent: 65, measuredAt, source: "unknown", requestId: "request-1234", idempotencyKey: "idempotency-1234" }).warnings).toEqual(expect.arrayContaining(["extreme_high_value", "unknown_source"]))
  })

  it("rejects a future-dated measurement at the domain boundary", () => {
    expect(validateBodyCompositionMeasurement({ bodyFatPercent: 20, measuredAt: "2026-08-01T08:00:00.000Z", source: "smart_scale_bia", requestId: "request-1234", idempotencyKey: "idempotency-1234" }, 28, "2026-07-31T08:00:00.000Z").errors).toContain("measurement_date_invalid")
  })

  it("exposes the same neutral value warnings to presentation", () => {
    expect(bodyCompositionValueWarnings(4)).toEqual(["extreme_low_value"])
    expect(bodyCompositionValueWarnings(65, 17)).toEqual(["extreme_high_value", "minor_conservative_mode"])
    expect(bodyCompositionValueWarnings(20)).toEqual([])
  })

  it("ranks sources for estimation without calling the rank a certification", () => {
    expect(bodyCompositionSourceConfidence("manual_estimate")).toBe("low")
    expect(bodyCompositionSourceConfidence("smart_scale_bia")).toBe("medium")
    expect(bodyCompositionSourceConfidence("smart_scale_bia", 3)).toBe("high")
    expect(bodyCompositionSourceConfidence("dexa")).toBe("high")
    expect(isEstimatedBodyCompositionSource("dexa")).toBe(false)
    expect(isEstimatedBodyCompositionSource("manual_estimate")).toBe(true)
  })

  it("derives fat and lean mass from one real measurement", () => {
    expect(deriveBodyComposition(80, measurement())).toMatchObject({ estimatedFatMassKg: 16, estimatedLeanMassKg: 64, bodyFatPercent: 20 })
  })

  it("uses the standard adult resting-energy estimate without composition", () => {
    const result = estimateRestingEnergy({ age: 30, sex: "male", heightCm: 180, weightKg: 80, calculatedAt: measuredAt })
    expect(result).toMatchObject({ estimatedKcal: 1780, standardEstimateKcal: 1780, leanMassEstimateKcal: null, method: "mifflin_st_jeor", status: "ready" })
  })

  it("marks a non-binary sex-input approximation as low confidence", () => {
    const result = estimateRestingEnergy({ age: 30, sex: "other", heightCm: 180, weightKg: 80, calculatedAt: measuredAt })
    expect(result).toMatchObject({ status: "ready", confidence: "low" })
    expect(result.reasons).toContain("sex_input_approximated")
  })

  it("cross-checks a reliable lean-mass estimate when it plausibly agrees", () => {
    const composition = deriveBodyComposition(80, measurement({ bodyFatPercent: 17, source: "dexa", confidenceClass: "high", isEstimate: false }))
    const result = estimateRestingEnergy({ age: 30, sex: "male", heightCm: 180, weightKg: 80, composition, calculatedAt: measuredAt })
    expect(result.method).toBe("mifflin_with_lean_mass_check")
    expect(result.usedInputs).toContain("lean_mass")
    expect(result.estimatedKcal).not.toBe(result.standardEstimateKcal)
  })

  it("keeps the standard model and lowers confidence when estimates disagree", () => {
    const composition = deriveBodyComposition(80, measurement({ bodyFatPercent: 65, source: "dexa", confidenceClass: "high", isEstimate: false }))
    const result = estimateRestingEnergy({ age: 30, sex: "male", heightCm: 180, weightKg: 80, composition, calculatedAt: measuredAt })
    expect(result).toMatchObject({ estimatedKcal: 1780, status: "composition_disagreement", confidence: "low" })
    expect(result.reasons).toContain("estimates_disagree")
  })

  it("does not apply the adult REE formula to minors", () => {
    expect(estimateRestingEnergy({ age: 17, sex: "male", heightCm: 175, weightKg: 70, calculatedAt: measuredAt })).toMatchObject({ estimatedKcal: null, status: "minor_conservative_mode" })
  })

  it("keeps observed expenditure authoritative over formula initialization", () => {
    const restingEnergy = estimateRestingEnergy({ age: 30, sex: "male", heightCm: 180, weightKg: 80, calculatedAt: measuredAt })
    const observed: EnergyExpenditureState = { dateKey: "2026-07-31", status: "adapting", estimatedTdee: 2450, previousTdee: 2400, trendWeightKg: 80, trendRateKgPerDay: 0, confidence: "medium", coverage: 0.8, weightDays: 10, completeNutritionDays: 10, elapsedDays: 18, reasons: [], algorithmVersion: "v42.1", calculatedAt: measuredAt }
    expect(buildEnergyModelSnapshot({ restingEnergy, observedExpenditure: observed, nutritionTargetKcal: 2300 })).toMatchObject({ authority: "observed_expenditure", nutritionTargetKcal: 2300, targetMutationRequired: false })
  })

  it("does not mutate nutrition targets after a body-composition input", () => {
    const restingEnergy = estimateRestingEnergy({ age: 30, sex: "female", heightCm: 165, weightKg: 65, composition: deriveBodyComposition(65, measurement({ bodyFatPercent: 24 })), calculatedAt: measuredAt })
    expect(buildEnergyModelSnapshot({ restingEnergy, nutritionTargetKcal: 2000 })).toMatchObject({ nutritionTargetKcal: 2000, targetMutationRequired: false })
  })

  it("rounds visible energy estimates without changing internal calculations", () => {
    expect(roundRestingEnergyForDisplay(1776)).toBe(1780)
    expect(roundRestingEnergyForDisplay(null)).toBeNull()
  })
})
