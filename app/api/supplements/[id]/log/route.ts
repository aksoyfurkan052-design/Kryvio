import { nativeJson, nativePreflight } from "@/lib/nativeCors"
import { validateApiRequest } from "@/lib/apiSecurity"
import { authenticateRequest } from "@/lib/serverAuth"
import { getSupabaseAdmin } from "@/lib/supabaseAdmin"
import { rowToSupplementLog, supplementLogSchema } from "@/lib/supplementServer"
import { runLiveReplan } from "@/lib/liveReplan"

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const guard = validateApiRequest(request, { methods: "POST", contentTypes: ["application/json"], maxBytes: 2_000, requireIdempotency: true })
  if (!guard.ok) return nativeJson(request, { error: guard.error }, { status: guard.status })
  const auth = await authenticateRequest(request)
  if (!auth) return nativeJson(request, { error: "unauthorized" }, { status: 401 })
  const { id } = await context.params
  const parsed = supplementLogSchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return nativeJson(request, { error: "invalid_supplement_log" }, { status: 400 })
  const admin = getSupabaseAdmin()
  if (!admin) return nativeJson(request, { error: "service_unavailable" }, { status: 503 })
  const routine = await admin.from("supplement_routines").select("id").eq("id", id).eq("user_id", auth.user.id).maybeSingle()
  if (routine.error || !routine.data) return nativeJson(request, { error: "supplement_not_found" }, { status: 404 })
  const result = await admin.from("supplement_logs").upsert({
    routine_id: id, user_id: auth.user.id, date_key: parsed.data.dateKey,
    status: parsed.data.status, acted_at: new Date().toISOString(), timezone: parsed.data.timezone,
  }, { onConflict: "routine_id,date_key" }).select("*").single()
  if (result.error) return nativeJson(request, { error: "supplement_log_failed" }, { status: 500 })
  const operationContext = { ...auth, timeZone: parsed.data.timezone }
  const replan = await runLiveReplan(operationContext, "supplement_logged", guard.context.requestId, parsed.data.dateKey)
  return nativeJson(request, { log: rowToSupplementLog(result.data), intelligence: replan.intelligence, replanFailures: replan.failures, duplicate: false })
}

export function OPTIONS(request: Request) { return nativePreflight(request, "POST, OPTIONS") }
