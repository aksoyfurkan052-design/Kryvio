import { z } from "zod"
import { authenticateRequest } from "@/lib/serverAuth"
import { recalculateDailyLoop } from "@/lib/recoveryServer"
import { nativeJson, nativePreflight } from "@/lib/nativeCors"
import { validateApiRequest } from "@/lib/apiSecurity"
import { getHealthConsentState } from "@/lib/healthConsent"
import { dayKeyAt } from "@kryvio/core"

const schema = z.object({
  dateKey: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  sourceEvent: z.enum(["bootstrap", "check_in", "health_sync", "workout_completed", "meal_changed", "manual_recalculate"]).default("manual_recalculate"),
})

export async function POST(request: Request) {
  const guard = validateApiRequest(request, { methods: "POST", contentTypes: ["application/json"], maxBytes: 2_000, requireIdempotency: true })
  if (!guard.ok) return nativeJson(request, { error: guard.error }, { status: guard.status })
  const context = await authenticateRequest(request)
  if (!context) return nativeJson(request, { error: "unauthorized" }, { status: 401 })
  if (!(await getHealthConsentState(context)).granted) return nativeJson(request, { error: "health_consent_required" }, { status: 403 })
  const parsed = schema.safeParse(await request.json().catch(() => ({})))
  if (!parsed.success) return nativeJson(request, { error: "invalid_date" }, { status: 400 })
  try {
    const dailyLoop = await recalculateDailyLoop(context, parsed.data.dateKey ?? dayKeyAt(new Date(), context.timeZone), parsed.data.sourceEvent)
    return nativeJson(request, dailyLoop)
  } catch (error) {
    return nativeJson(request, { error: error instanceof Error ? error.message : "recovery_failed" }, { status: 500 })
  }
}

export function OPTIONS(request: Request) {
  return nativePreflight(request, "POST, OPTIONS")
}
