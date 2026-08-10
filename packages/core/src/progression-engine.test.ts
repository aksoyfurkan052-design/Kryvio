import { describe, expect, it } from "vitest"
import { buildExerciseIdentity, type ExerciseSessionObservation } from "./exercise-intelligence"
import {
  buildExerciseResponseProfile,
  generateProgressionDecision,
  type ProgressionOutcomeObservation,
} from "./progression-engine"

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

function trainingSession(id: string, date: string, reps: number[], rir: number[], overrides: Partial<ExerciseSessionObservation> = {}): ExerciseSessionObservation {
  return {
    id,
    accountId: "account-a",
    environment: "preview",
    exerciseIdentity: identity,
    occurredAt: date,
    planInstanceId: "plan-a",
    planVersion: 1,
    sessionSlotKey: "upper-a:primary-1",
    repRange: { minimum: 8, maximum: 12 },
    requiredSetCount: 3,
    optionalSetCount: 1,
    availableIncrement: 2.5,
    incrementUnit: "kg",
    sets: reps.map((value, index) => ({ id: `${id}-${index}`, classification: "working" as const, completed: true, load: 55, reps: value, rir: rir[index], technique: "controlled" as const })),
    recovery: { state: "normal", freshness: "current" },
    nutritionPhase: "maintenance",
    painConstraint: false,
    sorenessConstraint: false,
    durationSeconds: 2_700,
    ...overrides,
  }
}

const progressiveSessions = [
  trainingSession("one", "2026-07-20T08:00:00.000Z", [10, 10, 9], [2, 2, 1]),
  trainingSession("two", "2026-07-27T08:00:00.000Z", [11, 10, 10], [2, 2, 2]),
  trainingSession("three", "2026-08-03T08:00:00.000Z", [12, 12, 12], [2, 2, 2]),
]

describe("progression engine", () => {
  it("previews an equipment-aware 57.5 kg double-progression step after three comparable sessions", () => {
    const decision = generateProgressionDecision({
      accountId: "account-a",
      environment: "preview",
      exerciseIdentity: identity,
      sessions: progressiveSessions,
      currentPrescription: { load: 55, repRange: { minimum: 8, maximum: 12 }, requiredSets: 3, optionalSets: 1, restSeconds: 150 },
      nextSessionId: "next-upper-a",
      recommendationId: "recommendation-1",
      recommendationVersion: "v1",
      now: "2026-08-04T08:00:00.000Z",
    })
    expect(decision.candidateType).toBe("increase_load")
    expect(decision.proposedPrescription.load).toBe(57.5)
    expect(decision.proposedPrescription.repRange).toEqual({ minimum: 8, maximum: 10 })
    expect(decision.automaticApply).toBe(false)
    expect(decision.userConfirmationRequired).toBe(true)
    expect(decision.usesOneRepMax).toBe(false)
  })

  it("blocks load progression when a pain flag exists without diagnosing", () => {
    const decision = generateProgressionDecision({
      accountId: "account-a",
      environment: "preview",
      exerciseIdentity: identity,
      sessions: progressiveSessions.map((item, index) => index === 2 ? { ...item, painConstraint: true } : item),
      currentPrescription: { load: 55, repRange: { minimum: 8, maximum: 12 }, requiredSets: 3, optionalSets: 1, restSeconds: 150 },
      nextSessionId: "next-upper-a",
      now: "2026-08-04T08:00:00.000Z",
    })
    expect(decision.candidateType).toBe("review_technique")
    expect(decision.blockers).toContain("pain_constraint")
    expect(decision.createsDiagnosis).toBe(false)
  })

  it("does not make an aggressive jump from one session", () => {
    const decision = generateProgressionDecision({
      accountId: "account-a",
      environment: "preview",
      exerciseIdentity: identity,
      sessions: [progressiveSessions[2]],
      currentPrescription: { load: 55, repRange: { minimum: 8, maximum: 12 }, requiredSets: 3, optionalSets: 1, restSeconds: 150 },
      nextSessionId: "next-upper-a",
      now: "2026-08-04T08:00:00.000Z",
    })
    expect(["insufficient_evidence", "hold_load_build_reps"]).toContain(decision.candidateType)
    expect(decision.proposedPrescription.load).toBe(55)
  })

  it("reduces optional volume or repeats after repeated decline with poor recovery", () => {
    const sessions = [
      trainingSession("decline-1", "2026-07-27T08:00:00.000Z", [9, 9, 8], [1, 1, 1], { recovery: { state: "reduced", freshness: "current" } }),
      trainingSession("decline-2", "2026-08-03T08:00:00.000Z", [8, 8, 7], [0, 1, 0], { recovery: { state: "reduced", freshness: "current" } }),
    ]
    const decision = generateProgressionDecision({
      accountId: "account-a",
      environment: "preview",
      exerciseIdentity: identity,
      sessions,
      currentPrescription: { load: 55, repRange: { minimum: 8, maximum: 12 }, requiredSets: 3, optionalSets: 1, restSeconds: 150 },
      nextSessionId: "next-upper-a",
      now: "2026-08-04T08:00:00.000Z",
    })
    expect(["reduce_optional_volume", "repeat_session"]).toContain(decision.candidateType)
    expect(decision.changesCalorieTarget).toBe(false)
  })

  it("treats lower assistance as progression", () => {
    const assisted = buildExerciseIdentity({
      canonicalExerciseId: "pull_up",
      userCreatedExerciseId: null,
      planExerciseInstanceId: "upper-a-primary-2",
      variantId: "assisted",
      equipmentClass: "machine",
      implementId: "assisted_pull_up",
      loadSemantics: "assistance",
      laterality: "bilateral",
      rangeOfMotion: "standard",
      movementPattern: "vertical_pull",
      substitutionGroup: "vertical_pull",
    })
    const sessions = progressiveSessions.map((item) => ({
      ...item,
      exerciseIdentity: assisted,
      availableIncrement: 5,
      incrementUnit: "assistance" as const,
      sets: item.sets.map((set) => ({ ...set, load: 30 })),
    }))
    const decision = generateProgressionDecision({
      accountId: "account-a",
      environment: "preview",
      exerciseIdentity: assisted,
      sessions,
      currentPrescription: { load: 30, repRange: { minimum: 8, maximum: 12 }, requiredSets: 3, optionalSets: 0, restSeconds: 150 },
      nextSessionId: "next-pull",
      now: "2026-08-04T08:00:00.000Z",
    })
    expect(decision.candidateType).toBe("increase_load")
    expect(decision.proposedPrescription.load).toBe(25)
  })

  it("allows a conservative progression in a deficit when performance is stable", () => {
    const sessions = progressiveSessions.map((item) => ({ ...item, nutritionPhase: "deficit" as const }))
    const decision = generateProgressionDecision({
      accountId: "account-a",
      environment: "preview",
      exerciseIdentity: identity,
      sessions,
      currentPrescription: { load: 55, repRange: { minimum: 8, maximum: 12 }, requiredSets: 3, optionalSets: 1, restSeconds: 150 },
      nextSessionId: "next-upper-a",
      now: "2026-08-04T08:00:00.000Z",
    })
    expect(decision.candidateType).toBe("increase_load")
    expect(decision.confidence).not.toBe("high")
  })

  it("learns a bounded repetition preference from outcomes without weakening safety", () => {
    const outcomes: ProgressionOutcomeObservation[] = [
      ...[1, 2, 3].map((value) => ({ id: `reject-${value}`, accountId: "account-a", environment: "preview" as const, exerciseIdentityKey: identity.identityKey, decisionId: `d-${value}`, candidateType: "increase_load" as const, resolution: "rejected" as const, completed: false, targetAchieved: false, reverted: false, occurredAt: `2026-07-${20 + value}T08:00:00.000Z`, policyVersion: "kryvio-progression-v1", resultVersion: 1 })),
      { id: "accept-reps", accountId: "account-a", environment: "preview", exerciseIdentityKey: identity.identityKey, decisionId: "d-4", candidateType: "hold_load_build_reps", resolution: "accepted", completed: true, targetAchieved: true, reverted: false, occurredAt: "2026-08-03T08:00:00.000Z", policyVersion: "kryvio-progression-v1", resultVersion: 1 },
    ]
    const profile = buildExerciseResponseProfile({ accountId: "account-a", environment: "preview", exerciseIdentity: identity, sessions: progressiveSessions, outcomes, now: "2026-08-04T08:00:00.000Z" })
    expect(profile.preferredProgressionMode).toBe("repetitions")
    expect(profile.safetyPolicyMutable).toBe(false)
    expect(profile.confidence).not.toBe("high")
  })

  it("treats stale history as insufficient evidence", () => {
    const stale = progressiveSessions.map((item, index) => ({ ...item, occurredAt: `2024-01-0${index + 1}T08:00:00.000Z` }))
    const decision = generateProgressionDecision({
      accountId: "account-a",
      environment: "preview",
      exerciseIdentity: identity,
      sessions: stale,
      currentPrescription: { load: 55, repRange: { minimum: 8, maximum: 12 }, requiredSets: 3, optionalSets: 1, restSeconds: 150 },
      nextSessionId: "next-upper-a",
      now: "2026-08-04T08:00:00.000Z",
    })
    expect(decision.candidateType).toBe("insufficient_evidence")
    expect(decision.missingEvidence.map((item) => item.code)).toContain("current_comparable_sessions")
  })

  it("screens for a deload only after four comparable sessions with repeated recovery constraints", () => {
    const sessions = [
      trainingSession("fatigue-1", "2026-07-13T08:00:00.000Z", [10, 10, 10], [1, 1, 1], { recovery: { state: "reduced", freshness: "current" } }),
      trainingSession("fatigue-2", "2026-07-20T08:00:00.000Z", [9, 9, 9], [1, 1, 1], { recovery: { state: "reduced", freshness: "current" } }),
      trainingSession("fatigue-3", "2026-07-27T08:00:00.000Z", [9, 8, 8], [0, 1, 1], { recovery: { state: "reduced", freshness: "current" } }),
      trainingSession("fatigue-4", "2026-08-03T08:00:00.000Z", [8, 8, 7], [0, 0, 1], { recovery: { state: "recovery_focused", freshness: "current" } }),
    ]
    const decision = generateProgressionDecision({
      accountId: "account-a",
      environment: "preview",
      exerciseIdentity: identity,
      sessions,
      currentPrescription: { load: 55, repRange: { minimum: 8, maximum: 12 }, requiredSets: 3, optionalSets: 1, restSeconds: 150 },
      nextSessionId: "next-upper-a",
      now: "2026-08-04T08:00:00.000Z",
    })
    expect(decision.candidateType).toBe("consider_deload")
    expect(decision.automaticApply).toBe(false)
    expect(decision.userConfirmationRequired).toBe(true)
    expect(decision.changesCalorieTarget).toBe(false)
  })

  it("does not label two poor sessions as a deload signal", () => {
    const sessions = [
      trainingSession("short-fatigue-1", "2026-07-27T08:00:00.000Z", [9, 9, 8], [1, 1, 1], { recovery: { state: "reduced", freshness: "current" } }),
      trainingSession("short-fatigue-2", "2026-08-03T08:00:00.000Z", [8, 8, 7], [0, 1, 0], { recovery: { state: "reduced", freshness: "current" } }),
    ]
    const decision = generateProgressionDecision({
      accountId: "account-a",
      environment: "preview",
      exerciseIdentity: identity,
      sessions,
      currentPrescription: { load: 55, repRange: { minimum: 8, maximum: 12 }, requiredSets: 3, optionalSets: 1, restSeconds: 150 },
      nextSessionId: "next-upper-a",
      now: "2026-08-04T08:00:00.000Z",
    })
    expect(decision.candidateType).not.toBe("consider_deload")
  })

  it("offers a bounded rest increase after repeated high-effort stagnation", () => {
    const sessions = [1, 2, 3, 4].map((index) => trainingSession(
      `stagnant-${index}`,
      `2026-07-${String(index * 7).padStart(2, "0")}T08:00:00.000Z`,
      [9, 9, 9],
      [1, 1, 1],
    ))
    const decision = generateProgressionDecision({
      accountId: "account-a",
      environment: "preview",
      exerciseIdentity: identity,
      sessions,
      currentPrescription: { load: 55, repRange: { minimum: 8, maximum: 12 }, requiredSets: 3, optionalSets: 1, restSeconds: 150 },
      nextSessionId: "next-upper-a",
      now: "2026-08-04T08:00:00.000Z",
    })
    expect(decision.candidateType).toBe("increase_rest_interval")
    expect(decision.proposedPrescription.restSeconds).toBe(180)
    expect(decision.automaticApply).toBe(false)
  })
})
