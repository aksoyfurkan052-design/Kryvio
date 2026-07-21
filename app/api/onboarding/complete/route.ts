import { nativeJson, nativePreflight } from "@/lib/nativeCors"
import { validateApiRequest } from "@/lib/apiSecurity"
import { authenticateRequest } from "@/lib/serverAuth"
import { getSupabaseAdmin } from "@/lib/supabaseAdmin"
import { buildOnboardingRpcInput, onboardingRequestSchema } from "@/lib/onboardingServer"

export async function POST(request: Request) {
  const guard = validateApiRequest(request, { methods: "POST", contentTypes: ["application/json"], maxBytes: 64_000, requireIdempotency: true })
  if (!guard.ok) return nativeJson(request, { error: guard.error }, { status: guard.status })
  const auth = await authenticateRequest(request)
  if (!auth) return nativeJson(request, { error: "unauthorized", traceId: guard.context.traceId }, { status: 401 })
  const parsed = onboardingRequestSchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) {
    const invalidFields = [...new Set(parsed.error.issues.map((issue) => issue.path.join(".")).filter(Boolean))]
    console.warn("[onboarding.complete] invalid payload", { traceId: guard.context.traceId, invalidFields })
    return nativeJson(request, { error: "invalid_calibration", invalidFields, traceId: guard.context.traceId }, { status: 400 })
  }
  const admin = getSupabaseAdmin()
  if (!admin) return nativeJson(request, { error: "service_unavailable", traceId: guard.context.traceId }, { status: 503 })
  const input = buildOnboardingRpcInput(auth.user.id, parsed.data.draft, parsed.data.timezone ?? auth.timeZone)
  const result = await admin.rpc("v41_complete_onboarding", {
    p_user_id: auth.user.id,
    p_profile: input.profile,
    p_answers: input.answers,
    p_targets: input.targets,
    p_supplements: input.supplements,
    p_template: input.template,
    p_decision: input.decision,
  })
  if (result.error) {
    console.error("[onboarding.complete] database failure", { traceId: guard.context.traceId, code: result.error.code, message: result.error.message })
    return nativeJson(request, { error: "calibration_save_failed", traceId: guard.context.traceId }, { status: 500 })
  }
  return nativeJson(request, { ...result.data, traceId: guard.context.traceId })
}

export function OPTIONS(request: Request) { return nativePreflight(request, "POST, OPTIONS") }
