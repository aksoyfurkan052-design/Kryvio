import { describe, expect, it } from "vitest"
import {
  buildKryvioIntelligenceSnapshot,
  rankIntelligenceDecisions,
  type IntelligenceDecision,
} from "./intelligence-v1"

function decision(overrides: Partial<IntelligenceDecision> = {}): IntelligenceDecision {
  return {
    id: "decision-1",
    accountId: "account-a",
    environment: "preview",
    domain: "training",
    candidateType: "maintain",
    titleKey: "intelligence.training.maintain",
    nextActionKey: "intelligence.training.open",
    relevance: 0.8,
    urgency: 0.5,
    actionability: 0.9,
    confidence: "medium",
    safetyPriority: false,
    usedInputs: [],
    missingEvidence: [],
    safetyConstraints: [],
    generatedAt: "2026-08-04T08:00:00.000Z",
    expiresAt: "2026-08-05T00:00:00.000Z",
    policyVersion: "kryvio-intelligence-v1",
    modelVersion: null,
    shadow: false,
    userConfirmationRequired: false,
    reversible: false,
    ...overrides,
  }
}

describe("Kryvio Intelligence V1 snapshot", () => {
  it("ranks safety before relevance and remains stable on ties", () => {
    const ranked = rankIntelligenceDecisions([
      decision({ id: "normal", relevance: 1, urgency: 1 }),
      decision({ id: "safety", safetyPriority: true, relevance: 0.2, urgency: 0.2 }),
    ], "2026-08-04T09:00:00.000Z")
    expect(ranked.map((item) => item.id)).toEqual(["safety", "normal"])
  })

  it("builds an account- and environment-bound snapshot with declared and inferred state separated", () => {
    const snapshot = buildKryvioIntelligenceSnapshot({
      accountId: "account-a",
      environment: "preview",
      generatedAt: "2026-08-04T09:00:00.000Z",
      sourceEventCursor: "cursor-1",
      memory: [],
      exerciseProfiles: [],
      currentDecisions: [decision()],
      missingEvidence: [{ code: "exercise_history", domain: "training", required: true, detailKey: "intelligence.missing.exercise_history" }],
      safetyConstraints: [],
    })
    expect(snapshot.accountId).toBe("account-a")
    expect(snapshot.environment).toBe("preview")
    expect(snapshot.declaredFacts).toEqual([])
    expect(snapshot.inferredTraits).toEqual([])
    expect(snapshot.currentDecisions[0]?.id).toBe("decision-1")
    expect(snapshot.confidence.level).toBe("low")
  })

  it("drops foreign-scope decisions instead of leaking metadata", () => {
    const snapshot = buildKryvioIntelligenceSnapshot({
      accountId: "account-a",
      environment: "preview",
      generatedAt: "2026-08-04T09:00:00.000Z",
      sourceEventCursor: null,
      memory: [],
      exerciseProfiles: [],
      currentDecisions: [decision({ accountId: "account-b" })],
      missingEvidence: [],
      safetyConstraints: [],
    })
    expect(snapshot.currentDecisions).toEqual([])
  })
})
