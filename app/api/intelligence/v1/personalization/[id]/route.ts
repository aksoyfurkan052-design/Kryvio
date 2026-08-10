import { z } from "zod"
import { validateApiRequest } from "@/lib/apiSecurity"
import { nativeJson, nativePreflight } from "@/lib/nativeCors"
import { authenticateRequest } from "@/lib/serverAuth"
import { getSupabaseAdmin } from "@/lib/supabaseAdmin"
import { correctPersonalMemory, forgetPersonalMemory, IntelligenceV1ServerError, resolveIntelligenceV1Runtime } from "@/lib/intelligenceV1Server"
import { materializePersonalizationMutationV1 } from "@/lib/intelligenceCanonicalEventsServer"

const bodySchema = z.object({ expectedResultVersion: z.number().int().min(1).max(1_000_000) }).strict()
const semanticValue = z.string().regex(/^[A-Za-z0-9][A-Za-z0-9:._-]{0,179}$/)
const typedValueSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("boolean"), value: z.boolean() }).strict(),
  z.object({ kind: z.literal("number"), value: z.number().finite().min(-1_000_000).max(1_000_000), unit: z.string().regex(/^[A-Za-z0-9][A-Za-z0-9:._-]{0,39}$/).nullable().optional() }).strict(),
  z.object({ kind: z.literal("enum"), value: semanticValue }).strict(),
  z.object({ kind: z.literal("string_list"), value: z.array(semanticValue).min(1).max(20) }).strict(),
])
const correctionSchema = z.object({ expectedResultVersion: z.number().int().min(1).max(1_000_000), value: typedValueSchema }).strict()
const idSchema = z.string().regex(/^[A-Za-z0-9][A-Za-z0-9:._-]{2,179}$/)

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const guard = validateApiRequest(request, { methods: "PATCH", contentTypes: ["application/json"], maxBytes: 4096, requireIdempotency: true })
  if (!guard.ok) return nativeJson(request, { error: guard.error }, { status: guard.status })
  const auth = await authenticateRequest(request)
  if (!auth) return nativeJson(request, { error: "unauthorized", traceId: guard.context.traceId }, { status: 401 })
  const environment = resolveIntelligenceV1Runtime()
  const admin = getSupabaseAdmin()
  if (!environment || !admin) return nativeJson(request, { error: "intelligence_v1_unavailable", traceId: guard.context.traceId }, { status: 503 })
  const params = await context.params
  const id = idSchema.safeParse(params.id)
  const body = correctionSchema.safeParse(await request.json().catch(() => null))
  if (!id.success || !body.success) return nativeJson(request, { error: "invalid_personalization_request", traceId: guard.context.traceId }, { status: 400 })
  try {
    const result = await correctPersonalMemory({ admin, userId: auth.user.id, environment, stableId: id.data, expectedResultVersion: body.data.expectedResultVersion, value: body.data.value, requestId: guard.context.requestId })
    await materializePersonalizationMutationV1({ admin, userId: auth.user.id, environment, requestId: guard.context.requestId, eventType: "user_preference_corrected", timeZone: auth.timeZone })
    return nativeJson(request, { result, traceId: guard.context.traceId }, { headers: { "Cache-Control": "no-store" } }, "PATCH, DELETE, OPTIONS")
  } catch (error) {
    const failure = error instanceof IntelligenceV1ServerError ? error : new IntelligenceV1ServerError("intelligence_mutation_failed", 503)
    return nativeJson(request, { error: failure.code, traceId: guard.context.traceId }, { status: failure.status })
  }
}

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  const guard = validateApiRequest(request, { methods: "DELETE", contentTypes: ["application/json"], maxBytes: 1024, requireIdempotency: true })
  if (!guard.ok) return nativeJson(request, { error: guard.error }, { status: guard.status })
  const auth = await authenticateRequest(request)
  if (!auth) return nativeJson(request, { error: "unauthorized", traceId: guard.context.traceId }, { status: 401 })
  const environment = resolveIntelligenceV1Runtime()
  const admin = getSupabaseAdmin()
  if (!environment || !admin) return nativeJson(request, { error: "intelligence_v1_unavailable", traceId: guard.context.traceId }, { status: 503 })
  const params = await context.params
  const id = idSchema.safeParse(params.id)
  const body = bodySchema.safeParse(await request.json().catch(() => null))
  if (!id.success || !body.success) return nativeJson(request, { error: "invalid_personalization_request", traceId: guard.context.traceId }, { status: 400 })
  try {
    const result = await forgetPersonalMemory({ admin, userId: auth.user.id, environment, stableId: id.data, expectedResultVersion: body.data.expectedResultVersion, requestId: guard.context.requestId })
    await materializePersonalizationMutationV1({ admin, userId: auth.user.id, environment, requestId: guard.context.requestId, eventType: "user_preference_corrected", timeZone: auth.timeZone })
    return nativeJson(request, { result, traceId: guard.context.traceId }, { headers: { "Cache-Control": "no-store" } }, "PATCH, DELETE, OPTIONS")
  } catch (error) {
    const failure = error instanceof IntelligenceV1ServerError ? error : new IntelligenceV1ServerError("intelligence_mutation_failed", 503)
    return nativeJson(request, { error: failure.code, traceId: guard.context.traceId }, { status: failure.status })
  }
}

export function OPTIONS(request: Request) {
  return nativePreflight(request, "PATCH, DELETE, OPTIONS")
}
