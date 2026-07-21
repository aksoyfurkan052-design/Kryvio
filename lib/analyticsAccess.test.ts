import { describe, expect, it } from "vitest"
import { resolveAnalyticsRangeAccess } from "./analyticsAccess"

describe("resolveAnalyticsRangeAccess", () => {
  it("keeps analytics unavailable on free", () => {
    expect(resolveAnalyticsRangeAccess({ plan: "free" }, "7d")).toEqual({ allowed: false, error: "upgrade_required" })
  })

  it("allows Pro through 30 days but not 90 days", () => {
    expect(resolveAnalyticsRangeAccess({ plan: "pro" }, "30d")).toEqual({ allowed: true, range: "30d" })
    expect(resolveAnalyticsRangeAccess({ plan: "pro" }, "90d")).toEqual({ allowed: false, error: "range_upgrade_required" })
  })

  it("allows Ultra through 90 days", () => {
    expect(resolveAnalyticsRangeAccess({ plan: "ultra" }, "90d")).toEqual({ allowed: true, range: "90d" })
  })
})
