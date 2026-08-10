import { describe, expect, it } from "vitest"
import { buildNutritionIntelligenceDecision, orchestrateCrossDomainDecisions } from "./decision-engine"
import { areExerciseSessionsComparable, buildExerciseIdentity, type ExerciseSessionObservation } from "./exercise-intelligence"
import { buildExerciseResponseProfile, generateProgressionDecision, type ProgressionOutcomeObservation } from "./progression-engine"

const now = "2026-08-04T08:00:00.000Z"
const prescription = { load: 55, repRange: { minimum: 8, maximum: 12 }, requiredSets: 3, optionalSets: 1, restSeconds: 150 }
const bench = buildExerciseIdentity({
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

function session(id: string, occurredAt: string, reps: number[], rir: number[], overrides: Partial<ExerciseSessionObservation> = {}): ExerciseSessionObservation {
  return {
    id,
    accountId: "qa-account-a",
    environment: "preview",
    exerciseIdentity: bench,
    occurredAt,
    planInstanceId: "qa-plan-a",
    planVersion: 1,
    sessionSlotKey: "upper-a:primary-1",
    repRange: { minimum: 8, maximum: 12 },
    requiredSetCount: 3,
    optionalSetCount: 1,
    availableIncrement: 2.5,
    incrementUnit: "kg",
    sets: reps.map((value, index) => ({ id: `${id}:set:${index}`, classification: "working", completed: true, load: 55, reps: value, rir: rir[index] ?? null, technique: "controlled" })),
    recovery: { state: "normal", freshness: "current" },
    nutritionPhase: "maintenance",
    painConstraint: false,
    sorenessConstraint: false,
    durationSeconds: 2_700,
    ...overrides,
  }
}

const stableProgression = [
  session("session-1", "2026-07-20T08:00:00.000Z", [10, 10, 9], [2, 2, 1]),
  session("session-2", "2026-07-27T08:00:00.000Z", [11, 10, 10], [2, 2, 2]),
  session("session-3", "2026-08-03T08:00:00.000Z", [12, 12, 12], [2, 2, 2]),
]

function decision(sessions: ExerciseSessionObservation[], exerciseIdentity = bench) {
  return generateProgressionDecision({
    accountId: "qa-account-a",
    environment: "preview",
    exerciseIdentity,
    sessions,
    currentPrescription: prescription,
    nextSessionId: "next-session",
    recommendationId: "qa-recommendation",
    recommendationVersion: "v1",
    now,
  })
}

describe("Kryvio Intelligence V1 synthetic evaluation matrix", () => {
  it("A: previews 57.5 kg at 8-10 reps after stable multi-session progression", () => {
    const result = decision(stableProgression)
    expect(result).toMatchObject({ candidateType: "increase_load", automaticApply: false, userConfirmationRequired: true, confidence: "medium" })
    expect(result.proposedPrescription).toMatchObject({ load: 57.5, repRange: { minimum: 8, maximum: 10 } })
  })

  it("B: blocks progression with a pain constraint without creating a diagnosis", () => {
    const result = decision(stableProgression.map((item, index) => index === 2 ? { ...item, painConstraint: true } : item))
    expect(result.candidateType).toBe("review_technique")
    expect(result.blockers).toContain("pain_constraint")
    expect(result.createsDiagnosis).toBe(false)
  })

  it("C: does not infer aggressive progression from one session", () => {
    const result = decision([stableProgression[2]!])
    expect(["insufficient_evidence", "hold_load_build_reps"]).toContain(result.candidateType)
    expect(result.proposedPrescription.load).toBe(55)
  })

  it("D: handles repeated decline with reduced recovery without changing calories", () => {
    const result = decision([
      session("decline-1", "2026-07-27T08:00:00.000Z", [9, 9, 8], [1, 1, 1], { recovery: { state: "reduced", freshness: "current" } }),
      session("decline-2", "2026-08-03T08:00:00.000Z", [8, 8, 7], [0, 1, 0], { recovery: { state: "reduced", freshness: "current" } }),
    ])
    expect(["reduce_optional_volume", "repeat_session"]).toContain(result.candidateType)
    expect(result.changesCalorieTarget).toBe(false)
  })

  it("E: keeps dumbbell and barbell histories separate", () => {
    const dumbbell = buildExerciseIdentity({
      canonicalExerciseId: "bench_press",
      userCreatedExerciseId: null,
      planExerciseInstanceId: "upper-a-primary-1",
      variantId: "flat",
      equipmentClass: "dumbbell",
      implementId: "pair",
      loadSemantics: "external_per_hand",
      laterality: "bilateral",
      rangeOfMotion: "standard",
      movementPattern: "horizontal_push",
      substitutionGroup: "horizontal_press",
    })
    expect(dumbbell.identityKey).not.toBe(bench.identityKey)
    expect(areExerciseSessionsComparable(stableProgression[0]!, { ...stableProgression[0]!, id: "db-1", exerciseIdentity: dumbbell })).toBe(false)
  })

  it("F: treats lower assisted load as higher difficulty", () => {
    const assisted = buildExerciseIdentity({ canonicalExerciseId: "pull_up", userCreatedExerciseId: null, planExerciseInstanceId: "upper-a-primary-2", variantId: "assisted", equipmentClass: "machine", implementId: "assisted_pull_up", loadSemantics: "assistance", laterality: "bilateral", rangeOfMotion: "standard", movementPattern: "vertical_pull", substitutionGroup: "vertical_pull" })
    const assistedSessions = stableProgression.map((item) => ({ ...item, exerciseIdentity: assisted, availableIncrement: 5, incrementUnit: "assistance" as const, sets: item.sets.map((set) => ({ ...set, load: 30 })) }))
    const result = generateProgressionDecision({ accountId: "qa-account-a", environment: "preview", exerciseIdentity: assisted, sessions: assistedSessions, currentPrescription: { ...prescription, load: 30, optionalSets: 0 }, nextSessionId: "next-assisted", now })
    expect(result).toMatchObject({ candidateType: "increase_load", proposedPrescription: { load: 25 } })
  })

  it("G: permits only a confidence-degraded progression during a deficit", () => {
    const result = decision(stableProgression.map((item) => ({ ...item, nutritionPhase: "deficit" })))
    expect(result.candidateType).toBe("increase_load")
    expect(result.confidence).not.toBe("high")
  })

  it("H: learns a bounded repetition preference after rejected load steps", () => {
    const outcomes: ProgressionOutcomeObservation[] = [
      ...[1, 2, 3].map((index) => ({ id: `reject-${index}`, accountId: "qa-account-a", environment: "preview" as const, exerciseIdentityKey: bench.identityKey, decisionId: `decision-${index}`, candidateType: "increase_load" as const, resolution: "rejected" as const, completed: false, targetAchieved: false, reverted: false, occurredAt: `2026-07-${20 + index}T08:00:00.000Z`, policyVersion: "kryvio-progression-v1", resultVersion: 1 })),
      { id: "accept-repetitions", accountId: "qa-account-a", environment: "preview", exerciseIdentityKey: bench.identityKey, decisionId: "decision-4", candidateType: "hold_load_build_reps", resolution: "accepted", completed: true, targetAchieved: true, reverted: false, occurredAt: "2026-08-03T08:00:00.000Z", policyVersion: "kryvio-progression-v1", resultVersion: 1 },
    ]
    const profile = buildExerciseResponseProfile({ accountId: "qa-account-a", environment: "preview", exerciseIdentity: bench, sessions: stableProgression, outcomes, now })
    expect(profile.preferredProgressionMode).toBe("repetitions")
    expect(profile.safetyPolicyMutable).toBe(false)
  })

  it("I: exposes stale history as missing evidence instead of a definitive change", () => {
    const stale = stableProgression.map((item, index) => ({ ...item, occurredAt: `2024-01-0${index + 1}T08:00:00.000Z` }))
    const result = decision(stale)
    expect(result.candidateType).toBe("insufficient_evidence")
    expect(result.missingEvidence.some((item) => item.code === "current_comparable_sessions")).toBe(true)
  })

  it("J: removes cross-account candidates without leaking their metadata", () => {
    const input = (accountId: string) => buildNutritionIntelligenceDecision({
      accountId,
      environment: "preview",
      generatedAt: now,
      expiresAt: "2026-08-05T08:00:00.000Z",
      recommendationId: `recommendation-${accountId}`,
      recommendationVersion: "v1",
      proteinRemainingGrams: 25,
      caloriesRemainingKcal: 400,
      freshness: "current",
      evidence: [{ id: `nutrition-${accountId}`, kind: "nutrition_state", observedAt: now, freshness: "current" }],
      missingEvidence: [],
    })
    const result = orchestrateCrossDomainDecisions({ accountId: "qa-account-a", environment: "preview", generatedAt: now, decisions: [input("qa-account-a"), input("qa-account-b")] })
    expect(result.decisions).toHaveLength(1)
    expect(JSON.stringify(result)).not.toContain("qa-account-b")
  })
})
