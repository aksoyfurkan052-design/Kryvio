import { createHash } from "node:crypto"
import {
  legalDocumentCanonicalText,
  legalDocumentVersions,
  legalPublishedAt,
  type LegalDocumentKind,
  type LegalProviderDetails,
  type ProductLocale,
} from "@kryvio/core"

export type LegalAcceptanceSource = "web" | "android" | "ios" | "api"

export function buildLegalAcceptanceAuditRows(input: {
  userId: string
  locale: ProductLocale
  source: LegalAcceptanceSource
  acceptedAt: string
  provider?: LegalProviderDetails
  activeProcessors?: string[]
}) {
  const documents: Array<{ type: "terms" | "privacy" | "health_ai"; kind: LegalDocumentKind }> = [
    { type: "terms", kind: "terms" },
    { type: "privacy", kind: "privacy" },
    { type: "health_ai", kind: "healthAi" },
  ]
  const options = { activeProcessors: input.activeProcessors ?? [] }
  return documents.map(({ type, kind }) => ({
    user_id: input.userId,
    document_type: type,
    version: legalDocumentVersions[kind],
    locale: input.locale,
    published_at: legalPublishedAt,
    effective_at: legalPublishedAt,
    accepted_at: input.acceptedAt,
    document_hash: createHash("sha256").update(legalDocumentCanonicalText(kind, input.locale, input.provider, options)).digest("hex"),
    source: input.source,
    revoked_at: null,
  }))
}

export function buildLegalAcceptanceRpcArguments(input: {
  userId: string
  locale: ProductLocale
  source: LegalAcceptanceSource
  acceptedAt: string
  provider?: LegalProviderDetails
  activeProcessors?: string[]
}) {
  const rows = buildLegalAcceptanceAuditRows(input)
  const byType = new Map(rows.map((row) => [row.document_type, row]))
  const terms = requiredRow(byType, "terms")
  const privacy = requiredRow(byType, "privacy")
  const healthAi = requiredRow(byType, "health_ai")
  return {
    p_user_id: input.userId,
    p_terms_version: terms.version,
    p_privacy_version: privacy.version,
    p_wellness_version: healthAi.version,
    p_locale: input.locale,
    p_accepted_at: input.acceptedAt,
    p_source: input.source,
    p_published_at: terms.published_at,
    p_effective_at: terms.effective_at,
    p_terms_hash: terms.document_hash,
    p_privacy_hash: privacy.document_hash,
    p_health_ai_hash: healthAi.document_hash,
  }
}

function requiredRow<T>(rows: Map<string, T>, type: string) {
  const row = rows.get(type)
  if (!row) throw new Error(`legal_document_missing:${type}`)
  return row
}
