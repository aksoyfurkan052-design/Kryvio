import { nativeJson, nativePreflight } from "@/lib/nativeCors"
import { validateApiRequest } from "@/lib/apiSecurity"
import { authenticateRequest } from "@/lib/serverAuth"
import { getSupabaseAdmin } from "@/lib/supabaseAdmin"
import { rowToSupplementRoutine, supplementUpdateSchema } from "@/lib/supplementServer"
import { formatSupplementDose } from "@kryvio/core"

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const guard = validateApiRequest(request, { methods: "PATCH", contentTypes: ["application/json"], maxBytes: 8_000, requireIdempotency: true })
  if (!guard.ok) return nativeJson(request, { error: guard.error }, { status: guard.status })
  const auth = await authenticateRequest(request)
  if (!auth) return nativeJson(request, { error: "unauthorized" }, { status: 401 })
  const { id } = await context.params
  if (!/^[0-9a-f-]{36}$/i.test(id)) return nativeJson(request, { error: "supplement_not_found" }, { status: 404 })
  const parsed = supplementUpdateSchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return nativeJson(request, { error: "invalid_supplement" }, { status: 400 })
  const admin = getSupabaseAdmin()
  if (!admin) return nativeJson(request, { error: "service_unavailable" }, { status: 503 })
  const existing = await admin.from("supplement_routines").select("id").eq("id", id).eq("user_id", auth.user.id).maybeSingle()
  if (existing.error || !existing.data) return nativeJson(request, { error: "supplement_not_found" }, { status: 404 })
  const value = parsed.data
  const patch: Record<string, unknown> = { updated_at: new Date().toISOString() }
  if (value.templateKey !== undefined) patch.template_key = value.templateKey
  if (value.name !== undefined) patch.name = value.name
  if (value.doseAmount !== undefined) patch.dose_amount = value.doseAmount
  if (value.doseUnit !== undefined) patch.dose_unit = value.doseUnit
  if (value.doseAmount !== undefined || value.doseUnit !== undefined) {
    const current = await admin.from("supplement_routines").select("dose_amount,dose_unit").eq("id", id).eq("user_id", auth.user.id).single()
    const amount = value.doseAmount ?? Number(current.data?.dose_amount)
    const unit = value.doseUnit ?? current.data?.dose_unit
    patch.dose_label = formatSupplementDose(amount, unit)
  }
  if (value.reminderTime !== undefined) patch.reminder_time = value.reminderTime
  if (value.reminderEnabled !== undefined) patch.reminder_enabled = value.reminderEnabled
  if (value.active !== undefined) patch.active = value.active
  if (value.timezone !== undefined) patch.timezone = value.timezone
  const result = await admin.from("supplement_routines").update(patch).eq("id", id).eq("user_id", auth.user.id).select("*").single()
  if (result.error) return nativeJson(request, { error: "supplement_update_failed" }, { status: 500 })
  return nativeJson(request, { routine: rowToSupplementRoutine(result.data) })
}

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  const guard = validateApiRequest(request, { methods: "DELETE", requireIdempotency: true })
  if (!guard.ok) return nativeJson(request, { error: guard.error }, { status: guard.status })
  const auth = await authenticateRequest(request)
  if (!auth) return nativeJson(request, { error: "unauthorized" }, { status: 401 })
  const { id } = await context.params
  const admin = getSupabaseAdmin()
  if (!admin) return nativeJson(request, { error: "service_unavailable" }, { status: 503 })
  const result = await admin.from("supplement_routines").delete().eq("id", id).eq("user_id", auth.user.id).select("id")
  if (result.error) return nativeJson(request, { error: "supplement_delete_failed" }, { status: 500 })
  if (!result.data?.length) return nativeJson(request, { error: "supplement_not_found" }, { status: 404 })
  return nativeJson(request, { deleted: true })
}

export function OPTIONS(request: Request) { return nativePreflight(request, "PATCH, DELETE, OPTIONS") }
