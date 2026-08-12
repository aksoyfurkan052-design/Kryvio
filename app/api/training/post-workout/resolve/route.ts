import { validateApiRequest } from "@/lib/apiSecurity"
import { resolveRuntimeUsageEnvironment } from "@/lib/ai/usagePolicy"
import { nativeJson, nativePreflight } from "@/lib/nativeCors"
import { authenticateRequest } from "@/lib/serverAuth"
import { getSupabaseAdmin } from "@/lib/supabaseAdmin"
import { postWorkoutResolutionRequestSchema, resolveServerPostWorkoutReview, TrainingAdaptationServerError } from "@/lib/trainingAdaptationServer"

export async function POST(request: Request) {
  const guard = validateApiRequest(request, { methods: "POST", contentTypes: ["application/json"], maxBytes: 8_192, requireIdempotency: true })
  if (!guard.ok) return nativeJson(request, { error: guard.error }, { status: guard.status })
  const context = await authenticateRequest(request)
  if (!context) return nativeJson(request, { error: "unauthorized", traceId: guard.context.traceId }, { status: 401 })
  const parsed = postWorkoutResolutionRequestSchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return nativeJson(request, { error: "invalid_post_workout_resolution", traceId: guard.context.traceId }, { status: 400 })
  const environment = resolveRuntimeUsageEnvironment()
  const admin = getSupabaseAdmin()
  if (!environment || !admin) return nativeJson(request, { error: "service_unavailable", traceId: guard.context.traceId }, { status: 503 })
  try {
    const result = await resolveServerPostWorkoutReview({ admin, userId: context.user.id, environment, timeZone: context.timeZone, requestId: guard.context.requestId, request: parsed.data })
    return nativeJson(request, { ...result, traceId: guard.context.traceId })
  } catch (error) {
    const failure = error instanceof TrainingAdaptationServerError ? error : new TrainingAdaptationServerError("post_workout_resolution_unavailable", 503)
    return nativeJson(request, { error: failure.code, traceId: guard.context.traceId }, { status: failure.status })
  }
}

export function OPTIONS(request: Request) {
  return nativePreflight(request, "POST, OPTIONS")
}
