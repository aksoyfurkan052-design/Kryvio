import { existsSync } from "node:fs"
import { join } from "node:path"
import { describe, expect, it } from "vitest"
import { getRecipeDetail, getRecipePreviews } from "@/lib/recipeCatalog"

describe("premium recipe catalog", () => {
  it("ships one real asset and deterministic macros for every recipe", () => {
    const recipes = getRecipePreviews("de", "pro")

    expect(recipes).toHaveLength(30)
    expect(new Set(recipes.map((recipe) => recipe.image)).size).toBe(30)

    for (const recipe of recipes) {
      expect(recipe.image).toBe(`/recipes/${recipe.slug}.png`)
      expect(existsSync(join(process.cwd(), "public", recipe.image))).toBe(true)
      expect(recipe.calories).toBeGreaterThan(0)
      expect(recipe.protein).toBeGreaterThan(0)
      expect(recipe.servings).toBeGreaterThan(0)
      expect(recipe.locked).toBe(false)
      expect(getRecipeDetail("de", recipe.slug)?.calories).toBe(recipe.calories)
    }
  })

  it("keeps recipe details locked for free accounts", () => {
    expect(getRecipePreviews("en", "free").every((recipe) => recipe.locked)).toBe(true)
  })
})
