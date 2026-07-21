import "server-only";

import { APICallError } from "ai";
import { createAiQuotaSnapshot, resolveAiQuota, type AiQuotaSnapshot, type AiUsageKind } from "@kryvio/core"
import { getEntitlement, getBetaAccess } from "@/lib/serverAuth";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";
import { authenticateRequest, type AuthenticatedRequest } from "@/lib/serverAuth";

export type AuthenticatedAiRequest = AuthenticatedRequest;

export async function authenticateAiRequest(
  request: Request,
): Promise<AuthenticatedAiRequest | null> {
  return authenticateRequest(request);
}

export async function checkAiAllowance(
  context: AuthenticatedAiRequest,
  kind: AiUsageKind,
  requestId: string,
) {
  const betaAccess = await getBetaAccess(context)
  const entitlement = await getEntitlement(context, betaAccess)
  const plan = entitlement.plan
  const { dailyLimit, monthlyLimit } = resolveAiQuota(plan, kind)
  const admin = getSupabaseAdmin()
  if (!admin) return { allowed: false, duplicate: false, plan, dailyUsed: 0, dailyLimit, monthlyUsed: 0, monthlyLimit, reason: "quota_unavailable" }
  const { data, error } = await admin.rpc("v47_consume_ai_quota", {
    p_user_id: context.user.id,
    p_kind: kind,
    p_request_id: requestId,
    p_daily_limit: dailyLimit,
    p_monthly_limit: monthlyLimit,
  })
  if (error) return { allowed: false, duplicate: false, plan, dailyUsed: 0, dailyLimit, monthlyUsed: 0, monthlyLimit, reason: "quota_unavailable" }
  const row = Array.isArray(data) ? data[0] : data
  return {
    allowed: Boolean(row?.allowed),
    duplicate: Boolean(row?.duplicate),
    plan,
    dailyUsed: Number(row?.daily_used ?? 0),
    dailyLimit,
    monthlyUsed: Number(row?.monthly_used ?? 0),
    monthlyLimit,
  };
}

export async function getAiQuotaSnapshot(context: AuthenticatedAiRequest): Promise<AiQuotaSnapshot> {
  const betaAccess = await getBetaAccess(context)
  const entitlement = await getEntitlement(context, betaAccess)
  const now = new Date()
  const dayKey = now.toISOString().slice(0, 10)
  const monthKey = dayKey.slice(0, 7)
  const admin = getSupabaseAdmin()
  if (!admin) return createAiQuotaSnapshot(entitlement.plan, { coachDaily: 0, coachMonthly: 0, foodScanMonthly: 0 }, now.toISOString())

  const [coachDaily, coachMonthly, foodScanMonthly] = await Promise.all([
    admin.from("ai_usage_events").select("id", { count: "exact", head: true }).eq("user_id", context.user.id).in("kind", ["coach", "recipe"]).eq("day_key", dayKey).eq("allowed", true),
    admin.from("ai_usage_events").select("id", { count: "exact", head: true }).eq("user_id", context.user.id).in("kind", ["coach", "recipe"]).eq("month_key", monthKey).eq("allowed", true),
    admin.from("ai_usage_events").select("id", { count: "exact", head: true }).eq("user_id", context.user.id).in("kind", ["food_scan", "meal_review"]).eq("month_key", monthKey).eq("allowed", true),
  ])

  if (coachDaily.error || coachMonthly.error || foodScanMonthly.error) {
    return createAiQuotaSnapshot(entitlement.plan, { coachDaily: 0, coachMonthly: 0, foodScanMonthly: 0 }, now.toISOString())
  }
  return createAiQuotaSnapshot(entitlement.plan, {
    coachDaily: coachDaily.count ?? 0,
    coachMonthly: coachMonthly.count ?? 0,
    foodScanMonthly: foodScanMonthly.count ?? 0,
  }, now.toISOString())
}

export function gatewayFailureReason(error: unknown) {
  const message = error instanceof Error ? error.message : ""
  const statusCode = APICallError.isInstance(error)
    ? error.statusCode
    : typeof error === "object" && error !== null && "statusCode" in error
      ? Number((error as { statusCode?: unknown }).statusCode)
      : undefined
  if (statusCode === 400 && /schema|response_format/i.test(message)) return "gateway_schema_invalid"
  if (statusCode === 400 && /model/i.test(message)) return "gateway_model_invalid"
  if (statusCode === 400) return "gateway_request_invalid"
  if (statusCode === 401) return "gateway_authentication_failed"
  if (statusCode === 402) return "gateway_budget_exceeded"
  if (statusCode === 403) return "gateway_policy_unavailable"
  if (statusCode === 429) return "gateway_rate_limited"
  if (statusCode === 503) return "gateway_unavailable"
  if (error instanceof DOMException && error.name === "AbortError")
    return "gateway_timeout";
  if (error instanceof Error && /timeout/i.test(error.message))
    return "gateway_timeout";
  return "gateway_unavailable";
}
