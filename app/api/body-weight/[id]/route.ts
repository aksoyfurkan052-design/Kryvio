import { z } from "zod"
import { validateApiRequest } from "@/lib/apiSecurity"
import { authenticateRequest } from "@/lib/serverAuth"
import { getHealthConsentState } from "@/lib/healthConsent"
import { nativeJson, nativePreflight } from "@/lib/nativeCors"
import { getSupabaseAdmin } from "@/lib/supabaseAdmin"
import { recalculateEnergyExpenditure, rowToBodyWeight } from "@/lib/expenditureServer"
import { refreshIntelligence } from "@/lib/intelligence/server"
import { dayKeyAt } from "@kryvio/core"

const schema = z.object({ weightKg: z.number().min(30).max(350), measuredAt: z.string().datetime().optional() }).strict()

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const guard = validateApiRequest(request, { methods: "PATCH", contentTypes: ["application/json"], maxBytes: 4_096, requireIdempotency: true })
  if (!guard.ok) return nativeJson(request, { error: guard.error }, { status: guard.status })
  const context = await authenticateRequest(request)
  if (!context) return nativeJson(request, { error: "unauthorized" }, { status: 401 })
  if (!(await getHealthConsentState(context)).granted) return nativeJson(request, { error: "health_consent_required" }, { status: 403 })
  const { id } = await params
  if (!/^[0-9a-f-]{36}$/i.test(id)) return nativeJson(request, { error: "weight_not_found" }, { status: 404 })
  const parsed = schema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return nativeJson(request, { error: "invalid_weight" }, { status: 400 })
  const admin = getSupabaseAdmin()
  if (!admin) return nativeJson(request, { error: "service_unavailable" }, { status: 503 })
  const measuredAt = parsed.data.measuredAt ?? new Date().toISOString()
  const dateKey = dayKeyAt(measuredAt, context.timeZone)
  const { data, error } = await admin.from("body_weight_entries").update({ weight_kg: parsed.data.weightKg, measured_at: measuredAt, date_key: dateKey }).eq("id", id).eq("user_id", context.user.id).eq("source", "manual").select("id,date_key,measured_at,weight_kg,source,source_record_id").maybeSingle()
  if (error || !data) return nativeJson(request, { error: "weight_not_found" }, { status: 404 })
  await admin.from("profiles").update({ weight_kg: parsed.data.weightKg, updated_at: new Date().toISOString() }).eq("id", context.user.id)
  const energyExpenditure = await recalculateEnergyExpenditure(context, dateKey).catch(() => null)
  const intelligence = await refreshIntelligence(context, "weight", guard.context.requestId, dateKey, { skipDomainRecalculation: true }).catch(() => null)
  return nativeJson(request, { entry: rowToBodyWeight(data), energyExpenditure, intelligence })
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const guard = validateApiRequest(request, { methods: "DELETE", requireIdempotency: true })
  if (!guard.ok) return nativeJson(request, { error: guard.error }, { status: guard.status })
  const context = await authenticateRequest(request)
  if (!context) return nativeJson(request, { error: "unauthorized" }, { status: 401 })
  if (!(await getHealthConsentState(context)).granted) return nativeJson(request, { error: "health_consent_required" }, { status: 403 })
  const { id } = await params
  const admin = getSupabaseAdmin()
  if (!admin) return nativeJson(request, { error: "service_unavailable" }, { status: 503 })
  const { data, error } = await admin.from("body_weight_entries").delete().eq("id", id).eq("user_id", context.user.id).eq("source", "manual").select("id").maybeSingle()
  if (error || !data) return nativeJson(request, { error: "weight_not_found" }, { status: 404 })
  const energyExpenditure = await recalculateEnergyExpenditure(context).catch(() => null)
  const intelligence = await refreshIntelligence(context, "weight", guard.context.requestId, dayKeyAt(new Date(), context.timeZone), { skipDomainRecalculation: true }).catch(() => null)
  return nativeJson(request, { deleted: true, energyExpenditure, intelligence })
}

export function OPTIONS(request: Request) { return nativePreflight(request, "PATCH, DELETE, OPTIONS") }
