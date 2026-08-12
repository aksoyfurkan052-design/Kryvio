import { validateApiRequest } from "@/lib/apiSecurity"
import { resolveRuntimeUsageEnvironment } from "@/lib/ai/usagePolicy"
import { trainingApiFailure } from "@/lib/adaptiveTrainingServer"
import { nativeJson, nativePreflight } from "@/lib/nativeCors"
import { authenticateRequest } from "@/lib/serverAuth"
import { getSupabaseAdmin } from "@/lib/supabaseAdmin"

export async function POST(request: Request) {
  const guard = validateApiRequest(request, { methods: "POST", contentTypes: ["application/json"], maxBytes: 1_024, requireIdempotency: true })
  if (!guard.ok) return nativeJson(request, { error: guard.error }, { status: guard.status })
  const auth = await authenticateRequest(request)
  if (!auth) return nativeJson(request, { error: "unauthorized", traceId: guard.context.traceId }, { status: 401 })
  const environment = resolveRuntimeUsageEnvironment()
  if (!environment) return nativeJson(request, { error: "environment_unavailable", traceId: guard.context.traceId }, { status: 503 })
  const admin = getSupabaseAdmin()
  if (!admin) return nativeJson(request, { error: "service_unavailable", traceId: guard.context.traceId }, { status: 503 })
  const result = await admin.rpc("v53_skip_training_setup", { p_user_id: auth.user.id, p_environment_key: environment, p_request_id: guard.context.requestId })
  if (result.error) {
    const failure = trainingApiFailure(result.error)
    return nativeJson(request, { error: failure.error, traceId: guard.context.traceId }, { status: failure.status })
  }
  return nativeJson(request, { ...(result.data as Record<string, unknown>), traceId: guard.context.traceId })
}

export function OPTIONS(request: Request) {
  return nativePreflight(request, "POST, OPTIONS")
}
