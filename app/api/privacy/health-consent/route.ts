import { z } from "zod"
import { validateApiRequest } from "@/lib/apiSecurity"
import { getHealthConsentState, healthConsentVersion } from "@/lib/healthConsent"
import { nativeJson, nativePreflight } from "@/lib/nativeCors"
import { authenticateRequest } from "@/lib/serverAuth"
import { getSupabaseAdmin } from "@/lib/supabaseAdmin"
import { revokeWearableDataProcessing } from "@/lib/wearableDataLifecycle"

const grantSchema = z.object({ accepted: z.literal(true) }).strict()

export async function GET(request: Request) {
  const guard = validateApiRequest(request, { methods: "GET" })
  if (!guard.ok) return nativeJson(request, { error: guard.error }, { status: guard.status })
  const auth = await authenticateRequest(request)
  if (!auth) return nativeJson(request, { error: "unauthorized" }, { status: 401 })
  return nativeJson(request, { consent: await getHealthConsentState(auth) })
}

export async function POST(request: Request) {
  const guard = validateApiRequest(request, { methods: "POST", contentTypes: ["application/json"], maxBytes: 1_000, requireIdempotency: true })
  if (!guard.ok) return nativeJson(request, { error: guard.error }, { status: guard.status })
  const auth = await authenticateRequest(request)
  if (!auth) return nativeJson(request, { error: "unauthorized" }, { status: 401 })
  const parsed = grantSchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return nativeJson(request, { error: "explicit_consent_required" }, { status: 400 })
  const admin = getSupabaseAdmin()
  if (!admin) return nativeJson(request, { error: "service_unavailable" }, { status: 503 })
  const now = new Date().toISOString()
  const consentPatch = {
    health_data_consent: true,
    health_data_consent_version: healthConsentVersion,
    health_data_consented_at: now,
    health_data_consent_withdrawn_at: null,
    updated_at: now,
  }
  let { data, error } = await admin.from("onboarding_calibrations").update(consentPatch).eq("user_id", auth.user.id).select("user_id").maybeSingle()
  if (error) return nativeJson(request, { error: "consent_update_failed" }, { status: 500 })
  if (!data) {
    const profile = await admin.from("profiles").select("onboarding_done").eq("id", auth.user.id).maybeSingle()
    if (profile.error) return nativeJson(request, { error: "consent_update_failed" }, { status: 500 })
    const inserted = await admin.from("onboarding_calibrations").insert({
      user_id: auth.user.id,
      version: 2,
      answers: { consentOnly: true },
      targets: {},
      phases_completed: profile.data?.onboarding_done ? 7 : 0,
      completed_at: profile.data?.onboarding_done ? now : null,
      ...consentPatch,
    }).select("user_id").maybeSingle()
    data = inserted.data
    error = inserted.error
    if (error || !data) return nativeJson(request, { error: "consent_update_failed" }, { status: 500 })
  }
  return nativeJson(request, { consent: { granted: true, version: healthConsentVersion, consentedAt: now, withdrawnAt: null } })
}

export async function DELETE(request: Request) {
  const guard = validateApiRequest(request, { methods: "DELETE", requireIdempotency: true })
  if (!guard.ok) return nativeJson(request, { error: guard.error }, { status: guard.status })
  const auth = await authenticateRequest(request)
  if (!auth) return nativeJson(request, { error: "unauthorized" }, { status: 401 })
  const admin = getSupabaseAdmin()
  if (!admin) return nativeJson(request, { error: "service_unavailable" }, { status: 503 })
  const now = new Date().toISOString()
  const { error } = await admin.from("onboarding_calibrations").update({
    health_data_consent: false,
    health_data_consent_withdrawn_at: now,
    wearable_data_consent: false,
    wearable_data_consent_withdrawn_at: now,
    updated_at: now,
  }).eq("user_id", auth.user.id)
  if (error) return nativeJson(request, { error: "consent_update_failed" }, { status: 500 })
  try {
    await revokeWearableDataProcessing(admin, auth.user.id, "health_consent_withdrawn", now)
  } catch {
    return nativeJson(request, { error: "health_data_revoke_failed" }, { status: 500 })
  }
  return nativeJson(request, { consent: { granted: false, version: healthConsentVersion, consentedAt: null, withdrawnAt: now } })
}

export function OPTIONS(request: Request) { return nativePreflight(request, "GET, POST, DELETE, OPTIONS") }
