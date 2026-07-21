import { z } from "zod"
import { validateApiRequest } from "@/lib/apiSecurity"
import { nativeJson, nativePreflight } from "@/lib/nativeCors"
import { authenticateRequest, getBetaAccess } from "@/lib/serverAuth"
import { refreshIntelligence } from "@/lib/intelligence/server"

const schema = z.object({
  event: z.enum(["meal", "weight", "workout", "check_in", "health_sync", "supplement"]),
  dateKey: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
}).strict()

export async function POST(request: Request) {
  const guard = validateApiRequest(request, { methods: "POST", contentTypes: ["application/json"], maxBytes: 2048, requireIdempotency: true })
  if (!guard.ok) return nativeJson(request, { error: guard.error }, { status: guard.status })
  const context = await authenticateRequest(request)
  if (!context) return nativeJson(request, { error: "unauthorized", traceId: guard.context.traceId }, { status: 401 })
  const access = await getBetaAccess(context)
  if (!access.granted) return nativeJson(request, { error: "beta_access_required", traceId: guard.context.traceId }, { status: 403 })
  const parsed = schema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return nativeJson(request, { error: "invalid_refresh", traceId: guard.context.traceId }, { status: 400 })
  try {
    const result = await refreshIntelligence(context, parsed.data.event, guard.context.requestId, parsed.data.dateKey)
    return nativeJson(request, { ...result, traceId: guard.context.traceId })
  } catch {
    return nativeJson(request, { error: "intelligence_refresh_failed", traceId: guard.context.traceId }, { status: 503 })
  }
}

export function OPTIONS(request: Request) {
  return nativePreflight(request, "POST, OPTIONS")
}
