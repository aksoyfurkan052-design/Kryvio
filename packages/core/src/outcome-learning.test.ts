import { describe, expect, it } from "vitest"
import {
  OUTCOME_EVENT_SCHEMA_VERSION,
  OUTCOME_LEARNING_POLICY_VERSION,
  appendIntelligenceOutcome,
  outcomeAnalyticsEnvelope,
  parseIntelligenceOutcomeEvent,
  type IntelligenceOutcomeEvent,
} from "./outcome-learning"

function outcome(overrides: Partial<IntelligenceOutcomeEvent> = {}): IntelligenceOutcomeEvent {
  return {
    id: "outcome-1",
    accountId: "account-a",
    environment: "preview",
    exerciseIdentityKey: "exercise-v1:bench",
    decisionId: "decision-1",
    candidateType: "increase_load",
    resolution: "accepted",
    completed: true,
    targetAchieved: true,
    reverted: false,
    occurredAt: "2026-08-04T09:00:00.000Z",
    policyVersion: "kryvio-progression-v1",
    resultVersion: 1,
    requestId: "request-1",
    idempotencyKey: "outcome-idempotency-1",
    payloadHash: "a".repeat(64),
    sourceEventCursor: "cursor-1",
    recommendationId: "recommendation-1",
    recommendationVersion: "v1",
    observedOutcomeQuality: "complete",
    createdAt: "2026-08-04T09:00:00.000Z",
    schemaVersion: OUTCOME_EVENT_SCHEMA_VERSION,
    learningPolicyVersion: OUTCOME_LEARNING_POLICY_VERSION,
    ...overrides,
  }
}

describe("outcome learning", () => {
  it("appends once and replays the same request without a second event", () => {
    const first = appendIntelligenceOutcome([], outcome())
    expect(first.status).toBe("appended")
    const replay = appendIntelligenceOutcome(first.history, outcome())
    expect(replay.status).toBe("replayed")
    expect(replay.history).toHaveLength(1)
  })

  it("rejects conflicting payloads for the same request or idempotency key", () => {
    const history = appendIntelligenceOutcome([], outcome()).history
    expect(appendIntelligenceOutcome(history, outcome({ payloadHash: "b".repeat(64) })).status).toBe("conflict")
    expect(appendIntelligenceOutcome(history, outcome({ id: "outcome-2", requestId: "request-2", payloadHash: "c".repeat(64) })).status).toBe("conflict")
  })

  it("does not let a foreign account collide with scoped replay keys", () => {
    const history = appendIntelligenceOutcome([], outcome()).history
    const foreign = appendIntelligenceOutcome(history, outcome({ id: "outcome-b", accountId: "account-b" }))
    expect(foreign.status).toBe("appended")
    expect(foreign.history).toHaveLength(2)
  })

  it("rejects unknown provider-shaped fields", () => {
    expect(() => parseIntelligenceOutcomeEvent({ ...outcome(), toolCall: "delete everything" })).toThrow("unknown_outcome_field")
  })

  it("keeps health and performance values out of analytics", () => {
    const analytics = outcomeAnalyticsEnvelope(outcome())
    expect(analytics).not.toHaveProperty("load")
    expect(analytics).not.toHaveProperty("reps")
    expect(analytics).not.toHaveProperty("accountId")
  })
})
