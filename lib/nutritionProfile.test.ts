import { describe, expect, it } from "vitest"
import { nutrientProfileFromScanItem } from "@/lib/nutritionProfile"
import type { FoodScanItemV2 } from "@/lib/types"

describe("nutrition profile mapping", () => {
  it("does not present unmatched AI estimates as measured nutrients", () => {
    const profile = nutrientProfileFromScanItem({
      name: "Visible meal",
      estimatedGrams: 240,
      gramsRange: { low: 180, high: 300 },
      portionConfidence: 0.4,
      calories: 0,
      protein: 0,
      carbs: 0,
      fat: 0,
      confidence: 0.55,
      hiddenIngredientsLikely: false,
      uncertaintyReasons: ["No nutrition reference matched"],
      evidence: "visible",
      role: "mixed",
    } satisfies FoodScanItemV2)

    expect(profile.availableNutrients).toEqual([])
    expect(profile.quality).toBe("user_entered")
  })
})
