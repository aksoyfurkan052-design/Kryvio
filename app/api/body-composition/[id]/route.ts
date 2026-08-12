import { validateApiRequest } from "@/lib/apiSecurity"
import { resolveRuntimeUsageEnvironment } from "@/lib/ai/usagePolicy"
import { bodyCompositionApiFailure } from "@/lib/bodyCompositionServer"
import { nativeJson, nativePreflight } from "@/lib/nativeCors"
import { authenticateRequest } from "@/lib/serverAuth"
import { getSupabaseAdmin } from "@/lib/supabaseAdmin"

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  const guard = validateApiRequest(request, { methods: "DELETE", requireIdempotency: true })
  if (!guard.ok) return nativeJson(request, { error: guard.error }, { status: guard.status })
  const auth = await authenticateRequest(request)
  if (!auth) return nativeJson(request, { error: "unauthorized", traceId: guard.context.traceId }, { status: 401 })
  const { id } = await context.params
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)) {
    return nativeJson(request, { error: "invalid_measurement_id", traceId: guard.context.traceId }, { status: 400 })
  }
  const environment = resolveRuntimeUsageEnvironment()
  if (!environment) return nativeJson(request, { error: "environment_unavailable", traceId: guard.context.traceId }, { status: 503 })
  const admin = getSupabaseAdmin()
  if (!admin) return nativeJson(request, { error: "service_unavailable", traceId: guard.context.traceId }, { status: 503 })

  const result = await admin
    .from("body_composition_measurements")
    .delete()
    .eq("id", id)
    .eq("user_id", auth.user.id)
    .eq("environment_key", environment)
    .select("id")
  if (result.error) {
    const failure = bodyCompositionApiFailure(result.error)
    return nativeJson(request, { error: failure.error, traceId: guard.context.traceId }, { status: failure.status })
  }
  return nativeJson(request, { removed: true, traceId: guard.context.traceId })
}

export function OPTIONS(request: Request) {
  return nativePreflight(request, "DELETE, OPTIONS")
}
