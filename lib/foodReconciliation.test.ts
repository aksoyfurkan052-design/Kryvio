import { describe, expect, it } from "vitest"
import { applyPersonalPortionPrior, buildNutritionFromReference, chooseClarification, normalizeFoodKey } from "@/lib/foodReconciliation"

describe("food reconciliation", () => {
  it("calculates macros deterministically from a per-100g reference", () => {
    const nutrition = buildNutritionFromReference({ calories: 165, protein: 31, carbs: 0, fat: 3.6, fiber: 0, sugar: 0, salt: 0.18 }, 180)
    expect(nutrition).toMatchObject({ calories: 297, protein: 55.8, carbs: 0, fat: 6.5 })
  })

  it("requests one useful clarification for uncertain portions", () => {
    expect(chooseClarification({ portionConfidence: 0.42, hiddenIngredientsLikely: false, itemCount: 1 })?.type).toBe("portion_size")
    expect(chooseClarification({ portionConfidence: 0.8, hiddenIngredientsLikely: true, itemCount: 2 })?.type).toBe("hidden_ingredients")
    expect(chooseClarification({ portionConfidence: 0.9, hiddenIngredientsLikely: false, itemCount: 1 })).toBeNull()
  })

  it("learns only after three confirmations and caps the adjustment", () => {
    const estimates = [
      { estimatedGrams: 100, confirmedGrams: 170 },
      { estimatedGrams: 100, confirmedGrams: 180 },
      { estimatedGrams: 100, confirmedGrams: 190 },
    ]
    expect(applyPersonalPortionPrior(100, estimates.slice(0, 2))).toBe(100)
    expect(applyPersonalPortionPrior(100, estimates)).toBe(130)
  })

  it("normalizes multilingual food labels without storing photos", () => {
    expect(normalizeFoodKey("  Hähnchen-Brust  ")).toBe("hahnchen brust")
    expect(normalizeFoodKey("TAVUK göğsü")).toBe("tavuk gogsu")
  })
})
