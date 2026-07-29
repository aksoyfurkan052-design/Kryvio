import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"
import { createAiQuotaSnapshot, resolveProductCapabilities } from "@kryvio/core"

const source = readFileSync(new URL("./subscription.tsx", import.meta.url), "utf8")

describe("subscription presentation", () => {
  it("exports the shared contextual gate and policy summary", () => {
    expect(source).toContain("export function ContextualEntitlementGate")
    expect(source).toContain("export function PlanPolicySummary")
    expect(source).toContain('feature: EntitlementGateFeature')
  })

  it("keeps all three locales and the direct Fair Use explanation in one component", () => {
    expect(source).toContain('unlimited: "Unbegrenzt bei normaler persönlicher Nutzung."')
    expect(source).toContain('fairUseApplies: "Fair Use gilt."')
    expect(source).toContain('unlimited: "Unlimited for normal personal use."')
    expect(source).toContain('fairUseApplies: "Fair Use applies."')
    expect(source).toContain('unlimited: "Normal kişisel kullanımda sınırsız."')
    expect(source).toContain('fairUseApplies: "Adil Kullanım geçerlidir."')
  })

  it("does not create a fake remaining value for Ultra", () => {
    const capabilities = resolveProductCapabilities({ plan: "ultra" })
    const quota = createAiQuotaSnapshot("ultra", { foodScanDaily: 40, foodScanMonthly: 200 })
    expect(capabilities.foodScanPolicy).toEqual({ mode: "fair_use_unlimited" })
    expect(quota.foodScan.remaining).toBeNull()
  })
})
