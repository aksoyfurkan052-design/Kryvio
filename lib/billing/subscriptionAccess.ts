import type { Entitlement, PlanTier } from "@/lib/types"

export type SubscriptionAccessInput = {
  plan: unknown
  status: unknown
  currentPeriodEnd?: unknown
  now?: Date
}

export function resolveSubscriptionAccess(input: SubscriptionAccessInput): { plan: PlanTier; status: Entitlement["status"]; currentPeriodEnd?: string } {
  const requestedPlan = normalizePlan(input.plan)
  const status = normalizeStatus(input.status)
  const currentPeriodEnd = typeof input.currentPeriodEnd === "string" ? input.currentPeriodEnd : undefined
  const now = input.now ?? new Date()
  const canceledStillEntitled = status === "canceled" && Boolean(currentPeriodEnd && Date.parse(currentPeriodEnd) > now.getTime())
  const entitled = status === "active" || status === "trialing" || status === "grace_period" || canceledStillEntitled
  return {
    plan: entitled ? requestedPlan : "free",
    status,
    currentPeriodEnd,
  }
}

function normalizePlan(value: unknown): PlanTier {
  return value === "pro" || value === "ultra" ? value : "free"
}

function normalizeStatus(value: unknown): Entitlement["status"] {
  if (value === "pending" || value === "trialing" || value === "active" || value === "grace_period" || value === "past_due" || value === "on_hold" || value === "canceled" || value === "expired") return value
  return "inactive"
}
