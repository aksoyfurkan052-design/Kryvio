import type { PlanTier } from "@/lib/types"
import { AI_PLAN_QUOTAS } from "@kryvio/core"

export type FeatureKey =
  | "mealLogging"
  | "workoutLogging"
  | "barcodeScan"
  | "aiCoach"
  | "aiFoodScan"
  | "wearableAdaptiveNutrition"
  | "advancedCharts"
  | "pdfExport"
  | "communityChallenges"
  | "trainingMemory"
  | "priorityCoach"
  | "developerTools"

export type PlanDefinition = {
  id: PlanTier
  name: string
  // Display-only fallback. Subscription rows remain authoritative for quotas.
  aiDailyLimit: number
  scanMonthlyLimit: number
  features: FeatureKey[]
}

export const planDefinitions: Record<PlanTier, PlanDefinition> = {
  free: {
    id: "free",
    name: "Free",
    aiDailyLimit: AI_PLAN_QUOTAS.free.coachDaily,
    scanMonthlyLimit: AI_PLAN_QUOTAS.free.foodScanMonthly,
    features: ["mealLogging", "workoutLogging", "aiCoach"],
  },
  pro: {
    id: "pro",
    name: "Kryvio Pro",
    aiDailyLimit: AI_PLAN_QUOTAS.pro.coachDaily,
    scanMonthlyLimit: AI_PLAN_QUOTAS.pro.foodScanMonthly,
    features: ["mealLogging", "workoutLogging", "barcodeScan", "aiCoach", "aiFoodScan", "communityChallenges", "trainingMemory"],
  },
  ultra: {
    id: "ultra",
    name: "Kryvio Ultra",
    aiDailyLimit: AI_PLAN_QUOTAS.ultra.coachDaily,
    scanMonthlyLimit: AI_PLAN_QUOTAS.ultra.foodScanMonthly,
    features: ["mealLogging", "workoutLogging", "barcodeScan", "aiCoach", "aiFoodScan", "wearableAdaptiveNutrition", "advancedCharts", "pdfExport", "communityChallenges", "trainingMemory", "priorityCoach"],
  },
}

export function getPlan(plan: PlanTier) {
  return planDefinitions[plan] ?? planDefinitions.free
}

export function hasFeature(plan: PlanTier, feature: FeatureKey) {
  return getPlan(plan).features.includes(feature)
}

export function aiUsageToday(messages: { role: "user" | "assistant" }[]) {
  return messages.filter((m) => m.role === "user").length
}

export function aiRemaining(plan: PlanTier, messages: { role: "user" | "assistant" }[]) {
  const limit = getPlan(plan).aiDailyLimit
  return Math.max(0, limit - aiUsageToday(messages))
}

export function featureLabel(feature: FeatureKey) {
  const labels: Record<FeatureKey, string> = {
    mealLogging: "Meal Logging",
    workoutLogging: "Workout Logging",
    barcodeScan: "Barcode Scanner",
    aiCoach: "AI Coach",
    aiFoodScan: "AI Food Scan",
    wearableAdaptiveNutrition: "Wearable Adaptive Nutrition",
    advancedCharts: "Advanced Charts",
    pdfExport: "PDF Export",
    communityChallenges: "Community Challenges",
    trainingMemory: "Training Memory",
    priorityCoach: "Priority Coach",
    developerTools: "Developer Tools",
  }
  return labels[feature]
}
