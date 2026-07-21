import type { EntitlementSnapshot } from "./contracts"

export const productCapabilityNames = [
  "nutritionTracking",
  "barcodeScan",
  "aiFoodScan",
  "cookbook",
  "deviceSync",
  "supplements",
  "workoutTracking",
  "bodyCheckIn",
  "basicTrends",
  "advancedRecovery",
  "readiness",
  "personalBaselines",
  "adaptiveNutrition",
  "adaptiveTraining",
  "recommendationEvidence",
  "dataAwareCoach",
  "weeklyReport",
  "advancedInsights",
  "advancedForecasts",
  "adaptiveMobility",
  "aiRecipes",
] as const

export type ProductCapabilityName = (typeof productCapabilityNames)[number]
export type ProductCapabilities = Record<ProductCapabilityName, boolean>

export type AiUsageKind = "coach" | "food_scan" | "recipe" | "meal_review"

export interface AiPlanQuota {
  coachDaily: number
  coachMonthly: number
  foodScanMonthly: number
}

export const AI_PLAN_QUOTAS: Record<EntitlementSnapshot["plan"], AiPlanQuota> = {
  free: { coachDaily: 3, coachMonthly: 90, foodScanMonthly: 5 },
  pro: { coachDaily: 30, coachMonthly: 600, foodScanMonthly: 60 },
  ultra: { coachDaily: 100, coachMonthly: 2000, foodScanMonthly: 250 },
}

export interface AiQuotaCounter {
  used: number
  limit: number
  remaining: number
}

export interface AiQuotaSnapshot {
  plan: EntitlementSnapshot["plan"]
  coachDaily: AiQuotaCounter
  coachMonthly: AiQuotaCounter
  foodScanMonthly: AiQuotaCounter
  generatedAt: string
}

export type CapabilityInput = Pick<EntitlementSnapshot, "plan"> & Partial<Pick<EntitlementSnapshot, "cookbook" | "deviceSync" | "adaptiveMobility" | "aiRecipes">> & {
  barcodeCredits?: number
  aiScanCredits?: number
}

export function resolveProductCapabilities(input: CapabilityInput): ProductCapabilities {
  const paid = input.plan === "pro" || input.plan === "ultra"
  const ultra = input.plan === "ultra"
  return {
    nutritionTracking: true,
    barcodeScan: paid || Math.max(0, Number(input.barcodeCredits) || 0) > 0,
    aiFoodScan: paid || Math.max(0, Number(input.aiScanCredits) || 0) > 0,
    cookbook: input.cookbook ?? paid,
    deviceSync: input.deviceSync ?? paid,
    supplements: paid,
    workoutTracking: true,
    bodyCheckIn: paid,
    basicTrends: paid,
    advancedRecovery: ultra,
    readiness: ultra,
    personalBaselines: ultra,
    adaptiveNutrition: ultra,
    adaptiveTraining: ultra,
    recommendationEvidence: ultra,
    dataAwareCoach: ultra,
    weeklyReport: ultra,
    advancedInsights: ultra,
    advancedForecasts: ultra,
    adaptiveMobility: input.adaptiveMobility ?? ultra,
    aiRecipes: input.aiRecipes ?? ultra,
  }
}

export function hasProductCapability(input: CapabilityInput, capability: ProductCapabilityName) {
  return resolveProductCapabilities(input)[capability]
}

export function resolveAiQuota(plan: EntitlementSnapshot["plan"], kind: AiUsageKind) {
  const quota = AI_PLAN_QUOTAS[plan]
  if (kind === "food_scan" || kind === "meal_review") {
    return { dailyLimit: quota.foodScanMonthly, monthlyLimit: quota.foodScanMonthly }
  }
  return { dailyLimit: quota.coachDaily, monthlyLimit: quota.coachMonthly }
}

export function createAiQuotaSnapshot(plan: EntitlementSnapshot["plan"], usage: { coachDaily: number; coachMonthly: number; foodScanMonthly: number }, generatedAt = new Date().toISOString()): AiQuotaSnapshot {
  const limits = AI_PLAN_QUOTAS[plan]
  return {
    plan,
    coachDaily: counter(usage.coachDaily, limits.coachDaily),
    coachMonthly: counter(usage.coachMonthly, limits.coachMonthly),
    foodScanMonthly: counter(usage.foodScanMonthly, limits.foodScanMonthly),
    generatedAt,
  }
}

function counter(used: number, limit: number): AiQuotaCounter {
  const normalizedUsed = Math.max(0, Math.round(Number(used) || 0))
  return { used: normalizedUsed, limit, remaining: Math.max(0, limit - normalizedUsed) }
}
