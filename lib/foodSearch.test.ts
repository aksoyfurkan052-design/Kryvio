import { describe, expect, it } from "vitest"
import { normalizeOpenFoodFacts, normalizeUsdaFoods, rankAndDedupeFoods, searchLocalFoods } from "@/lib/foodSearch"
import { foodSearchDisplay, persistedMealDisplay } from "@/lib/foodDisplay"
import { reviewDraftFromSearchResult } from "@/lib/nutritionProfile"

describe("global food search", () => {
  it("finds localized staples across German, English and Turkish aliases", () => {
    expect(searchLocalFoods("Hähnchen", "de")[0]?.id).toBe("local:chicken-breast")
    expect(searchLocalFoods("chicken", "en")[0]?.id).toBe("local:chicken-breast")
    expect(searchLocalFoods("tavuk", "tr")[0]?.id).toBe("local:chicken-breast")
  })

  it("resolves common visible scan components without external providers", () => {
    expect(searchLocalFoods("ground beef", "en")[0]?.id).toBe("local:ground-beef")
    expect(searchLocalFoods("Tomate", "de")[0]?.id).toBe("local:tomato")
    expect(searchLocalFoods("jambon", "tr")[0]?.id).toBe("local:deli-ham")
  })

  it("normalizes Open Food Facts nutrient values per 100 grams", () => {
    const [result] = normalizeOpenFoodFacts([{ code: "4001", product_name: "Protein Yogurt", brands: "Example", completeness: 0.8, nutriments: { "energy-kcal_100g": 72, proteins_100g: 10, carbohydrates_100g: 5, fat_100g: 1.2, salt_100g: 0.1 } }], "en", "global")
    expect(result).toMatchObject({ barcode: "4001", calories: 72, protein: 10, quality: "good", group: "brands" })
  })

  it("retains the provider original and displays only a structured localized alias", () => {
    const [result] = normalizeOpenFoodFacts([{
      code: "4003",
      product_name: "Salatalık Yoğurt",
      product_name_de: "Gurkenjoghurt",
      completeness: 0.8,
      nutriments: { "energy-kcal_100g": 72, proteins_100g: 10 },
    }], "de", "global")

    expect(result.name).toBe("Salatalık Yoğurt")
    expect(foodSearchDisplay(result, "de")).toMatchObject({
      displayName: "Gurkenjoghurt",
      originalName: "Salatalık Yoğurt",
      aliasApplied: true,
    })
    expect(foodSearchDisplay(result, "en").displayName).toBe("Salatalık Yoğurt")
    expect(reviewDraftFromSearchResult(result, "Mittagessen")).toMatchObject({
      name: "Salatalık Yoğurt",
      originalName: "Salatalık Yoğurt",
    })
  })

  it("uses the same system alias for search and a persisted timeline row", () => {
    const search = searchLocalFoods("salatalik", "de")[0]
    const timeline = persistedMealDisplay({
      name: "Salatalık",
      nutrition_reference: {
        source: "local",
        sourceFoodId: "local:cucumber",
      },
    }, "de")

    expect(foodSearchDisplay(search, "de").displayName).toBe("Gurke")
    expect(timeline.displayName).toBe("Gurke")
  })

  it("keeps barcode macros and measured micros in the review profile", () => {
    const [result] = normalizeOpenFoodFacts([{ code: "4002", product_name: "Protein Bar", completeness: 0.92, nutriments: {
      "energy-kcal_100g": 402,
      proteins_100g: 31,
      carbohydrates_100g: 34.5,
      fat_100g: 12,
      fiber_100g: 8.1,
      sugars_100g: 3.2,
      calcium_100g: 0.12,
    } }], "en", "global")

    expect(result.nutrientProfile?.per100g).toMatchObject({ calories: 402, protein: 31, carbs: 34.5, fat: 12, fiber: 8.1, sugar: 3.2 })
    expect(result.nutrientProfile?.per100g.micros.calcium).toBe(120)
    expect(result.nutrientProfile?.availableNutrients).toEqual(expect.arrayContaining(["protein", "carbs", "fat", "fiber", "sugar", "calcium"]))
  })

  it("converts USDA sodium milligrams into salt grams", () => {
    const [result] = normalizeUsdaFoods([{ fdcId: 1, description: "plain yogurt", foodNutrients: [
      { nutrientName: "Energy", nutrientNumber: "208", value: 60 },
      { nutrientName: "Protein", nutrientNumber: "203", value: 10 },
      { nutrientName: "Sodium, Na", nutrientNumber: "307", value: 120 },
      { nutrientName: "Carbohydrate, by difference", nutrientNumber: "205", value: 4 },
      { nutrientName: "Total lipid (fat)", nutrientNumber: "204", value: 0.5 },
      { nutrientName: "Fiber, total dietary", nutrientNumber: "291", value: 0 },
    ] }], "en", "us")
    expect(result.salt).toBe(0.3)
    expect(result.source).toBe("usda")
  })

  it("deduplicates identical barcodes and prioritizes verified local foods", () => {
    const local = searchLocalFoods("banana", "en")[0]
    const ranked = rankAndDedupeFoods([local, { ...local, source: "open_food_facts", quality: "limited" }], "banana", "en")
    expect(ranked).toHaveLength(1)
    expect(ranked[0].source).toBe("local")
  })
})
