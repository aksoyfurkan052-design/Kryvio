import { dayKeyAt, resolveAiUsagePolicy, type AiUsageKind, type ProductPlan, type UsagePolicy } from "@kryvio/core"
import {
  isUsageEnvironment,
  resolveRuntimeUsageEnvironment,
  type UsageEnvironment,
} from "@/lib/environment/runtimeEnvironment"

export { resolveRuntimeUsageEnvironment, type UsageEnvironment } from "@/lib/environment/runtimeEnvironment"

const abuseGuard: Record<AiUsageKind, { windowSeconds: number; requestLimit: number }> = {
  food_scan: { windowSeconds: 600, requestLimit: 120 },
  coach: { windowSeconds: 600, requestLimit: 100 },
  recipe: { windowSeconds: 600, requestLimit: 60 },
  meal_review: { windowSeconds: 600, requestLimit: 100 },
}

export function normalizeUsageEnvironment(value: unknown): UsageEnvironment {
  const candidate = typeof value === "string" ? value.trim().toLowerCase() : "local"
  return isUsageEnvironment(candidate) ? candidate : "local"
}

export function runtimeUsageEnvironment(): UsageEnvironment {
  const environment = resolveRuntimeUsageEnvironment()
  if (!environment) throw new Error("runtime_usage_environment_unavailable")
  return environment
}

export function buildUsageConsumptionInput(input: {
  userId: string
  plan: ProductPlan
  kind: AiUsageKind
  requestId: string
  timeZone: string
  now?: Date | string | number
  environment?: unknown
}) {
  const policy = resolveAiUsagePolicy(input.plan, input.kind)
  if (policy.mode === "unavailable" || policy.mode === "credit_balance") return null
  const limits = policyLimits(policy)
  const guard = abuseGuard[input.kind]
  return {
    p_user_id: input.userId,
    p_kind: input.kind,
    p_request_id: input.requestId,
    p_policy_mode: policy.mode,
    p_daily_limit: limits.dailyLimit,
    p_monthly_limit: limits.monthlyLimit,
    p_day_key: dayKeyAt(input.now ?? new Date(), input.timeZone),
    p_environment_key: normalizeUsageEnvironment(input.environment),
    p_abuse_window_seconds: guard.windowSeconds,
    p_abuse_limit: guard.requestLimit,
  }
}

function policyLimits(policy: UsagePolicy) {
  if (policy.mode === "daily_limit") return { dailyLimit: policy.limit, monthlyLimit: null }
  if (policy.mode === "monthly_limit") return { dailyLimit: null, monthlyLimit: policy.limit }
  if (policy.mode === "daily_and_monthly_limit") return { dailyLimit: policy.dailyLimit, monthlyLimit: policy.monthlyLimit }
  return { dailyLimit: null, monthlyLimit: null }
}
