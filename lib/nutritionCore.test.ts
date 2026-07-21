import { describe, expect, it, vi } from "vitest"
import {
  createFoodReviewDraft,
  createNutritionToday,
  hasUsableNutritionData,
  isOperationTimeout,
  nutrientProfileFromServing,
  mealConfirmationItems,
  parseNutritionDecimal,
  scaleFoodScanReference,
  scaleNutrients,
  sessionFromMfaVerification,
  updateFoodReviewGrams,
  updateFoodReviewProfile,
  withOperationDeadline,
  type NutrientAmounts,
} from "@kryvio/core"

const per100g: NutrientAmounts = {
  calories: 240,
  protein: 18,
  carbs: 24,
  fat: 8,
  fiber: 4,
  sugar: 3,
  salt: 1.1,
  micros: { calcium: 120, iron: 2.4, vitaminB12: 0.8 },
}

describe("shared nutrition core", () => {
  it("scales every available nutrient from 100 g to 200 g", () => {
    expect(scaleNutrients(per100g, 200)).toEqual({
      calories: 480,
      protein: 36,
      carbs: 48,
      fat: 16,
      fiber: 8,
      sugar: 6,
      salt: 2.2,
      micros: { calcium: 240, iron: 4.8, vitaminB12: 1.6 },
    })
  })

  it("rescales a scanned ingredient immediately when grams change", () => {
    expect(scaleFoodScanReference({
      per100g: { calories: 240, protein: 18, carbs: 24, fat: 8, fiber: 4, sugar: 3, salt: 1.1 },
      micros: per100g.micros,
    }, 200)).toMatchObject({
      calories: 480,
      protein: 36,
      carbs: 48,
      fat: 16,
      micros: { calcium: 240, iron: 4.8, vitaminB12: 1.6 },
    })
    expect(scaleFoodScanReference(null, 200)).toBeNull()
  })

  it("keeps a stable per-100g basis for non-100g provider servings", () => {
    const profile = nutrientProfileFromServing({
      servingGrams: 50,
      amounts: { ...per100g, calories: 120, protein: 9, carbs: 12, fat: 4, fiber: 2, sugar: 1.5, salt: 0.55, micros: { calcium: 60 } },
      source: "open_food_facts",
      sourceLabel: "Open Food Facts",
      quality: "good",
    })
    expect(profile.per100g.calories).toBe(240)
    expect(profile.per100g.micros.calcium).toBe(120)
  })

  it("recalculates totals after grams and per-100g corrections", () => {
    const profile = nutrientProfileFromServing({ servingGrams: 100, amounts: per100g, source: "local", sourceLabel: "Kryvio", quality: "verified" })
    const draft = createFoodReviewDraft({ id: "sandwich", name: "Sandwich", originalName: "Sandwich", mealType: "Mittagessen", grams: 100, profile })
    expect(updateFoodReviewGrams(draft, 200).totals.protein).toBe(36)
    const corrected = updateFoodReviewProfile(draft, { ...per100g, protein: 22 })
    expect(corrected.totals.protein).toBe(22)
    expect(corrected.profile.source).toBe("user_corrected")
  })

  it("marks only an explicitly corrected nutrient as available", () => {
    const profile = nutrientProfileFromServing({
      servingGrams: 100,
      amounts: { ...per100g, calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0, sugar: 0, salt: 0, micros: {} },
      availableNutrients: [],
      source: "user_entered",
      sourceLabel: "Manual review",
      quality: "user_entered",
    })
    const draft = createFoodReviewDraft({ id: "unknown", name: "Unknown meal", originalName: "Unknown meal", mealType: "Mittagessen", grams: 100, profile })
    const corrected = updateFoodReviewProfile(draft, { ...profile.per100g, protein: 20 }, "protein")
    expect(corrected.profile.availableNutrients).toEqual(["protein"])
    expect(corrected.totals.protein).toBe(20)
  })

  it("blocks unmatched AI items until a nutrient is matched or entered", () => {
    const unmatched = nutrientProfileFromServing({
      servingGrams: 100,
      amounts: { ...per100g, calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0, sugar: 0, salt: 0, micros: {} },
      availableNutrients: [],
      source: "user_entered",
      sourceLabel: "Manual estimate",
      quality: "user_entered",
    })
    expect(hasUsableNutritionData(unmatched)).toBe(false)

    const corrected = { ...unmatched, availableNutrients: ["protein" as const] }
    expect(hasUsableNutritionData(corrected)).toBe(true)
  })

  it("computes visible remaining targets without negative values", () => {
    const today = createNutritionToday(
      { calories: 2200, protein: 155, carbs: 210, fat: 70 },
      { calories: 2100, protein: 180, carbs: 220, fat: 65 },
    )
    expect(today.remaining).toEqual({ calories: 0, protein: 25, carbs: 10, fat: 0 })
  })

  it("accepts decimal commas while keeping empty fields temporary", () => {
    expect(parseNutritionDecimal("200,5")).toBe(200.5)
    expect(parseNutritionDecimal("")).toBeNull()
    expect(parseNutritionDecimal("2,0,0")).toBeNull()
  })

  it("never sends client-calculated totals in the meal confirmation contract", () => {
    const profile = nutrientProfileFromServing({ servingGrams: 100, amounts: per100g, source: "local", sourceLabel: "Kryvio", quality: "verified", referenceToken: "signed-reference" })
    const draft = createFoodReviewDraft({ id: "sandwich", name: "Sandwich", originalName: "Sandwich", mealType: "Mittagessen", grams: 200, profile })
    const item = mealConfirmationItems([draft])[0]
    expect(item).toMatchObject({ grams: 200, referenceToken: "signed-reference" })
    expect(item).not.toHaveProperty("totals")
  })
})

describe("operation deadline", () => {
  it("uses the verified AAL2 token payload directly", () => {
    const session = sessionFromMfaVerification({ access_token: "aal2-access", refresh_token: "aal2-refresh", expires_in: 3600, token_type: "bearer", user: { id: "owner" } }, 1_700_000_000_000)
    expect(session).toMatchObject({ access_token: "aal2-access", refresh_token: "aal2-refresh", expires_at: 1_700_003_600, user: { id: "owner" } })
  })

  it("returns completed operations", async () => {
    await expect(withOperationDeadline(Promise.resolve("ok"), 20)).resolves.toBe("ok")
  })

  it("rejects stalled operations with a recognizable timeout", async () => {
    vi.useFakeTimers()
    const result = withOperationDeadline(new Promise<string>(() => undefined), 100)
    const assertion = expect(result).rejects.toSatisfy(isOperationTimeout)
    await vi.advanceTimersByTimeAsync(100)
    await assertion
    vi.useRealTimers()
  })
})
