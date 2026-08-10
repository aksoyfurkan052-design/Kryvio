import { readFileSync } from "node:fs"
import { resolve } from "node:path"
import { describe, expect, it } from "vitest"

const api = readFileSync(resolve(process.cwd(), "mobile/src/api.ts"), "utf8")
const profile = readFileSync(resolve(process.cwd(), "mobile/src/secondary.tsx"), "utf8")

describe("mobile Intelligence V1 personalization", () => {
  it("uses authenticated server routes and idempotency for every mutation", () => {
    for (const fn of ["correctMobilePersonalMemory", "forgetMobilePersonalMemory", "setMobilePersonalizationEnabled", "resetMobilePersonalization"]) expect(api).toContain(`function ${fn}`)
    expect(api).toContain("/api/intelligence/v1/personalization")
    expect(api.match(/Idempotency-Key/g)?.length ?? 0).toBeGreaterThanOrEqual(4)
    const routeClient = api.slice(api.indexOf("export async function loadMobilePersonalization"), api.indexOf("export async function loadMobileRecoveryPrivacySummary"))
    expect(routeClient).not.toMatch(/accountId\s*:|userId\s*:|environment\s*:/)
  })

  it("hides an unavailable schema and exposes real user controls when available", () => {
    expect(profile).toContain("intelligence_schema_unavailable")
    expect(profile).toContain("<PersonalizationIntelligence")
    expect(profile).toContain("correctMobilePersonalMemory")
    expect(profile).toContain("forgetMobilePersonalMemory")
    expect(profile).toContain("resetMobilePersonalization")
    expect(profile).toContain("setMobilePersonalizationEnabled")
  })
})
