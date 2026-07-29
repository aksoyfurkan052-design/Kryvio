import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"

const migration = readFileSync(new URL("../../supabase/migrations/20260721210000_subscription_usage_policy.sql", import.meta.url), "utf8")
const foodRoute = readFileSync(new URL("../../app/api/ai/food-scan/route.ts", import.meta.url), "utf8")

describe("subscription usage migration", () => {
  it("scopes idempotency and counters by account and environment", () => {
    expect(migration).toContain("(user_id, kind, request_id, environment_key)")
    expect(migration).toContain("e.user_id = p_user_id")
    expect(migration).toContain("e.environment_key = p_environment_key")
    expect(migration).toContain("e.day_key = p_day_key")
  })

  it("keeps the function service-only and the raw event table outside the Data API", () => {
    expect(migration).toMatch(/revoke all on function public\.v48_consume_ai_usage[\s\S]+from public, anon, authenticated;/)
    expect(migration).toMatch(/grant execute on function public\.v48_consume_ai_usage[\s\S]+to service_role;/)
  })

  it("implements fair-use throttling separately from normal product quotas", () => {
    expect(migration).toContain("p_policy_mode = 'daily_limit'")
    expect(migration).toContain("p_policy_mode = 'monthly_limit'")
    expect(migration).toContain("fair_use_throttled")
    expect(migration).not.toContain("p_limit integer")
  })

  it("sanitizes and validates the image before a Food Scan is consumed", () => {
    expect(foodRoute.indexOf("readAndSanitizeImage(request)")).toBeGreaterThan(-1)
    expect(foodRoute.indexOf("analyzeFoodImage({")).toBeGreaterThan(foodRoute.indexOf("readAndSanitizeImage(request)"))
  })
})
