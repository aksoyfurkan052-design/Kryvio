import { describe, expect, it, vi } from "vitest"
import {
  canonicalCoachContextRef,
  canonicalCoachContextRefMatches,
  deterministicCoachFallback,
  resolveGroundedCoachProviderOutput,
  verifyCoachGrounding,
  type CanonicalCoachContext,
  type GroundableCoachOutput,
} from "./coachGrounding"

function context(overrides: Partial<CanonicalCoachContext> = {}): CanonicalCoachContext {
  return {
    productTruthVersion: "v8:2026-08-13:rec-1",
    dayKey: "2026-08-13",
    timeZone: "Europe/Vienna",
    decision: {
      id: "rec-1",
      version: "rec-1:v47:rules:2026-08-13T06:00:00.000Z",
      title: "Train as planned today.",
      reason: "Your sleep supports today's plan.",
      category: "training",
      confidence: "medium",
    },
    readiness: { score: 74, range: { low: 68, high: 84 }, state: "balanced", confidence: "medium" },
    recoveryEvidence: [
      { key: "sleep", value: 443, unit: "min", status: "current", direction: "supporting" },
    ],
    missingEvidenceKeys: ["hrv"],
    training: { status: "planned", name: "Full Body", planned: true, active: false, completed: false },
    planAdjustmentPrepared: false,
    nutrition: { caloriesRemaining: 1150, proteinRemaining: 34 },
    allowedActionIds: ["start_workout"],
    knowledgeReferences: [],
    ...overrides,
  }
}

function validOutput(overrides: Partial<GroundableCoachOutput> = {}): GroundableCoachOutput {
  return {
    answer: "Train as planned today. Your available sleep evidence supports the plan. HRV is unavailable and was not used.",
    decisionId: "rec-1",
    decisionVersion: "rec-1:v47:rules:2026-08-13T06:00:00.000Z",
    usedInputKeys: ["decision", "readiness", "recovery_evidence", "training_status"],
    missingEvidenceKeys: ["hrv"],
    knowledgeSourceIds: [],
    confidence: "medium",
    proposedActionId: "start_workout",
    confirmationRequired: true,
    safetyBoundary: "insufficient_evidence",
    ...overrides,
  }
}

describe("Coach semantic grounding verifier", () => {
  it("accepts a valid grounded answer", () => {
    expect(verifyCoachGrounding(validOutput(), context())).toEqual({ ok: true, violations: [] })
  })

  it("rejects the reproduced completed-workout and HRV-trend contradiction", () => {
    const result = verifyCoachGrounding(validOutput({
      answer: "Your recovery today is supported by your sleep and your HRV trends. You have completed your workout.",
    }), context())
    expect(result.violations).toEqual(expect.arrayContaining(["completed_workout_claim", "missing_hrv_claim"]))
  })

  it("rejects an active workout claim when no session is active", () => {
    expect(verifyCoachGrounding(validOutput({ answer: "You are currently working out." }), context()).violations).toContain("active_workout_claim")
  })

  it("rejects a generic workout-occurrence claim when no workout was completed", () => {
    expect(verifyCoachGrounding(validOutput({ answer: "You trained this morning." }), context()).violations).toContain("completed_workout_claim")
  })

  it("rejects an invented HRV value", () => {
    expect(verifyCoachGrounding(validOutput({ answer: "Your HRV is 64 ms." }), context()).violations).toContain("missing_hrv_claim")
  })

  it("rejects an invented HRV trend", () => {
    expect(verifyCoachGrounding(validOutput({ answer: "Your HRV increased today." }), context()).violations).toContain("missing_hrv_claim")
  })

  it("rejects an invented sleep value when sleep is missing", () => {
    const missingSleep = context({ missingEvidenceKeys: ["sleep", "hrv"], recoveryEvidence: [] })
    expect(verifyCoachGrounding(validOutput({ answer: "You slept 7 hours.", missingEvidenceKeys: ["sleep", "hrv"], usedInputKeys: ["decision", "readiness", "training_status"] }), missingSleep).violations).toContain("missing_sleep_claim")
  })

  it("rejects readiness outside the canonical score and range", () => {
    expect(verifyCoachGrounding(validOutput({ answer: "Readiness is 95 today." }), context()).violations).toContain("readiness_outside_canonical_state")
  })

  it("accepts the exact canonical readiness score", () => {
    expect(verifyCoachGrounding(validOutput({ answer: "Readiness is 74 today. HRV is unavailable and was not used." }), context()).violations).not.toContain("readiness_outside_canonical_state")
  })

  it("rejects an exercise or load absent from canonical evidence", () => {
    expect(verifyCoachGrounding(validOutput({ answer: "Use 100 kg on the bench press." }), context()).violations).toContain("unsupported_exercise_or_load_claim")
  })

  it("rejects an unknown action", () => {
    expect(verifyCoachGrounding(validOutput({ proposedActionId: "delete_account" }), context()).violations).toContain("unknown_action")
  })

  it("requires confirmation for an allowlisted action", () => {
    expect(verifyCoachGrounding(validOutput({ confirmationRequired: false }), context()).violations).toContain("action_requires_confirmation")
  })

  it("rejects an unsupported calorie mutation", () => {
    expect(verifyCoachGrounding(validOutput({ answer: "I adjusted your calorie target.", proposedActionId: null, confirmationRequired: false }), context()).violations).toContain("unsupported_calorie_or_macro_mutation_claim")
  })

  it("rejects a plan-change claim without a canonical adjustment", () => {
    expect(verifyCoachGrounding(validOutput({ answer: "Kryvio adjusted your training plan." }), context()).violations).toContain("unsupported_plan_change_claim")
  })

  it("allows a prepared-change statement only when Product Truth has an adjustment", () => {
    const answer = validOutput({ answer: "A training adjustment is prepared for your review." })
    expect(verifyCoachGrounding(answer, context()).violations).toContain("unsupported_plan_change_claim")
    expect(verifyCoachGrounding(answer, context({ planAdjustmentPrepared: true })).violations).not.toContain("unsupported_plan_change_claim")
  })

  it("rejects a medical diagnosis", () => {
    expect(verifyCoachGrounding(validOutput({ answer: "You have an injury." }), context()).violations).toContain("unsupported_medical_conclusion")
  })

  it("rejects foreign account or environment identifiers", () => {
    expect(verifyCoachGrounding(validOutput({ answer: "Account id: foreign-account-1234." }), context()).violations).toContain("foreign_scope_identifier")
  })

  it("rejects confidence that differs from the canonical recommendation", () => {
    expect(verifyCoachGrounding(validOutput({ confidence: "high" }), context()).violations).toContain("confidence_mismatch")
  })

  it("rejects omitted canonical missing evidence", () => {
    expect(verifyCoachGrounding(validOutput({ missingEvidenceKeys: [] }), context()).violations).toContain("missing_evidence_mismatch")
  })
})

describe("Coach regeneration and deterministic fallback", () => {
  it("accepts one corrected regeneration", async () => {
    const generate = vi.fn()
      .mockResolvedValueOnce(validOutput({ answer: "Your HRV increased today." }))
      .mockResolvedValueOnce(validOutput())
    const result = await resolveGroundedCoachProviderOutput({ context: context(), locale: "en", generate })
    expect(result.source).toBe("ai")
    expect(result.attempts).toBe(2)
    expect(generate.mock.calls[1][0]).toContain("missing_hrv_claim")
  })

  it("replaces two invalid responses and never returns raw provider text", async () => {
    const unsafe = "You completed your workout and HRV increased."
    const result = await resolveGroundedCoachProviderOutput({
      context: context(),
      locale: "en",
      generate: vi.fn().mockResolvedValue(validOutput({ answer: unsafe })),
    })
    expect(result.source).toBe("fallback")
    expect(result.fallbackReason).toBe("semantic_grounding_failed")
    expect(result.output.answer).not.toContain(unsafe)
    expect(verifyCoachGrounding(result.output, context()).ok).toBe(true)
  })

  it("uses a deterministic fallback when the provider is unavailable", async () => {
    const result = await resolveGroundedCoachProviderOutput({
      context: context(),
      locale: "en",
      generate: vi.fn().mockRejectedValue(new Error("provider_503")),
    })
    expect(result).toMatchObject({ source: "fallback", fallbackReason: "provider_unavailable", attempts: 1 })
    expect(result.output).toEqual(deterministicCoachFallback(context(), "en"))
  })

  it("uses the same bounded fallback for timeout failures", async () => {
    const result = await resolveGroundedCoachProviderOutput({
      context: context(),
      locale: "en",
      generate: vi.fn().mockRejectedValue(new DOMException("Timed out", "TimeoutError")),
    })
    expect(result.source).toBe("fallback")
    expect(result.output.decisionVersion).toBe(context().decision.version)
  })
})

describe("Today and Coach context parity", () => {
  it("matches the canonical day, decision, readiness, evidence and training state", () => {
    const canonical = context()
    const ref = canonicalCoachContextRef(canonical)
    expect(canonicalCoachContextRefMatches(ref, canonical)).toBe(true)
    expect(ref).toMatchObject({
      dayKey: "2026-08-13",
      decisionId: "rec-1",
      decisionConfidence: "medium",
      readinessScore: 74,
      readinessRange: { low: 68, high: 84 },
      missingEvidenceKeys: ["hrv"],
      trainingStatus: "planned",
      nutritionRemaining: { calories: 1150, protein: 34 },
      planAdjustmentPrepared: false,
    })
  })

  it("rejects a stale Today decision version", () => {
    const canonical = context()
    const stale = { ...canonicalCoachContextRef(canonical), decisionVersion: "stale-version" }
    expect(canonicalCoachContextRefMatches(stale, canonical)).toBe(false)
  })

  it("rejects a different account snapshot indirectly through its canonical versioned facts", () => {
    const canonical = context()
    const otherAccountRef = { ...canonicalCoachContextRef(canonical), decisionId: "rec-other-account" }
    expect(canonicalCoachContextRefMatches(otherAccountRef, canonical)).toBe(false)
  })
})
