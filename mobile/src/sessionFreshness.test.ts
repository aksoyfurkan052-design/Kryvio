import { describe, expect, it } from "vitest"
import { sessionNeedsRefresh } from "./sessionFreshness"

describe("sessionNeedsRefresh", () => {
  it("refreshes expired and nearly expired sessions", () => {
    expect(sessionNeedsRefresh({ expires_at: 900 }, 1_000)).toBe(true)
    expect(sessionNeedsRefresh({ expires_at: 1_060 }, 1_000)).toBe(true)
  })

  it("keeps sessions that remain valid beyond the refresh window", () => {
    expect(sessionNeedsRefresh({ expires_at: 1_600 }, 1_000)).toBe(false)
  })

  it("refreshes sessions without an expiry timestamp", () => {
    expect(sessionNeedsRefresh({ expires_at: undefined }, 1_000)).toBe(true)
    expect(sessionNeedsRefresh(null, 1_000)).toBe(true)
  })
})
