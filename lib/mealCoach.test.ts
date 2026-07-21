import { describe, expect, it } from "vitest"
import { mealCoachSuggestions, scoreMealFit } from "./mealCoach"
import type { FoodScanItemV2 } from "./types"

function item(overrides: Partial<FoodScanItemV2> = {}): FoodScanItemV2 {
  return {
    name: "Meal",
    estimatedGrams: 300,
    gramsRange: { low: 240, high: 360 },
    portionConfidence: 0.8,
    confidence: 0.9,
    hiddenIngredientsLikely: false,
    uncertaintyReasons: [],
    reference: { sourceFoodId: "local:meal", source: "local", sourceLabel: "Kryvio", quality: "verified", per100g: { calories: 200, protein: 10, carbs: 20, fat: 8, fiber: 2, sugar: 1, salt: 0.3 } },
    calories: 600,
    protein: 30,
    carbs: 60,
    fat: 24,
    ...overrides,
  }
}

describe("meal fit score", () => {
  it("penalizes a meal that leaves a large protein gap", () => {
    const result = scoreMealFit({ items: [item({ protein: 4 })], mealType: "Mittagessen", caloriesTarget: 2200, proteinTarget: 180, caloriesConsumed: 500, proteinConsumed: 25, trainingStatus: "planned" })
    expect(result.score).not.toBeNull()
    expect(result.score!).toBeLessThan(7)
    expect(result.reasonKeys).toContain("protein_gap")
  })

  it("rewards a balanced high-protein training meal", () => {
    const result = scoreMealFit({ items: [item({ calories: 650, protein: 48, carbs: 72, fat: 16 })], mealType: "Mittagessen", caloriesTarget: 2400, proteinTarget: 170, caloriesConsumed: 500, proteinConsumed: 35, trainingStatus: "planned", finalized: true })
    expect(result.score).not.toBeNull()
    expect(result.score!).toBeGreaterThanOrEqual(7)
    expect(result.scoreRange).toBeNull()
  })

  it("refuses a numeric score below reference coverage threshold", () => {
    const unknown = item({ reference: undefined })
    const result = scoreMealFit({ items: [unknown], mealType: "Abendessen", caloriesTarget: 2100, proteinTarget: 160, caloriesConsumed: 1000, proteinConsumed: 80, trainingStatus: "none" })
    expect(result.score).toBeNull()
    expect(result.scoreRange).toBeNull()
  })

  it("returns a range before confirmation", () => {
    const result = scoreMealFit({ items: [item()], mealType: "Mittagessen", caloriesTarget: 2200, proteinTarget: 170, caloriesConsumed: 400, proteinConsumed: 30, trainingStatus: "active" })
    expect(result.scoreRange).not.toBeNull()
    expect(result.scoreRange!.low).toBeLessThanOrEqual(result.scoreRange!.high)
    expect(result.scoreRange!.low).toBeLessThanOrEqual(result.score!)
    expect(result.scoreRange!.high).toBeGreaterThanOrEqual(result.score!)
  })

  it("adjusts training fuel expectations when recovery is low", () => {
    const result = scoreMealFit({ items: [item({ calories: 480, protein: 32, carbs: 22 })], mealType: "Mittagessen", caloriesTarget: 2200, proteinTarget: 170, caloriesConsumed: 500, proteinConsumed: 35, trainingStatus: "planned", recoveryLow: 38 })
    expect(result.reasonKeys).toContain("recovery_adjusted_fuel")
    expect(result.breakdown.training).not.toBeNull()
  })

  it("filters suggestions by diet and allergies", () => {
    expect(mealCoachSuggestions({ locale: "de", dietPreference: "vegan", allergies: [], proteinGap: 30, caloriesGap: 500 }).map((item) => item.id)).toEqual(["tofu"])
    expect(mealCoachSuggestions({ locale: "de", dietPreference: "vegetarian", allergies: ["milk"], proteinGap: 30, caloriesGap: 500 }).some((item) => item.id === "skyr")).toBe(false)
    expect(mealCoachSuggestions({ locale: "de", dietPreference: "halal", allergies: [], proteinGap: 30, caloriesGap: 500 }).some((item) => item.id === "chicken")).toBe(false)
  })
})
