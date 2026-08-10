import { validateApiRequest } from "@/lib/apiSecurity"
import { nativeJson, nativePreflight } from "@/lib/nativeCors"
import { authenticateRequest } from "@/lib/serverAuth"
import { getSupabaseAdmin } from "@/lib/supabaseAdmin"
import {
  IntelligenceV1ServerError,
  loadPersonalizationOverview,
  resolveIntelligenceV1Runtime,
} from "@/lib/intelligenceV1Server"

export async function GET(request: Request) {
  const guard = validateApiRequest(request, { methods: "GET" })
  if (!guard.ok) return nativeJson(request, { error: guard.error }, { status: guard.status })
  const auth = await authenticateRequest(request)
  if (!auth) return nativeJson(request, { error: "unauthorized", traceId: guard.context.traceId }, { status: 401 })
  const environment = resolveIntelligenceV1Runtime()
  const admin = getSupabaseAdmin()
  if (!environment || !admin) return nativeJson(request, { error: "intelligence_v1_unavailable", traceId: guard.context.traceId }, { status: 503 })
  try {
    const overview = await loadPersonalizationOverview({ admin, userId: auth.user.id, environment })
    return nativeJson(request, { overview, traceId: guard.context.traceId }, { headers: { "Cache-Control": "private, no-store" } })
  } catch (error) {
    const failure = error instanceof IntelligenceV1ServerError ? error : new IntelligenceV1ServerError("intelligence_read_failed", 503)
    return nativeJson(request, { error: failure.code, traceId: guard.context.traceId }, { status: failure.status })
  }
}

export function OPTIONS(request: Request) {
  return nativePreflight(request, "GET, OPTIONS")
}
