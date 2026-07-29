import { describe, expect, it } from "vitest"
import { analyticsRangesForMaxDays, createAiQuotaSnapshot, normalizeAiQuotaSnapshot, normalizeProductCapabilities, resolveAiUsagePolicy, resolveProductCapabilities } from "./entitlements"

describe("product capabilities", () => {
  it("keeps the free tracker usable without exposing adaptive intelligence", () => {
    const result = resolveProductCapabilities({ plan: "free", barcodeCredits: 1, aiScanCredits: 0 })
    expect(result.workoutTracking).toBe(true)
    expect(result.bodyCheckIn).toBe(true)
    expect(result.barcodeScan).toBe(true)
    expect(result.aiFoodScan).toBe(true)
    expect(result.advancedRecovery).toBe(false)
    expect(result.personalBaselines).toBe(false)
    expect(result.recommendationEvidence).toBe(false)
    expect(result.analyticsMaxDays).toBe(0)
    expect(result.foodScanPolicy).toEqual({ mode: "daily_limit", limit: 3 })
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
    expect(result.analyticsMaxDays).toBe(30)
    expect(result.foodScanPolicy).toEqual({ mode: "monthly_limit", limit: 60 })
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
    expect(result.analyticsMaxDays).toBe(90)
    expect(result.foodScanPolicy).toEqual({ mode: "fair_use_unlimited" })
    expect(result.liveReplan).toBe(true)
    expect(result.preparedActivity).toBe(true)
  })

  it("uses one central usage policy without a hidden normal Ultra scan quota", () => {
    expect(resolveAiUsagePolicy("free", "food_scan")).toEqual({ mode: "daily_limit", limit: 3 })
    expect(resolveAiUsagePolicy("pro", "food_scan")).toEqual({ mode: "monthly_limit", limit: 60 })
    expect(resolveAiUsagePolicy("ultra", "food_scan")).toEqual({ mode: "fair_use_unlimited" })
    expect(resolveAiUsagePolicy("free", "coach")).toEqual({ mode: "unavailable", reason: "upgrade_required" })
    expect(resolveAiUsagePolicy("pro", "coach")).toEqual({ mode: "unavailable", reason: "upgrade_required" })
    expect(resolveAiUsagePolicy("ultra", "coach")).toEqual({ mode: "daily_and_monthly_limit", dailyLimit: 100, monthlyLimit: 2000 })
  })

  it("presents fair-use unlimited without fake remaining counts", () => {
    const snapshot = createAiQuotaSnapshot("ultra", { coachDaily: 4, coachMonthly: 18, foodScanDaily: 9, foodScanMonthly: 41 })
    expect(snapshot.foodScan.policy).toEqual({ mode: "fair_use_unlimited" })
    expect(snapshot.foodScan.used).toBe(41)
    expect(snapshot.foodScan.limit).toBeNull()
    expect(snapshot.foodScan.remaining).toBeNull()
  })

  it("derives every analytics range from the centralized plan ceiling", () => {
    expect(analyticsRangesForMaxDays(0)).toEqual([])
    expect(analyticsRangesForMaxDays(30)).toEqual(["7d", "30d"])
    expect(analyticsRangesForMaxDays(90)).toEqual(["7d", "30d", "90d"])
  })

  it("upgrades a legacy server capability snapshot without trusting missing policy fields", () => {
    const capabilities = normalizeProductCapabilities({ plan: "ultra" }, {
      nutritionTracking: true,
      advancedRecovery: true,
    })

    expect(capabilities.foodScanPolicy).toEqual({ mode: "fair_use_unlimited" })
    expect(capabilities.analyticsMaxDays).toBe(90)
    expect(capabilities.coachActions).toBe(true)
  })

  it("keeps a legacy Free quota honest when local-day usage is unavailable", () => {
    const quota = normalizeAiQuotaSnapshot("free", {
      coachDaily: { used: 2, limit: 3, remaining: 1 },
      coachMonthly: { used: 10, limit: 90, remaining: 80 },
      foodScanMonthly: { used: 4, limit: 5, remaining: 1 },
      generatedAt: "2026-07-21T08:00:00.000Z",
    })

    expect(quota.foodScan.policy).toEqual({ mode: "daily_limit", limit: 3 })
    expect(quota.foodScan.period).toBe("day")
    expect(quota.foodScan.remaining).toBeNull()
    expect(quota.generatedAt).toBe("2026-07-21T08:00:00.000Z")
  })
})
