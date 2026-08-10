import { createHash } from "node:crypto"
import { describe, expect, it } from "vitest"
import { buildExerciseIdentity, type ExerciseSessionObservation } from "./exercise-intelligence"
import {
  buildSnapshotFromMaterialization,
  canonicalMaterializationJson,
  canonicalMaterializationProjection,
  createEmptyIntelligenceMaterializationState,
  materializeIntelligenceIncrementally,
  parseIntelligenceMaterializationEvent,
  rebuildIntelligenceFromEvents,
  type IntelligenceMaterializationEvent,
} from "./intelligence-materialization"
import type { IntelligenceOutcomeEvent } from "./outcome-learning"

const identity = buildExerciseIdentity({
  canonicalExerciseId: "bench_press",
  userCreatedExerciseId: null,
  planExerciseInstanceId: "upper-a-primary-1",
  variantId: "flat",
  equipmentClass: "barbell",
  implementId: "olympic_bar",
  loadSemantics: "external_total",
  laterality: "bilateral",
  rangeOfMotion: "standard",
  movementPattern: "horizontal_push",
  substitutionGroup: "horizontal_press",
})

const times = [
  "2026-08-01T08:00:00.000Z",
  "2026-08-02T08:00:00.000Z",
  "2026-08-03T08:00:00.000Z",
  "2026-08-04T08:00:00.000Z",
]

function session(index: number, reps: number[]): ExerciseSessionObservation {
  return {
    id: `session-${index}`,
    accountId: "account-a",
    environment: "preview",
    exerciseIdentity: identity,
    occurredAt: times[index - 1],
    planInstanceId: "plan-a",
    planVersion: 1,
    sessionSlotKey: "upper-a",
    repRange: { minimum: 8, maximum: 12 },
    requiredSetCount: 3,
    optionalSetCount: 0,
    availableIncrement: 2.5,
    incrementUnit: "kg",
    sets: reps.map((value, setIndex) => ({
      id: `session-${index}-set-${setIndex + 1}`,
      classification: "working",
      completed: true,
      load: 55,
      reps: value,
      rir: 2,
      technique: "controlled",
    })),
    recovery: { state: "normal", freshness: "current" },
    nutritionPhase: "maintenance",
    painConstraint: false,
    sorenessConstraint: false,
    durationSeconds: 1_800,
  }
}

function event(index: number, overrides: Partial<IntelligenceMaterializationEvent> = {}): IntelligenceMaterializationEvent {
  const occurredAt = times[index - 1]
  return {
    schemaVersion: 1,
    id: `event-${index}`,
    accountId: "account-a",
    environment: "preview",
    eventType: "workout_finished",
    occurredAt,
    sourceEventCursor: `${occurredAt}|workout|session-${index}`,
    payloadHash: String(index).repeat(64),
    sessions: [session(index, index === 1 ? [10, 10, 9] : index === 2 ? [11, 10, 10] : [12, 12, 12])],
    outcomes: [],
    prescriptions: [{
      exerciseIdentity: identity,
      currentPrescription: { load: 55, repRange: { minimum: 8, maximum: 12 }, requiredSets: 3, optionalSets: 0, restSeconds: 120 },
      nextSessionId: "upper-a-next",
      recommendationId: "recommendation-a",
      recommendationVersion: "v1",
    }],
    affectedExerciseIdentityKeys: [identity.identityKey],
    nutritionContext: null,
    recoveryContext: null,
    nutritionPhase: "maintenance",
    ...overrides,
  }
}

function outcomeEvent(): IntelligenceOutcomeEvent {
  return {
    id: "outcome-a",
    accountId: "account-a",
    environment: "preview",
    exerciseIdentityKey: identity.identityKey,
    decisionId: "decision-a",
    candidateType: "increase_load",
    resolution: "accepted",
    completed: true,
    targetAchieved: true,
    reverted: false,
    occurredAt: times[3],
    policyVersion: "kryvio-progression-v1",
    resultVersion: 1,
    requestId: "request-outcome-a",
    idempotencyKey: "request-outcome-a",
    payloadHash: "f".repeat(64),
    sourceEventCursor: "session-4",
    recommendationId: "recommendation-a",
    recommendationVersion: "v1",
    observedOutcomeQuality: "complete",
    createdAt: times[3],
    schemaVersion: 1,
    learningPolicyVersion: "kryvio-outcome-learning-v1",
  }
}

describe("Intelligence materialization", () => {
  it("materializes incrementally and rebuilds to the same canonical state", () => {
    const events = [event(1), event(2), event(3), event(4, {
      eventType: "post_workout_outcome",
      sessions: [],
      outcomes: [outcomeEvent()],
      payloadHash: "e".repeat(64),
      id: "event-outcome-a",
      sourceEventCursor: `${times[3]}|outcome|outcome-a`,
    })]
    let incremental = createEmptyIntelligenceMaterializationState({ accountId: "account-a", environment: "preview", generatedAt: times[0] })
    for (const item of events) {
      const result = materializeIntelligenceIncrementally(incremental, item)
      expect(result.status).toBe("materialized")
      incremental = result.state
    }
    const rebuilt = rebuildIntelligenceFromEvents({ accountId: "account-a", environment: "preview", events, generatedAt: times[0] })
    const incrementalJson = canonicalMaterializationJson(canonicalMaterializationProjection(incremental))
    const rebuiltJson = canonicalMaterializationJson(canonicalMaterializationProjection(rebuilt))
    expect(incrementalJson).toBe(rebuiltJson)
    expect(createHash("sha256").update(rebuiltJson).digest("hex"))
      .toBe("81eced0b673cf22db5ec2c038441050f87287a80aa3df087f25db4ce2b98356a")
    expect(rebuilt.exerciseProfiles).toHaveLength(1)
    expect(rebuilt.exerciseProfiles[0].observedSessionCount).toBe(3)
    expect(rebuilt.exerciseProfiles[0].observedOutcomeCount).toBe(1)
    expect(rebuilt.currentDecisions[0].accountId).toBe("account-a")
    expect(rebuilt.currentDecisions[0].environment).toBe("preview")
  })

  it("treats the same event as a replay and a changed payload as a conflict", () => {
    const initial = createEmptyIntelligenceMaterializationState({ accountId: "account-a", environment: "preview", generatedAt: times[0] })
    const first = materializeIntelligenceIncrementally(initial, event(1))
    expect(first.status).toBe("materialized")
    const replay = materializeIntelligenceIncrementally(first.state, event(1))
    expect(replay.status).toBe("replayed")
    expect(replay.state.resultVersion).toBe(1)
    const conflict = materializeIntelligenceIncrementally(first.state, event(1, { payloadHash: "b".repeat(64) }))
    expect(conflict.status).toBe("conflict")
    expect(conflict.state.resultVersion).toBe(1)
  })

  it("requires a rebuild for a newly observed out-of-order event", () => {
    const initial = createEmptyIntelligenceMaterializationState({ accountId: "account-a", environment: "preview", generatedAt: times[0] })
    const latest = materializeIntelligenceIncrementally(initial, event(3))
    const late = materializeIntelligenceIncrementally(latest.state, event(2))
    expect(late.status).toBe("requires_rebuild")
    expect(late.state.resultVersion).toBe(1)
  })

  it("keeps account and environment scope fail-closed", () => {
    const initial = createEmptyIntelligenceMaterializationState({ accountId: "account-a", environment: "preview", generatedAt: times[0] })
    expect(() => materializeIntelligenceIncrementally(initial, event(1, { accountId: "account-b" }))).toThrow("materialization_scope_mismatch")
    expect(() => materializeIntelligenceIncrementally(initial, event(1, { environment: "test" }))).toThrow("materialization_scope_mismatch")
    expect(() => parseIntelligenceMaterializationEvent({ ...event(1), unexpected: true })).toThrow("unknown_materialization_event_field")
  })

  it("makes personalization reset deterministic and does not resurrect old events on replay", () => {
    const reset = event(4, {
      id: "event-reset-a",
      eventType: "personalization_reset",
      sourceEventCursor: `${times[3]}|memory|reset-a`,
      payloadHash: "d".repeat(64),
      sessions: [],
      prescriptions: [],
      affectedExerciseIdentityKeys: [],
      nutritionPhase: null,
    })
    const events = [event(1), event(2), event(3), reset]
    const rebuilt = rebuildIntelligenceFromEvents({ accountId: "account-a", environment: "preview", events, generatedAt: times[0] })
    expect(rebuilt.exerciseProfiles).toEqual([])
    expect(rebuilt.sessionWindows).toEqual([])
    expect(rebuilt.outcomeWindows).toEqual([])
    const replay = materializeIntelligenceIncrementally(rebuilt, event(1))
    expect(replay.status).toBe("replayed")
    expect(replay.state.exerciseProfiles).toEqual([])
  })

  it("builds the public snapshot from the materialized state without a second Product Truth", () => {
    const state = rebuildIntelligenceFromEvents({ accountId: "account-a", environment: "preview", events: [event(1), event(2)], generatedAt: times[0] })
    const snapshot = buildSnapshotFromMaterialization(state, [])
    expect(snapshot.accountId).toBe("account-a")
    expect(snapshot.environment).toBe("preview")
    expect(snapshot.sourceEventCursor).toBe(state.sourceEventCursor)
    expect(snapshot.recoveryProfile.status).toBe("canonical_product_truth_only")
    expect(snapshot.nutritionProfile.status).toBe("canonical_product_truth_only")
  })

  it("applies and reverts a progression without mutating other prescriptions or immediately progressing again", () => {
    const appliedAt = "2026-08-03T20:00:00.000Z"
    const revertedAt = "2026-08-04T10:00:00.000Z"
    const otherIdentity = buildExerciseIdentity({
      canonicalExerciseId: "barbell_row",
      userCreatedExerciseId: null,
      planExerciseInstanceId: "upper-a-secondary-1",
      variantId: "standard",
      equipmentClass: "barbell",
      implementId: "olympic_bar",
      loadSemantics: "external_total",
      laterality: "bilateral",
      rangeOfMotion: "standard",
      movementPattern: "horizontal_pull",
      substitutionGroup: "horizontal_pull",
    })
    const base = event(1, {
      prescriptions: [
        event(1).prescriptions[0],
        {
          exerciseIdentity: otherIdentity,
          currentPrescription: { load: 60, repRange: { minimum: 8, maximum: 12 }, requiredSets: 3, optionalSets: 0, restSeconds: 120 },
          nextSessionId: "upper-a-next",
          recommendationId: null,
          recommendationVersion: null,
        },
      ],
    })
    const applied = event(4, {
      id: "adaptation-applied-a",
      eventType: "training_adaptation_applied",
      occurredAt: appliedAt,
      sourceEventCursor: `${appliedAt}|adaptation|applied-a`,
      payloadHash: "a".repeat(64),
      sessions: [],
      outcomes: [],
      prescriptions: [{
        exerciseIdentity: identity,
        currentPrescription: { load: 57.5, repRange: { minimum: 8, maximum: 10 }, requiredSets: 3, optionalSets: 0, restSeconds: 120 },
        nextSessionId: "upper-a-next",
        recommendationId: "recommendation-a",
        recommendationVersion: "v1",
        progressionResetAt: appliedAt,
      }],
      affectedExerciseIdentityKeys: [identity.identityKey],
    })
    const afterApplyEvents = [base, event(2), event(3), applied, event(4)]
    const afterApply = rebuildIntelligenceFromEvents({ accountId: "account-a", environment: "preview", events: afterApplyEvents, generatedAt: times[0] })
    expect(afterApply.prescriptions.find((item) => item.exerciseIdentity.identityKey === identity.identityKey)?.currentPrescription)
      .toMatchObject({ load: 57.5, repRange: { minimum: 8, maximum: 10 } })
    expect(afterApply.prescriptions.find((item) => item.exerciseIdentity.identityKey === otherIdentity.identityKey)?.currentPrescription.load).toBe(60)
    expect(afterApply.currentDecisions.find((item) => item.domain === "training")?.candidateType).toBe("insufficient_evidence")

    const reverted = event(4, {
      id: "adaptation-reverted-a",
      eventType: "training_adaptation_reverted",
      occurredAt: revertedAt,
      sourceEventCursor: `${revertedAt}|adaptation|reverted-a`,
      payloadHash: "c".repeat(64),
      sessions: [],
      outcomes: [],
      prescriptions: [{
        exerciseIdentity: identity,
        currentPrescription: { load: 55, repRange: { minimum: 8, maximum: 12 }, requiredSets: 3, optionalSets: 0, restSeconds: 120 },
        nextSessionId: "upper-a-next",
        recommendationId: "recommendation-a",
        recommendationVersion: "v1",
        progressionResetAt: revertedAt,
      }],
      affectedExerciseIdentityKeys: [identity.identityKey],
    })
    const events = [...afterApplyEvents, reverted]
    const rebuilt = rebuildIntelligenceFromEvents({ accountId: "account-a", environment: "preview", events, generatedAt: times[0] })
    expect(rebuilt.prescriptions.find((item) => item.exerciseIdentity.identityKey === identity.identityKey)?.currentPrescription)
      .toMatchObject({ load: 55, repRange: { minimum: 8, maximum: 12 } })
    expect(rebuilt.prescriptions.find((item) => item.exerciseIdentity.identityKey === otherIdentity.identityKey)?.currentPrescription.load).toBe(60)

    let incremental = createEmptyIntelligenceMaterializationState({ accountId: "account-a", environment: "preview", generatedAt: times[0] })
    for (const item of events) {
      const result = materializeIntelligenceIncrementally(incremental, item)
      expect(result.status).toBe("materialized")
      incremental = result.state
    }
    expect(canonicalMaterializationProjection(incremental)).toEqual(canonicalMaterializationProjection(rebuilt))
  })
})
