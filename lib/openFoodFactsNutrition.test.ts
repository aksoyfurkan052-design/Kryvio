import { describe, expect, it } from "vitest"
import { normalizeOpenFoodFactsNutrition } from "./openFoodFactsNutrition"

describe("Open Food Facts nutrition", () => {
  it("keeps all available protein-bar macros instead of only calories", () => {
    const result = normalizeOpenFoodFactsNutrition({ nutriments: {
      "energy-kcal_100g": 402,
      proteins_100g: 31,
      carbohydrates_100g: 34.5,
      fat_100g: 12,
      fiber_100g: 8.1,
      sugars_100g: 3.2,
      salt_100g: 0.44,
      calcium_100g: 0.12,
      "vitamin-b12_100g": 0.0000025,
    } })

    expect(result.amounts).toMatchObject({ calories: 402, protein: 31, carbs: 34.5, fat: 12, fiber: 8.1, sugar: 3.2, salt: 0.4 })
    expect(result.amounts.micros).toMatchObject({ calcium: 120, vitaminB12: 2.5 })
    expect(result.availableNutrients).toEqual(expect.arrayContaining(["calories", "protein", "carbs", "fat", "fiber", "sugar", "salt", "calcium", "vitaminB12"]))
  })

  it("understands the current structured nutrition response", () => {
    const result = normalizeOpenFoodFactsNutrition({ nutrition: { aggregated_set: { nutrients: {
      "energy-kcal": { value_computed: 390, unit: "kcal" },
      proteins: { value_computed: 28, unit: "g" },
      carbohydrates: { value_computed: 42, unit: "g" },
      fat: { value_computed: 9, unit: "g" },
      magnesium: { value_computed: 85, unit: "mg" },
    } } } })

    expect(result.amounts).toMatchObject({ calories: 390, protein: 28, carbs: 42, fat: 9 })
    expect(result.amounts.micros.magnesium).toBe(85)
  })

  it("does not mark absent nutrients as measured zero", () => {
    const result = normalizeOpenFoodFactsNutrition({ nutriments: { "energy-kcal_100g": 210 } })
    expect(result.availableNutrients).toEqual(["calories"])
  })
})
