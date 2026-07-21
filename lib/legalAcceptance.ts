import "server-only"

import {
  legalDocumentVersions,
  type LegalGateState,
  type ProductLocale,
} from "@kryvio/core"
import type { AuthenticatedRequest } from "./serverAuth"
import { getActiveLegalProcessors, getPublicLegalConfig } from "./legalConfig"
import { buildLegalAcceptanceRpcArguments, type LegalAcceptanceSource } from "./legalAcceptanceAudit"
import { getSupabaseAdmin } from "./supabaseAdmin"

export const legalVersions = {
  terms: legalDocumentVersions.terms,
  privacy: legalDocumentVersions.privacy,
  wellness: legalDocumentVersions.healthAi,
} as const

export async function getLegalGateState(context: AuthenticatedRequest): Promise<LegalGateState> {
  const { data, error } = await context.supabase
    .from("legal_acceptances")
    .select("accepted_at")
    .eq("user_id", context.user.id)
    .eq("terms_version", legalVersions.terms)
    .eq("privacy_version", legalVersions.privacy)
    .eq("wellness_version", legalVersions.wellness)
    .order("accepted_at", { ascending: false })
    .limit(1)
    .maybeSingle()

  if (error) throw new Error("legal_state_unavailable")
  const accepted = Boolean(data?.accepted_at)
  return {
    required: !accepted,
    accepted,
    acceptedAt: data?.accepted_at ? String(data.accepted_at) : null,
    termsVersion: legalVersions.terms,
    privacyVersion: legalVersions.privacy,
    wellnessVersion: legalVersions.wellness,
    missing: accepted ? [] : ["terms", "privacy", "wellness"],
  }
}

export async function acceptCurrentLegalVersions(context: AuthenticatedRequest, locale: ProductLocale, source: LegalAcceptanceSource = "api") {
  const admin = getSupabaseAdmin()
  if (!admin) throw new Error("service_unavailable")
  const acceptedAt = new Date().toISOString()
  const provider = getPublicLegalConfig()
  const rpcArguments = buildLegalAcceptanceRpcArguments({ userId: context.user.id, locale, source, acceptedAt, provider, activeProcessors: getActiveLegalProcessors() })
  const result = await admin.rpc("accept_legal_documents", rpcArguments)
  if (result.error) throw new Error("legal_acceptance_failed")

  return {
    required: false,
    accepted: true,
    acceptedAt,
    termsVersion: legalVersions.terms,
    privacyVersion: legalVersions.privacy,
    wellnessVersion: legalVersions.wellness,
    missing: [],
  } satisfies LegalGateState
}

export function legalAcceptanceSource(header: string | null): LegalAcceptanceSource {
  if (header === "android" || header === "ios" || header === "web") return header
  return "api"
}
