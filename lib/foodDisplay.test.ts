import { describe, expect, it } from "vitest"
import { foodEntryDisplay, persistedMealDisplay } from "./foodDisplay"
import type { FoodEntry } from "./types"

const baseFood: FoodEntry = {
  id: "meal-1",
  meal: "Mittagessen",
  name: "Salatalık",
  grams: 100,
  calories: 15,
  protein: 0.7,
  carbs: 3.6,
  fat: 0.1,
  fiber: 0.5,
  sugar: 1.7,
  salt: 0.01,
  micros: {
    vitaminD: 0,
    vitaminB12: 0,
    iron: 0,
    magnesium: 0,
    calcium: 0,
    potassium: 0,
    zinc: 0,
    omega3: 0,
  },
  source: "manual",
  createdAt: "2026-07-23T08:00:00.000Z",
}

describe("food display adapters", () => {
  it("keeps user food names unchanged even when they match a system alias", () => {
    const food: FoodEntry = {
      ...baseFood,
      nutrientProfile: {
        basisGrams: 100,
        per100g: {
          calories: 15,
          protein: 0.7,
          carbs: 3.6,
          fat: 0.1,
          fiber: 0.5,
          sugar: 1.7,
          salt: 0.01,
          micros: {},
        },
        availableNutrients: ["calories"],
        source: "user_entered",
        sourceFoodId: "local:cucumber",
        sourceLabel: "Manual entry",
        quality: "user_entered",
      },
    }
    expect(foodEntryDisplay(food, "de").displayName).toBe("Salatalık")
  })

  it("resolves a persisted system reference without mutating its row", () => {
    const row = {
      id: "meal-2",
      name: "Salatalık",
      nutrition_reference: {
        source: "local",
        sourceFoodId: "local:cucumber",
      },
    }
    const snapshot = structuredClone(row)
    expect(persistedMealDisplay(row, "de").displayName).toBe("Gurke")
    expect(row).toEqual(snapshot)
  })

  it("keeps persisted provider names as their original value", () => {
    expect(persistedMealDisplay({
      name: "Salatalık Yoğurt",
      nutrition_reference: {
        source: "open_food_facts",
        sourceFoodId: "off:123",
      },
    }, "de").displayName).toBe("Salatalık Yoğurt")
  })
})
