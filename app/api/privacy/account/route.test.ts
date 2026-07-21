import { describe, expect, it } from "vitest"
import { hasRecentAuthentication } from "@/lib/accountDeletion"

describe("account deletion reauthentication", () => {
  const now = Date.parse("2026-07-21T10:00:00.000Z")

  it("accepts a sign-in within the destructive-operation window", () => {
    expect(hasRecentAuthentication("2026-07-21T09:50:00.000Z", now)).toBe(true)
  })

  it("rejects old, missing and future sign-ins", () => {
    expect(hasRecentAuthentication("2026-07-21T09:44:59.000Z", now)).toBe(false)
    expect(hasRecentAuthentication(null, now)).toBe(false)
    expect(hasRecentAuthentication("2026-07-21T10:00:01.000Z", now)).toBe(false)
  })
})
