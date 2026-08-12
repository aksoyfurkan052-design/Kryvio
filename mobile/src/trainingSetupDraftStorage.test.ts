import { describe, expect, it } from "vitest"
import { deriveTrainingProfileFromOnboarding, type StoragePort, type TrainingOnboardingSnapshot, type TrainingSetupDraftSnapshot } from "@kryvio/core"
import { clearMobileTrainingSetupDraft, mobileTrainingSetupDraftKey, readMobileTrainingSetupDraft, writeMobileTrainingSetupDraft } from "./trainingSetupDraftStorage"

const accountA = { userId: "account-a", environment: "https://preview.kryvio.app", projectId: "preview-project" }
const accountB = { ...accountA, userId: "account-b" }

function snapshot(): TrainingSetupDraftSnapshot {
  const onboarding: TrainingOnboardingSnapshot = { goal: "Performance", secondaryGoal: "none", strengthExperience: "intermediate", cardioExperience: "beginner", trainingDaysPerWeek: 3, equipment: ["full_gym"], trainingPreference: "let_kryvio_decide", trainingMinutes: 45, limitationTags: [], recoveryPriority: "standard" }
  const profile = deriveTrainingProfileFromOnboarding(onboarding, {
    accountId: accountA.userId,
    environment: "preview",
    requestId: "request-1234",
    idempotencyKey: "idempotency-1234",
    now: "2026-07-31T08:00:00.000Z",
  })
  const { accountId: _accountId, environment: _environment, requestId: _requestId, idempotencyKey: _idempotencyKey, version: _version, policyVersion: _policyVersion, setupVersion: _setupVersion, createdAt: _createdAt, updatedAt: _updatedAt, ...answers } = profile
  return { answers, step: 1, phase: "questions", updatedAt: "2026-07-31T09:00:00.000Z" }
}

function memoryStorage() {
  const values = new Map<string, string>()
  const storage: StoragePort = {
    get: async (key) => values.get(key) ?? null,
    set: async (key, value) => { values.set(key, value) },
    remove: async (key) => { values.delete(key) },
  }
  return { values, storage }
}

describe("mobile training setup draft storage", () => {
  it("persists and restores a valid account-scoped draft", async () => {
    const { storage } = memoryStorage()
    await writeMobileTrainingSetupDraft(storage, accountA, snapshot())
    expect(await readMobileTrainingSetupDraft(storage, accountA)).toEqual(snapshot())
  })

  it("does not expose account A draft to account B", async () => {
    const { storage } = memoryStorage()
    await writeMobileTrainingSetupDraft(storage, accountA, snapshot())
    expect(await readMobileTrainingSetupDraft(storage, accountB)).toBeNull()
  })

  it("fails closed and removes a corrupted draft", async () => {
    const { values, storage } = memoryStorage()
    values.set(mobileTrainingSetupDraftKey(accountA), JSON.stringify({ schemaVersion: 1, userId: accountA.userId, environment: accountA.environment, projectId: accountA.projectId, snapshot: { invalid: true } }))
    expect(await readMobileTrainingSetupDraft(storage, accountA)).toBeNull()
    expect(values.has(mobileTrainingSetupDraftKey(accountA))).toBe(false)
  })

  it("clears the draft after a terminal action", async () => {
    const { storage } = memoryStorage()
    await writeMobileTrainingSetupDraft(storage, accountA, snapshot())
    await clearMobileTrainingSetupDraft(storage, accountA)
    expect(await readMobileTrainingSetupDraft(storage, accountA)).toBeNull()
  })
})
