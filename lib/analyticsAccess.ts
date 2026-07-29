import { resolveProductCapabilities, type AnalyticsRange, type CapabilityInput } from "@kryvio/core"

export type AnalyticsRangeAccess =
  | { allowed: true; range: AnalyticsRange }
  | { allowed: false; error: "upgrade_required" | "range_upgrade_required" }

export function resolveAnalyticsRangeAccess(entitlement: CapabilityInput, requested: AnalyticsRange): AnalyticsRangeAccess {
  const capabilities = resolveProductCapabilities(entitlement)
  if (capabilities.analyticsMaxDays === 0) return { allowed: false, error: "upgrade_required" }
  const requestedDays = requested === "7d" ? 7 : requested === "30d" ? 30 : 90
  if (requestedDays > capabilities.analyticsMaxDays) return { allowed: false, error: "range_upgrade_required" }
  return { allowed: true, range: requested }
}
