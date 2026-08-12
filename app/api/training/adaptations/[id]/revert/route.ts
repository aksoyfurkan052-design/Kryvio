import { validateApiRequest } from "@/lib/apiSecurity"
import { resolveRuntimeUsageEnvironment } from "@/lib/ai/usagePolicy"
import { nativeJson, nativePreflight } from "@/lib/nativeCors"
import { authenticateRequest } from "@/lib/serverAuth"
import { getSupabaseAdmin } from "@/lib/supabaseAdmin"
import { IntelligenceConfirmationServerError, markIntelligenceDecisionRevertedForAdaptation } from "@/lib/intelligenceConfirmationServer"
import { revertServerTrainingAdaptation, TrainingAdaptationServerError } from "@/lib/trainingAdaptationServer"

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const guard = validateApiRequest(request, { methods: "POST", contentTypes: ["application/json"], maxBytes: 512, requireIdempotency: true })
  if (!guard.ok) return nativeJson(request, { error: guard.error }, { status: guard.status })
  const context = await authenticateRequest(request)
  if (!context) return nativeJson(request, { error: "unauthorized", traceId: guard.context.traceId }, { status: 401 })
  const { id } = await params
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)) return nativeJson(request, { error: "adaptation_not_found", traceId: guard.context.traceId }, { status: 404 })
  const environment = resolveRuntimeUsageEnvironment()
  const admin = getSupabaseAdmin()
  if (!environment || !admin) return nativeJson(request, { error: "service_unavailable", traceId: guard.context.traceId }, { status: 503 })
  try {
    const event = await revertServerTrainingAdaptation({ admin, userId: context.user.id, environment, eventId: id, requestId: guard.context.requestId, timeZone: context.timeZone })
    const decision = await markIntelligenceDecisionRevertedForAdaptation({
      admin,
      userId: context.user.id,
      environment,
      parentEventId: id,
      revertEventId: event.id,
      requestId: guard.context.requestId,
    })
    return nativeJson(request, { event, decision, traceId: guard.context.traceId })
  } catch (error) {
    const failure = error instanceof TrainingAdaptationServerError
      ? error
      : error instanceof IntelligenceConfirmationServerError
        ? new TrainingAdaptationServerError(error.code, error.status)
        : new TrainingAdaptationServerError("training_adaptation_unavailable", 503)
    return nativeJson(request, { error: failure.code, traceId: guard.context.traceId }, { status: failure.status })
  }
}

export function OPTIONS(request: Request) {
  return nativePreflight(request, "POST, OPTIONS")
}
