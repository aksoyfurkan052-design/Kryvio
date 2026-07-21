import { describe, expect, it } from "vitest"
import { sanitizeAnalyticsProperties } from "./analyticsPrivacy"

describe("sanitizeAnalyticsProperties", () => {
  it("keeps only approved operational metadata", () => {
    expect(sanitizeAnalyticsProperties({ locale: "de", source: "today", plan: "ultra", success: true })).toEqual({ locale: "de", source: "today", plan: "ultra", success: true })
  })

  it("removes health, nutrition, free-text and profile values", () => {
    expect(sanitizeAnalyticsProperties({
      hrv: 42,
      sleep_hours: 7.2,
      weight: 82,
      meal_name: "Private meal",
      prompt_length: 90,
      safety: "urgent",
      goal: "lose_weight",
      training_days: 4,
      locale: "en",
    })).toEqual({ locale: "en" })
  })

  it("caps approved strings", () => {
    expect(String(sanitizeAnalyticsProperties({ source: "x".repeat(200) }).source)).toHaveLength(120)
  })
})
