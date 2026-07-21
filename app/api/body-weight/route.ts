import { z } from "zod"
import { validateApiRequest } from "@/lib/apiSecurity"
import { authenticateRequest } from "@/lib/serverAuth"
import { getHealthConsentState } from "@/lib/healthConsent"
import { nativeJson, nativePreflight } from "@/lib/nativeCors"
import { getSupabaseAdmin } from "@/lib/supabaseAdmin"
import { recalculateEnergyExpenditure, rowToBodyWeight } from "@/lib/expenditureServer"
import { refreshIntelligence } from "@/lib/intelligence/server"
import { addDaysToDayKey, dayKeyAt } from "@kryvio/core"

const weightSchema = z.object({
  weightKg: z.number().min(30).max(350),
  measuredAt: z.string().datetime().optional(),
  timezone: z.string().min(1).max(100).optional(),
}).strict()

export async function GET(request: Request) {
  const guard = validateApiRequest(request, { methods: "GET" })
  if (!guard.ok) return nativeJson(request, { error: guard.error }, { status: guard.status })
  const context = await authenticateRequest(request)
  if (!context) return nativeJson(request, { error: "unauthorized" }, { status: 401 })
  if (!(await getHealthConsentState(context)).granted) return nativeJson(request, { error: "health_consent_required" }, { status: 403 })
  const since = addDaysToDayKey(dayKeyAt(new Date(), context.timeZone), -89)
  const { data, error } = await context.supabase.from("body_weight_entries").select("id,date_key,measured_at,weight_kg,source,source_record_id").eq("user_id", context.user.id).gte("date_key", since).order("measured_at", { ascending: false })
  if (error) return nativeJson(request, { error: "weight_read_failed", traceId: guard.context.traceId }, { status: 500 })
  return nativeJson(request, { entries: (data ?? []).map(rowToBodyWeight), traceId: guard.context.traceId })
}

export async function POST(request: Request) {
  const guard = validateApiRequest(request, { methods: "POST", contentTypes: ["application/json"], maxBytes: 4_096, requireIdempotency: true })
  if (!guard.ok) return nativeJson(request, { error: guard.error }, { status: guard.status })
  const context = await authenticateRequest(request)
  if (!context) return nativeJson(request, { error: "unauthorized" }, { status: 401 })
  if (!(await getHealthConsentState(context)).granted) return nativeJson(request, { error: "health_consent_required", traceId: guard.context.traceId }, { status: 403 })
  const parsed = weightSchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return nativeJson(request, { error: "invalid_weight", traceId: guard.context.traceId }, { status: 400 })
  const admin = getSupabaseAdmin()
  if (!admin) return nativeJson(request, { error: "service_unavailable", traceId: guard.context.traceId }, { status: 503 })
  const measuredAt = parsed.data.measuredAt ?? new Date().toISOString()
  const timeZone = parsed.data.timezone ?? context.timeZone
  const dateKey = dayKeyAt(measuredAt, timeZone)
  const { data, error } = await admin.from("body_weight_entries").insert({
    user_id: context.user.id,
    date_key: dateKey,
    measured_at: measuredAt,
    weight_kg: parsed.data.weightKg,
    source: "manual",
    source_record_id: `manual:${guard.context.requestId}`,
    timezone: timeZone,
    measurement_method: "scale",
  }).select("id,date_key,measured_at,weight_kg,source,source_record_id").single()
  if (error || !data) return nativeJson(request, { error: "weight_save_failed", traceId: guard.context.traceId }, { status: 500 })
  await admin.from("profiles").update({ weight_kg: parsed.data.weightKg, updated_at: new Date().toISOString() }).eq("id", context.user.id)
  const energyExpenditure = await recalculateEnergyExpenditure(context, dateKey).catch(() => null)
  const intelligence = await refreshIntelligence(context, "weight", guard.context.requestId, dateKey, { skipDomainRecalculation: true }).catch(() => null)
  return nativeJson(request, { entry: rowToBodyWeight(data), energyExpenditure, intelligence, traceId: guard.context.traceId }, { status: 201 })
}

export function OPTIONS(request: Request) { return nativePreflight(request, "GET, POST, OPTIONS") }
