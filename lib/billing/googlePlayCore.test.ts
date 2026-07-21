import { describe, expect, it } from "vitest"
import { billingPlanForGoogleProduct, mapGoogleSubscriptionState } from "./googlePlayCore"

describe("Google Play billing mapping", () => {
  it("maps only known product identifiers", () => {
    expect(billingPlanForGoogleProduct("kryvio_pro")).toBe("pro")
    expect(billingPlanForGoogleProduct("kryvio_ultra")).toBe("ultra")
    expect(billingPlanForGoogleProduct("copied_product")).toBeNull()
  })

  it("keeps active and grace-period subscriptions entitled", () => {
    expect(mapGoogleSubscriptionState("SUBSCRIPTION_STATE_ACTIVE")).toEqual({ status: "active", entitled: true })
    expect(mapGoogleSubscriptionState("SUBSCRIPTION_STATE_IN_GRACE_PERIOD")).toEqual({ status: "grace_period", entitled: true })
  })

  it("keeps a canceled subscription entitled only until its verified expiry", () => {
    expect(mapGoogleSubscriptionState("SUBSCRIPTION_STATE_CANCELED", "2026-07-20T00:00:00.000Z", new Date("2026-07-17T00:00:00.000Z"))).toEqual({ status: "canceled", entitled: true })
    expect(mapGoogleSubscriptionState("SUBSCRIPTION_STATE_CANCELED", "2026-07-16T00:00:00.000Z", new Date("2026-07-17T00:00:00.000Z"))).toEqual({ status: "canceled", entitled: false })
  })

  it("does not unlock pending, held or expired purchases", () => {
    expect(mapGoogleSubscriptionState("SUBSCRIPTION_STATE_PENDING").entitled).toBe(false)
    expect(mapGoogleSubscriptionState("SUBSCRIPTION_STATE_ON_HOLD").entitled).toBe(false)
    expect(mapGoogleSubscriptionState("SUBSCRIPTION_STATE_EXPIRED").entitled).toBe(false)
  })
})
