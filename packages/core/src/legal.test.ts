import { describe, expect, it } from "vitest"
import { buildLegalDocument, legalDocumentCanonicalText, legalDocumentKinds } from "./legal"

describe("shared legal documents", () => {
  for (const locale of ["en", "de", "tr"] as const) {
    it(`builds every ${locale} document without missing or corrupted copy`, () => {
      for (const kind of legalDocumentKinds) {
        const document = buildLegalDocument(kind, locale, { releaseMode: "closed_beta" })
        expect(document.title.length).toBeGreaterThan(2)
        expect(document.sections.length).toBeGreaterThan(1)
        expect(document.version).toContain("2026-07-21")
        expect(JSON.stringify(document)).not.toMatch(/Ã|Â|â€”|�/)
      }
    })
  }

  it("publishes the fair-use offer only as a legal-review draft", () => {
    const document = buildLegalDocument("fairUse", "en")
    expect(document.version).toContain("draft-review")
    expect(document.description).toContain("unlimited Ultra Food Scans")
    expect(JSON.stringify(document)).toContain("no regular hidden daily or monthly quota")
    expect(document.reviewRequired).toBe(true)
  })

  it("produces stable canonical text for acceptance hashing", () => {
    const first = legalDocumentCanonicalText("privacy", "en", { operatorName: "Kryvio Test", addressLine1: "Test 1", postalCode: "1010", city: "Vienna", country: "Austria" }, { activeProcessors: ["Supabase", "Vercel Hosting"] })
    const second = legalDocumentCanonicalText("privacy", "en", { operatorName: "Kryvio Test", addressLine1: "Test 1", postalCode: "1010", city: "Vienna", country: "Austria" }, { activeProcessors: ["Supabase", "Vercel Hosting"] })
    expect(second).toBe(first)
  })
})
