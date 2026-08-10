import { describe, expect, it } from "vitest"
import { readFile } from "node:fs/promises"

describe("Intelligence V1 API contracts", () => {
  it("authenticates, binds server scope, rejects unknown fields, and never trusts client account or environment", async () => {
    const paths = [
      "app/api/intelligence/v1/personalization/route.ts",
      "app/api/intelligence/v1/personalization/[id]/route.ts",
      "app/api/intelligence/v1/personalization/reset/route.ts",
      "app/api/intelligence/v1/personalization/state/route.ts",
      "app/api/intelligence/v1/outcomes/route.ts",
      "app/api/intelligence/v1/decisions/[id]/confirm/route.ts",
    ]
    for (const path of paths) {
      const source = await readFile(path, "utf8")
      expect(source).toContain("authenticateRequest(request)")
      expect(source).toContain("resolveIntelligenceV1Runtime()")
      expect(source).toContain("auth.user.id")
      expect(source).not.toMatch(/parsed\.data\.(accountId|userId|environment)/)
      expect(source).not.toMatch(/console\.(log|error|warn)/)
    }
    const outcomes = await readFile(paths[4], "utf8")
    expect(outcomes).toContain(".strict()")
    expect(outcomes).toContain("requireIdempotency: true")
    expect(outcomes).toContain("maxBytes: 16_384")
    expect(outcomes).toContain("recordVerifiedIntelligenceOutcome")
    for (const untrustedField of ["accountId", "environmentKey", "exerciseIdentityKey", "candidateType", "targetAchieved", "observedOutcomeQuality", "load", "reps", "rir"]) {
      expect(outcomes).not.toContain(`${untrustedField}: z.`)
    }
    const correction = await readFile(paths[1], "utf8")
    expect(correction).toContain("z.discriminatedUnion")
    expect(correction).not.toContain('z.literal("string")')
    expect(correction).toContain('methods: "PATCH"')
    expect(correction).toContain("requireIdempotency: true")
    const state = await readFile(paths[3], "utf8")
    expect(state).toContain("setPersonalizationEnabled")
    expect(state).toContain("requireIdempotency: true")
    const confirmation = await readFile(paths[5], "utf8")
    expect(confirmation).toContain("hasOnlyAllowedJsonKeys")
    expect(confirmation).toContain("intelligenceConfirmationRequestSchema.safeParse")
    expect(confirmation).toContain("parsed.data.requestId !== guard.context.requestId")
    expect(confirmation).toContain("confirmIntelligenceDecision")
    expect(confirmation).toContain("requireIdempotency: true")
    expect(confirmation).toContain("maxBytes: 1_024")
    expect(confirmation).toContain('bucket: `intelligence_confirmation:${environment}`')
    for (const authorityField of ["userId", "accountId", "environment", "planId", "sessionId", "load", "reps", "calories", "macros"]) {
      expect(confirmation).not.toContain(`parsed.data.${authorityField}`)
    }
  })

  it("keeps mutation routes unavailable unless the server-side flag is enabled", async () => {
    const runtimeBoundary = await readFile("lib/intelligenceRuntime.ts", "utf8")
    expect(runtimeBoundary).toContain('runtime === "production"')
    expect(runtimeBoundary).toContain('env[INTELLIGENCE_V1_RUNTIME_FLAG] === "true"')
    expect(runtimeBoundary).not.toContain("NEXT_PUBLIC_KRYVIO_INTELLIGENCE")
  })
})
