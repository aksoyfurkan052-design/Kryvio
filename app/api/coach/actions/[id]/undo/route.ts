import { validateApiRequest } from "@/lib/apiSecurity"
import { runtimeUsageEnvironment } from "@/lib/ai/usagePolicy"
import { nativeJson, nativePreflight } from "@/lib/nativeCors"
import { authenticateRequest } from "@/lib/serverAuth"
import { getSupabaseAdmin } from "@/lib/supabaseAdmin"
import { productiveCoachActionResultFromRow, type StoredCoachProposal } from "@/lib/coachActionResolution"

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const guard = validateApiRequest(request, {
    methods: "POST",
    contentTypes: ["application/json"],
    maxBytes: 512,
    requireIdempotency: true,
  })
  if (!guard.ok) return nativeJson(request, { error: guard.error }, { status: guard.status })
  const context = await authenticateRequest(request)
  if (!context) return nativeJson(request, { error: "unauthorized", traceId: guard.context.traceId }, { status: 401 })
  const { id } = await params
  if (!/^coach-[0-9a-f-]{36}$/i.test(id)) return nativeJson(request, { error: "proposal_not_found", traceId: guard.context.traceId }, { status: 404 })
  const admin = getSupabaseAdmin()
  if (!admin) return nativeJson(request, { error: "service_unavailable", traceId: guard.context.traceId }, { status: 503 })

  const { data, error } = await admin.rpc("v50_undo_productive_coach_action", {
    p_user_id: context.user.id,
    p_proposal_id: id,
    p_environment_key: runtimeUsageEnvironment(),
    p_request_id: guard.context.requestId,
  })
  if (error || !data) {
    const code = /proposal_not_found/.test(error?.message || "") ? "proposal_not_found" : "coach_action_unavailable"
    return nativeJson(request, { error: code, traceId: guard.context.traceId }, { status: code === "proposal_not_found" ? 404 : 503 })
  }
  if (typeof data === "object" && data && "error" in data) {
    const code = String(data.error)
    const status = code === "undo_conflict" || code === "action_not_applied" ? 409 : 400
    return nativeJson(request, { error: code, actionStatus: "status" in data ? data.status : undefined, traceId: guard.context.traceId }, { status })
  }
  const confirmed = await admin.from("coach_action_proposals")
    .select("id,action_type,route,payload,status,resolved_at,before_snapshot,proposed_after_snapshot,applied_at,undone_at,result_version")
    .eq("id", id)
    .eq("user_id", context.user.id)
    .maybeSingle()
  const result = confirmed.data ? productiveCoachActionResultFromRow(confirmed.data as StoredCoachProposal, Boolean(data.replayed)) : null
  if (confirmed.error || !result) return nativeJson(request, { error: "coach_action_confirmation_failed", traceId: guard.context.traceId }, { status: 503 })
  return nativeJson(request, { ...result, traceId: guard.context.traceId })
}

export function OPTIONS(request: Request) {
  return nativePreflight(request, "POST, OPTIONS")
}
