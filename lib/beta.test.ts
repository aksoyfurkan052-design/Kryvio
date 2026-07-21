import { describe, expect, it } from "vitest"
import { betaFeedbackSchema, betaPaymentsEnabled } from "@/lib/beta"

describe("V35 beta edge validation", () => {
  it("accepts concise categorized feedback and rejects health payloads", () => {
    expect(betaFeedbackSchema.parse({ category: "bug", message: "The timer does not resume.", platform: "android", appVersion: "35.0.0", route: "/workouts", locale: "en" })).toMatchObject({ category: "bug" })
    expect(() => betaFeedbackSchema.parse({ category: "bug", message: "x", health: { hrv: 42 } })).toThrow()
  })

  it("keeps production payments locked during closed beta", () => {
    expect(betaPaymentsEnabled({ betaMode: "closed", vercelEnv: "production", stripeTestMode: "enabled" })).toBe(false)
    expect(betaPaymentsEnabled({ betaMode: "closed", vercelEnv: "preview", stripeTestMode: "enabled" })).toBe(true)
    expect(betaPaymentsEnabled({ betaMode: "open", vercelEnv: "production", stripeTestMode: "disabled" })).toBe(true)
  })
})

