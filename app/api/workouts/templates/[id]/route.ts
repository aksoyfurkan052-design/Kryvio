import { authenticateRequest } from "@/lib/serverAuth"
import { nativeJson, nativePreflight } from "@/lib/nativeCors"
import { buildTemplate, rowToTemplate, templatePayloadSchema, templateToRow } from "@/lib/workoutApi"
import { validateApiRequest } from "@/lib/apiSecurity"

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const guard = validateApiRequest(request, { methods: "PATCH", contentTypes: ["application/json"], maxBytes: 256_000, requireIdempotency: true })
  if (!guard.ok) return nativeJson(request, { error: guard.error }, { status: guard.status })
  const auth = await authenticateRequest(request)
  if (!auth) return nativeJson(request, { error: "unauthorized" }, { status: 401 })
  const { id } = await context.params
  const parsed = templatePayloadSchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return nativeJson(request, { error: "invalid_template" }, { status: 400 })

  const existing = await auth.supabase.from("workout_templates").select("id,created_at").eq("user_id", auth.user.id).eq("id", id).maybeSingle()
  if (existing.error) return nativeJson(request, { error: "template_read_failed" }, { status: 500 })
  if (!existing.data) return nativeJson(request, { error: "template_not_found" }, { status: 404 })

  const template = { ...buildTemplate(parsed.data, id), createdAt: existing.data.created_at }
  const result = await auth.supabase.from("workout_templates").upsert(templateToRow(auth.user.id, template)).select("*").single()
  if (result.error) return nativeJson(request, { error: "template_update_failed" }, { status: 500 })
  return nativeJson(request, { template: rowToTemplate(result.data) })
}

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  const guard = validateApiRequest(request, { methods: "DELETE", requireIdempotency: true })
  if (!guard.ok) return nativeJson(request, { error: guard.error }, { status: guard.status })
  const auth = await authenticateRequest(request)
  if (!auth) return nativeJson(request, { error: "unauthorized" }, { status: 401 })
  const { id } = await context.params
  const result = await auth.supabase.from("workout_templates").delete().eq("user_id", auth.user.id).eq("id", id)
  if (result.error) return nativeJson(request, { error: "template_delete_failed" }, { status: 500 })
  return nativeJson(request, { deleted: true })
}

export function OPTIONS(request: Request) {
  return nativePreflight(request, "PATCH, DELETE, OPTIONS")
}
