import "server-only"

import type { AuthenticatedRequest } from "@/lib/serverAuth"

export const wearableConsentVersion = "v45-wearable-summaries-2026-07-14"

export type WearableConsentState = {
  granted: boolean
  version: string | null
  consentedAt: string | null
  withdrawnAt: string | null
}

export async function getWearableConsentState(context: AuthenticatedRequest): Promise<WearableConsentState> {
  const { data, error } = await context.supabase
    .from("onboarding_calibrations")
    .select("wearable_data_consent,wearable_data_consent_version,wearable_data_consented_at,wearable_data_consent_withdrawn_at")
    .eq("user_id", context.user.id)
    .maybeSingle()
  if (error || !data) return { granted: false, version: null, consentedAt: null, withdrawnAt: null }
  const withdrawnAt = typeof data.wearable_data_consent_withdrawn_at === "string" ? data.wearable_data_consent_withdrawn_at : null
  return {
    granted: data.wearable_data_consent === true && !withdrawnAt,
    version: typeof data.wearable_data_consent_version === "string" ? data.wearable_data_consent_version : null,
    consentedAt: typeof data.wearable_data_consented_at === "string" ? data.wearable_data_consented_at : null,
    withdrawnAt,
  }
}
