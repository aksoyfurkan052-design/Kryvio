import { describe, expect, it } from "vitest"
import { resolveSubscriptionAccess } from "./subscriptionAccess"

const now = new Date("2026-07-21T12:00:00.000Z")

describe("subscription access", () => {
  it.each(["active", "trialing", "grace_period"] as const)("keeps a verified %s plan entitled", (status) => {
    expect(resolveSubscriptionAccess({ plan: "ultra", status, now }).plan).toBe("ultra")
  })

  it("keeps a canceled plan only until the verified period end", () => {
    expect(resolveSubscriptionAccess({ plan: "pro", status: "canceled", currentPeriodEnd: "2026-07-22T00:00:00.000Z", now }).plan).toBe("pro")
    expect(resolveSubscriptionAccess({ plan: "pro", status: "canceled", currentPeriodEnd: "2026-07-20T00:00:00.000Z", now }).plan).toBe("free")
  })

  it.each(["pending", "past_due", "on_hold", "expired", "inactive"])("does not unlock an unentitled %s subscription", (status) => {
    expect(resolveSubscriptionAccess({ plan: "ultra", status, now }).plan).toBe("free")
  })

  it("rejects unknown client-controlled plan and status values", () => {
    expect(resolveSubscriptionAccess({ plan: "ultra_by_local_storage", status: "active_by_client", now })).toEqual({ plan: "free", status: "inactive", currentPeriodEnd: undefined })
  })
})
