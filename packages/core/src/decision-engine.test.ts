import { describe, expect, it } from "vitest"
import {
  buildNutritionIntelligenceDecision,
  buildRecoveryIntelligenceDecision,
  orchestrateCrossDomainDecisions,
} from "./decision-engine"

const generatedAt = "2026-08-04T08:00:00.000Z"
const expiresAt = "2026-08-05T00:00:00.000Z"

describe("cross-domain decision engine", () => {
  it("keeps nutrition confidence scoped to nutrition evidence", () => {
    const decision = buildNutritionIntelligenceDecision({
      accountId: "account-a",
      environment: "preview",
      generatedAt,
      expiresAt,
      recommendationId: "nutrition-recommendation",
      recommendationVersion: "v1",
      proteinRemainingGrams: 28,
      caloriesRemainingKcal: 620,
      freshness: "current",
      evidence: [
        { id: "protein-target", kind: "recommendation", observedAt: generatedAt, freshness: "current" },
        { id: "meal-log", kind: "nutrition_state", observedAt: generatedAt, freshness: "current" },
      ],
      missingEvidence: [{ code: "hrv", domain: "recovery", required: false, detailKey: "intelligence.missing.hrv" }],
    })
    expect(decision.candidateType).toBe("close_protein_gap")
    expect(decision.confidence).toBe("high")
    expect(decision.missingEvidence[0]?.code).toBe("hrv")
  })

  it("does not invent readiness and degrades only from canonical missing evidence", () => {
    const decision = buildRecoveryIntelligenceDecision({
      accountId: "account-a",
      environment: "preview",
      generatedAt,
      expiresAt,
      recommendationId: "recovery-recommendation",
      recommendationVersion: "v2",
      statusKey: "recovery.status.uncertain",
      nextActionKey: "recovery.check_sources",
      confidence: "medium",
      readinessScore: null,
      readinessRange: { lower: 52, upper: 74 },
      evidence: [],
      missingEvidence: [{ code: "hrv", domain: "recovery", required: true, detailKey: "intelligence.missing.hrv" }],
      safetyConstraints: [],
    })
    expect(decision.candidateType).toBe("insufficient_evidence")
    expect(decision.confidence).toBe("low")
    expect(decision.usedInputs).toEqual([])
  })

  it("ranks one primary decision and never mutates calories or plans", () => {
    const nutrition = buildNutritionIntelligenceDecision({
      accountId: "account-a", environment: "preview", generatedAt, expiresAt,
      recommendationId: null, recommendationVersion: null, proteinRemainingGrams: 28,
      caloriesRemainingKcal: 620, freshness: "current", evidence: [], missingEvidence: [],
    })
    const recovery = buildRecoveryIntelligenceDecision({
      accountId: "account-a", environment: "preview", generatedAt, expiresAt,
      recommendationId: null, recommendationVersion: null, statusKey: "recovery.status.review",
      nextActionKey: "recovery.open", confidence: "low", readinessScore: null, readinessRange: null,
      evidence: [], missingEvidence: [], safetyConstraints: [{ code: "pain_constraint", domain: "training", severity: "blocking", sourceId: "checkin", detailKey: "safety.pain", createsDiagnosis: false }],
    })
    const result = orchestrateCrossDomainDecisions({ accountId: "account-a", environment: "preview", generatedAt, decisions: [nutrition, recovery] })
    expect(result.primaryDecision?.domain).toBe("recovery")
    expect(result.changesCalorieTarget).toBe(false)
    expect(result.automaticallyMutatesPlan).toBe(false)
  })

  it("drops cross-account candidates without exposing metadata", () => {
    const decision = buildNutritionIntelligenceDecision({
      accountId: "account-b", environment: "preview", generatedAt, expiresAt,
      recommendationId: null, recommendationVersion: null, proteinRemainingGrams: 10,
      caloriesRemainingKcal: 300, freshness: "current", evidence: [], missingEvidence: [],
    })
    expect(orchestrateCrossDomainDecisions({ accountId: "account-a", environment: "preview", generatedAt, decisions: [decision] }).decisions).toEqual([])
  })
})
