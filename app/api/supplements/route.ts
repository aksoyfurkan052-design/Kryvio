import { nativeJson, nativePreflight } from "@/lib/nativeCors"
import { validateApiRequest } from "@/lib/apiSecurity"
import { authenticateRequest } from "@/lib/serverAuth"
import { getSupabaseAdmin } from "@/lib/supabaseAdmin"
import { buildSupplementToday, rowToSupplementRoutine, supplementCreateSchema } from "@/lib/supplementServer"
import { dayKeyAt, formatSupplementDose } from "@kryvio/core"

export async function GET(request: Request) {
  const guard = validateApiRequest(request, { methods: "GET" })
  if (!guard.ok) return nativeJson(request, { error: guard.error }, { status: guard.status })
  const auth = await authenticateRequest(request)
  if (!auth) return nativeJson(request, { error: "unauthorized" }, { status: 401 })
  const dateKey = new URL(request.url).searchParams.get("date") || dayKeyAt(new Date(), auth.timeZone)
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) return nativeJson(request, { error: "invalid_date" }, { status: 400 })
  const [routines, logs] = await Promise.all([
    auth.supabase.from("supplement_routines").select("*").eq("user_id", auth.user.id).order("sort_order").order("created_at"),
    auth.supabase.from("supplement_logs").select("*").eq("user_id", auth.user.id).eq("date_key", dateKey),
  ])
  if (routines.error || logs.error) return nativeJson(request, { error: "supplements_read_failed" }, { status: 500 })
  return nativeJson(request, { routines: (routines.data ?? []).map(rowToSupplementRoutine), today: buildSupplementToday(routines.data ?? [], logs.data ?? []) })
}

export async function POST(request: Request) {
  const guard = validateApiRequest(request, { methods: "POST", contentTypes: ["application/json"], maxBytes: 8_000, requireIdempotency: true })
  if (!guard.ok) return nativeJson(request, { error: guard.error }, { status: guard.status })
  const auth = await authenticateRequest(request)
  if (!auth) return nativeJson(request, { error: "unauthorized" }, { status: 401 })
  const parsed = supplementCreateSchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return nativeJson(request, { error: "invalid_supplement" }, { status: 400 })
  const admin = getSupabaseAdmin()
  if (!admin) return nativeJson(request, { error: "service_unavailable" }, { status: 503 })
  const value = parsed.data
  const result = await admin.from("supplement_routines").insert({
    id: value.id || crypto.randomUUID(), user_id: auth.user.id, template_key: value.templateKey,
    name: value.name, dose_amount: value.doseAmount, dose_unit: value.doseUnit,
    dose_label: formatSupplementDose(value.doseAmount, value.doseUnit), reminder_time: value.reminderTime,
    reminder_enabled: value.reminderEnabled, active: value.active, timezone: value.timezone, source: "user",
  }).select("*").single()
  if (result.error) return nativeJson(request, { error: "supplement_create_failed" }, { status: 500 })
  return nativeJson(request, { routine: rowToSupplementRoutine(result.data) }, { status: 201 })
}

export function OPTIONS(request: Request) { return nativePreflight(request, "GET, POST, OPTIONS") }
