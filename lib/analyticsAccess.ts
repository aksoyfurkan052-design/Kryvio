import { resolveProductCapabilities, type AnalyticsRange, type CapabilityInput } from "@kryvio/core"

export type AnalyticsRangeAccess =
  | { allowed: true; range: AnalyticsRange }
  | { allowed: false; error: "upgrade_required" | "range_upgrade_required" }

export function resolveAnalyticsRangeAccess(entitlement: CapabilityInput, requested: AnalyticsRange): AnalyticsRangeAccess {
  const capabilities = resolveProductCapabilities(entitlement)
  if (!capabilities.basicTrends) return { allowed: false, error: "upgrade_required" }
  if (requested === "90d" && entitlement.plan !== "ultra") return { allowed: false, error: "range_upgrade_required" }
  return { allowed: true, range: requested }
}
