import { describe, expect, it, vi } from "vitest"

vi.mock("server-only", () => ({}))

import {
  buildServerTrainingPlan,
  buildServerTrainingProfile,
  initialAdaptiveTrainingContext,
  trainingApiFailure,
  trainingReceiptFromRow,
  trainingSetupReplay,
  trainingSetupRequestSchema,
  trainingSetupRpcInput,
} from "./adaptiveTrainingServer"
import { parseTrainingOnboardingSnapshot } from "@kryvio/core"

const requestId = "00000000-0000-4000-8000-000000000001"
const now = "2026-07-31T09:00:00.000Z"
const request = {
  primaryGoal: "fat_loss_performance" as const,
  secondaryGoal: "strength" as const,
  preferredStyle: "upper_lower" as const,
  sessionsPerWeek: 4 as const,
  flexibleSchedule: false,
  preferredDays: [1, 2, 4, 5],
  sessionDurationMin: 60,
  equipment: ["full_gym" as const],
  experience: "intermediate" as const,
  musclePriorities: ["back" as const, "shoulders" as const],
  movementPreferences: [],
  movementExclusions: [],
  constraints: [],
  recoveryTolerance: "standard" as const,
  volumePreference: "balanced" as const,
  progressionPreference: "double_progression" as const,
  source: "training_setup" as const,
}

describe("adaptive training server boundary", () => {
  it("validates a complete setup and rejects account injection", () => {
    expect(trainingSetupRequestSchema.safeParse(request).success).toBe(true)
    expect(trainingSetupRequestSchema.safeParse({ ...request, accountId: requestId }).success).toBe(false)
  })

  it("keeps onboarding prefill structurally isolated from the onboarding server", () => {
    expect(parseTrainingOnboardingSnapshot({
      goal: "Fettabbau", secondaryGoal: "none", strengthExperience: "beginner", cardioExperience: "new",
      trainingDaysPerWeek: 3, equipment: ["full_gym"], trainingPreference: "full_body", trainingMinutes: 45,
      limitationTags: [], recoveryPriority: "standard",
    })).toMatchObject({ goal: "Fettabbau", trainingDaysPerWeek: 3 })
  })

  it("binds profile metadata to authenticated server context", () => {
    const profile = buildServerTrainingProfile(request, { accountId: requestId, environment: "preview", requestId, now })
    expect(profile.accountId).toBe(requestId)
    expect(profile.environment).toBe("preview")
    expect(profile.createdAt).toBe(now)
  })

  it("treats a deficit as low-confidence context without aggressive initial reduction", () => {
    const profile = buildServerTrainingProfile(request, { accountId: requestId, environment: "preview", requestId, now })
    const context = initialAdaptiveTrainingContext(profile, 0, now)
    const plan = buildServerTrainingPlan(profile, 0, now)
    expect(context.nutrition).toEqual({ phase: "deficit", confidence: "low", deficitKcal: null })
    expect(plan.split).toBe("upper_lower")
    expect(plan.warnings).toContain("low_data_confidence")
    expect(plan.automaticPermanentChanges).toBe(false)
  })

  it("builds the profile and plan once before invoking the persistence RPC", () => {
    const result = trainingSetupRpcInput({ userId: requestId, environment: "preview", requestId, request, now })
    expect(result.rpc).toMatchObject({
      p_user_id: requestId,
      p_environment_key: "preview",
      p_request_id: requestId,
      p_idempotency_key: requestId,
      p_source: "training_setup",
    })
    expect(result.plan.version).toBe(1)
  })

  it("replays the same semantic setup without comparing generated timestamps", () => {
    const generated = trainingSetupRpcInput({ userId: requestId, environment: "preview", requestId, request, now })
    const replay = trainingSetupReplay({
      requestId,
      request,
      profileSnapshot: generated.profile,
      planSnapshot: generated.plan,
    })
    expect(replay).toMatchObject({ replayed: true, activePlan: { version: 1 }, receipt: { currentPhase: "completed" } })
    expect(trainingSetupReplay({
      requestId,
      request: { ...request, sessionDurationMin: 50 },
      profileSnapshot: generated.profile,
      planSnapshot: generated.plan,
    })).toBeNull()
  })

  it("rejects duplicate preferred days, mixed balanced priorities, and unspecified exclusions", () => {
    expect(trainingSetupRequestSchema.safeParse({ ...request, preferredDays: [1, 1] }).success).toBe(false)
    expect(trainingSetupRequestSchema.safeParse({ ...request, musclePriorities: ["balanced", "back"] }).success).toBe(false)
    expect(trainingSetupRequestSchema.safeParse({ ...request, constraints: ["movement_exclusion"], movementExclusions: [] }).success).toBe(false)
    expect(trainingSetupRequestSchema.safeParse({ ...request, constraints: ["movement_exclusion"], movementExclusions: ["hinge"] }).success).toBe(true)
  })

  it("maps missing local schema to an explicit public failure", () => {
    expect(trainingApiFailure({ code: "42P01", message: "private" })).toEqual({ error: "adaptive_training_contract_unavailable", status: 503 })
    expect(trainingApiFailure({ message: "private host" })).toEqual({ error: "adaptive_training_unavailable", status: 500 })
  })

  it("restores an account-bound setup draft without changing its answers", () => {
    const receipt = trainingReceiptFromRow({
      user_id: requestId, environment_key: "preview", setup_version: 1, completed_at: null, skipped_at: null,
      source: "training_setup", plan_version: null, current_phase: "questions", draft_snapshot: request,
      draft_step: 1, draft_phase: "questions", draft_updated_at: now,
    })
    expect(receipt.draftSnapshot).toEqual({ answers: request, step: 1, phase: "questions", updatedAt: now })
  })
})
