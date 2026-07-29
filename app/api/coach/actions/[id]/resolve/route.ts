import { z } from "zod"
import { validateApiRequest } from "@/lib/apiSecurity"
import { nativeJson, nativePreflight } from "@/lib/nativeCors"
import { authenticateRequest } from "@/lib/serverAuth"
import { getSupabaseAdmin } from "@/lib/supabaseAdmin"
import { getHealthConsentState } from "@/lib/healthConsent"
import { proposalRecommendationState, recommendationRefFromProposal, recommendationRefFromRow, replayCoachResolution, type StoredCoachProposal } from "@/lib/coachActionResolution"

const schema = z.object({ status: z.enum(["accepted", "dismissed"]) }).strict()

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const guard = validateApiRequest(request, { methods: "POST", contentTypes: ["application/json"], maxBytes: 2048, requireIdempotency: true })
  if (!guard.ok) return nativeJson(request, { error: guard.error }, { status: guard.status })
  const context = await authenticateRequest(request)
  if (!context) return nativeJson(request, { error: "unauthorized", traceId: guard.context.traceId }, { status: 401 })
  if (!(await getHealthConsentState(context)).granted) return nativeJson(request, { error: "health_consent_required", traceId: guard.context.traceId }, { status: 403 })
  const parsed = schema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return nativeJson(request, { error: "invalid_resolution", traceId: guard.context.traceId }, { status: 400 })
  const { id } = await params
  if (!/^coach-[0-9a-f-]{36}$/i.test(id)) return nativeJson(request, { error: "proposal_not_found", traceId: guard.context.traceId }, { status: 404 })
  const admin = getSupabaseAdmin()
  if (!admin) return nativeJson(request, { error: "service_unavailable", traceId: guard.context.traceId }, { status: 503 })
  const proposalResult = await admin.from("coach_action_proposals")
    .select("id,action_type,route,payload,status,resolved_at")
    .eq("id", id)
    .eq("user_id", context.user.id)
    .maybeSingle()
  if (proposalResult.error || !proposalResult.data) return nativeJson(request, { error: "proposal_not_found", traceId: guard.context.traceId }, { status: 404 })
  const proposal = proposalResult.data as StoredCoachProposal
  if (proposal.status !== "pending") {
    const replay = replayCoachResolution(proposal, parsed.data.status)
    return replay
      ? nativeJson(request, { ...replay, traceId: guard.context.traceId })
      : nativeJson(request, { error: "proposal_already_resolved", traceId: guard.context.traceId }, { status: 409 })
  }
  if (parsed.data.status === "accepted") {
    const expected = recommendationRefFromProposal(proposal.payload)
    let current = null
    if (expected) {
      const recommendationResult = await admin.from("recommendations")
        .select("id,date_key,rule_version,model_version,generated_at")
        .eq("id", expected.id)
        .eq("user_id", context.user.id)
        .eq("state", "active")
        .maybeSingle()
      if (recommendationResult.error) return nativeJson(request, { error: "recommendation_check_failed", traceId: guard.context.traceId }, { status: 503 })
      current = recommendationRefFromRow(recommendationResult.data as Record<string, unknown> | null)
    }
    const recommendationState = proposalRecommendationState(proposal.payload, current)
    if (recommendationState === "stale" || (recommendationState === "legacy" && proposal.action_type === "adjust_targets")) {
      return nativeJson(request, { error: "stale_recommendation", traceId: guard.context.traceId }, { status: 409 })
    }
  }
  const { data, error } = await admin.rpc("v42_resolve_coach_action", { p_user_id: context.user.id, p_proposal_id: id, p_status: parsed.data.status })
  if (error || !data) {
    const resolved = await admin.from("coach_action_proposals")
      .select("id,action_type,route,payload,status,resolved_at")
      .eq("id", id)
      .eq("user_id", context.user.id)
      .maybeSingle()
    const replay = resolved.data ? replayCoachResolution(resolved.data as StoredCoachProposal, parsed.data.status) : null
    if (replay) return nativeJson(request, { ...replay, traceId: guard.context.traceId })
    const code = /unsafe_target_change|unsupported_target/.test(error?.message || "") ? "unsafe_action" : "proposal_not_found"
    return nativeJson(request, { error: code, traceId: guard.context.traceId }, { status: code === "unsafe_action" ? 409 : 404 })
  }
  return nativeJson(request, { ...data, traceId: guard.context.traceId })
}

export function OPTIONS(request: Request) { return nativePreflight(request, "POST, OPTIONS") }
