import { describe, expect, it } from "vitest"
import { normalizeDetectedFoodComponents, visibleComponentsForReconciliation } from "@/lib/foodEvidence"

describe("food component evidence", () => {
  it("keeps visible tomato and beef but withholds assumed oil", () => {
    const items = visibleComponentsForReconciliation([
      { name: "Tomato base", role: "plant" },
      { name: "Ground beef", role: "protein" },
      { name: "Olive oil", role: "fat" },
    ], { ingredientKey: "added_oil" })

    expect(items.map((item) => item.name)).toEqual(["Tomato base", "Ground beef"])
  })

  it("does not remove a visible fat source when no hidden assumption exists", () => {
    const items = visibleComponentsForReconciliation([{ name: "Avocado", role: "fat" }], null)
    expect(items).toHaveLength(1)
  })

  it("drops negligible seasonings and normalizes editable portions to at least one gram", () => {
    const items = normalizeDetectedFoodComponents([
      { name: "Black pepper", role: "mixed", estimatedGrams: 1, minGrams: 0.5, maxGrams: 2 },
      { name: "Chicken breast", role: "protein", estimatedGrams: 0.8, minGrams: 0.4, maxGrams: 2 },
    ], null)

    expect(items).toEqual([
      { name: "Chicken breast", role: "protein", estimatedGrams: 1, minGrams: 1, maxGrams: 2 },
    ])
  })
})
