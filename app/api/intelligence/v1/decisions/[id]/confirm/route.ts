import { hasOnlyAllowedJsonKeys, validateApiRequest } from "@/lib/apiSecurity"
import {
  confirmIntelligenceDecision,
  IntelligenceConfirmationServerError,
  intelligenceConfirmationRequestSchema,
} from "@/lib/intelligenceConfirmationServer"
import { resolveIntelligenceV1Runtime } from "@/lib/intelligenceRuntime"
import { nativeJson, nativePreflight } from "@/lib/nativeCors"
import { consumeRouteQuota } from "@/lib/rateLimit"
import { authenticateRequest } from "@/lib/serverAuth"
import { getSupabaseAdmin } from "@/lib/supabaseAdmin"

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const guard = validateApiRequest(request, {
    methods: "POST",
    contentTypes: ["application/json"],
    maxBytes: 1_024,
    requireIdempotency: true,
  })
  if (!guard.ok) return nativeJson(request, { error: guard.error }, { status: guard.status })
  const auth = await authenticateRequest(request)
  if (!auth) return nativeJson(request, { error: "unauthorized", traceId: guard.context.traceId }, { status: 401 })
  const environment = resolveIntelligenceV1Runtime()
  const admin = getSupabaseAdmin()
  if (!environment || !admin) return nativeJson(request, { error: "unavailable", traceId: guard.context.traceId }, { status: 503 })
  const { id } = await params
  if (!uuidPattern.test(id)) return nativeJson(request, { error: "not_found", traceId: guard.context.traceId }, { status: 404 })
  const rawBody = await request.json().catch(() => null)
  if (!hasOnlyAllowedJsonKeys(rawBody, ["requestId", "expectedDecisionVersion", "expectedRecommendationVersion", "mode", "choiceId"])) {
    return nativeJson(request, { error: "invalid_request", traceId: guard.context.traceId }, { status: 400 })
  }
  const parsed = intelligenceConfirmationRequestSchema.safeParse(rawBody)
  if (!parsed.success || parsed.data.requestId !== guard.context.requestId) {
    return nativeJson(request, { error: "invalid_request", traceId: guard.context.traceId }, { status: 400 })
  }
  const quota = await consumeRouteQuota({
    userId: auth.user.id,
    bucket: `intelligence_confirmation:${environment}`,
    requestId: guard.context.requestId,
    limit: 20,
    windowSeconds: 60,
  })
  if (quota.unavailable) return nativeJson(request, { error: "unavailable", traceId: guard.context.traceId }, { status: 503 })
  if (!quota.allowed && !quota.duplicate) {
    return nativeJson(
      request,
      { error: "rate_limited", traceId: guard.context.traceId },
      { status: 429, headers: { "Retry-After": String(Math.max(1, quota.retryAfter)) } },
    )
  }
  try {
    const result = await confirmIntelligenceDecision({
      admin,
      userId: auth.user.id,
      environment,
      decisionId: id,
      requestId: guard.context.requestId,
      request: parsed.data,
      timeZone: auth.timeZone,
    })
    return nativeJson(request, { result, traceId: guard.context.traceId }, { headers: { "Cache-Control": "no-store" } })
  } catch (error) {
    const failure = error instanceof IntelligenceConfirmationServerError
      ? error
      : new IntelligenceConfirmationServerError("unavailable", 503)
    return nativeJson(request, { error: failure.code, traceId: guard.context.traceId }, { status: failure.status })
  }
}

export function OPTIONS(request: Request) {
  return nativePreflight(request, "POST, OPTIONS")
}
