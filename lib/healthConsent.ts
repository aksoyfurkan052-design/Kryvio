import "server-only"

import type { AuthenticatedRequest } from "@/lib/serverAuth"

export const healthConsentVersion = "v41-health-personalization-2026-07-13"

export type HealthConsentState = {
  granted: boolean
  version: string | null
  consentedAt: string | null
  withdrawnAt: string | null
}

export async function getHealthConsentState(context: AuthenticatedRequest): Promise<HealthConsentState> {
  const { data, error } = await context.supabase
    .from("onboarding_calibrations")
    .select("health_data_consent,health_data_consent_version,health_data_consented_at,health_data_consent_withdrawn_at")
    .eq("user_id", context.user.id)
    .maybeSingle()
  if (error || !data) return { granted: false, version: null, consentedAt: null, withdrawnAt: null }
  const withdrawnAt = typeof data.health_data_consent_withdrawn_at === "string" ? data.health_data_consent_withdrawn_at : null
  return {
    granted: data.health_data_consent === true && !withdrawnAt,
    version: typeof data.health_data_consent_version === "string" ? data.health_data_consent_version : null,
    consentedAt: typeof data.health_data_consented_at === "string" ? data.health_data_consented_at : null,
    withdrawnAt,
  }
}
