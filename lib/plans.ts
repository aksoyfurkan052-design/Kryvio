import type { PlanTier } from "@/lib/types"
import { resolveProductCapabilities, type UsagePolicy } from "@kryvio/core"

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
  // Compatibility fields for the local demo. Server snapshots remain authoritative.
  aiDailyLimit: number
  scanMonthlyLimit: number
  foodScanPolicy: UsagePolicy
  features: FeatureKey[]
}

const access = {
  free: resolveProductCapabilities({ plan: "free" }),
  pro: resolveProductCapabilities({ plan: "pro" }),
  ultra: resolveProductCapabilities({ plan: "ultra" }),
}

export const planDefinitions: Record<PlanTier, PlanDefinition> = {
  free: {
    id: "free",
    name: "Free",
    aiDailyLimit: 0,
    scanMonthlyLimit: 0,
    foodScanPolicy: access.free.foodScanPolicy,
    features: ["mealLogging", "workoutLogging", "aiFoodScan"],
  },
  pro: {
    id: "pro",
    name: "Kryvio Pro",
    aiDailyLimit: 0,
    scanMonthlyLimit: access.pro.foodScanPolicy.mode === "monthly_limit" ? access.pro.foodScanPolicy.limit : 0,
    foodScanPolicy: access.pro.foodScanPolicy,
    features: ["mealLogging", "workoutLogging", "barcodeScan", "aiFoodScan", "communityChallenges", "trainingMemory"],
  },
  ultra: {
    id: "ultra",
    name: "Kryvio Ultra",
    aiDailyLimit: access.ultra.coachPolicy.mode === "daily_and_monthly_limit" ? access.ultra.coachPolicy.dailyLimit : 0,
    scanMonthlyLimit: 0,
    foodScanPolicy: access.ultra.foodScanPolicy,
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
  return messages.filter((message) => message.role === "user").length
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
    aiCoach: "Kryvio Coach",
    aiFoodScan: "Food Scan",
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
