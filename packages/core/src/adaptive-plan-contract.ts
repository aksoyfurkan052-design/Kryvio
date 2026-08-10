import type { NutritionPhase } from "./nutrition-phase"
import type {
  TrainingEquipment,
  TrainingMovementPattern,
  TrainingMusclePriority,
} from "./training-contracts"

export const ADAPTIVE_TRAINING_POLICY_VERSION = "kryvio-adaptive-training-v1" as const

export type TrainingSessionFocus = "foundation" | "strength" | "hypertrophy" | "endurance" | "technique" | "recovery"
export type ExerciseRole = "primary_compound" | "secondary_compound" | "accessory" | "isolation"
export type EffortCue = "comfortable" | "challenging" | "very_challenging"

export interface ExercisePrescription {
  id: string
  exerciseKey: string
  movementPattern: TrainingMovementPattern
  primaryMuscle: Exclude<TrainingMusclePriority, "balanced">
  role: ExerciseRole
  equipment: TrainingEquipment
  sets: number
  repRange: { minimum: number; maximum: number }
  rirTarget: number
  effortCue: EffortCue
  restSeconds: number
  optional: boolean
}

export interface AdaptiveTrainingSession {
  id: string
  dayIndex: number
  preferredDay: number | null
  nameKey: "full_body_a" | "full_body_b" | "upper_a" | "upper_b" | "lower_a" | "lower_b" | "push" | "pull" | "legs" | "strength" | "endurance" | "recovery"
  focus: TrainingSessionFocus
  estimatedDurationMin: number
  exercises: ExercisePrescription[]
  cardio: null | { mode: "run" | "ride" | "mixed"; durationMin: number; effortCue: "easy" | "steady"; optional: boolean }
}

export interface AdaptiveTrainingPlanSnapshot {
  id: string
  version: number
  policyVersion: typeof ADAPTIVE_TRAINING_POLICY_VERSION
  sessions: AdaptiveTrainingSession[]
  nutritionPhase: NutritionPhase
  generatedAt: string
  automaticPermanentChanges: false
  userConfirmationRequired: true
}

export function parseAdaptiveTrainingPlanSnapshot(value: unknown): AdaptiveTrainingPlanSnapshot | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null
  const plan = value as Partial<AdaptiveTrainingPlanSnapshot>
  if (
    plan.policyVersion !== ADAPTIVE_TRAINING_POLICY_VERSION
    || !Array.isArray(plan.sessions)
    || plan.userConfirmationRequired !== true
    || plan.automaticPermanentChanges !== false
  ) return null
  return value as AdaptiveTrainingPlanSnapshot
}
