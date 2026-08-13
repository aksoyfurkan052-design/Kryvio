import { z } from "zod"
import { validateApiRequest } from "@/lib/apiSecurity"
import { nativeJson, nativePreflight } from "@/lib/nativeCors"
import { authenticateRequest } from "@/lib/serverAuth"
import { getSupabaseAdmin } from "@/lib/supabaseAdmin"
import { removePrivateFeedbackFiles } from "@/lib/privacyData"
import { hasRecentAuthentication } from "@/lib/accountDeletion"
import { consumeRouteQuota } from "@/lib/rateLimit"

const deleteSchema = z.object({ confirmation: z.literal("DELETE KRYVIO") }).strict()

export async function DELETE(request: Request) {
  const guard = validateApiRequest(request, { methods: "DELETE", contentTypes: ["application/json"], maxBytes: 2_000, requireIdempotency: true })
  if (!guard.ok) return nativeJson(request, { error: guard.error }, { status: guard.status })
  const auth = await authenticateRequest(request)
  if (!auth) return nativeJson(request, { error: "unauthorized" }, { status: 401 })
  if (!hasRecentAuthentication(auth.user.last_sign_in_at)) return nativeJson(request, { error: "reauthentication_required" }, { status: 409 })
  const quota = await consumeRouteQuota({ userId: auth.user.id, bucket: "account_delete", requestId: guard.context.requestId, limit: 5, windowSeconds: 3_600 })
  if (!quota.allowed) return nativeJson(request, { error: quota.unavailable ? "rate_limit_unavailable" : "rate_limit_exceeded" }, { status: quota.unavailable ? 503 : 429, headers: { "Retry-After": String(Math.max(1, quota.retryAfter)) } })
  const parsed = deleteSchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return nativeJson(request, { error: "account_delete_confirmation_required" }, { status: 400 })
  const admin = getSupabaseAdmin()
  if (!admin) return nativeJson(request, { error: "service_unavailable" }, { status: 503 })
  try {
    await removePrivateFeedbackFiles(admin, auth.user.id)
    await checkedDelete(admin.from("billing_purchase_events").delete().eq("user_id", auth.user.id))
    await checkedDelete(admin.from("beta_invites").delete().eq("accepted_by", auth.user.id))
    if (auth.user.email) await checkedDelete(admin.from("beta_invites").delete().ilike("email_normalized", auth.user.email.toLowerCase()))
    const deleted = await admin.auth.admin.deleteUser(auth.user.id)
    if (deleted.error) throw deleted.error
    return nativeJson(request, { deleted: true, deletedAt: new Date().toISOString() }, { headers: { "Cache-Control": "no-store" } }, "DELETE, OPTIONS")
  } catch {
    return nativeJson(request, { error: "account_delete_failed" }, { status: 500 })
  }
}

export function OPTIONS(request: Request) { return nativePreflight(request, "DELETE, OPTIONS") }

async function checkedDelete(operation: PromiseLike<{ error: unknown }>) {
  const result = await operation
  if (result.error) throw result.error
}
