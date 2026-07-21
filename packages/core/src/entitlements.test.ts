import { describe, expect, it } from "vitest"
import { AI_PLAN_QUOTAS, resolveAiQuota, resolveProductCapabilities } from "./entitlements"

describe("product capabilities", () => {
  it("keeps the free tracker usable without exposing adaptive intelligence", () => {
    const result = resolveProductCapabilities({ plan: "free", barcodeCredits: 1, aiScanCredits: 0 })
    expect(result.workoutTracking).toBe(true)
    expect(result.barcodeScan).toBe(true)
    expect(result.aiFoodScan).toBe(false)
    expect(result.advancedRecovery).toBe(false)
    expect(result.personalBaselines).toBe(false)
    expect(result.recommendationEvidence).toBe(false)
  })

  it("gives Pro the complete tracking layer", () => {
    const result = resolveProductCapabilities({ plan: "pro" })
    expect(result.cookbook).toBe(true)
    expect(result.deviceSync).toBe(true)
    expect(result.aiFoodScan).toBe(true)
    expect(result.bodyCheckIn).toBe(true)
    expect(result.basicTrends).toBe(true)
    expect(result.advancedRecovery).toBe(false)
    expect(result.adaptiveNutrition).toBe(false)
  })

  it("reserves adaptive intelligence for Ultra", () => {
    const result = resolveProductCapabilities({ plan: "ultra" })
    expect(result.advancedRecovery).toBe(true)
    expect(result.adaptiveTraining).toBe(true)
    expect(result.dataAwareCoach).toBe(true)
    expect(result.weeklyReport).toBe(true)
    expect(result.readiness).toBe(true)
    expect(result.personalBaselines).toBe(true)
    expect(result.recommendationEvidence).toBe(true)
  })

  it("keeps the server quota catalog finite and plan-specific", () => {
    expect(AI_PLAN_QUOTAS.pro).toEqual({ coachDaily: 30, coachMonthly: 600, foodScanMonthly: 60 })
    expect(AI_PLAN_QUOTAS.ultra).toEqual({ coachDaily: 100, coachMonthly: 2000, foodScanMonthly: 250 })
    expect(resolveAiQuota("pro", "coach")).toEqual({ dailyLimit: 30, monthlyLimit: 600 })
    expect(resolveAiQuota("ultra", "food_scan")).toEqual({ dailyLimit: 250, monthlyLimit: 250 })
  })
})
