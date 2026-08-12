import { describe, expect, it } from "vitest"
import { buildAdaptiveTrainingPlan, adaptTrainingSession, buildPostWorkoutReview, diffTrainingPlans, evaluateDoubleProgression, shouldReviewPlan, type AdaptiveTrainingContext } from "./adaptive-training"
import { deriveTrainingProfileFromOnboarding, type TrainingOnboardingSnapshot } from "./training-profile-adapter"
import type { TrainingProfile } from "./training-profile"

function profile(patch: Partial<TrainingProfile> = {}): TrainingProfile {
  const draft: TrainingOnboardingSnapshot = { goal: "Muskelaufbau", secondaryGoal: "none", strengthExperience: "intermediate", cardioExperience: "beginner", trainingDaysPerWeek: 4, equipment: ["full_gym"], trainingPreference: "let_kryvio_decide", trainingMinutes: 60, limitationTags: [], recoveryPriority: "standard" }
  return { ...deriveTrainingProfileFromOnboarding(draft, { accountId: "account-a", environment: "preview", requestId: "request-1234", idempotencyKey: "idempotency-1234", now: "2026-07-31T08:00:00Z" }), ...patch }
}

function context(patch: Partial<AdaptiveTrainingContext> = {}): AdaptiveTrainingContext {
  return {
    nutrition: { phase: "maintenance", confidence: "medium" },
    history: { reliableSessions: 0, performanceTrend: "unknown", adherence: null, repeatedRecoveryConcern: false },
    generatedAt: "2026-07-31T08:00:00Z",
    ...patch,
  }
}

describe("adaptive training plan engine", () => {
  it("creates a suitable full-body frame for two days", () => {
    const plan = buildAdaptiveTrainingPlan(profile({ sessionsPerWeek: 2 }), context())
    expect(plan.split).toBe("full_body")
    expect(plan.sessions).toHaveLength(2)
  })

  it("creates upper/lower for four suitable days", () => {
    const plan = buildAdaptiveTrainingPlan(profile({ sessionsPerWeek: 4, preferredStyle: "let_kryvio_decide" }), context())
    expect(plan.split).toBe("upper_lower")
    expect(plan.sessions.map((session) => session.nameKey)).toEqual(["upper_a", "lower_a", "upper_b", "lower_b"])
  })

  it("gives beginners lower complexity", () => {
    const plan = buildAdaptiveTrainingPlan(profile({ experience: "beginner" }), context())
    expect(plan.sessions.every((session) => session.exercises.length <= 5)).toBe(true)
    expect(plan.sessions.flatMap((session) => session.exercises).every((exercise) => exercise.effortCue === "challenging")).toBe(true)
  })

  it("filters exercise selection by available equipment", () => {
    const plan = buildAdaptiveTrainingPlan(profile({ equipment: ["bodyweight"], sessionsPerWeek: 2 }), context())
    expect(plan.sessions.flatMap((session) => session.exercises).every((exercise) => exercise.equipment === "bodyweight")).toBe(true)
  })

  it("honors movement exclusions", () => {
    const plan = buildAdaptiveTrainingPlan(profile({ movementExclusions: ["hinge", "vertical_push"] }), context())
    expect(plan.sessions.flatMap((session) => session.exercises).some((exercise) => exercise.movementPattern === "hinge" || exercise.movementPattern === "vertical_push")).toBe(false)
  })

  it("adds controlled priority volume without exceeding four sets per exercise", () => {
    const plan = buildAdaptiveTrainingPlan(profile({ musclePriorities: ["back", "shoulders"] }), context())
    expect(plan.weeklyVolumeBudget.back).toBeGreaterThan(plan.weeklyVolumeBudget.chest)
    expect(plan.sessions.flatMap((session) => session.exercises).every((exercise) => exercise.sets <= 4)).toBe(true)
  })

  it("keeps sufficient training stimulus in a small deficit", () => {
    const maintenance = buildAdaptiveTrainingPlan(profile(), context())
    const deficit = buildAdaptiveTrainingPlan(profile(), context({ nutrition: { phase: "deficit", confidence: "high", deficitKcal: 250 } }))
    expect(deficit.weeklyVolumeBudget).toEqual(maintenance.weeklyVolumeBudget)
  })

  it("does not make aggressive changes from an uncertain deficit", () => {
    const plan = buildAdaptiveTrainingPlan(profile(), context({ nutrition: { phase: "deficit", confidence: "low", deficitKcal: 900 }, history: { reliableSessions: 1, performanceTrend: "unknown", adherence: null, repeatedRecoveryConcern: false } }))
    expect(plan.weeklyVolumeBudget.chest).toBeGreaterThanOrEqual(8)
    expect(plan.userConfirmationRequired).toBe(true)
  })

  it("reduces optional volume first for low current recovery", () => {
    const session = buildAdaptiveTrainingPlan(profile(), context()).sessions[0]
    const result = adaptTrainingSession({ session, readinessPresentation: "slightly_reduced", soreness: [], pain: [] })
    const optional = session.exercises.find((exercise) => exercise.optional && exercise.sets > 1)
    expect(result.permanentPlanChanged).toBe(false)
    expect(result.changes.some((change) => change.type === "set_reduction" && change.exerciseId === optional?.id)).toBe(Boolean(optional))
  })

  it("does not rewrite a plan for one bad night", () => {
    const plan = buildAdaptiveTrainingPlan(profile(), context({ history: { reliableSessions: 1, performanceTrend: "stable", adherence: 1, repeatedRecoveryConcern: false } }))
    const adjusted = adaptTrainingSession({ session: plan.sessions[0], readinessPresentation: "recovery_focused", soreness: [], pain: [] })
    expect(adjusted.adjustedSession.id).toBe(plan.sessions[0].id)
    expect(adjusted.permanentPlanChanged).toBe(false)
    expect(plan.version).toBe(1)
  })

  it("requests plan review only after repeated evidence", () => {
    expect(shouldReviewPlan(context({ history: { reliableSessions: 2, performanceTrend: "declining", adherence: 0.8, repeatedRecoveryConcern: false } }))).toBe(false)
    expect(shouldReviewPlan(context({ history: { reliableSessions: 3, performanceTrend: "declining", adherence: 0.8, repeatedRecoveryConcern: false } }))).toBe(true)
  })

  it("applies double progression only after the rep and RIR contract repeats", () => {
    const decision = evaluateDoubleProgression({ role: "primary_compound", currentLoadKg: 80, targetRepRange: { minimum: 6, maximum: 10 }, targetRir: 2, qualifyingSessions: 2, workingSets: [{ completed: true, reps: 10, rir: 2, technique: "controlled" }, { completed: true, reps: 10, rir: 3, technique: "controlled" }] })
    expect(decision).toEqual({ action: "increase_load", suggestedLoadKg: 82.5, reason: "upper_range_repeated", usesOneRepMax: false })
  })

  it("does not progress when RIR or technique is unreliable", () => {
    expect(evaluateDoubleProgression({ role: "primary_compound", currentLoadKg: 80, targetRepRange: { minimum: 6, maximum: 10 }, targetRir: 2, qualifyingSessions: 2, workingSets: [{ completed: true, reps: 10, rir: 1, technique: "controlled" }] }).action).toBe("hold")
    expect(evaluateDoubleProgression({ role: "primary_compound", currentLoadKg: 80, targetRepRange: { minimum: 6, maximum: 10 }, targetRir: 2, qualifyingSessions: 2, workingSets: [{ completed: true, reps: 10, rir: 2, technique: "uncertain" }] }).action).toBe("review")
  })

  it("never produces a one-rep-max recommendation", () => {
    const result = evaluateDoubleProgression({ role: "primary_compound", currentLoadKg: null, targetRepRange: { minimum: 6, maximum: 10 }, targetRir: 2, qualifyingSessions: 3, workingSets: [{ completed: true, reps: 10, rir: 3, technique: "controlled" }] })
    expect(result.usesOneRepMax).toBe(false)
    expect(JSON.stringify(result)).not.toMatch(/1rm|maximal/i)
  })

  it("keeps missing readiness as missing without inventing a score", () => {
    const session = buildAdaptiveTrainingPlan(profile(), context()).sessions[0]
    const result = adaptTrainingSession({ session, readinessPresentation: "not_enough_data", soreness: [], pain: [] })
    expect(result.state).toBe("not_enough_data")
    expect(result.changes).toEqual([])
  })

  it("handles local soreness without blocking all training", () => {
    const session = buildAdaptiveTrainingPlan(profile(), context()).sessions[0]
    const result = adaptTrainingSession({ session, readinessPresentation: "normal", soreness: [{ muscle: "chest", severity: 5 }], pain: [] })
    expect(result.reasons).toContain("local_soreness")
    expect(result.adjustedSession.exercises.length).toBe(session.exercises.length)
  })

  it("keeps pain separate and omits only affected movement patterns", () => {
    const session = buildAdaptiveTrainingPlan(profile(), context()).sessions[0]
    const result = adaptTrainingSession({ session, readinessPresentation: "normal", soreness: [], pain: [{ movementPattern: "squat", severity: 4, warningSign: false }] })
    expect(result.reasons).toContain("movement_concern")
    expect(result.adjustedSession.exercises.some((exercise) => exercise.movementPattern === "squat")).toBe(false)
    expect(JSON.stringify(result)).not.toMatch(/diagnos|rehab|healed/i)
  })

  it("moves warning signs to review-required without medical advice", () => {
    const session = buildAdaptiveTrainingPlan(profile(), context()).sessions[0]
    expect(adaptTrainingSession({ session, readinessPresentation: "normal", soreness: [], pain: [{ movementPattern: "squat", severity: 8, warningSign: true }] }).state).toBe("review_required")
  })

  it("generates a transparent versioned plan with no target mutation", () => {
    const plan = buildAdaptiveTrainingPlan(profile(), context({ currentPlanVersion: 4 }))
    expect(plan).toMatchObject({ version: 5, previousPlanVersion: 4, automaticPermanentChanges: false, userConfirmationRequired: true })
    expect(JSON.stringify(plan)).not.toMatch(/caloriesTarget|proteinTarget|readinessScore/)
  })

  it("creates a reviewable before-after diff", () => {
    const before = buildAdaptiveTrainingPlan(profile({ sessionsPerWeek: 2 }), context())
    const after = buildAdaptiveTrainingPlan(profile({ sessionsPerWeek: 4 }), context({ currentPlanVersion: 1 }))
    expect(diffTrainingPlans(before, after)).toMatchObject({ splitChanged: true, sessionsChanged: 2, confirmationRequired: true })
  })

  it("uses no universal four-set template", () => {
    const sets = buildAdaptiveTrainingPlan(profile(), context()).sessions.flatMap((session) => session.exercises).map((exercise) => exercise.sets)
    expect(new Set(sets).size).toBeGreaterThan(1)
    expect(sets.some((setsPerExercise) => setsPerExercise < 4)).toBe(true)
  })

  it("keeps session budgets realistic for short sessions", () => {
    const plan = buildAdaptiveTrainingPlan(profile({ sessionDurationMin: 30, volumePreference: "short_focused" }), context())
    expect(plan.sessions.every((session) => session.exercises.reduce((sum, exercise) => sum + exercise.sets, 0) <= 8)).toBe(true)
  })

  it("builds a short post-workout review with no automatic plan change", () => {
    const session = buildAdaptiveTrainingPlan(profile(), context()).sessions[0]
    const review = buildPostWorkoutReview({ session, durationSeconds: 3600, completedSets: 10, difficulty: "challenging", movementConcern: true })
    expect(review.questions.length).toBeLessThanOrEqual(3)
    expect(review.automaticPlanChange).toBe(false)
  })

  it("is deterministic for identical inputs", () => {
    expect(buildAdaptiveTrainingPlan(profile(), context())).toEqual(buildAdaptiveTrainingPlan(profile(), context()))
  })
})
