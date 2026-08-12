import type {
  TrainingEquipment,
  TrainingExperience,
  TrainingMovementPattern,
  TrainingMusclePriority,
} from "./training-contracts"

export type {
  TrainingEquipment,
  TrainingExperience,
  TrainingMovementPattern,
  TrainingMusclePriority,
} from "./training-contracts"

export const TRAINING_SETUP_VERSION = 1 as const
export const TRAINING_PROFILE_POLICY_VERSION = "kryvio-training-profile-v1" as const

export type TrainingPrimaryGoal =
  | "build_muscle"
  | "get_stronger"
  | "improve_endurance"
  | "fat_loss_performance"
  | "recomposition"
  | "general_fitness"
  | "sport_performance"

export type TrainingStyle =
  | "let_kryvio_decide"
  | "upper_lower"
  | "full_body"
  | "push_pull_legs"
  | "strength_focused"
  | "hypertrophy_focused"
  | "mixed_strength_hypertrophy"
  | "running_endurance"
  | "hybrid"

export type TrainingConstraint = "limited_time" | "low_recovery" | "returning" | "low_impact" | "joint_sensitivity" | "movement_exclusion"
export type TrainingVolumePreference = "short_focused" | "balanced" | "longer_volume"
export type TrainingProgressionPreference = "simple" | "double_progression" | "performance_focused"
export type TrainingRecoveryTolerance = "conservative" | "standard" | "high"
export type TrainingEnvironment = "production" | "preview" | "development" | "test" | "local"

export interface TrainingProfile {
  version: 1
  policyVersion: typeof TRAINING_PROFILE_POLICY_VERSION
  primaryGoal: TrainingPrimaryGoal
  secondaryGoal: "strength" | "endurance" | "speed" | "mobility" | "consistency" | "recovery" | "none"
  preferredStyle: TrainingStyle
  sessionsPerWeek: 2 | 3 | 4 | 5
  flexibleSchedule: boolean
  preferredDays: number[]
  sessionDurationMin: number
  equipment: TrainingEquipment[]
  experience: TrainingExperience
  musclePriorities: TrainingMusclePriority[]
  movementPreferences: TrainingMovementPattern[]
  movementExclusions: TrainingMovementPattern[]
  constraints: TrainingConstraint[]
  recoveryTolerance: TrainingRecoveryTolerance
  volumePreference: TrainingVolumePreference
  progressionPreference: TrainingProgressionPreference
  setupVersion: typeof TRAINING_SETUP_VERSION
  source: "onboarding" | "training_setup" | "user_review"
  createdAt: string
  updatedAt: string
  accountId: string
  environment: TrainingEnvironment
  requestId: string
  idempotencyKey: string
}

export interface TrainingSetupReceipt {
  userId: string
  environment: TrainingEnvironment
  setupVersion: typeof TRAINING_SETUP_VERSION
  completedAt: string | null
  skippedAt: string | null
  source: "training_setup" | "onboarding_import" | "user_review"
  planVersion: number | null
  currentPhase: "welcome" | "questions" | "preview" | "completed" | "skipped"
  draftSnapshot: TrainingSetupDraftSnapshot | null
}

export type TrainingSetupDraft = Pick<TrainingProfile,
  "primaryGoal" | "secondaryGoal" | "preferredStyle" | "sessionsPerWeek" | "flexibleSchedule" | "preferredDays" |
  "sessionDurationMin" | "equipment" | "experience" | "musclePriorities" | "movementPreferences" | "movementExclusions" |
  "constraints" | "recoveryTolerance" | "volumePreference" | "progressionPreference" | "source"
>

export interface TrainingSetupDraftSnapshot {
  answers: TrainingSetupDraft
  step: 0 | 1 | 2
  phase: "questions" | "preview"
  updatedAt: string
}

const trainingPrimaryGoals = ["build_muscle", "get_stronger", "improve_endurance", "fat_loss_performance", "recomposition", "general_fitness", "sport_performance"] as const
const trainingSecondaryGoals = ["strength", "endurance", "speed", "mobility", "consistency", "recovery", "none"] as const
const trainingStyles = ["let_kryvio_decide", "upper_lower", "full_body", "push_pull_legs", "strength_focused", "hypertrophy_focused", "mixed_strength_hypertrophy", "running_endurance", "hybrid"] as const
const trainingEquipment = ["full_gym", "home_gym", "dumbbells", "bands", "bodyweight", "outdoor", "sport_specific"] as const
const trainingExperience = ["new", "beginner", "intermediate", "advanced"] as const
const trainingMusclePriorities = ["chest", "back", "shoulders", "arms", "quads", "hamstrings", "glutes", "calves", "core", "balanced"] as const
const trainingMovementPatterns = ["horizontal_push", "horizontal_pull", "vertical_push", "vertical_pull", "squat", "hinge", "unilateral", "knee_flexion", "calf_raise", "core", "running", "cycling"] as const
const trainingConstraints = ["limited_time", "low_recovery", "returning", "low_impact", "joint_sensitivity", "movement_exclusion"] as const
const trainingRecoveryTolerances = ["conservative", "standard", "high"] as const
const trainingVolumePreferences = ["short_focused", "balanced", "longer_volume"] as const
const trainingProgressionPreferences = ["simple", "double_progression", "performance_focused"] as const
const trainingSources = ["onboarding", "training_setup", "user_review"] as const

export function parseTrainingSetupDraftSnapshot(value: unknown): TrainingSetupDraftSnapshot | null {
  if (!isRecord(value) || !isRecord(value.answers)) return null
  const answers = value.answers
  if (!isOneOf(answers.primaryGoal, trainingPrimaryGoals)
    || !isOneOf(answers.secondaryGoal, trainingSecondaryGoals)
    || !isOneOf(answers.preferredStyle, trainingStyles)
    || !isOneOf(answers.sessionsPerWeek, [2, 3, 4, 5] as const)
    || typeof answers.flexibleSchedule !== "boolean"
    || !isIntegerArray(answers.preferredDays, 1, 7)
    || (!answers.flexibleSchedule && answers.preferredDays.length === 0)
    || answers.preferredDays.length > answers.sessionsPerWeek
    || typeof answers.sessionDurationMin !== "number" || answers.sessionDurationMin < 20 || answers.sessionDurationMin > 90
    || !isArrayOf(answers.equipment, trainingEquipment) || answers.equipment.length === 0
    || !isOneOf(answers.experience, trainingExperience)
    || !isArrayOf(answers.musclePriorities, trainingMusclePriorities) || answers.musclePriorities.length === 0 || answers.musclePriorities.length > 2
    || !isArrayOf(answers.movementPreferences, trainingMovementPatterns)
    || !isArrayOf(answers.movementExclusions, trainingMovementPatterns)
    || !isArrayOf(answers.constraints, trainingConstraints)
    || !isOneOf(answers.recoveryTolerance, trainingRecoveryTolerances)
    || !isOneOf(answers.volumePreference, trainingVolumePreferences)
    || !isOneOf(answers.progressionPreference, trainingProgressionPreferences)
    || !isOneOf(answers.source, trainingSources)
    || !isOneOf(value.step, [0, 1, 2] as const)
    || !isOneOf(value.phase, ["questions", "preview"] as const)
    || !validDate(value.updatedAt)) return null
  if (answers.musclePriorities.includes("balanced") && answers.musclePriorities.length !== 1) return null
  if (answers.constraints.includes("movement_exclusion") && answers.movementExclusions.length === 0) return null
  return value as unknown as TrainingSetupDraftSnapshot
}

export function latestTrainingSetupDraft(...values: Array<TrainingSetupDraftSnapshot | null | undefined>) {
  return values.filter((value): value is TrainingSetupDraftSnapshot => Boolean(value)).sort((left, right) => Date.parse(right.updatedAt) - Date.parse(left.updatedAt))[0] ?? null
}

export type TrainingSetupQuestionId = "priority" | "style" | "schedule" | "equipment" | "experience" | "muscle_priorities" | "session_preference" | "constraints"

export interface TrainingSetupState {
  shouldOpen: boolean
  reason: "first_entry" | "explicit_rebuild" | "profile_incomplete" | "complete"
  questions: TrainingSetupQuestionId[]
  canSkip: boolean
}

export function validateTrainingProfile(profile: TrainingProfile) {
  const errors: string[] = []
  if (!profile.accountId) errors.push("account_required")
  if (!profile.environment) errors.push("environment_required")
  if (!validOperationKey(profile.requestId)) errors.push("request_id_required")
  if (!validOperationKey(profile.idempotencyKey)) errors.push("idempotency_key_required")
  if (![2, 3, 4, 5].includes(profile.sessionsPerWeek)) errors.push("sessions_invalid")
  if (!Number.isFinite(profile.sessionDurationMin) || profile.sessionDurationMin < 20 || profile.sessionDurationMin > 90) errors.push("duration_invalid")
  if (!profile.equipment.length) errors.push("equipment_required")
  if (profile.musclePriorities.length > 2 && !profile.musclePriorities.includes("balanced")) errors.push("too_many_muscle_priorities")
  if (profile.musclePriorities.includes("balanced") && profile.musclePriorities.length > 1) errors.push("balanced_priority_must_be_exclusive")
  if (profile.preferredDays.some((day) => !Number.isInteger(day) || day < 1 || day > 7)) errors.push("preferred_day_invalid")
  if (new Set(profile.preferredDays).size !== profile.preferredDays.length) errors.push("preferred_days_duplicate")
  if (!profile.flexibleSchedule && profile.preferredDays.length === 0) errors.push("preferred_days_required")
  if (profile.preferredDays.length > profile.sessionsPerWeek) errors.push("preferred_days_exceed_sessions")
  if (profile.constraints.includes("movement_exclusion") && profile.movementExclusions.length === 0) errors.push("movement_exclusion_required")
  return { valid: errors.length === 0, errors }
}

export function trainingSetupState(input: {
  profile: TrainingProfile | null
  receipt: TrainingSetupReceipt | null
  hasUsablePlan: boolean
  explicitRebuild?: boolean
}): TrainingSetupState {
  if (input.explicitRebuild) return { shouldOpen: true, reason: "explicit_rebuild", questions: missingTrainingQuestions(input.profile), canSkip: input.hasUsablePlan }
  if (input.receipt?.completedAt && input.profile) return { shouldOpen: false, reason: "complete", questions: [], canSkip: input.hasUsablePlan }
  if (!input.profile) return { shouldOpen: true, reason: "first_entry", questions: missingTrainingQuestions(null), canSkip: input.hasUsablePlan }
  return { shouldOpen: true, reason: "profile_incomplete", questions: missingTrainingQuestions(input.profile), canSkip: input.hasUsablePlan }
}

export function missingTrainingQuestions(profile: TrainingProfile | null): TrainingSetupQuestionId[] {
  if (!profile) return ["priority", "style", "schedule", "equipment", "experience", "muscle_priorities", "session_preference", "constraints"]
  const questions: TrainingSetupQuestionId[] = []
  if (!profile.primaryGoal) questions.push("priority")
  if (!profile.preferredStyle) questions.push("style")
  if (!profile.sessionsPerWeek || !profile.sessionDurationMin) questions.push("schedule")
  if (!profile.equipment.length) questions.push("equipment")
  if (!profile.experience) questions.push("experience")
  if (!profile.musclePriorities.length) questions.push("muscle_priorities")
  if (!profile.volumePreference) questions.push("session_preference")
  if (!Array.isArray(profile.constraints)) questions.push("constraints")
  return questions
}

export function createTrainingSetupReceipt(input: {
  userId: string
  environment: TrainingEnvironment
  planVersion: number
  completedAt: string
  source?: TrainingSetupReceipt["source"]
}): TrainingSetupReceipt {
  return {
    userId: input.userId,
    environment: input.environment,
    setupVersion: TRAINING_SETUP_VERSION,
    completedAt: input.completedAt,
    skippedAt: null,
    source: input.source ?? "training_setup",
    planVersion: input.planVersion,
    currentPhase: "completed",
    draftSnapshot: null,
  }
}

function validDate(value: unknown) { return typeof value === "string" && Number.isFinite(Date.parse(value)) }
function validOperationKey(value: unknown) { return typeof value === "string" && /^[a-zA-Z0-9][a-zA-Z0-9:_-]{7,127}$/.test(value) }
function isRecord(value: unknown): value is Record<string, unknown> { return typeof value === "object" && value !== null && !Array.isArray(value) }
function isOneOf<T extends string | number>(value: unknown, values: readonly T[]): value is T { return values.includes(value as T) }
function isArrayOf<T extends string>(value: unknown, values: readonly T[]): value is T[] { return Array.isArray(value) && value.every((item) => isOneOf(item, values)) && new Set(value).size === value.length }
function isIntegerArray(value: unknown, minimum: number, maximum: number): value is number[] { return Array.isArray(value) && value.every((item) => Number.isInteger(item) && item >= minimum && item <= maximum) && new Set(value).size === value.length }
