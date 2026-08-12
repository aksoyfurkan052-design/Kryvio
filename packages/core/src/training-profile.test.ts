import { describe, expect, it } from "vitest"
import { deriveTrainingProfileFromOnboarding, parseTrainingOnboardingSnapshot, type TrainingOnboardingSnapshot } from "./training-profile-adapter"
import { createTrainingSetupReceipt, latestTrainingSetupDraft, missingTrainingQuestions, parseTrainingSetupDraftSnapshot, trainingSetupState, validateTrainingProfile } from "./training-profile"

function draft(patch: Partial<TrainingOnboardingSnapshot> = {}): TrainingOnboardingSnapshot {
  return {
    goal: "Performance",
    secondaryGoal: "none",
    strengthExperience: "intermediate",
    cardioExperience: "beginner",
    trainingDaysPerWeek: 3,
    equipment: ["full_gym"],
    trainingPreference: "let_kryvio_decide",
    trainingMinutes: 45,
    limitationTags: [],
    recoveryPriority: "standard",
    ...patch,
  }
}

function profile() {
  return deriveTrainingProfileFromOnboarding(draft(), { accountId: "account-a", environment: "preview", requestId: "request-1234", idempotencyKey: "idempotency-1234", now: "2026-07-31T08:00:00Z" })
}

describe("training profile and setup contract", () => {
  it("imports existing onboarding answers without inventing new health data", () => {
    const result = deriveTrainingProfileFromOnboarding(draft({ trainingDaysPerWeek: 4, trainingMinutes: 60, equipment: ["full_gym"], strengthExperience: "intermediate", secondaryGoal: "strength" }), { accountId: "account-a", environment: "preview", requestId: "request-1234", idempotencyKey: "idempotency-1234", now: "2026-07-31T08:00:00Z" })
    expect(result).toMatchObject({ sessionsPerWeek: 4, sessionDurationMin: 60, equipment: ["full_gym"], progressionPreference: "performance_focused" })
    expect(JSON.stringify(result)).not.toMatch(/hrv|readiness|diagnos/i)
  })

  it("caps a beginner at four sessions", () => {
    const result = deriveTrainingProfileFromOnboarding(draft({ trainingDaysPerWeek: 7, strengthExperience: "beginner", cardioExperience: "new" }), { accountId: "account-a", environment: "preview", requestId: "request-1234", idempotencyKey: "idempotency-1234" })
    expect(result.sessionsPerWeek).toBe(4)
  })

  it("accepts both canonical and pushed legacy onboarding snapshots without importing onboarding runtime code", () => {
    expect(parseTrainingOnboardingSnapshot(draft())).toEqual(draft())
    expect(parseTrainingOnboardingSnapshot({
      goal: "Muskelaufbau", trainingExperienceMonths: 18, trainingDaysPerWeek: 4,
      preferredSplit: "Upper Lower", equipmentAccess: "Gym", trainingMinutes: 60,
    })).toMatchObject({ trainingPreference: "upper_lower", equipment: ["full_gym"], strengthExperience: "intermediate" })
    expect(parseTrainingOnboardingSnapshot({ goal: "Performance", trainingDaysPerWeek: 4 })).toBeNull()
  })

  it("opens setup on first meaningful Training entry", () => {
    expect(trainingSetupState({ profile: null, receipt: null, hasUsablePlan: false })).toMatchObject({ shouldOpen: true, reason: "first_entry", canSkip: false })
  })

  it("does not reopen setup after an account-bound receipt", () => {
    const receipt = createTrainingSetupReceipt({ userId: "account-a", environment: "preview", planVersion: 1, completedAt: "2026-07-31T08:00:00Z" })
    expect(trainingSetupState({ profile: profile(), receipt, hasUsablePlan: true })).toMatchObject({ shouldOpen: false, reason: "complete" })
  })

  it("allows explicit rebuild without silently deleting the current plan", () => {
    expect(trainingSetupState({ profile: profile(), receipt: null, hasUsablePlan: true, explicitRebuild: true })).toMatchObject({ shouldOpen: true, reason: "explicit_rebuild", canSkip: true })
  })

  it("allows skip only when a usable plan already exists", () => {
    expect(trainingSetupState({ profile: null, receipt: null, hasUsablePlan: true }).canSkip).toBe(true)
    expect(trainingSetupState({ profile: null, receipt: null, hasUsablePlan: false }).canSkip).toBe(false)
  })

  it("asks all focused questions only when no profile exists", () => {
    expect(missingTrainingQuestions(null)).toHaveLength(8)
    expect(missingTrainingQuestions(profile())).toEqual([])
  })

  it("keeps receipt identity and environment explicit", () => {
    expect(createTrainingSetupReceipt({ userId: "account-a", environment: "test", planVersion: 2, completedAt: "2026-07-31T08:00:00Z" })).toMatchObject({ userId: "account-a", environment: "test", planVersion: 2, currentPhase: "completed" })
  })

  it("validates account, environment, schedule, equipment, and idempotency", () => {
    expect(validateTrainingProfile(profile())).toEqual({ valid: true, errors: [] })
    expect(validateTrainingProfile({ ...profile(), accountId: "", equipment: [], requestId: "bad" })).toMatchObject({ valid: false, errors: expect.arrayContaining(["account_required", "equipment_required", "request_id_required"]) })
  })

  it("requires explicit preferred days only for a fixed schedule", () => {
    expect(validateTrainingProfile({ ...profile(), flexibleSchedule: false, preferredDays: [] }).errors).toContain("preferred_days_required")
    expect(validateTrainingProfile({ ...profile(), sessionsPerWeek: 2, preferredDays: [1, 2, 3] }).errors).toContain("preferred_days_exceed_sessions")
    expect(validateTrainingProfile({ ...profile(), flexibleSchedule: false, preferredDays: [1, 4] }).valid).toBe(true)
  })

  it("keeps balanced development exclusive", () => {
    expect(validateTrainingProfile({ ...profile(), musclePriorities: ["balanced", "back"] }).errors).toContain("balanced_priority_must_be_exclusive")
  })

  it("requires a movement pattern when movement exclusion is selected", () => {
    expect(validateTrainingProfile({ ...profile(), constraints: ["movement_exclusion"], movementExclusions: [] }).errors).toContain("movement_exclusion_required")
    expect(validateTrainingProfile({ ...profile(), constraints: ["movement_exclusion"], movementExclusions: ["hinge"] }).valid).toBe(true)
  })

  it("parses only complete resumable setup drafts", () => {
    const { accountId: _accountId, environment: _environment, requestId: _requestId, idempotencyKey: _idempotencyKey, version: _version, policyVersion: _policyVersion, setupVersion: _setupVersion, createdAt: _createdAt, updatedAt: _updatedAt, ...answers } = profile()
    const snapshot = { answers, step: 1, phase: "questions", updatedAt: "2026-07-31T09:00:00.000Z" }
    expect(parseTrainingSetupDraftSnapshot(snapshot)).toEqual(snapshot)
    expect(parseTrainingSetupDraftSnapshot({ ...snapshot, answers: { ...answers, equipment: [] } })).toBeNull()
    expect(parseTrainingSetupDraftSnapshot({ ...snapshot, answers: { ...answers, musclePriorities: ["balanced", "back"] } })).toBeNull()
    expect(parseTrainingSetupDraftSnapshot({ ...snapshot, answers: { ...answers, constraints: ["movement_exclusion"], movementExclusions: [] } })).toBeNull()
  })

  it("selects the newest valid local or server draft", () => {
    const { accountId: _accountId, environment: _environment, requestId: _requestId, idempotencyKey: _idempotencyKey, version: _version, policyVersion: _policyVersion, setupVersion: _setupVersion, createdAt: _createdAt, updatedAt: _updatedAt, ...answers } = profile()
    const older = parseTrainingSetupDraftSnapshot({ answers, step: 0, phase: "questions", updatedAt: "2026-07-31T08:00:00.000Z" })
    const newer = parseTrainingSetupDraftSnapshot({ answers, step: 2, phase: "preview", updatedAt: "2026-07-31T09:00:00.000Z" })
    expect(latestTrainingSetupDraft(older, newer)?.step).toBe(2)
  })
})
