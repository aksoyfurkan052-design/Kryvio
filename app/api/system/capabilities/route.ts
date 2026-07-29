import { gateway } from "ai"
import { validateApiRequest } from "@/lib/apiSecurity"
import { gatewayFallbackModels, isZeroDataRetentionRequired } from "@/lib/ai/gatewayPolicy"
import type { AiCapabilityState } from "@kryvio/core"
import { authenticateRequest } from "@/lib/serverAuth"
import { nativeJson, nativePreflight } from "@/lib/nativeCors"
import { getSupabaseAdmin } from "@/lib/supabaseAdmin"

export async function GET(request: Request) {
  const guard = validateApiRequest(request, { methods: "GET" })
  if (!guard.ok) return nativeJson(request, { error: guard.error }, { status: guard.status })
  const context = await authenticateRequest(request)
  if (!context) return nativeJson(request, { error: "unauthorized" }, { status: 401 })
  if (!context.security.owner || context.security.currentLevel !== "aal2") return nativeJson(request, { error: "owner_aal2_required" }, { status: 403 })

  const admin = getSupabaseAdmin()
  const database = admin ? await Promise.all([
    admin.from("coach_action_proposals").select("id", { head: true, count: "exact" }).limit(1),
    admin.from("ai_usage_events").select("id,environment_key", { head: true, count: "exact" }).limit(1),
    admin.from("body_weight_entries").select("id", { head: true, count: "exact" }).limit(1),
  ]) : []
  const gatewayState = await inspectGatewayModels()
  const checks = {
    supabaseAdmin: Boolean(admin),
    coachStorage: Boolean(admin && !database[0]?.error),
    aiQuota: Boolean(admin && !database[1]?.error),
    weightIntelligence: Boolean(admin && !database[2]?.error),
    reviewSigning: Boolean(process.env.COACH_REVIEW_SIGNING_SECRET),
    coachModel: gatewayState.coachModel,
    foodModel: gatewayState.foodModel,
    aiGatewayIdentity: gatewayState.identity,
  }
  return nativeJson(request, {
    ready: Object.values(checks).every(Boolean),
    checks,
    aiPrivacy: {
      promptTrainingDisabled: true,
      zeroDataRetentionRequired: isZeroDataRetentionRequired(),
    },
    aiCapabilities: gatewayState.capabilities,
    models: { coach: gatewayState.coachModels, food: gatewayState.foodModels },
    traceId: guard.context.traceId,
  })
}

async function inspectGatewayModels() {
  const coach = process.env.AI_GATEWAY_COACH_MODEL
  const food = process.env.AI_GATEWAY_FOOD_MODEL
  const coachModels = coach ? [coach, ...gatewayFallbackModels(process.env.AI_GATEWAY_COACH_FALLBACK_MODELS, coach)] : []
  const foodModels = food ? [food, ...gatewayFallbackModels(process.env.AI_GATEWAY_FOOD_FALLBACK_MODELS, food)] : []
  if (!coach || !food) return capabilityResult({ identity: false, coachModels, foodModels, errorCode: "configuration_missing" })
  try {
    const response = await Promise.race([
      gateway.getAvailableModels(),
      new Promise<never>((_, reject) => setTimeout(() => reject(new Error("gateway_timeout")), 5000)),
    ])
    const ids = new Set(response.models.map((model) => model.id))
    const coachModel = coachModels.every((model) => ids.has(model))
    const foodModel = foodModels.every((model) => ids.has(model))
    return capabilityResult({ identity: true, coachModels, foodModels, coachModel, foodModel, errorCode: coachModel && foodModel ? null : "model_unavailable" })
  } catch {
    return capabilityResult({ identity: false, coachModels, foodModels, errorCode: "gateway_unavailable" })
  }
}

function capabilityResult(input: { identity: boolean; coachModels: string[]; foodModels: string[]; coachModel?: boolean; foodModel?: boolean; errorCode: AiCapabilityState["errorCode"] }) {
  const coachModel = input.coachModel ?? false
  const foodModel = input.foodModel ?? false
  const capabilities: AiCapabilityState = {
    coach: coachModel ? "ready" : input.coachModels.length ? "fallback" : "unavailable",
    foodScan: foodModel ? "ready" : input.foodModels.length ? "fallback" : "unavailable",
    checkedAt: new Date().toISOString(),
    errorCode: input.errorCode,
  }
  return { identity: input.identity, coachModel, foodModel, coachModels: input.coachModels, foodModels: input.foodModels, capabilities }
}

export function OPTIONS(request: Request) { return nativePreflight(request, "GET, OPTIONS") }
