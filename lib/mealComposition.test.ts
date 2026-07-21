import { describe, expect, it } from "vitest"
import { buildMealCompositionInsights } from "@/lib/mealComposition"

describe("meal composition insights", () => {
  it("flags a confirmed oil-rich tomato soup without changing the meal-fit score", () => {
    const insights = buildMealCompositionInsights({
      locale: "de",
      items: [
        { name: "Tomatenbasis", grams: 300, calories: 90, protein: 4, fiber: 4, sourceFoodId: "usda:tomato-soup" },
        { name: "Rinderhackfleisch", grams: 100, calories: 210, protein: 26, fiber: 0, sourceFoodId: "usda:ground-beef" },
        { name: "Olivenöl", grams: 15, calories: 133, protein: 0, fiber: 0, sourceFoodId: "local:olive-oil" },
      ],
    })

    expect(insights.some((item) => item.key === "high_added_oil" && item.tone === "caution")).toBe(true)
    expect(insights.some((item) => item.key === "protein_present")).toBe(true)
  })

  it("does not invent an oil warning when oil was not confirmed", () => {
    const insights = buildMealCompositionInsights({
      locale: "en",
      items: [{ name: "Tomato soup", grams: 350, calories: 140, protein: 5, fiber: 4, sourceFoodId: "usda:tomato-soup" }],
    })

    expect(insights.some((item) => item.key === "high_added_oil")).toBe(false)
  })
})
