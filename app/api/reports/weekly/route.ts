import { validateApiRequest } from "@/lib/apiSecurity"
import { nativeJson, nativePreflight } from "@/lib/nativeCors"
import { authenticateRequest, getBetaAccess, getEntitlement } from "@/lib/serverAuth"
import { ensureIntelligenceSnapshot } from "@/lib/intelligence/server"
import { dayKeyAt, resolveProductCapabilities } from "@kryvio/core"

export async function GET(request: Request) {
  const guard = validateApiRequest(request, { methods: "GET" })
  if (!guard.ok) return nativeJson(request, { error: guard.error }, { status: guard.status })
  const context = await authenticateRequest(request)
  if (!context) return nativeJson(request, { error: "unauthorized", traceId: guard.context.traceId }, { status: 401 })
  const betaAccess = await getBetaAccess(context)
  const entitlement = await getEntitlement(context, betaAccess)
  if (!resolveProductCapabilities(entitlement).weeklyReport) return nativeJson(request, { error: "upgrade_required", traceId: guard.context.traceId }, { status: 403 })
  try {
    const snapshot = await ensureIntelligenceSnapshot(context, dayKeyAt(new Date(), context.timeZone))
    return nativeJson(request, { review: snapshot.weeklyReview, traceId: guard.context.traceId })
  } catch {
    return nativeJson(request, { error: "weekly_review_unavailable", traceId: guard.context.traceId }, { status: 503 })
  }
}

export function OPTIONS(request: Request) {
  return nativePreflight(request, "GET, OPTIONS")
}
