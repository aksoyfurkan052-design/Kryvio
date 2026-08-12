import { z } from "zod"
import { validateApiRequest } from "@/lib/apiSecurity"
import { resolveRuntimeUsageEnvironment } from "@/lib/ai/usagePolicy"
import { trainingApiFailure, trainingSetupRequestSchema } from "@/lib/adaptiveTrainingServer"
import { nativeJson, nativePreflight } from "@/lib/nativeCors"
import { authenticateRequest } from "@/lib/serverAuth"
import { getSupabaseAdmin } from "@/lib/supabaseAdmin"

const draftSchema = z.object({
  answers: trainingSetupRequestSchema,
  step: z.union([z.literal(0), z.literal(1), z.literal(2)]),
  phase: z.enum(["questions", "preview"]),
}).strict()

export async function PUT(request: Request) {
  const guard = validateApiRequest(request, { methods: "PUT", contentTypes: ["application/json"], maxBytes: 16_384, requireIdempotency: true })
  if (!guard.ok) return nativeJson(request, { error: guard.error }, { status: guard.status })
  const auth = await authenticateRequest(request)
  if (!auth) return nativeJson(request, { error: "unauthorized", traceId: guard.context.traceId }, { status: 401 })
  const parsed = draftSchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return nativeJson(request, { error: "invalid_training_setup_draft", traceId: guard.context.traceId }, { status: 400 })
  const environment = resolveRuntimeUsageEnvironment()
  if (!environment) return nativeJson(request, { error: "environment_unavailable", traceId: guard.context.traceId }, { status: 503 })
  const admin = getSupabaseAdmin()
  if (!admin) return nativeJson(request, { error: "service_unavailable", traceId: guard.context.traceId }, { status: 503 })

  const result = await admin.rpc("v53_save_training_setup_draft", {
    p_user_id: auth.user.id,
    p_environment_key: environment,
    p_request_id: guard.context.requestId,
    p_idempotency_key: guard.context.requestId,
    p_source: parsed.data.answers.source,
    p_draft: parsed.data.answers,
    p_step: parsed.data.step,
    p_phase: parsed.data.phase,
  })
  if (result.error) {
    const failure = trainingApiFailure(result.error)
    return nativeJson(request, { error: failure.error, traceId: guard.context.traceId }, { status: failure.status })
  }
  return nativeJson(request, { ...(result.data as Record<string, unknown>), traceId: guard.context.traceId })
}

export function OPTIONS(request: Request) {
  return nativePreflight(request, "PUT, OPTIONS")
}
