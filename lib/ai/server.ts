import "server-only"

import {
  createAiQuotaSnapshot,
  resolveAiUsagePolicy,
  type AiQuotaSnapshot,
  type AiUsageKind,
  type UsagePolicy,
} from "@kryvio/core"
import { getEntitlement, getBetaAccess } from "@/lib/serverAuth"
import { getSupabaseAdmin } from "@/lib/supabaseAdmin"
import { authenticateRequest, type AuthenticatedRequest } from "@/lib/serverAuth"
import { buildUsageConsumptionInput, runtimeUsageEnvironment } from "@/lib/ai/usagePolicy"
import { dayKeyAt } from "@kryvio/core"
import { gatewayFailureDiagnostics } from "@/lib/ai/gatewayDiagnostics"

export type AuthenticatedAiRequest = AuthenticatedRequest

export async function authenticateAiRequest(request: Request): Promise<AuthenticatedAiRequest | null> {
  return authenticateRequest(request)
}

export async function getAiAccessPolicy(context: AuthenticatedAiRequest, kind: AiUsageKind) {
  const betaAccess = await getBetaAccess(context)
  const entitlement = await getEntitlement(context, betaAccess)
  return {
    plan: entitlement.plan,
    policy: resolveAiUsagePolicy(entitlement.plan, kind),
  }
}

export async function checkAiAllowance(
  context: AuthenticatedAiRequest,
  kind: AiUsageKind,
  requestId: string,
) {
  const access = await getAiAccessPolicy(context, kind)
  const limits = responseLimits(access.policy)
  const rpcInput = buildUsageConsumptionInput({
    userId: context.user.id,
    plan: access.plan,
    kind,
    requestId,
    timeZone: context.timeZone,
    environment: runtimeUsageEnvironment(),
  })
  if (!rpcInput) {
    const reason = access.policy.mode === "unavailable" ? access.policy.reason : "quota_unavailable"
    return { allowed: false, duplicate: false, plan: access.plan, policy: access.policy, dailyUsed: 0, ...limits, monthlyUsed: 0, reason }
  }

  const admin = getSupabaseAdmin()
  if (!admin) return { allowed: false, duplicate: false, plan: access.plan, policy: access.policy, dailyUsed: 0, ...limits, monthlyUsed: 0, reason: "quota_unavailable" }
  const { data, error } = await admin.rpc("v48_consume_ai_usage", rpcInput)
  if (error) return { allowed: false, duplicate: false, plan: access.plan, policy: access.policy, dailyUsed: 0, ...limits, monthlyUsed: 0, reason: "quota_unavailable" }
  const row = Array.isArray(data) ? data[0] : data
  return {
    allowed: Boolean(row?.allowed),
    duplicate: Boolean(row?.duplicate),
    plan: access.plan,
    policy: access.policy,
    dailyUsed: Number(row?.daily_used ?? 0),
    dailyLimit: limits.dailyLimit,
    monthlyUsed: Number(row?.monthly_used ?? 0),
    monthlyLimit: limits.monthlyLimit,
    reason: typeof row?.denial_reason === "string" ? row.denial_reason : undefined,
  }
}

export async function getAiQuotaSnapshot(context: AuthenticatedAiRequest, now = new Date()): Promise<AiQuotaSnapshot> {
  const betaAccess = await getBetaAccess(context)
  const entitlement = await getEntitlement(context, betaAccess)
  const dayKey = dayKeyAt(now, context.timeZone)
  const monthKey = dayKey.slice(0, 7)
  const environment = runtimeUsageEnvironment()
  const emptyUsage = { coachDaily: 0, coachMonthly: 0, foodScanDaily: 0, foodScanMonthly: 0 }
  const admin = getSupabaseAdmin()
  if (!admin) return createAiQuotaSnapshot(entitlement.plan, emptyUsage, now.toISOString())

  const base = () => admin.from("ai_usage_events").select("id", { count: "exact", head: true })
    .eq("user_id", context.user.id)
    .eq("environment_key", environment)
    .eq("allowed", true)
  const [coachDaily, coachMonthly, foodScanDaily, foodScanMonthly] = await Promise.all([
    base().in("kind", ["coach", "recipe", "meal_review"]).eq("day_key", dayKey),
    base().in("kind", ["coach", "recipe", "meal_review"]).eq("month_key", monthKey),
    base().eq("kind", "food_scan").eq("day_key", dayKey),
    base().eq("kind", "food_scan").eq("month_key", monthKey),
  ])

  if (coachDaily.error || coachMonthly.error || foodScanDaily.error || foodScanMonthly.error) {
    return createAiQuotaSnapshot(entitlement.plan, emptyUsage, now.toISOString())
  }
  return createAiQuotaSnapshot(entitlement.plan, {
    coachDaily: coachDaily.count ?? 0,
    coachMonthly: coachMonthly.count ?? 0,
    foodScanDaily: foodScanDaily.count ?? 0,
    foodScanMonthly: foodScanMonthly.count ?? 0,
  }, now.toISOString())
}

function responseLimits(policy: UsagePolicy) {
  if (policy.mode === "daily_limit") return { dailyLimit: policy.limit, monthlyLimit: 0 }
  if (policy.mode === "monthly_limit") return { dailyLimit: 0, monthlyLimit: policy.limit }
  if (policy.mode === "daily_and_monthly_limit") return { dailyLimit: policy.dailyLimit, monthlyLimit: policy.monthlyLimit }
  return { dailyLimit: 0, monthlyLimit: 0 }
}

export function gatewayFailureReason(error: unknown) {
  return gatewayFailureDiagnostics(error).reason
}

export { gatewayFailureDiagnostics }
