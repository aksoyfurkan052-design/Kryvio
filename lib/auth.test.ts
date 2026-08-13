import { describe, expect, it } from "vitest"
import { mapAuthError, resolvePostAuthDestination, sanitizeNextPath } from "@/lib/auth"

describe("sanitizeNextPath", () => {
  it("keeps supported internal app routes", () => {
    expect(sanitizeNextPath("/nutrition?meal=lunch#today")).toBe("/nutrition?meal=lunch#today")
    expect(sanitizeNextPath("/dashboard")).toBe("/dashboard")
    expect(sanitizeNextPath("/workouts?session=active")).toBe("/workouts?session=active")
  })

  it("rejects external, protocol-relative, auth, and unknown routes", () => {
    expect(sanitizeNextPath("https://evil.example/dashboard")).toBeNull()
    expect(sanitizeNextPath("//evil.example/dashboard")).toBeNull()
    expect(sanitizeNextPath("/login?next=/dashboard")).toBeNull()
    expect(sanitizeNextPath("/auth/callback")).toBeNull()
    expect(sanitizeNextPath("/developer")).toBeNull()
    expect(sanitizeNextPath("/launch")).toBeNull()
    expect(sanitizeNextPath("/unknown")).toBeNull()
    expect(sanitizeNextPath("/dashboard\\evil")).toBeNull()
  })
})

describe("mapAuthError", () => {
  it.each([
    [{ code: "invalid_credentials" }, "invalid_credentials"],
    [{ code: "email_not_confirmed" }, "email_not_confirmed"],
    [{ status: 429 }, "rate_limited"],
    [{ code: "otp_expired" }, "expired_link"],
    [{ code: "access_denied" }, "oauth_cancelled"],
    [{ message: "Failed to fetch" }, "network"],
    [{ code: "weak_password" }, "weak_password"],
    [{ code: "user_already_exists" }, "email_in_use"],
  ] as const)("maps %o to %s", (error, expected) => {
    expect(mapAuthError(error)).toBe(expected)
  })

  it("does not leak unknown provider messages into UI codes", () => {
    expect(mapAuthError({ message: "provider internal stack detail" })).toBe("unknown")
  })
})

describe("resolvePostAuthDestination", () => {
  it("always routes recovery to password update", () => {
    expect(resolvePostAuthDestination({ flow: "recovery", next: "/nutrition", profileExists: true, onboardingDone: true })).toBe("/auth/update-password")
  })

  it("routes missing and incomplete profiles to onboarding", () => {
    expect(resolvePostAuthDestination({ profileExists: false, onboardingDone: false, next: "/nutrition" })).toBe("/onboarding")
    expect(resolvePostAuthDestination({ profileExists: true, onboardingDone: false, next: "/nutrition" })).toBe("/onboarding")
  })

  it("returns completed profiles to a safe deep link", () => {
    expect(resolvePostAuthDestination({ profileExists: true, onboardingDone: true, next: "/nutrition?meal=lunch" })).toBe("/nutrition?meal=lunch")
  })

  it("falls back completed profiles to Today", () => {
    expect(resolvePostAuthDestination({ profileExists: true, onboardingDone: true, next: "https://evil.example" })).toBe("/dashboard")
    expect(resolvePostAuthDestination({ profileExists: true, onboardingDone: true })).toBe("/dashboard")
  })
})
