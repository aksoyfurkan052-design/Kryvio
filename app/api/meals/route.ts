import { validateApiRequest } from "@/lib/apiSecurity"
import { nativeJson, nativePreflight } from "@/lib/nativeCors"
import { authenticateRequest } from "@/lib/serverAuth"
import { getSupabaseAdmin } from "@/lib/supabaseAdmin"

export async function DELETE(request: Request) {
  const guard = validateApiRequest(request, { methods: "DELETE", requireIdempotency: true })
  if (!guard.ok) return nativeJson(request, { error: guard.error }, { status: guard.status })
  const auth = await authenticateRequest(request)
  if (!auth) return nativeJson(request, { error: "authentication_required" }, { status: 401 })
  const admin = getSupabaseAdmin()
  if (!admin) return nativeJson(request, { error: "service_unavailable" }, { status: 503 })
  const meals = await admin.from("meals").delete().eq("user_id", auth.user.id)
  if (meals.error) return nativeJson(request, { error: "meal_reset_failed" }, { status: 500 })
  const reviews = await admin.from("coach_meal_reviews").delete().eq("user_id", auth.user.id)
  if (reviews.error) return nativeJson(request, { error: "meal_review_reset_failed" }, { status: 500 })
  return nativeJson(request, { deleted: true })
}

export function OPTIONS(request: Request) { return nativePreflight(request, "DELETE, OPTIONS") }
