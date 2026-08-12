import { validateApiRequest } from "@/lib/apiSecurity"
import { resolveRuntimeUsageEnvironment } from "@/lib/ai/usagePolicy"
import { trainingApiFailure, trainingSetupRequestSchema, trainingSetupRpcInput } from "@/lib/adaptiveTrainingServer"
import { nativeJson, nativePreflight } from "@/lib/nativeCors"
import { authenticateRequest } from "@/lib/serverAuth"
import { getSupabaseAdmin } from "@/lib/supabaseAdmin"

export async function POST(request: Request) {
  const guard = validateApiRequest(request, { methods: "POST", contentTypes: ["application/json"], maxBytes: 16_384 })
  if (!guard.ok) return nativeJson(request, { error: guard.error }, { status: guard.status })
  const auth = await authenticateRequest(request)
  if (!auth) return nativeJson(request, { error: "unauthorized", traceId: guard.context.traceId }, { status: 401 })
  const parsed = trainingSetupRequestSchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return nativeJson(request, { error: "invalid_training_setup", traceId: guard.context.traceId }, { status: 400 })
  const environment = resolveRuntimeUsageEnvironment()
  if (!environment) return nativeJson(request, { error: "environment_unavailable", traceId: guard.context.traceId }, { status: 503 })
  const admin = getSupabaseAdmin()
  if (!admin) return nativeJson(request, { error: "service_unavailable", traceId: guard.context.traceId }, { status: 503 })

  const current = await admin.from("training_plan_versions").select("plan_version").eq("user_id", auth.user.id).eq("environment_key", environment).eq("status", "active").maybeSingle()
  if (current.error) {
    const failure = trainingApiFailure(current.error)
    return nativeJson(request, { error: failure.error, traceId: guard.context.traceId }, { status: failure.status })
  }
  try {
    const generated = trainingSetupRpcInput({
      userId: auth.user.id,
      environment,
      requestId: guard.context.requestId,
      request: parsed.data,
      currentPlanVersion: Number(current.data?.plan_version ?? 0),
    })
    return nativeJson(request, { profile: generated.profile, preview: generated.plan, persisted: false, traceId: guard.context.traceId })
  } catch {
    return nativeJson(request, { error: "invalid_training_setup", traceId: guard.context.traceId }, { status: 400 })
  }
}

export function OPTIONS(request: Request) {
  return nativePreflight(request, "POST, OPTIONS")
}
