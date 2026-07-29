import type { AnalyticsRange, EntitlementSnapshot } from "./contracts"

export const productCapabilityNames = [
  "nutritionTracking",
  "weightTracking",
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
  "coachAnalysis",
  "coachActions",
  "morningBriefing",
  "liveReplan",
  "preparedActivity",
  "weeklyReport",
  "monthlyReport",
  "crossDomainAnalytics",
  "advancedInsights",
  "advancedForecasts",
  "adaptiveMobility",
  "aiRecipes",
] as const

export type ProductCapabilityName = (typeof productCapabilityNames)[number]
export type ProductPlan = EntitlementSnapshot["plan"]
export type AnalyticsMaxDays = 0 | 30 | 90

export type UsagePolicy =
  | { mode: "unavailable"; reason: "upgrade_required" | "credits_required" }
  | { mode: "credit_balance"; remaining: number }
  | { mode: "daily_limit"; limit: number }
  | { mode: "monthly_limit"; limit: number }
  | { mode: "daily_and_monthly_limit"; dailyLimit: number; monthlyLimit: number }
  | { mode: "fair_use_unlimited" }

export type FoodScanPolicy = Extract<UsagePolicy,
  { mode: "daily_limit" | "monthly_limit" | "fair_use_unlimited" }>

export type ProductCapabilities = Record<ProductCapabilityName, boolean> & {
  analyticsMaxDays: AnalyticsMaxDays
  foodScanPolicy: FoodScanPolicy
  barcodePolicy: UsagePolicy
  coachPolicy: UsagePolicy
}

export type AiUsageKind = "coach" | "food_scan" | "recipe" | "meal_review"

const foodScanPolicies: Record<ProductPlan, FoodScanPolicy> = {
  free: { mode: "daily_limit", limit: 3 },
  // Existing safe policy. Final commercial value remains PRODUCT_DECISION_REQUIRED.
  pro: { mode: "monthly_limit", limit: 60 },
  ultra: { mode: "fair_use_unlimited" },
}

const ultraCoachPolicy: UsagePolicy = {
  mode: "daily_and_monthly_limit",
  dailyLimit: 100,
  monthlyLimit: 2_000,
}

export interface AiQuotaCounter {
  used: number
  limit: number | null
  remaining: number | null
}

export interface AiUsageStatus extends AiQuotaCounter {
  policy: UsagePolicy
  period: "day" | "month" | "none"
}

export interface AiQuotaSnapshot {
  plan: ProductPlan
  coachDaily: AiQuotaCounter
  coachMonthly: AiQuotaCounter
  foodScanDaily: AiQuotaCounter
  foodScanMonthly: AiQuotaCounter
  foodScan: AiUsageStatus
  generatedAt: string
}

export type AiQuotaUsage = {
  coachDaily: number
  coachMonthly: number
  foodScanDaily: number
  foodScanMonthly: number
}

export type CapabilityInput = Pick<EntitlementSnapshot, "plan"> & Partial<Pick<EntitlementSnapshot, "cookbook" | "deviceSync" | "adaptiveMobility" | "aiRecipes">> & {
  barcodeCredits?: number
  aiScanCredits?: number
}

export function resolveProductCapabilities(input: CapabilityInput): ProductCapabilities {
  const paid = input.plan === "pro" || input.plan === "ultra"
  const ultra = input.plan === "ultra"
  const barcodeCredits = Math.max(0, Math.round(Number(input.barcodeCredits) || 0))
  const barcodePolicy: UsagePolicy = paid
    ? { mode: "fair_use_unlimited" }
    : barcodeCredits > 0
      ? { mode: "credit_balance", remaining: barcodeCredits }
      : { mode: "unavailable", reason: "credits_required" }
  const foodScanPolicy = foodScanPolicies[input.plan]
  const coachPolicy = resolveAiUsagePolicy(input.plan, "coach")

  return {
    nutritionTracking: true,
    weightTracking: true,
    barcodeScan: barcodePolicy.mode !== "unavailable",
    aiFoodScan: true,
    cookbook: input.cookbook ?? paid,
    deviceSync: input.deviceSync ?? paid,
    supplements: paid,
    workoutTracking: true,
    bodyCheckIn: true,
    basicTrends: paid,
    advancedRecovery: ultra,
    readiness: ultra,
    personalBaselines: ultra,
    adaptiveNutrition: ultra,
    adaptiveTraining: ultra,
    recommendationEvidence: ultra,
    dataAwareCoach: ultra,
    coachAnalysis: ultra,
    coachActions: ultra,
    morningBriefing: ultra,
    liveReplan: ultra,
    preparedActivity: ultra,
    weeklyReport: ultra,
    monthlyReport: ultra,
    crossDomainAnalytics: ultra,
    advancedInsights: ultra,
    advancedForecasts: ultra,
    adaptiveMobility: input.adaptiveMobility ?? ultra,
    aiRecipes: input.aiRecipes ?? ultra,
    analyticsMaxDays: input.plan === "ultra" ? 90 : input.plan === "pro" ? 30 : 0,
    foodScanPolicy,
    barcodePolicy,
    coachPolicy,
  }
}

export function normalizeProductCapabilities(input: CapabilityInput, snapshot: unknown): ProductCapabilities {
  const resolved = resolveProductCapabilities(input)
  if (!snapshot || typeof snapshot !== "object") return resolved

  const legacy = snapshot as Record<string, unknown>
  for (const capability of productCapabilityNames) {
    if (typeof legacy[capability] === "boolean") resolved[capability] = legacy[capability]
  }

  // Limits and usage policies are always derived from the authoritative plan.
  return resolved
}

export function hasProductCapability(input: CapabilityInput, capability: ProductCapabilityName) {
  return resolveProductCapabilities(input)[capability]
}

export function analyticsRangesForMaxDays(maxDays: AnalyticsMaxDays): AnalyticsRange[] {
  if (maxDays === 0) return []
  if (maxDays === 30) return ["7d", "30d"]
  return ["7d", "30d", "90d"]
}

export function resolveAiUsagePolicy(plan: ProductPlan, kind: AiUsageKind): UsagePolicy {
  if (kind === "food_scan") return foodScanPolicies[plan]
  if (plan !== "ultra") return { mode: "unavailable", reason: "upgrade_required" }
  return ultraCoachPolicy
}

export function createAiQuotaSnapshot(
  plan: ProductPlan,
  usage: Partial<AiQuotaUsage>,
  generatedAt = new Date().toISOString(),
): AiQuotaSnapshot {
  const normalized: AiQuotaUsage = {
    coachDaily: normalizeUsage(usage.coachDaily),
    coachMonthly: normalizeUsage(usage.coachMonthly),
    foodScanDaily: normalizeUsage(usage.foodScanDaily),
    foodScanMonthly: normalizeUsage(usage.foodScanMonthly),
  }
  const coachPolicy = resolveAiUsagePolicy(plan, "coach")
  const foodScanPolicy = resolveAiUsagePolicy(plan, "food_scan") as FoodScanPolicy
  const coachDailyLimit = coachPolicy.mode === "daily_and_monthly_limit" ? coachPolicy.dailyLimit : null
  const coachMonthlyLimit = coachPolicy.mode === "daily_and_monthly_limit" ? coachPolicy.monthlyLimit : null
  const foodDailyLimit = foodScanPolicy.mode === "daily_limit" ? foodScanPolicy.limit : null
  const foodMonthlyLimit = foodScanPolicy.mode === "monthly_limit" ? foodScanPolicy.limit : null
  const foodPeriod = foodScanPolicy.mode === "daily_limit" ? "day" : foodScanPolicy.mode === "monthly_limit" ? "month" : "none"
  const foodUsed = foodPeriod === "day" ? normalized.foodScanDaily : normalized.foodScanMonthly
  const foodLimit = foodPeriod === "day" ? foodDailyLimit : foodPeriod === "month" ? foodMonthlyLimit : null

  return {
    plan,
    coachDaily: counter(normalized.coachDaily, coachDailyLimit),
    coachMonthly: counter(normalized.coachMonthly, coachMonthlyLimit),
    foodScanDaily: counter(normalized.foodScanDaily, foodDailyLimit),
    foodScanMonthly: counter(normalized.foodScanMonthly, foodMonthlyLimit),
    foodScan: {
      ...counter(foodUsed, foodLimit),
      policy: foodScanPolicy,
      period: foodPeriod,
    },
    generatedAt,
  }
}

export function normalizeAiQuotaSnapshot(
  plan: ProductPlan,
  snapshot: unknown,
  generatedAt = new Date().toISOString(),
): AiQuotaSnapshot {
  const legacy = snapshot && typeof snapshot === "object" ? snapshot as Record<string, unknown> : {}
  const coachDaily = quotaUsed(legacy.coachDaily)
  const coachMonthly = quotaUsed(legacy.coachMonthly)
  const foodScanDailyKnown = hasQuotaCounter(legacy.foodScanDaily)
  const foodScanDaily = quotaUsed(legacy.foodScanDaily)
  const foodScanMonthly = quotaUsed(legacy.foodScanMonthly)
  const normalized = createAiQuotaSnapshot(plan, { coachDaily, coachMonthly, foodScanDaily, foodScanMonthly },
    typeof legacy.generatedAt === "string" ? legacy.generatedAt : generatedAt)

  if (plan === "free" && !foodScanDailyKnown) {
    normalized.foodScanDaily = { ...normalized.foodScanDaily, remaining: null }
    normalized.foodScan = { ...normalized.foodScan, remaining: null }
  }

  return normalized
}

function normalizeUsage(value: unknown) {
  return Math.max(0, Math.round(Number(value) || 0))
}

function hasQuotaCounter(value: unknown) {
  return Boolean(value && typeof value === "object" && "used" in value)
}

function quotaUsed(value: unknown) {
  if (hasQuotaCounter(value)) return normalizeUsage((value as { used?: unknown }).used)
  return normalizeUsage(value)
}

function counter(used: number, limit: number | null): AiQuotaCounter {
  return {
    used,
    limit,
    remaining: limit === null ? null : Math.max(0, limit - used),
  }
}
