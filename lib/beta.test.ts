import { describe, expect, it } from "vitest"
import { accessForMissingInvite, betaFeedbackSchema, betaPaymentsEnabled, releaseAllowsPublicAccess } from "@/lib/beta"

describe("V35 beta edge validation", () => {
  it("accepts concise categorized feedback and rejects health payloads", () => {
    expect(betaFeedbackSchema.parse({ category: "bug", message: "The timer does not resume.", platform: "android", appVersion: "35.0.0", route: "/workouts", locale: "en" })).toMatchObject({ category: "bug" })
    expect(() => betaFeedbackSchema.parse({ category: "bug", message: "x", health: { hrv: 42 } })).toThrow()
  })

  it("keeps production payments fail-closed until the paid release and provider gate are explicit", () => {
    expect(betaPaymentsEnabled({ releaseMode: "closed_beta", vercelEnv: "production", testMode: "enabled", productionMode: "enabled" })).toBe(false)
    expect(betaPaymentsEnabled({ releaseMode: "public_beta", vercelEnv: "production", productionMode: "enabled" })).toBe(false)
    expect(betaPaymentsEnabled({ releaseMode: "paid", vercelEnv: "production", productionMode: "disabled" })).toBe(false)
    expect(betaPaymentsEnabled({ releaseMode: "paid", vercelEnv: "production", productionMode: "enabled" })).toBe(true)
  })

  it("allows only explicitly enabled test billing outside production", () => {
    expect(betaPaymentsEnabled({ releaseMode: "closed_beta", vercelEnv: "preview", testMode: "enabled" })).toBe(true)
    expect(betaPaymentsEnabled({ releaseMode: "paid", vercelEnv: "preview", testMode: "disabled" })).toBe(false)
  })

  it("opens account access only for explicit public release modes", () => {
    expect(releaseAllowsPublicAccess("closed_beta")).toBe(false)
    expect(releaseAllowsPublicAccess("preview")).toBe(false)
    expect(releaseAllowsPublicAccess("public_beta")).toBe(true)
    expect(releaseAllowsPublicAccess("paid")).toBe(true)
    expect(accessForMissingInvite("closed_beta")).toMatchObject({ granted: false, source: "none" })
    expect(accessForMissingInvite("public_beta")).toEqual({ granted: true, status: "public", plan: "free", source: "public" })
  })
})

