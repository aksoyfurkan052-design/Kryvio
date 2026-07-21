import { describe, expect, it } from "vitest"
import { calculateOnboardingTargets, createDefaultOnboardingDraft, hasCompleteCalibration, validateOnboardingDraft, validateOnboardingStep } from "./personalization"
import { createNutritionTodayV4 } from "./nutrition"

describe("V40 personal calibration", () => {
  it("calculates a deterministic first plan from explicit answers", () => {
    const draft = { ...createDefaultOnboardingDraft("de"), name: "Test", goal: "Performance" as const, age: 30, sex: "male" as const, heightCm: 180, weightKg: 80, targetWeightKg: 80, activityLevel: "medium" as const }
    expect(calculateOnboardingTargets(draft)).toMatchObject({ baseBmr: 1780, caloriesTarget: 2710, proteinTarget: 144, fatTarget: 64, carbsTarget: 390 })
  })

  it("starts explicit health-data consent disabled", () => {
    expect(createDefaultOnboardingDraft("de").healthDataConsent).toBe(false)
  })

  it("blocks an invalid legacy age before the plan is submitted", () => {
    const draft = { ...createDefaultOnboardingDraft("de", { name: "Test" }), healthDataConsent: true, age: 0 }
    expect(validateOnboardingStep(draft, 1)).toContain("age")
    expect(validateOnboardingDraft(draft)).toMatchObject({ valid: false, firstInvalidStep: 1 })
  })

  it("accepts a complete calibration draft", () => {
    const draft = { ...createDefaultOnboardingDraft("de", { name: "Test" }), healthDataConsent: true }
    expect(validateOnboardingDraft(draft)).toEqual({ valid: true, firstInvalidStep: -1, invalidFields: [] })
  })

  it("repairs legacy profiles that claim onboarding without usable targets", () => {
    expect(hasCompleteCalibration({ onboarding_done: true, age: 30, height_cm: 0, weight_kg: 90, calories_target: 0, protein_target: 0, training_days_per_week: 3 })).toBe(false)
    expect(hasCompleteCalibration({ onboarding_done: true, age: 30, height_cm: 180, weight_kg: 90, calories_target: 2_400, protein_target: 180, training_days_per_week: 3 })).toBe(true)
  })

  it("never turns missing micronutrients into zero", () => {
    const today = createNutritionTodayV4(
      { calories: 400, protein: 30, carbs: 45, fat: 10 },
      { calories: 2200, protein: 160, carbs: 250, fat: 70 },
      [{ micros: { iron: 4, vitaminD: 1 }, availableNutrients: ["iron", "vitaminD"] }],
      "2026-07-12T12:00:00.000Z",
    )
    expect(today.version).toBe(4)
    expect(today.microCoverage).toBe(0.25)
    expect(today.micronutrients.find((item) => item.key === "iron")?.consumed).toBe(4)
    expect(today.micronutrients.find((item) => item.key === "calcium")?.consumed).toBeNull()
    expect(today.micronutrients.find((item) => item.key === "calcium")?.status).toBe("unavailable")
  })

  it("marks a reference as met only from available food data", () => {
    const today = createNutritionTodayV4(
      { calories: 0, protein: 0, carbs: 0, fat: 0 },
      { calories: 0, protein: 0, carbs: 0, fat: 0 },
      [{ micros: { vitaminB12: 2.8 }, availableNutrients: ["vitaminB12"] }],
    )
    expect(today.micronutrients.find((item) => item.key === "vitaminB12")?.status).toBe("target_met")
  })

  it("normalizes provider micronutrient aliases without inventing missing values", () => {
    const today = createNutritionTodayV4(
      { calories: 300, protein: 20, carbs: 30, fat: 10 },
      { calories: 2_000, protein: 140, carbs: 220, fat: 70 },
      [{
        micros: { vitamin_d: 2.5, vitamin_b12: 1.2, magnesium_mg: 90 },
        availableNutrients: ["vitamin_d", "vitamin_b12", "magnesium_mg"],
      }],
    )

    expect(today.micronutrients.find((item) => item.key === "vitaminD")?.consumed).toBe(2.5)
    expect(today.micronutrients.find((item) => item.key === "vitaminB12")?.consumed).toBe(1.2)
    expect(today.micronutrients.find((item) => item.key === "magnesium")?.consumed).toBe(90)
    expect(today.micronutrients.find((item) => item.key === "iron")?.consumed).toBeNull()
    expect(today.microCoverageStatus).toBe("partial")
  })
})
