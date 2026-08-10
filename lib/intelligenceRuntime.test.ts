import { beforeAll, describe, expect, it, vi } from "vitest"

vi.mock("server-only", () => ({}))

let resolveIntelligenceV1Runtime: typeof import("./intelligenceRuntime").resolveIntelligenceV1Runtime

beforeAll(async () => {
  ({ resolveIntelligenceV1Runtime } = await import("./intelligenceRuntime"))
})

describe("Intelligence V1 runtime boundary", () => {
  it("stays fail-closed for Production, unknown, and ambiguous runtime environments", () => {
    expect(resolveIntelligenceV1Runtime({ VERCEL_ENV: "production", NODE_ENV: "production", KRYVIO_INTELLIGENCE_V1_ENABLED: "true" })).toBeNull()
    expect(resolveIntelligenceV1Runtime({ NODE_ENV: "production", KRYVIO_INTELLIGENCE_V1_ENABLED: "true" })).toBeNull()
    expect(resolveIntelligenceV1Runtime({ VERCEL_ENV: "unknown", NODE_ENV: "test", KRYVIO_INTELLIGENCE_V1_ENABLED: "true" })).toBeNull()
    expect(resolveIntelligenceV1Runtime({ KRYVIO_INTELLIGENCE_V1_ENABLED: "true" })).toBeNull()
  })

  it("requires the exact enabled flag", () => {
    expect(resolveIntelligenceV1Runtime({ VERCEL_ENV: "preview", NODE_ENV: "production" })).toBeNull()
    expect(resolveIntelligenceV1Runtime({ VERCEL_ENV: "preview", NODE_ENV: "production", KRYVIO_INTELLIGENCE_V1_ENABLED: "false" })).toBeNull()
  })

  it.each(["preview", "development", "test", "local"] as const)("enables explicitly flagged %s", (environment) => {
    expect(resolveIntelligenceV1Runtime({ VERCEL_ENV: environment, NODE_ENV: "production", KRYVIO_INTELLIGENCE_V1_ENABLED: "true" })).toBe(environment)
  })
})
