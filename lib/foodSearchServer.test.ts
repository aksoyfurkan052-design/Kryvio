import { describe, expect, it } from "vitest"
import { buildNutritionLookupQueries, canonicalStapleFoodName, findNutritionReference } from "./foodSearchServer"

describe("nutrition lookup queries", () => {
  it("keeps the localized label and adds a canonical database term", () => {
    expect(buildNutritionLookupQueries("Tomatensuppe", ["tomato soup"])).toEqual(["Tomatensuppe", "tomato soup"])
    expect(buildNutritionLookupQueries("Tavuk göğsü")).toEqual(["Tavuk göğsü", "chicken breast"])
  })

  it("deduplicates model and dictionary canonical names", () => {
    expect(buildNutritionLookupQueries("Hackfleisch", ["ground beef", "ground beef"])).toEqual(["Hackfleisch", "ground beef"])
  })

  it("adds a canonical provider query when the model omits it", () => {
    expect(buildNutritionLookupQueries("Paprika")).toEqual(["Paprika", "bell pepper"])
    expect(buildNutritionLookupQueries("Schinken")).toEqual(["Schinken", "ham"])
  })

  it("maps neutral scan descriptions to verified cooked staples", async () => {
    expect(canonicalStapleFoodName("Grilled Chicken Breast")).toBe("chicken breast")
    expect(canonicalStapleFoodName("Grilled Chicken")).toBe("chicken breast")
    expect(canonicalStapleFoodName("Cooked White Rice")).toBe("rice")

    const chicken = await findNutritionReference("Grilled Chicken Breast", "en")
    const genericChicken = await findNutritionReference("Grilled Chicken", "en")
    const rice = await findNutritionReference("White Rice", "en")

    expect(chicken).toMatchObject({ id: "local:chicken-breast", protein: 31, carbs: 0, quality: "verified" })
    expect(genericChicken).toMatchObject({ id: "local:chicken-breast", protein: 31, carbs: 0, quality: "verified" })
    expect(rice).toMatchObject({ id: "local:white-rice", calories: 121, carbs: 25.2, quality: "verified" })
  })

  it("does not collapse materially different prepared foods into plain staples", () => {
    expect(canonicalStapleFoodName("Fried chicken breast")).toBe("")
    expect(canonicalStapleFoodName("Chicken breast protein bar")).toBe("")
    expect(canonicalStapleFoodName("Creamy tomato soup")).toBe("")
  })
})
