import { describe, expect, it } from "vitest"
import { existsSync } from "node:fs"
import { resolve } from "node:path"
import { canonicalFoodVisualKeys, foodVisualCategories, resolveFoodVisual } from "@/lib/foodVisuals"

describe("food visual resolver", () => {
  it("prefers a trusted Open Food Facts product image", () => {
    expect(resolveFoodVisual({ id: "off:123", name: "Skyr", imageUrl: "https://images.openfoodfacts.org/images/products/123/front.jpg" })).toMatchObject({ kind: "product_photo", attribution: "Open Food Facts" })
  })

  it("uses an exact Kryvio portrait for canonical ingredients", () => {
    expect(resolveFoodVisual({ id: "local:chicken-breast", name: "Hähnchenbrust" })).toMatchObject({ kind: "ingredient_photo", key: "chicken" })
  })

  it("always returns a category fallback for unknown international food", () => {
    expect(resolveFoodVisual({ id: "usda:unknown", name: "Spicy vegetable stew" })).toMatchObject({ kind: "category_fallback", category: "prepared_meal", src: "/foods/categories/prepared_meal.webp" })
  })

  it("ships every canonical portrait and category fallback", () => {
    for (const key of canonicalFoodVisualKeys) expect(existsSync(resolve("public", "foods", "ingredients", `${key}.webp`)), key).toBe(true)
    for (const category of foodVisualCategories) expect(existsSync(resolve("public", "foods", "categories", `${category}.webp`)), category).toBe(true)
  })
})
