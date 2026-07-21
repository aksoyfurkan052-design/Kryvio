import { z } from "zod"
import { authenticateRequest } from "@/lib/serverAuth"
import { nativeJson, nativePreflight } from "@/lib/nativeCors"
import { getSupabaseAdmin } from "@/lib/supabaseAdmin"
import { validateApiRequest } from "@/lib/apiSecurity"
import { dailyLoopEventValues, dayKeyAt } from "@kryvio/core"

const schema = z.object({
  event: z.enum(dailyLoopEventValues),
  dateKey: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  platform: z.enum(["web", "android", "ios"]),
  locale: z.enum(["de", "en", "tr"]),
  action: z.enum(["nutrition", "training", "recovery"]).optional(),
  day: z.number().int().min(0).max(365).optional(),
}).strict()

export async function POST(request: Request) {
  const guard = validateApiRequest(request, { methods: "POST", contentTypes: ["application/json"], maxBytes: 4_000, requireIdempotency: true })
  if (!guard.ok) return nativeJson(request, { error: guard.error }, { status: guard.status })
  const context = await authenticateRequest(request)
  if (!context) return nativeJson(request, { error: "unauthorized" }, { status: 401 })
  const parsed = schema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return nativeJson(request, { error: "invalid_daily_event" }, { status: 400 })

  const input = parsed.data
  const admin = getSupabaseAdmin()
  if (!admin) return nativeJson(request, { error: "daily_event_unavailable" }, { status: 503 })
  const dateKey = input.dateKey ?? dayKeyAt(new Date(), context.timeZone)
  const now = new Date().toISOString()
  if (input.event === "daily_decision_started") {
    await admin.from("daily_decisions").update({ acted_at: now }).eq("user_id", context.user.id).eq("date_key", dateKey)
  }
  if (input.event === "daily_decision_completed") {
    await admin.from("daily_decisions").update({ completed_at: now }).eq("user_id", context.user.id).eq("date_key", dateKey)
  }

  const { error } = await admin.from("user_events").upsert({
    id: `v36-${context.user.id}-${dateKey}-${input.platform}-${input.event}`,
    user_id: context.user.id,
    event_type: input.event,
    title: input.event,
    payload: { platform: input.platform, locale: input.locale, action: input.action ?? null, day: input.day ?? null },
  }, { onConflict: "id", ignoreDuplicates: true })
  if (error) return nativeJson(request, { error: "daily_event_failed" }, { status: 500 })
  return nativeJson(request, { recorded: true })
}

export function OPTIONS(request: Request) {
  return nativePreflight(request, "POST, OPTIONS")
}
