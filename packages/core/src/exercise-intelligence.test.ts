import { describe, expect, it } from "vitest"
import {
  areExerciseSessionsComparable,
  buildExerciseFeatureSet,
  buildExerciseIdentity,
  classifyExerciseSet,
  isProgressionEligibleSet,
  type ExerciseSessionObservation,
} from "./exercise-intelligence"

const barbellBench = buildExerciseIdentity({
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

const dumbbellBench = buildExerciseIdentity({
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

function session(overrides: Partial<ExerciseSessionObservation> = {}): ExerciseSessionObservation {
  return {
    id: "session-1",
    accountId: "account-a",
    environment: "preview",
    exerciseIdentity: barbellBench,
    occurredAt: "2026-08-01T08:00:00.000Z",
    planInstanceId: "plan-a",
    planVersion: 1,
    sessionSlotKey: "upper-a:primary-1",
    repRange: { minimum: 8, maximum: 12 },
    requiredSetCount: 3,
    optionalSetCount: 0,
    availableIncrement: 2.5,
    incrementUnit: "kg",
    sets: [
      { id: "s1", classification: "working", completed: true, load: 55, reps: 10, rir: 2, technique: "controlled" },
      { id: "s2", classification: "working", completed: true, load: 55, reps: 10, rir: 2, technique: "controlled" },
      { id: "s3", classification: "working", completed: true, load: 55, reps: 9, rir: 1, technique: "controlled" },
    ],
    recovery: { state: "normal", freshness: "current" },
    nutritionPhase: "maintenance",
    painConstraint: false,
    sorenessConstraint: false,
    durationSeconds: 2_700,
    ...overrides,
  }
}

describe("exercise identity and features", () => {
  it("does not merge dumbbell and barbell exercises with the same display concept", () => {
    expect(barbellBench.identityKey).not.toBe(dumbbellBench.identityKey)
  })

  it("keeps upper and lower/custom session slots separate unless explicitly comparable", () => {
    const upperA = session()
    const upperB = session({ id: "session-2", sessionSlotKey: "upper-b:secondary-2" })
    expect(areExerciseSessionsComparable(upperA, upperB)).toBe(false)
  })

  it("classifies set intent and excludes warm-up, failed, drop, and partial work", () => {
    expect(classifyExerciseSet({ completed: true, load: 20, reps: 10, explicitClass: "warm_up" })).toBe("warm_up")
    expect(classifyExerciseSet({ completed: false, load: 55, reps: 8, failed: true })).toBe("failed")
    expect(classifyExerciseSet({ completed: true, load: 45, reps: 12, dropSet: true })).toBe("drop_set")
    expect(isProgressionEligibleSet({ id: "x", classification: "working", completed: true, load: 55, reps: 10, rir: 2, technique: "controlled" })).toBe(true)
    expect(isProgressionEligibleSet({ id: "x", classification: "warm_up", completed: true, load: 20, reps: 10, rir: 5, technique: "controlled" })).toBe(false)
  })

  it("builds deterministic locale-neutral features from canonical sessions", () => {
    const later = session({ id: "session-2", occurredAt: "2026-08-03T08:00:00.000Z", sets: session().sets.map((set) => ({ ...set, reps: 11, rir: 2 })) })
    const first = buildExerciseFeatureSet([session(), later], { now: "2026-08-04T08:00:00.000Z" })
    const second = buildExerciseFeatureSet([later, session()], { now: "2026-08-04T08:00:00.000Z" })
    expect(first).toEqual(second)
    expect(first.comparableSessions).toHaveLength(2)
    expect(first.repetitionTrend).toBe("improving")
    expect(first.validWorkingSetCount).toBe(6)
  })

  it("keeps stale and identity-mismatched evidence visible as excluded", () => {
    const stale = session({ id: "stale", occurredAt: "2025-01-01T08:00:00.000Z" })
    const dumbbell = session({ id: "db", exerciseIdentity: dumbbellBench })
    const result = buildExerciseFeatureSet([session(), stale, dumbbell], { now: "2026-08-04T08:00:00.000Z", staleAfterDays: 120 })
    expect(result.comparableSessions.map((item) => item.id)).toEqual(["session-1"])
    expect(result.excludedSessions.map((item) => item.reason).sort()).toEqual(["identity_mismatch", "stale"])
  })
})
