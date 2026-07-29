import type { AppState, Challenge, PlanTier, RewardWallet } from "@/lib/types"
import { resolveProductCapabilities, type UsagePolicy } from "@kryvio/core"

export const planLimits: Record<PlanTier, { barcode: number | "unlimited"; foodScan: UsagePolicy; coach: UsagePolicy }> = {
  free: { barcode: 5, foodScan: resolveProductCapabilities({ plan: "free" }).foodScanPolicy, coach: resolveProductCapabilities({ plan: "free" }).coachPolicy },
  pro: { barcode: "unlimited", foodScan: resolveProductCapabilities({ plan: "pro" }).foodScanPolicy, coach: resolveProductCapabilities({ plan: "pro" }).coachPolicy },
  ultra: { barcode: "unlimited", foodScan: resolveProductCapabilities({ plan: "ultra" }).foodScanPolicy, coach: resolveProductCapabilities({ plan: "ultra" }).coachPolicy },
}

export function canUseBarcode(plan: PlanTier, wallet: RewardWallet) {
  return resolveProductCapabilities({ plan, barcodeCredits: planLimits[plan].barcode === "unlimited" ? 1 : wallet.barcodeScanCredits }).barcodeScan
}

export function canUseAiFood(plan: PlanTier, wallet: RewardWallet) {
  return resolveProductCapabilities({ plan, aiScanCredits: wallet.aiScanCredits }).aiFoodScan
}

export function walletSummary(wallet: RewardWallet) {
  return { barcode: wallet.barcodeScanCredits, ai: wallet.aiScanCredits, trial: wallet.premiumTrialDays, level: wallet.level, streak: wallet.streakDays }
}

export function challengeStatus(challenge: Challenge) {
  const target = Math.max(1, challenge.target ?? 1)
  const progress = Math.min(target, challenge.progress ?? 0)
  return { progress, target, percent: Math.round((progress / target) * 100), complete: Boolean(challenge.completed || progress >= target), claimed: Boolean(challenge.claimed) }
}

export function rewardText(challenge: Challenge) {
  const amount = challenge.rewardAmount ?? challenge.rewardXp ?? 0
  if ((challenge.rewardType ?? "xp") === "barcode_credits") return `+${amount} Barcode Scans`
  if (challenge.rewardType === "ai_scan_credits") return `+${amount} AI Scans`
  if (challenge.rewardType === "premium_trial_days") return `+${amount} Tage Premium`
  return `+${amount} XP`
}

export function dailyProgressFromState(state: AppState) {
  return {
    firstMeal: state.foods.length > 0,
    threeMeals: new Set(state.foods.map((food) => food.meal)).size >= 3,
    workout: state.workouts.some((workout) => workout.completed),
    device: state.providers.some((provider) => provider.connected),
  }
}
