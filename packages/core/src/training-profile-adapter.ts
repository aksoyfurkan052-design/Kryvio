import type { TrainingEquipment, TrainingExperience } from "./training-contracts"
import {
  TRAINING_PROFILE_POLICY_VERSION,
  TRAINING_SETUP_VERSION,
  type TrainingConstraint,
  type TrainingEnvironment,
  type TrainingPrimaryGoal,
  type TrainingProfile,
  type TrainingStyle,
} from "./training-profile"

export type TrainingOnboardingSnapshot = {
  goal: "Fettabbau" | "Muskelaufbau" | "Recomp" | "Performance" | "Gewicht halten"
  secondaryGoal: "strength" | "endurance" | "speed" | "mobility" | "consistency" | "recovery" | "none"
  strengthExperience: TrainingExperience
  cardioExperience: TrainingExperience
  trainingDaysPerWeek: number
  equipment: TrainingEquipment[]
  trainingPreference: "let_kryvio_decide" | "full_body" | "upper_lower" | "push_pull_legs" | "running" | "cycling" | "mixed_fitness" | "sports_performance"
  trainingMinutes: number
  limitationTags: Array<"limited_time" | "shift_work" | "low_energy" | "joint_sensitivity" | "returning" | "equipment" | "low_impact" | "other">
  recoveryPriority: "standard" | "important" | "high"
}

const goals = ["Fettabbau", "Muskelaufbau", "Recomp", "Performance", "Gewicht halten"] as const
const secondaryGoals = ["strength", "endurance", "speed", "mobility", "consistency", "recovery", "none"] as const
const experiences = ["new", "beginner", "intermediate", "advanced"] as const
const equipment = ["full_gym", "home_gym", "dumbbells", "bands", "bodyweight", "outdoor", "sport_specific"] as const
const preferences = ["let_kryvio_decide", "full_body", "upper_lower", "push_pull_legs", "running", "cycling", "mixed_fitness", "sports_performance"] as const
const limitations = ["limited_time", "shift_work", "low_energy", "joint_sensitivity", "returning", "equipment", "low_impact", "other"] as const
const recoveryPriorities = ["standard", "important", "high"] as const

export function parseTrainingOnboardingSnapshot(value: unknown): TrainingOnboardingSnapshot | null {
  if (!isRecord(value) || !isOneOf(value.goal, goals)) return null

  if (isModernOnboardingSnapshot(value)) {
    return {
      goal: value.goal,
      secondaryGoal: value.secondaryGoal,
      strengthExperience: value.strengthExperience,
      cardioExperience: value.cardioExperience,
      trainingDaysPerWeek: value.trainingDaysPerWeek,
      equipment: [...value.equipment],
      trainingPreference: value.trainingPreference,
      trainingMinutes: value.trainingMinutes,
      limitationTags: [...value.limitationTags],
      recoveryPriority: value.recoveryPriority,
    }
  }

  return parseLegacyOnboardingSnapshot(value)
}

export function deriveTrainingProfileFromOnboarding(draft: TrainingOnboardingSnapshot, metadata: {
  accountId: string
  environment: TrainingEnvironment
  requestId: string
  idempotencyKey: string
  now?: string
}): TrainingProfile {
  const now = validDate(metadata.now) ? String(metadata.now) : new Date().toISOString()
  const experience = strongestExperience(draft.strengthExperience, draft.cardioExperience)
  const requestedSessions = Math.round(clamp(draft.trainingDaysPerWeek, 2, 5)) as 2 | 3 | 4 | 5
  const constraints = mapConstraints(draft)
  return {
    version: 1,
    policyVersion: TRAINING_PROFILE_POLICY_VERSION,
    primaryGoal: primaryGoal(draft),
    secondaryGoal: draft.secondaryGoal,
    preferredStyle: trainingStyle(draft),
    sessionsPerWeek: experience === "new" || experience === "beginner" ? Math.min(requestedSessions, 4) as 2 | 3 | 4 : requestedSessions,
    flexibleSchedule: true,
    preferredDays: [],
    sessionDurationMin: Math.round(clamp(draft.trainingMinutes, 20, 90)),
    equipment: [...new Set(draft.equipment)],
    experience,
    musclePriorities: ["balanced"],
    movementPreferences: [],
    movementExclusions: [],
    constraints,
    recoveryTolerance: draft.recoveryPriority === "high" || constraints.includes("returning") || constraints.includes("low_recovery") ? "conservative" : "standard",
    volumePreference: draft.limitationTags.includes("limited_time") || draft.trainingMinutes <= 35 ? "short_focused" : draft.trainingMinutes >= 70 ? "longer_volume" : "balanced",
    progressionPreference: experience === "new" || experience === "beginner" ? "simple" : draft.secondaryGoal === "strength" ? "performance_focused" : "double_progression",
    setupVersion: TRAINING_SETUP_VERSION,
    source: "onboarding",
    createdAt: now,
    updatedAt: now,
    accountId: metadata.accountId,
    environment: metadata.environment,
    requestId: metadata.requestId,
    idempotencyKey: metadata.idempotencyKey,
  }
}

function primaryGoal(draft: TrainingOnboardingSnapshot): TrainingPrimaryGoal {
  if (draft.goal === "Muskelaufbau") return "build_muscle"
  if (draft.goal === "Fettabbau") return "fat_loss_performance"
  if (draft.goal === "Recomp") return "recomposition"
  if (draft.goal === "Performance") return draft.trainingPreference === "running" || draft.secondaryGoal === "endurance" ? "improve_endurance" : "sport_performance"
  if (draft.secondaryGoal === "strength") return "get_stronger"
  return "general_fitness"
}

function trainingStyle(draft: TrainingOnboardingSnapshot): TrainingStyle {
  if (draft.trainingPreference === "upper_lower") return "upper_lower"
  if (draft.trainingPreference === "full_body") return "full_body"
  if (draft.trainingPreference === "push_pull_legs") return "push_pull_legs"
  if (draft.trainingPreference === "running" || draft.trainingPreference === "cycling") return "running_endurance"
  if (draft.trainingPreference === "mixed_fitness" || draft.trainingPreference === "sports_performance") return "hybrid"
  if (draft.secondaryGoal === "strength") return "strength_focused"
  return "let_kryvio_decide"
}

function mapConstraints(draft: TrainingOnboardingSnapshot): TrainingConstraint[] {
  const result: TrainingConstraint[] = []
  if (draft.limitationTags.includes("limited_time")) result.push("limited_time")
  if (draft.limitationTags.includes("low_energy")) result.push("low_recovery")
  if (draft.limitationTags.includes("returning")) result.push("returning")
  if (draft.limitationTags.includes("low_impact")) result.push("low_impact")
  if (draft.limitationTags.includes("joint_sensitivity")) result.push("joint_sensitivity")
  return result
}

function strongestExperience(left: TrainingExperience, right: TrainingExperience) {
  const rank: Record<TrainingExperience, number> = { new: 0, beginner: 1, intermediate: 2, advanced: 3 }
  return rank[left] >= rank[right] ? left : right
}

function isModernOnboardingSnapshot(value: Record<string, unknown>): value is Record<string, unknown> & TrainingOnboardingSnapshot {
  return isOneOf(value.secondaryGoal, secondaryGoals)
    && isOneOf(value.strengthExperience, experiences)
    && isOneOf(value.cardioExperience, experiences)
    && isIntegerInRange(value.trainingDaysPerWeek, 1, 7)
    && isArrayOf(value.equipment, equipment, 1, 7)
    && isOneOf(value.trainingPreference, preferences)
    && isIntegerInRange(value.trainingMinutes, 10, 240)
    && isArrayOf(value.limitationTags, limitations, 0, 8)
    && isOneOf(value.recoveryPriority, recoveryPriorities)
}

function parseLegacyOnboardingSnapshot(value: Record<string, unknown>): TrainingOnboardingSnapshot | null {
  if (!isOneOf(value.goal, goals)
    || !isIntegerInRange(value.trainingExperienceMonths, 0, 600)
    || !isIntegerInRange(value.trainingDaysPerWeek, 1, 7)
    || !isOneOf(value.preferredSplit, ["Full Body", "Push Pull Legs", "Upper Lower", "Strength", "Hybrid", "Home"] as const)
    || !isOneOf(value.equipmentAccess, ["Gym", "Home", "Dumbbells", "Bodyweight", "Mixed"] as const)
    || !isIntegerInRange(value.trainingMinutes, 10, 240)) return null

  const experience = experienceFromMonths(value.trainingExperienceMonths)
  return {
    goal: value.goal,
    secondaryGoal: value.preferredSplit === "Strength" ? "strength" : "none",
    strengthExperience: experience,
    cardioExperience: experience,
    trainingDaysPerWeek: value.trainingDaysPerWeek,
    equipment: legacyEquipment(value.equipmentAccess),
    trainingPreference: legacyPreference(value.preferredSplit),
    trainingMinutes: value.trainingMinutes,
    limitationTags: [],
    recoveryPriority: "standard",
  }
}

function experienceFromMonths(months: number): TrainingExperience {
  if (months < 3) return "new"
  if (months < 12) return "beginner"
  if (months < 36) return "intermediate"
  return "advanced"
}

function legacyEquipment(value: "Gym" | "Home" | "Dumbbells" | "Bodyweight" | "Mixed"): TrainingEquipment[] {
  if (value === "Home") return ["home_gym"]
  if (value === "Dumbbells") return ["dumbbells"]
  if (value === "Bodyweight") return ["bodyweight"]
  if (value === "Mixed") return ["full_gym", "dumbbells", "bodyweight"]
  return ["full_gym"]
}

function legacyPreference(value: "Full Body" | "Push Pull Legs" | "Upper Lower" | "Strength" | "Hybrid" | "Home"): TrainingOnboardingSnapshot["trainingPreference"] {
  if (value === "Push Pull Legs") return "push_pull_legs"
  if (value === "Upper Lower") return "upper_lower"
  if (value === "Hybrid") return "mixed_fitness"
  if (value === "Strength") return "let_kryvio_decide"
  return "full_body"
}

function isRecord(value: unknown): value is Record<string, unknown> { return typeof value === "object" && value !== null && !Array.isArray(value) }
function isOneOf<T extends string>(value: unknown, values: readonly T[]): value is T { return values.includes(value as T) }
function isIntegerInRange(value: unknown, minimum: number, maximum: number): value is number { return Number.isInteger(value) && Number(value) >= minimum && Number(value) <= maximum }
function isArrayOf<T extends string>(value: unknown, values: readonly T[], minimum: number, maximum: number): value is T[] {
  return Array.isArray(value) && value.length >= minimum && value.length <= maximum && new Set(value).size === value.length && value.every((item) => isOneOf(item, values))
}
function validDate(value: unknown) { return typeof value === "string" && Number.isFinite(Date.parse(value)) }
function clamp(value: number, minimum: number, maximum: number) { return Math.min(maximum, Math.max(minimum, value)) }
