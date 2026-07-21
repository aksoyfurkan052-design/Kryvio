import { authenticateRequest } from "@/lib/serverAuth"
import { nativeJson, nativePreflight } from "@/lib/nativeCors"
import { buildTemplate, rowToTemplate, templatePayloadSchema, templateToRow } from "@/lib/workoutApi"
import { validateApiRequest } from "@/lib/apiSecurity"

export async function GET(request: Request) {
  const guard = validateApiRequest(request, { methods: "GET" })
  if (!guard.ok) return nativeJson(request, { error: guard.error }, { status: guard.status })
  const context = await authenticateRequest(request)
  if (!context) return nativeJson(request, { error: "unauthorized" }, { status: 401 })
  const { data, error } = await context.supabase
    .from("workout_templates")
    .select("*")
    .eq("user_id", context.user.id)
    .order("favorite", { ascending: false })
    .order("updated_at", { ascending: false })
    .limit(80)
  if (error) return nativeJson(request, { error: "templates_read_failed" }, { status: 500 })
  return nativeJson(request, { templates: (data ?? []).map(rowToTemplate) })
}

export async function POST(request: Request) {
  const guard = validateApiRequest(request, { methods: "POST", contentTypes: ["application/json"], maxBytes: 256_000, requireIdempotency: true })
  if (!guard.ok) return nativeJson(request, { error: guard.error }, { status: guard.status })
  const context = await authenticateRequest(request)
  if (!context) return nativeJson(request, { error: "unauthorized" }, { status: 401 })
  const parsed = templatePayloadSchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return nativeJson(request, { error: "invalid_template" }, { status: 400 })
  const template = buildTemplate(parsed.data)
  const result = await context.supabase.from("workout_templates").insert(templateToRow(context.user.id, template)).select("*").single()
  if (result.error) return nativeJson(request, { error: "template_create_failed" }, { status: 500 })
  return nativeJson(request, { template: rowToTemplate(result.data) }, { status: 201 })
}

export function OPTIONS(request: Request) {
  return nativePreflight(request, "GET, POST, OPTIONS")
}
