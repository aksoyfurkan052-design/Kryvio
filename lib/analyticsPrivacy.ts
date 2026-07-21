export type AnalyticsPropertyValue = string | number | boolean | null

const allowedAnalyticsPropertyKeys = new Set([
  "action",
  "app_build",
  "capability_group",
  "category",
  "confirmation_required",
  "error",
  "error_code",
  "flow",
  "format",
  "locale",
  "method",
  "plan",
  "platform",
  "result",
  "source",
  "status",
  "success",
])

export function sanitizeAnalyticsProperties(properties: Record<string, AnalyticsPropertyValue> = {}) {
  return Object.fromEntries(
    Object.entries(properties)
      .filter(([key, value]) => allowedAnalyticsPropertyKeys.has(key) && (value === null || ["string", "number", "boolean"].includes(typeof value)))
      .map(([key, value]) => [key, typeof value === "string" ? value.slice(0, 120) : value]),
  )
}
