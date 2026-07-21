import type { DailyCheckIn, DailyTargets, HealthDailySummary, HealthProvider, Settings, UserProfile } from "@/lib/types"
import { buildAdaptiveEnergyPlan } from "@/lib/recovery"

export function calculateDailyTargets(
  user: UserProfile,
  providers: HealthProvider[],
  settings: Settings,
  summaries: HealthDailySummary[] = [],
  checkIns: DailyCheckIn[] = [],
): DailyTargets {
  const plan = buildAdaptiveEnergyPlan(user, summaries, checkIns, providers, settings)
  const recovery = plan.recovery

  return {
    baseBmr: plan.baseBmr,
    adaptiveEnergyPlan: plan,
    maintenanceCalories: plan.morningTarget,
    caloriesTarget: plan.currentTarget,
    proteinTarget: plan.proteinTarget,
    carbsTarget: plan.carbsTarget,
    fatTarget: plan.fatTarget,
    steps: summaries.find((summary) => summary.dateKey === recovery.dateKey)?.steps
      ?? providers.find((provider) => provider.connected && provider.selected)?.steps
      ?? 0,
    caloriesAdjustment: plan.activityAddition,
    sleepAdjustment: 0,
    activityAdjustment: plan.activityAddition,
    stressAdjustment: 0,
    recoveryScore: recovery.readiness,
    reasons: recovery.reasons,
    source: plan.source,
    macroStrategy: recovery.readiness !== null && recovery.readiness >= 78
      ? "Recovery supports normal progression and performance-focused carbohydrate timing."
      : recovery.readiness !== null && recovery.readiness < 55
        ? "Recovery first: protein stays stable and carbohydrates are timed around lighter training."
        : recovery.readiness === null
          ? "Recovery is waiting for real signals; keep the base plan stable until data is available."
          : "Balanced recovery: keep protein stable and train with controlled intensity.",
  }
}
