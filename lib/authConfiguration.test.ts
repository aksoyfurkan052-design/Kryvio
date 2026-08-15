import { describe, expect, it } from "vitest"
import { isEmailAuthEnabled, resolvePublicAuthMode } from "@/lib/authConfiguration"

describe("public Auth configuration", () => {
  it("keeps existing Preview and local behavior when the mode is absent", () => {
    expect(resolvePublicAuthMode()).toBe("email_and_google")
    expect(isEmailAuthEnabled()).toBe(true)
  })

  it("supports a truthful Google-only Production surface", () => {
    expect(resolvePublicAuthMode("google_only")).toBe("google_only")
    expect(isEmailAuthEnabled("google_only")).toBe(false)
  })

  it("rejects unknown modes instead of guessing", () => {
    expect(() => resolvePublicAuthMode("enabled")).toThrow("public_auth_mode_invalid")
  })
})
