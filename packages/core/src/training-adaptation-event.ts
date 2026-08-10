import type { AdaptiveTrainingSession } from "./adaptive-plan-contract"
import type { NutritionPhase } from "./nutrition-phase"

export const TRAINING_ADAPTATION_EVENT_SCHEMA_VERSION = 1 as const
export const TRAINING_ADAPTATION_POLICY_VERSION = "kryvio-training-adaptation-v1" as const

export const TRAINING_ADAPTATION_EVENT_TYPES = [
  "session_volume_reduced",
  "session_volume_restored",
  "exercise_substituted",
  "exercise_restored",
  "load_progression_proposed",
  "load_progression_applied",
  "load_progression_rejected",
  "set_target_adjusted",
  "rest_interval_adjusted",
  "session_duration_adjusted",
  "recovery_constraint_applied",
  "soreness_constraint_applied",
  "equipment_constraint_applied",
  "post_workout_review_recorded",
  "plan_review_proposed",
  "plan_review_applied",
  "adaptation_reverted",
] as const

export type TrainingAdaptationEventType = typeof TRAINING_ADAPTATION_EVENT_TYPES[number]
export type TrainingAdaptationStatus = "recorded" | "proposed" | "applied" | "rejected" | "reverted" | "superseded"
export type TrainingAdaptationTrigger = "post_workout_review" | "user_confirmation" | "user_rejection" | "user_revert" | "session_start"
export type TrainingAdaptationSource = "deterministic_rules" | "user_feedback" | "stored_event"
export type TrainingAdaptationActor = "system" | "user"
export type TrainingAdaptationConfidence = "low" | "medium" | "high"
export type TrainingAdaptationReasonCode =
  | "review_only"
  | "optional_volume_too_hard"
  | "repeated_upper_range"
  | "proposal_declined"
  | "movement_concern_requires_review"
  | "insufficient_history"
  | "insufficient_data"
  | "restored_by_user"

export type TrainingAdaptationSnapshot = {
  sessionId: string
  exerciseId: string | null
  field: "working_sets" | "load_kg" | "exercise" | "rest_seconds" | "duration_minutes" | "review"
  value: number | string | null
  totalSessionSets: number | null
}

export interface TrainingAdaptationEvent {
  id: string
  accountId: string
  environment: string
  planId: string
  planVersion: number
  workoutId: string
  sessionId: string
  dayKey: string
  eventType: TrainingAdaptationEventType
  trigger: TrainingAdaptationTrigger
  source: TrainingAdaptationSource
  inputSnapshot: PostWorkoutInputSnapshot
  beforeSnapshot: TrainingAdaptationSnapshot
  proposedAfterSnapshot: TrainingAdaptationSnapshot | null
  appliedAfterSnapshot: TrainingAdaptationSnapshot | null
  confidenceClass: TrainingAdaptationConfidence
  reversible: boolean
  status: TrainingAdaptationStatus
  reasonCode: TrainingAdaptationReasonCode
  recommendationId: string | null
  recommendationVersion: string | null
  idempotencyKey: string
  payloadHash: string
  parentEventId: string | null
  createdAt: string
  appliedAt: string | null
  revertedAt: string | null
  supersededAt: string | null
  actor: TrainingAdaptationActor
  schemaVersion: typeof TRAINING_ADAPTATION_EVENT_SCHEMA_VERSION
  resultVersion: number
  replayed: boolean
}

export type PostWorkoutDifficulty = "comfortable" | "challenging" | "too_hard"
export type PostWorkoutTechnique = "controlled" | "uncertain" | "compromised"
export type PostWorkoutEnergy = "low" | "normal" | "high"

export interface PostWorkoutFeedback {
  difficulty: PostWorkoutDifficulty | null
  technique: PostWorkoutTechnique | null
  movementConcern: boolean
  energy: PostWorkoutEnergy | null
}

export interface PostWorkoutLoggedSet {
  completed: boolean
  weightKg: number | null
  reps: number | null
  rpe: number | null
}

export interface PostWorkoutLoggedExercise {
  exerciseId: string
  sets: PostWorkoutLoggedSet[]
}

export interface PostWorkoutPriorSession {
  completed: boolean
  exercises: PostWorkoutLoggedExercise[]
}

export interface PostWorkoutReviewInput {
  workoutId: string
  workoutStatus: "completed" | "active" | "paused" | "planned" | "canceled"
  dayKey: string
  session: AdaptiveTrainingSession
  durationSeconds: number
  exercises: PostWorkoutLoggedExercise[]
  feedback: PostWorkoutFeedback
  priorSessions: PostWorkoutPriorSession[]
  recoveryContext: {
    available: boolean
    freshness: "current" | "aging" | "stale" | "missing"
    confidenceClass: TrainingAdaptationConfidence
  }
  nutritionPhase: NutritionPhase
}

export interface PostWorkoutInputSnapshot {
  plannedSets: number
  completedSets: number
  completion: number
  durationSeconds: number
  difficulty: PostWorkoutDifficulty | null
  technique: PostWorkoutTechnique | null
  movementConcern: boolean
  energy: PostWorkoutEnergy | null
  qualifyingPriorSessions: number
  recoveryFreshness: "current" | "aging" | "stale" | "missing"
  nutritionPhase: NutritionPhase
}

export interface PostWorkoutAdaptationProposal {
  eventType: "session_volume_reduced" | "load_progression_applied"
  reasonCode: "optional_volume_too_hard" | "repeated_upper_range"
  beforeSnapshot: TrainingAdaptationSnapshot
  proposedAfterSnapshot: TrainingAdaptationSnapshot
  confidenceClass: "medium"
  reversible: true
}

export interface PostWorkoutReview {
  workoutId: string
  sessionId: string
  dayKey: string
  completed: boolean
  summary: {
    durationSeconds: number
    plannedSets: number
    completedSets: number
    completion: number
  }
  inputsUsed: Array<"session_completion" | "logged_sets" | "session_duration" | "user_difficulty" | "user_technique" | "movement_concern" | "recovery_context" | "nutrition_phase" | "prior_sessions">
  missingInputs: Array<"user_difficulty" | "user_technique" | "current_load" | "prior_sessions" | "fresh_recovery">
  confidenceClass: TrainingAdaptationConfidence
  reasonCode: TrainingAdaptationReasonCode
  safety: "clear" | "review_movement_concern"
  inputSnapshot: PostWorkoutInputSnapshot
  proposal: PostWorkoutAdaptationProposal | null
  automaticPlanChange: false
  userConfirmationRequired: boolean
  changesCalorieTarget: false
  usesOneRepMax: false
  createsDiagnosis: false
  policyVersion: typeof TRAINING_ADAPTATION_POLICY_VERSION
}

export function buildCanonicalPostWorkoutReview(input: PostWorkoutReviewInput): PostWorkoutReview {
  const plannedSets = input.session.exercises.reduce((sum, exercise) => sum + exercise.sets, 0)
  const completedSets = input.exercises.flatMap((exercise) => exercise.sets).filter((set) => set.completed).length
  const completion = plannedSets > 0
    ? roundUnitInterval(completedSets / plannedSets)
    : input.durationSeconds > 0 ? 1 : 0
  const qualifyingPriorSessions = input.priorSessions.filter((session) => session.completed).length
  const inputsUsed: PostWorkoutReview["inputsUsed"] = ["session_completion", "logged_sets", "session_duration", "nutrition_phase"]
  if (input.feedback.difficulty) inputsUsed.push("user_difficulty")
  if (input.feedback.technique) inputsUsed.push("user_technique")
  if (input.feedback.movementConcern) inputsUsed.push("movement_concern")
  if (input.recoveryContext.available) inputsUsed.push("recovery_context")
  if (input.priorSessions.length) inputsUsed.push("prior_sessions")

  const missingInputs: PostWorkoutReview["missingInputs"] = []
  if (!input.feedback.difficulty) missingInputs.push("user_difficulty")
  if (!input.feedback.technique) missingInputs.push("user_technique")
  if (!input.recoveryContext.available || input.recoveryContext.freshness === "stale" || input.recoveryContext.freshness === "missing") missingInputs.push("fresh_recovery")

  const inputSnapshot: PostWorkoutInputSnapshot = {
    plannedSets,
    completedSets,
    completion,
    durationSeconds: Math.max(0, Math.floor(input.durationSeconds)),
    difficulty: input.feedback.difficulty,
    technique: input.feedback.technique,
    movementConcern: input.feedback.movementConcern,
    energy: input.feedback.energy,
    qualifyingPriorSessions,
    recoveryFreshness: input.recoveryContext.freshness,
    nutritionPhase: input.nutritionPhase,
  }

  if (input.workoutStatus !== "completed") {
    return reviewResult(input, inputSnapshot, inputsUsed, missingInputs, null, "insufficient_data", "low")
  }
  if (input.feedback.movementConcern) {
    return reviewResult(input, inputSnapshot, inputsUsed, missingInputs, null, "movement_concern_requires_review", "low", "review_movement_concern")
  }

  const volumeProposal = optionalVolumeReduction(input, plannedSets)
  if (volumeProposal) return reviewResult(input, inputSnapshot, inputsUsed, missingInputs, volumeProposal, volumeProposal.reasonCode, "medium")

  const progression = repeatedLoadProgression(input, plannedSets, completedSets)
  if (progression) return reviewResult(input, inputSnapshot, inputsUsed, missingInputs, progression, progression.reasonCode, "medium")

  if (input.feedback.difficulty === "comfortable" && qualifyingPriorSessions < 2) missingInputs.push("prior_sessions")
  if (input.feedback.difficulty === "comfortable" && !currentLoad(input)) missingInputs.push("current_load")
  const reasonCode: TrainingAdaptationReasonCode = missingInputs.includes("prior_sessions") ? "insufficient_history" : "review_only"
  const confidence: TrainingAdaptationConfidence = input.feedback.difficulty && input.feedback.technique ? "medium" : "low"
  return reviewResult(input, inputSnapshot, inputsUsed, unique(missingInputs), null, reasonCode, confidence)
}

export function isTrainingAdaptationEventType(value: unknown): value is TrainingAdaptationEventType {
  return typeof value === "string" && (TRAINING_ADAPTATION_EVENT_TYPES as readonly string[]).includes(value)
}

export function trainingAdaptationLegacyType(eventType: TrainingAdaptationEventType): "readiness_session_adjustment" | "soreness_session_adjustment" | "movement_exclusion" | "progression_suggestion" | "plan_review" {
  if (eventType === "recovery_constraint_applied" || eventType === "session_volume_reduced" || eventType === "session_volume_restored" || eventType === "rest_interval_adjusted" || eventType === "session_duration_adjusted") return "readiness_session_adjustment"
  if (eventType === "soreness_constraint_applied") return "soreness_session_adjustment"
  if (eventType === "exercise_substituted" || eventType === "exercise_restored" || eventType === "equipment_constraint_applied") return "movement_exclusion"
  if (eventType === "load_progression_proposed" || eventType === "load_progression_applied" || eventType === "load_progression_rejected" || eventType === "set_target_adjusted") return "progression_suggestion"
  return "plan_review"
}

function optionalVolumeReduction(input: PostWorkoutReviewInput, plannedSets: number): PostWorkoutAdaptationProposal | null {
  if (input.feedback.difficulty !== "too_hard" || input.feedback.technique === "compromised") return null
  const exercise = [...input.session.exercises].reverse().find((item) => item.optional && item.sets > 1)
  if (!exercise) return null
  return {
    eventType: "session_volume_reduced",
    reasonCode: "optional_volume_too_hard",
    beforeSnapshot: { sessionId: input.session.id, exerciseId: exercise.id, field: "working_sets", value: exercise.sets, totalSessionSets: plannedSets },
    proposedAfterSnapshot: { sessionId: input.session.id, exerciseId: exercise.id, field: "working_sets", value: exercise.sets - 1, totalSessionSets: Math.max(0, plannedSets - 1) },
    confidenceClass: "medium",
    reversible: true,
  }
}

function repeatedLoadProgression(input: PostWorkoutReviewInput, plannedSets: number, completedSets: number): PostWorkoutAdaptationProposal | null {
  if (input.feedback.difficulty !== "comfortable" || input.feedback.technique !== "controlled" || completedSets < plannedSets || input.priorSessions.length < 2) return null
  for (const prescription of input.session.exercises) {
    const current = input.exercises.find((exercise) => exercise.exerciseId === prescription.id)
    if (!qualifiesAtUpperRange(current, prescription.repRange.maximum)) continue
    const prior = input.priorSessions.slice(0, 2).map((session) => session.exercises.find((exercise) => exercise.exerciseId === prescription.id))
    if (prior.length < 2 || prior.some((exercise) => !qualifiesAtUpperRange(exercise, prescription.repRange.maximum))) continue
    const load = representativeLoad(current)
    if (load === null || load <= 0) continue
    const increment = prescription.role === "isolation" || prescription.role === "accessory" ? 1 : 2.5
    return {
      eventType: "load_progression_applied",
      reasonCode: "repeated_upper_range",
      beforeSnapshot: { sessionId: input.session.id, exerciseId: prescription.id, field: "load_kg", value: load, totalSessionSets: plannedSets },
      proposedAfterSnapshot: { sessionId: input.session.id, exerciseId: prescription.id, field: "load_kg", value: roundToHalf(load + increment), totalSessionSets: plannedSets },
      confidenceClass: "medium",
      reversible: true,
    }
  }
  return null
}

function qualifiesAtUpperRange(exercise: PostWorkoutLoggedExercise | undefined, upperRange: number) {
  return Boolean(exercise?.sets.length && exercise.sets.every((set) => set.completed && set.reps !== null && set.reps >= upperRange && set.rpe !== null && set.rpe <= 8))
}

function representativeLoad(exercise: PostWorkoutLoggedExercise | undefined) {
  if (!exercise?.sets.length) return null
  const loads = exercise.sets.map((set) => set.weightKg).filter((value): value is number => value !== null && Number.isFinite(value))
  return loads.length ? Math.max(...loads) : null
}

function currentLoad(input: PostWorkoutReviewInput) {
  return input.exercises.map(representativeLoad).find((value) => value !== null && value > 0) ?? null
}

function reviewResult(
  input: PostWorkoutReviewInput,
  inputSnapshot: PostWorkoutInputSnapshot,
  inputsUsed: PostWorkoutReview["inputsUsed"],
  missingInputs: PostWorkoutReview["missingInputs"],
  proposal: PostWorkoutAdaptationProposal | null,
  reasonCode: TrainingAdaptationReasonCode,
  confidenceClass: TrainingAdaptationConfidence,
  safety: PostWorkoutReview["safety"] = "clear",
): PostWorkoutReview {
  return {
    workoutId: input.workoutId,
    sessionId: input.session.id,
    dayKey: input.dayKey,
    completed: input.workoutStatus === "completed",
    summary: {
      durationSeconds: inputSnapshot.durationSeconds,
      plannedSets: inputSnapshot.plannedSets,
      completedSets: inputSnapshot.completedSets,
      completion: inputSnapshot.completion,
    },
    inputsUsed: unique(inputsUsed),
    missingInputs: unique(missingInputs),
    confidenceClass,
    reasonCode,
    safety,
    inputSnapshot,
    proposal,
    automaticPlanChange: false,
    userConfirmationRequired: Boolean(proposal),
    changesCalorieTarget: false,
    usesOneRepMax: false,
    createsDiagnosis: false,
    policyVersion: TRAINING_ADAPTATION_POLICY_VERSION,
  }
}

function unique<T>(values: T[]): T[] {
  return [...new Set(values)]
}

function roundUnitInterval(value: number) {
  return Math.round(Math.min(1, Math.max(0, value)) * 100) / 100
}

function roundToHalf(value: number) {
  return Math.round(value * 2) / 2
}
