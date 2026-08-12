import { validateApiRequest } from "@/lib/apiSecurity"
import { resolveRuntimeUsageEnvironment } from "@/lib/ai/usagePolicy"
import { nativeJson, nativePreflight } from "@/lib/nativeCors"
import { authenticateRequest } from "@/lib/serverAuth"
import { getSupabaseAdmin } from "@/lib/supabaseAdmin"
import { loadTrainingAdaptationHistory, TrainingAdaptationServerError } from "@/lib/trainingAdaptationServer"

export async function GET(request: Request) {
  const guard = validateApiRequest(request, { methods: "GET" })
  if (!guard.ok) return nativeJson(request, { error: guard.error }, { status: guard.status })
  const context = await authenticateRequest(request)
  if (!context) return nativeJson(request, { error: "unauthorized", traceId: guard.context.traceId }, { status: 401 })
  const environment = resolveRuntimeUsageEnvironment()
  const admin = getSupabaseAdmin()
  if (!environment || !admin) return nativeJson(request, { error: "service_unavailable", traceId: guard.context.traceId }, { status: 503 })
  const url = new URL(request.url)
  const planVersionValue = url.searchParams.get("planVersion")
  const sessionId = url.searchParams.get("sessionId")?.trim() || undefined
  const planVersion = planVersionValue && /^\d+$/.test(planVersionValue) ? Number(planVersionValue) : undefined
  if ((planVersionValue && planVersion === undefined) || (sessionId && !/^[a-zA-Z0-9_-]{4,180}$/.test(sessionId))) return nativeJson(request, { error: "invalid_adaptation_query", traceId: guard.context.traceId }, { status: 400 })
  try {
    const events = await loadTrainingAdaptationHistory({ admin, userId: context.user.id, environment, planVersion, sessionId, limit: 20 })
    return nativeJson(request, { events, traceId: guard.context.traceId })
  } catch (error) {
    const failure = error instanceof TrainingAdaptationServerError ? error : new TrainingAdaptationServerError("training_adaptation_unavailable", 503)
    return nativeJson(request, { error: failure.code, traceId: guard.context.traceId }, { status: failure.status })
  }
}

export function OPTIONS(request: Request) {
  return nativePreflight(request, "GET, OPTIONS")
}
