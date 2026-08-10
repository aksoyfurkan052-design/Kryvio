import { z } from "zod"
import { validateApiRequest } from "@/lib/apiSecurity"
import { nativeJson, nativePreflight } from "@/lib/nativeCors"
import { authenticateRequest } from "@/lib/serverAuth"
import { getSupabaseAdmin } from "@/lib/supabaseAdmin"
import { IntelligenceV1ServerError, resetPersonalization, resolveIntelligenceV1Runtime } from "@/lib/intelligenceV1Server"
import { materializePersonalizationMutationV1 } from "@/lib/intelligenceCanonicalEventsServer"

const schema = z.object({ confirmation: z.literal("RESET PERSONALIZATION") }).strict()

export async function POST(request: Request) {
  const guard = validateApiRequest(request, { methods: "POST", contentTypes: ["application/json"], maxBytes: 1024, requireIdempotency: true })
  if (!guard.ok) return nativeJson(request, { error: guard.error }, { status: guard.status })
  const auth = await authenticateRequest(request)
  if (!auth) return nativeJson(request, { error: "unauthorized", traceId: guard.context.traceId }, { status: 401 })
  const environment = resolveIntelligenceV1Runtime()
  const admin = getSupabaseAdmin()
  if (!environment || !admin) return nativeJson(request, { error: "intelligence_v1_unavailable", traceId: guard.context.traceId }, { status: 503 })
  const parsed = schema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return nativeJson(request, { error: "personalization_reset_confirmation_required", traceId: guard.context.traceId }, { status: 400 })
  try {
    const result = await resetPersonalization({ admin, userId: auth.user.id, environment, requestId: guard.context.requestId })
    await materializePersonalizationMutationV1({ admin, userId: auth.user.id, environment, requestId: guard.context.requestId, eventType: "personalization_reset", timeZone: auth.timeZone })
    return nativeJson(request, { result, traceId: guard.context.traceId }, { headers: { "Cache-Control": "no-store" } })
  } catch (error) {
    const failure = error instanceof IntelligenceV1ServerError ? error : new IntelligenceV1ServerError("intelligence_mutation_failed", 503)
    return nativeJson(request, { error: failure.code, traceId: guard.context.traceId }, { status: failure.status })
  }
}

export function OPTIONS(request: Request) {
  return nativePreflight(request, "POST, OPTIONS")
}
