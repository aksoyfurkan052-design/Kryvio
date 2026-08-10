import { describe, expect, it } from "vitest"
import { buildCanonicalPostWorkoutReview, trainingAdaptationLegacyType, type PostWorkoutReviewInput } from "./training-adaptation-event"

function input(overrides: Partial<PostWorkoutReviewInput> = {}): PostWorkoutReviewInput {
  const session: PostWorkoutReviewInput["session"] = {
    id: "session-1-full-body",
    dayIndex: 1,
    preferredDay: null,
    nameKey: "full_body_a",
    focus: "foundation",
    estimatedDurationMin: 45,
    exercises: [
      { id: "squat", exerciseKey: "goblet_squat", movementPattern: "squat", primaryMuscle: "quads", role: "primary_compound", equipment: "dumbbells", sets: 2, repRange: { minimum: 8, maximum: 10 }, rirTarget: 2, effortCue: "challenging", restSeconds: 120, optional: false },
      { id: "curl", exerciseKey: "dumbbell_curl", movementPattern: "horizontal_pull", primaryMuscle: "arms", role: "accessory", equipment: "dumbbells", sets: 2, repRange: { minimum: 10, maximum: 12 }, rirTarget: 2, effortCue: "challenging", restSeconds: 60, optional: true },
    ],
    cardio: null,
  }
  return {
    workoutId: "workout-1",
    workoutStatus: "completed",
    dayKey: "2026-08-02",
    session,
    durationSeconds: 2_700,
    exercises: [
      { exerciseId: "squat", sets: [{ completed: true, weightKg: 20, reps: 10, rpe: 8 }, { completed: true, weightKg: 20, reps: 10, rpe: 8 }] },
      { exerciseId: "curl", sets: [{ completed: true, weightKg: 8, reps: 12, rpe: 8 }, { completed: true, weightKg: 8, reps: 12, rpe: 8 }] },
    ],
    feedback: { difficulty: "challenging", technique: "controlled", movementConcern: false, energy: "normal" },
    priorSessions: [],
    recoveryContext: { available: true, freshness: "current", confidenceClass: "medium" },
    nutritionPhase: "maintenance",
    ...overrides,
  }
}

describe("training adaptation event domain", () => {
  it("rejects adaptation for an incomplete workout", () => {
    const review = buildCanonicalPostWorkoutReview(input({ workoutStatus: "active" }))
    expect(review.completed).toBe(false)
    expect(review.proposal).toBeNull()
    expect(review.confidenceClass).toBe("low")
  })

  it("records an honest review without inventing a change", () => {
    const review = buildCanonicalPostWorkoutReview(input())
    expect(review.proposal).toBeNull()
    expect(review.automaticPlanChange).toBe(false)
    expect(review.changesCalorieTarget).toBe(false)
    expect(review.usesOneRepMax).toBe(false)
    expect(review.createsDiagnosis).toBe(false)
  })

  it("proposes only one reversible optional-set reduction after explicit too-hard feedback", () => {
    const review = buildCanonicalPostWorkoutReview(input({ feedback: { difficulty: "too_hard", technique: "controlled", movementConcern: false, energy: "low" } }))
    expect(review.proposal).toMatchObject({
      eventType: "session_volume_reduced",
      reasonCode: "optional_volume_too_hard",
      beforeSnapshot: { exerciseId: "curl", value: 2, totalSessionSets: 4 },
      proposedAfterSnapshot: { exerciseId: "curl", value: 1, totalSessionSets: 3 },
      reversible: true,
    })
    expect(review.userConfirmationRequired).toBe(true)
  })

  it("does not turn a movement concern into a diagnosis or automatic mutation", () => {
    const review = buildCanonicalPostWorkoutReview(input({ feedback: { difficulty: "too_hard", technique: "compromised", movementConcern: true, energy: "low" } }))
    expect(review.safety).toBe("review_movement_concern")
    expect(review.proposal).toBeNull()
    expect(review.createsDiagnosis).toBe(false)
  })

  it("requires two prior qualifying sessions before a conservative load progression", () => {
    const current = input({ feedback: { difficulty: "comfortable", technique: "controlled", movementConcern: false, energy: "high" } })
    const onePrior = { completed: true, exercises: current.exercises }
    expect(buildCanonicalPostWorkoutReview({ ...current, priorSessions: [onePrior] }).proposal).toBeNull()
    expect(buildCanonicalPostWorkoutReview({ ...current, priorSessions: [onePrior, onePrior] }).proposal).toMatchObject({
      eventType: "load_progression_applied",
      reasonCode: "repeated_upper_range",
      beforeSnapshot: { exerciseId: "squat", value: 20 },
      proposedAfterSnapshot: { exerciseId: "squat", value: 22.5 },
    })
  })

  it("does not progress when technique, effort, range, or load evidence is weak", () => {
    const base = input({ feedback: { difficulty: "comfortable", technique: "controlled", movementConcern: false, energy: "normal" } })
    const weak = { completed: true, exercises: [{ exerciseId: "squat", sets: [{ completed: true, weightKg: 20, reps: 9, rpe: 9 }] }] }
    expect(buildCanonicalPostWorkoutReview({ ...base, priorSessions: [weak, weak] }).proposal).toBeNull()
  })

  it("maps canonical event types into the non-destructive legacy compatibility column", () => {
    expect(trainingAdaptationLegacyType("load_progression_applied")).toBe("progression_suggestion")
    expect(trainingAdaptationLegacyType("session_volume_reduced")).toBe("readiness_session_adjustment")
    expect(trainingAdaptationLegacyType("adaptation_reverted")).toBe("plan_review")
  })
})
