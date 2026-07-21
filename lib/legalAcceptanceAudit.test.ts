import { describe, expect, it } from "vitest"
import { legalDocumentVersions } from "@kryvio/core"
import { buildLegalAcceptanceAuditRows, buildLegalAcceptanceRpcArguments } from "./legalAcceptanceAudit"

describe("buildLegalAcceptanceAuditRows", () => {
  it("records each mandatory document version with a stable SHA-256 hash", () => {
    const input = {
      userId: "user-1",
      locale: "en" as const,
      source: "android" as const,
      acceptedAt: "2026-07-21T10:00:00.000Z",
      provider: { operatorName: "Test Operator", configured: true },
      activeProcessors: ["Supabase", "Vercel Hosting"],
    }
    const first = buildLegalAcceptanceAuditRows(input)
    const second = buildLegalAcceptanceAuditRows(input)
    expect(first).toEqual(second)
    expect(first).toHaveLength(3)
    expect(first.map((row) => row.version)).toEqual([legalDocumentVersions.terms, legalDocumentVersions.privacy, legalDocumentVersions.healthAi])
    expect(first.every((row) => /^[a-f0-9]{64}$/.test(row.document_hash))).toBe(true)
    expect(first.every((row) => row.source === "android" && row.locale === "en")).toBe(true)
  })

  it("maps all three documents into one transactional RPC call", () => {
    const input = {
      userId: "user-1",
      locale: "de" as const,
      source: "web" as const,
      acceptedAt: "2026-07-21T10:00:00.000Z",
      provider: { operatorName: "Test Operator", configured: true },
      activeProcessors: ["Supabase"],
    }
    const args = buildLegalAcceptanceRpcArguments(input)
    expect(args).toMatchObject({
      p_user_id: "user-1",
      p_terms_version: legalDocumentVersions.terms,
      p_privacy_version: legalDocumentVersions.privacy,
      p_wellness_version: legalDocumentVersions.healthAi,
      p_locale: "de",
      p_source: "web",
      p_accepted_at: input.acceptedAt,
    })
    expect([args.p_terms_hash, args.p_privacy_hash, args.p_health_ai_hash].every((hash) => /^[a-f0-9]{64}$/.test(hash))).toBe(true)
  })
})
