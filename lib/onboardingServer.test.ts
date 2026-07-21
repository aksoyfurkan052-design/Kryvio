import { describe, expect, it, vi } from "vitest"
import { createDefaultOnboardingDraft } from "@kryvio/core"

vi.mock("server-only", () => ({}))

import { onboardingRequestSchema } from "./onboardingServer"

describe("onboarding request validation", () => {
  const completeDraft = () => ({
    ...createDefaultOnboardingDraft("de", { name: "Test" }),
    healthDataConsent: true as const,
  })

  it("accepts the same complete draft as the shared client validator", () => {
    expect(onboardingRequestSchema.safeParse({ draft: completeDraft(), timezone: "Europe/Vienna" }).success).toBe(true)
  })

  it("rejects an under-18 calibration before any database write", () => {
    const result = onboardingRequestSchema.safeParse({ draft: { ...completeDraft(), age: 16 }, timezone: "Europe/Vienna" })
    expect(result.success).toBe(false)
    if (!result.success) expect(result.error.issues.map((issue) => issue.path.join("."))).toContain("draft.age")
  })
})
