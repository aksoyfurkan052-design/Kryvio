import { describe, expect, it } from "vitest"
import {
  buildUsageConsumptionInput,
  normalizeUsageEnvironment,
  resolveRuntimeUsageEnvironment,
} from "./usagePolicy"

describe("AI usage consumption input", () => {
  it("uses the account-local day instead of the UTC day for Free Food Scan", () => {
    expect(buildUsageConsumptionInput({
      userId: "11111111-1111-4111-8111-111111111111",
      plan: "free",
      kind: "food_scan",
      requestId: "22222222-2222-4222-8222-222222222222",
      timeZone: "Europe/Vienna",
      now: "2026-07-21T22:30:00.000Z",
      environment: "preview",
    })).toMatchObject({
      p_policy_mode: "daily_limit",
      p_daily_limit: 3,
      p_monthly_limit: null,
      p_day_key: "2026-07-22",
      p_environment_key: "preview",
    })
  })

  it("keeps Ultra fair use separate from a normal quota", () => {
    expect(buildUsageConsumptionInput({
      userId: "11111111-1111-4111-8111-111111111111",
      plan: "ultra",
      kind: "food_scan",
      requestId: "22222222-2222-4222-8222-222222222222",
      timeZone: "UTC",
      now: "2026-07-21T12:00:00.000Z",
      environment: "production",
    })).toMatchObject({
      p_policy_mode: "fair_use_unlimited",
      p_daily_limit: null,
      p_monthly_limit: null,
      p_environment_key: "production",
    })
  })

  it("does not create a consumption request for a gated analysis", () => {
    expect(buildUsageConsumptionInput({
      userId: "11111111-1111-4111-8111-111111111111",
      plan: "pro",
      kind: "coach",
      requestId: "22222222-2222-4222-8222-222222222222",
      timeZone: "UTC",
      now: "2026-07-21T12:00:00.000Z",
      environment: "production",
    })).toBeNull()
  })

  it("normalizes environment scopes", () => {
    expect(normalizeUsageEnvironment("preview")).toBe("preview")
    expect(normalizeUsageEnvironment("anything-secret")).toBe("local")
  })

  it("binds runtime environments to trusted process state and fails closed", () => {
    expect(resolveRuntimeUsageEnvironment({ VERCEL_ENV: "preview", NODE_ENV: "production" })).toBe("preview")
    expect(resolveRuntimeUsageEnvironment({ VERCEL_ENV: "production", NODE_ENV: "production" })).toBe("production")
    expect(resolveRuntimeUsageEnvironment({ VERCEL_ENV: "unknown", NODE_ENV: "production" })).toBeNull()
    expect(resolveRuntimeUsageEnvironment({ NODE_ENV: "production" })).toBeNull()
    expect(resolveRuntimeUsageEnvironment({ NODE_ENV: "test" })).toBe("test")
  })
})
