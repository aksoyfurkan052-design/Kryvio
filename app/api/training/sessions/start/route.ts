import { validateApiRequest } from "@/lib/apiSecurity"
import { resolveRuntimeUsageEnvironment } from "@/lib/ai/usagePolicy"
import { nativeJson, nativePreflight } from "@/lib/nativeCors"
import { authenticateRequest } from "@/lib/serverAuth"
import { adaptiveTrainingSessionStartSchema, startSessionFromAdaptivePlan } from "@/lib/workoutApi"

export async function POST(request: Request) {
  const guard = validateApiRequest(request, { methods: "POST", contentTypes: ["application/json"], maxBytes: 4_096, requireIdempotency: true })
  if (!guard.ok) return nativeJson(request, { error: guard.error }, { status: guard.status })
  const context = await authenticateRequest(request)
  if (!context) return nativeJson(request, { error: "unauthorized", traceId: guard.context.traceId }, { status: 401 })
  const parsed = adaptiveTrainingSessionStartSchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return nativeJson(request, { error: "invalid_adaptive_training_start", traceId: guard.context.traceId }, { status: 400 })
  const environment = resolveRuntimeUsageEnvironment()
  if (!environment) return nativeJson(request, { error: "environment_unavailable", traceId: guard.context.traceId }, { status: 503 })
  const result = await startSessionFromAdaptivePlan(context, parsed.data, guard.context.requestId, environment)
  if ("error" in result) return nativeJson(request, { error: result.error, safety: "safety" in result ? result.safety : undefined, traceId: guard.context.traceId }, { status: result.status })
  return nativeJson(request, { workout: result.workout, replayed: result.replayed ?? false, traceId: guard.context.traceId }, { status: result.replayed ? 200 : 201 })
}

export function OPTIONS(request: Request) {
  return nativePreflight(request, "POST, OPTIONS")
}
