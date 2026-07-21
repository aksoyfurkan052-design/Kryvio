import { addDaysToDayKey, buildAnalyticsPayload, dayBoundsUtc, dayKeyAt, type AnalyticsRange } from "@kryvio/core"
import { validateApiRequest } from "@/lib/apiSecurity"
import { resolveAnalyticsRangeAccess } from "@/lib/analyticsAccess"
import { nativeJson, nativePreflight } from "@/lib/nativeCors"
import { authenticateRequest, getBetaAccess, getEntitlement } from "@/lib/serverAuth"

const allowedRanges = new Set<AnalyticsRange>(["7d", "30d", "90d"])

export async function GET(request: Request) {
  const guard = validateApiRequest(request, { methods: "GET" })
  if (!guard.ok) return nativeJson(request, { error: guard.error }, { status: guard.status })
  const context = await authenticateRequest(request)
  if (!context) return nativeJson(request, { error: "unauthorized" }, { status: 401 })
  const betaAccess = await getBetaAccess(context)
  if (!betaAccess.granted) return nativeJson(request, { error: "beta_access_required" }, { status: 403 })

  const requested = new URL(request.url).searchParams.get("range") as AnalyticsRange | null
  const requestedRange = requested && allowedRanges.has(requested) ? requested : "30d"
  const entitlement = await getEntitlement(context, betaAccess)
  const access = resolveAnalyticsRangeAccess(entitlement, requestedRange)
  if (!access.allowed) return nativeJson(request, { error: access.error }, { status: 403 })
  const range = access.range
  const days = range === "7d" ? 7 : range === "30d" ? 30 : 90
  const dateKey = addDaysToDayKey(dayKeyAt(new Date(), context.timeZone), -days + 1)
  const iso = dayBoundsUtc(dateKey, context.timeZone).start.toISOString()
  const userId = context.user.id

  const [weights, expenditure, health, recovery, workouts] = await Promise.all([
    context.supabase.from("body_weight_entries").select("date_key,measured_at,weight_kg,source").eq("user_id", userId).gte("date_key", dateKey).order("measured_at"),
    context.supabase.from("energy_expenditure_states").select("date_key,estimated_tdee,status,confidence,coverage").eq("user_id", userId).gte("date_key", dateKey).order("date_key"),
    context.supabase.from("health_daily_summaries").select("date_key,sleep_minutes,hrv_ms,hrv_method,resting_heart_rate,steps,active_energy_kcal,source,source_updated_at").eq("user_id", userId).gte("date_key", dateKey).order("date_key"),
    context.supabase.from("recovery_daily_states").select("date_key,readiness,readiness_low,readiness_high,confidence,input_coverage,freshness").eq("user_id", userId).gte("date_key", dateKey).order("date_key"),
    context.supabase.from("workouts").select("created_at,ended_at,status,completed,duration_min,elapsed_seconds,metrics,exercises").eq("user_id", userId).gte("created_at", iso).order("created_at"),
  ])
  const failure = [weights, expenditure, health, recovery, workouts].find((result) => result.error)?.error
  if (failure) return nativeJson(request, { error: "analytics_unavailable" }, { status: 500 })

  return nativeJson(request, buildAnalyticsPayload({
    range,
    timeZone: context.timeZone,
    weights: weights.data ?? [],
    expenditure: expenditure.data ?? [],
    health: health.data ?? [],
    recovery: recovery.data ?? [],
    workouts: workouts.data ?? [],
  }))
}

export function OPTIONS(request: Request) { return nativePreflight(request, "GET, OPTIONS") }
