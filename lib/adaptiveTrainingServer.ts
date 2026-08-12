import "server-only"

import { z } from "zod"
import {
  ADAPTIVE_TRAINING_POLICY_VERSION,
  TRAINING_PROFILE_POLICY_VERSION,
  TRAINING_SETUP_VERSION,
  buildAdaptiveTrainingPlan,
  parseAdaptiveTrainingPlanSnapshot,
  validateTrainingProfile,
  type AdaptiveTrainingContext,
  type AdaptiveTrainingPlan,
  type TrainingEnvironment,
  type TrainingProfile,
  type TrainingSetupReceipt,
} from "@kryvio/core"

const primaryGoalSchema = z.enum(["build_muscle", "get_stronger", "improve_endurance", "fat_loss_performance", "recomposition", "general_fitness", "sport_performance"])
const secondaryGoalSchema = z.enum(["strength", "endurance", "speed", "mobility", "consistency", "recovery", "none"])
const styleSchema = z.enum(["let_kryvio_decide", "upper_lower", "full_body", "push_pull_legs", "strength_focused", "hypertrophy_focused", "mixed_strength_hypertrophy", "running_endurance", "hybrid"])
const equipmentSchema = z.enum(["full_gym", "home_gym", "dumbbells", "bands", "bodyweight", "outdoor", "sport_specific"])
const experienceSchema = z.enum(["new", "beginner", "intermediate", "advanced"])
const muscleSchema = z.enum(["chest", "back", "shoulders", "arms", "quads", "hamstrings", "glutes", "calves", "core", "balanced"])
const movementSchema = z.enum(["horizontal_push", "horizontal_pull", "vertical_push", "vertical_pull", "squat", "hinge", "unilateral", "knee_flexion", "calf_raise", "core", "running", "cycling"])
const constraintSchema = z.enum(["limited_time", "low_recovery", "returning", "low_impact", "joint_sensitivity", "movement_exclusion"])

export const trainingSetupRequestSchema = z.object({
  primaryGoal: primaryGoalSchema,
  secondaryGoal: secondaryGoalSchema.default("none"),
  preferredStyle: styleSchema,
  sessionsPerWeek: z.union([z.literal(2), z.literal(3), z.literal(4), z.literal(5)]),
  flexibleSchedule: z.boolean(),
  preferredDays: z.array(z.number().int().min(1).max(7)).max(5),
  sessionDurationMin: z.number().int().min(20).max(90),
  equipment: z.array(equipmentSchema).min(1).max(7),
  experience: experienceSchema,
  musclePriorities: z.array(muscleSchema).min(1).max(2),
  movementPreferences: z.array(movementSchema).max(12),
  movementExclusions: z.array(movementSchema).max(12),
  constraints: z.array(constraintSchema).max(6),
  recoveryTolerance: z.enum(["conservative", "standard", "high"]),
  volumePreference: z.enum(["short_focused", "balanced", "longer_volume"]),
  progressionPreference: z.enum(["simple", "double_progression", "performance_focused"]),
  source: z.enum(["training_setup", "user_review"]).default("training_setup"),
}).strict().superRefine((input, context) => {
  if (new Set(input.preferredDays).size !== input.preferredDays.length) context.addIssue({ code: "custom", message: "preferred_days_duplicate", path: ["preferredDays"] })
  if (!input.flexibleSchedule && input.preferredDays.length === 0) context.addIssue({ code: "custom", message: "preferred_days_required", path: ["preferredDays"] })
  if (input.preferredDays.length > input.sessionsPerWeek) context.addIssue({ code: "custom", message: "preferred_days_exceed_sessions", path: ["preferredDays"] })
  if (input.musclePriorities.includes("balanced") && input.musclePriorities.length > 1) context.addIssue({ code: "custom", message: "balanced_priority_must_be_exclusive", path: ["musclePriorities"] })
  if (input.constraints.includes("movement_exclusion") && input.movementExclusions.length === 0) context.addIssue({ code: "custom", message: "movement_exclusion_required", path: ["movementExclusions"] })
})

export type TrainingSetupRequest = z.infer<typeof trainingSetupRequestSchema>

export function buildServerTrainingProfile(input: TrainingSetupRequest, metadata: {
  accountId: string
  environment: TrainingEnvironment
  requestId: string
  now?: string
}): TrainingProfile {
  const now = metadata.now && Number.isFinite(Date.parse(metadata.now)) ? metadata.now : new Date().toISOString()
  const profile: TrainingProfile = {
    version: 1,
    policyVersion: TRAINING_PROFILE_POLICY_VERSION,
    ...input,
    preferredDays: [...input.preferredDays],
    equipment: [...new Set(input.equipment)],
    musclePriorities: [...new Set(input.musclePriorities)],
    movementPreferences: [...new Set(input.movementPreferences)],
    movementExclusions: [...new Set(input.movementExclusions)],
    constraints: [...new Set(input.constraints)],
    setupVersion: TRAINING_SETUP_VERSION,
    createdAt: now,
    updatedAt: now,
    accountId: metadata.accountId,
    environment: metadata.environment,
    requestId: metadata.requestId,
    idempotencyKey: metadata.requestId,
  }
  const validation = validateTrainingProfile(profile)
  if (!validation.valid) throw new Error(`invalid_training_profile:${validation.errors.join(",")}`)
  return profile
}

export function initialAdaptiveTrainingContext(profile: TrainingProfile, currentPlanVersion = 0, now = new Date().toISOString()): AdaptiveTrainingContext {
  const phase = profile.primaryGoal === "fat_loss_performance"
    ? "deficit"
    : profile.primaryGoal === "recomposition"
      ? "recomposition"
      : profile.primaryGoal === "sport_performance" || profile.primaryGoal === "improve_endurance"
        ? "performance"
        : "unknown"
  return {
    nutrition: { phase, confidence: "low", deficitKcal: null },
    history: { reliableSessions: 0, performanceTrend: "unknown", adherence: null, repeatedRecoveryConcern: false },
    generatedAt: now,
    currentPlanVersion,
  }
}

export function buildServerTrainingPlan(profile: TrainingProfile, currentPlanVersion = 0, now = profile.updatedAt) {
  return buildAdaptiveTrainingPlan(profile, initialAdaptiveTrainingContext(profile, currentPlanVersion, now))
}

export function trainingSetupRpcInput(input: {
  userId: string
  environment: TrainingEnvironment
  requestId: string
  request: TrainingSetupRequest
  currentPlanVersion?: number
  now?: string
}) {
  const profile = buildServerTrainingProfile(input.request, {
    accountId: input.userId,
    environment: input.environment,
    requestId: input.requestId,
    now: input.now,
  })
  const context = initialAdaptiveTrainingContext(profile, input.currentPlanVersion ?? 0, input.now ?? profile.updatedAt)
  const plan = buildAdaptiveTrainingPlan(profile, context)
  return {
    profile,
    plan,
    rpc: {
      p_user_id: input.userId,
      p_environment_key: input.environment,
      p_request_id: input.requestId,
      p_idempotency_key: input.requestId,
      p_setup_version: TRAINING_SETUP_VERSION,
      p_profile_policy_version: TRAINING_PROFILE_POLICY_VERSION,
      p_plan_policy_version: ADAPTIVE_TRAINING_POLICY_VERSION,
      p_source: input.request.source,
      p_profile: profile,
      p_plan_input: context,
      p_plan_output: plan,
    },
  }
}

export function trainingSetupReplay(input: {
  requestId: string
  request: TrainingSetupRequest
  profileSnapshot: unknown
  planSnapshot: unknown
}) {
  const profile = trainingProfileFromSnapshot(input.profileSnapshot)
  if (
    profile.requestId !== input.requestId
    || profile.idempotencyKey !== input.requestId
    || canonicalJson(trainingSetupRequestFromProfile(profile)) !== canonicalJson(normalizeTrainingSetupRequest(input.request))
  ) return null

  const activePlan = adaptiveTrainingPlanFromSnapshot(input.planSnapshot)
  return {
    profile,
    activePlan,
    receipt: {
      userId: profile.accountId,
      environment: profile.environment,
      setupVersion: profile.setupVersion,
      completedAt: profile.updatedAt,
      skippedAt: null,
      source: profile.source,
      planVersion: activePlan.version,
      currentPhase: "completed" as const,
      draftSnapshot: null,
    },
    replayed: true,
    targetChanged: false,
  }
}

export type TrainingSystemSnapshot = {
  profile: TrainingProfile | null
  activePlan: AdaptiveTrainingPlan | null
  receipt: TrainingSetupReceipt | null
  planHistory: Array<{ id: string; planVersion: number; status: "active" | "superseded" | "paused"; createdAt: string }>
  schemaAvailable: boolean
}

export function trainingProfileFromSnapshot(value: unknown): TrainingProfile {
  const profile = value as TrainingProfile
  const validation = validateTrainingProfile(profile)
  if (!validation.valid || profile.version !== 1 || profile.policyVersion !== TRAINING_PROFILE_POLICY_VERSION) throw new Error("invalid_training_profile_snapshot")
  return profile
}

export function adaptiveTrainingPlanFromSnapshot(value: unknown): AdaptiveTrainingPlan {
  const plan = parseAdaptiveTrainingPlanSnapshot(value)
  if (!plan) throw new Error("invalid_training_plan_snapshot")
  return plan as AdaptiveTrainingPlan
}

export function trainingReceiptFromRow(value: unknown): TrainingSetupReceipt {
  const row = z.object({
    user_id: z.string().uuid(),
    environment_key: z.enum(["production", "preview", "development", "test", "local"]),
    setup_version: z.literal(TRAINING_SETUP_VERSION),
    completed_at: z.string().datetime({ offset: true }).nullable(),
    skipped_at: z.string().datetime({ offset: true }).nullable(),
    source: z.enum(["training_setup", "onboarding_import", "user_review"]),
    plan_version: z.number().int().positive().nullable(),
    current_phase: z.enum(["welcome", "questions", "preview", "completed", "skipped"]),
    draft_snapshot: z.unknown().nullable().optional(),
    draft_step: z.number().int().min(0).max(2).nullable().optional(),
    draft_phase: z.enum(["questions", "preview"]).nullable().optional(),
    draft_updated_at: z.string().datetime({ offset: true }).nullable().optional(),
  }).passthrough().parse(value)
  return {
    userId: row.user_id,
    environment: row.environment_key,
    setupVersion: row.setup_version,
    completedAt: row.completed_at,
    skippedAt: row.skipped_at,
    source: row.source,
    planVersion: row.plan_version,
    currentPhase: row.current_phase,
    draftSnapshot: row.draft_snapshot && row.draft_step !== null && row.draft_phase && row.draft_updated_at
      ? {
          answers: trainingSetupRequestSchema.parse(row.draft_snapshot),
          step: row.draft_step as 0 | 1 | 2,
          phase: row.draft_phase,
          updatedAt: row.draft_updated_at,
        }
      : null,
  }
}

function trainingSetupRequestFromProfile(profile: TrainingProfile): TrainingSetupRequest {
  return trainingSetupRequestSchema.parse({
    primaryGoal: profile.primaryGoal,
    secondaryGoal: profile.secondaryGoal,
    preferredStyle: profile.preferredStyle,
    sessionsPerWeek: profile.sessionsPerWeek,
    flexibleSchedule: profile.flexibleSchedule,
    preferredDays: profile.preferredDays,
    sessionDurationMin: profile.sessionDurationMin,
    equipment: profile.equipment,
    experience: profile.experience,
    musclePriorities: profile.musclePriorities,
    movementPreferences: profile.movementPreferences,
    movementExclusions: profile.movementExclusions,
    constraints: profile.constraints,
    recoveryTolerance: profile.recoveryTolerance,
    volumePreference: profile.volumePreference,
    progressionPreference: profile.progressionPreference,
    source: profile.source,
  })
}

function normalizeTrainingSetupRequest(request: TrainingSetupRequest): TrainingSetupRequest {
  return {
    ...request,
    preferredDays: [...request.preferredDays],
    equipment: [...new Set(request.equipment)],
    musclePriorities: [...new Set(request.musclePriorities)],
    movementPreferences: [...new Set(request.movementPreferences)],
    movementExclusions: [...new Set(request.movementExclusions)],
    constraints: [...new Set(request.constraints)],
  }
}

function canonicalJson(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(",")}]`
  if (value && typeof value === "object") {
    return `{${Object.entries(value as Record<string, unknown>)
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([key, item]) => `${JSON.stringify(key)}:${canonicalJson(item)}`)
      .join(",")}}`
  }
  return JSON.stringify(value)
}

export type TrainingApiFailure = { error: string; status: number }

export function trainingApiFailure(error: unknown): TrainingApiFailure {
  const code = typeof error === "object" && error && "code" in error ? String((error as { code?: unknown }).code ?? "") : ""
  const message = typeof error === "object" && error && "message" in error ? String((error as { message?: unknown }).message ?? "") : ""
  if (code === "42P01" || code === "PGRST205" || code === "42883") return { error: "adaptive_training_contract_unavailable", status: 503 }
  if (message.includes("idempotency_key_reused_with_different_payload")) return { error: "idempotency_conflict", status: 409 }
  if (message.includes("training_environment_conflict")) return { error: "training_environment_conflict", status: 409 }
  if (message.includes("invalid_training_setup_input") || message.includes("invalid_training_profile")) return { error: "invalid_training_setup", status: 400 }
  if (message.includes("invalid_training_setup_draft")) return { error: "invalid_training_setup_draft", status: 400 }
  if (message.includes("training_setup_skip_requires_plan")) return { error: "training_setup_skip_requires_plan", status: 409 }
  if (message.includes("invalid_training_setup_skip")) return { error: "invalid_training_setup_skip", status: 400 }
  return { error: "adaptive_training_unavailable", status: 500 }
}
