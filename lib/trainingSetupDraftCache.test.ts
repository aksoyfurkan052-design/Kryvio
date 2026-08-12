import { describe, expect, it } from "vitest"
import { deriveTrainingProfileFromOnboarding, type TrainingOnboardingSnapshot, type TrainingSetupDraftSnapshot } from "@kryvio/core"
import { clearWebTrainingSetupDraft, readWebTrainingSetupDraft, webTrainingSetupDraftKey, writeWebTrainingSetupDraft } from "./trainingSetupDraftCache"

function snapshot(): TrainingSetupDraftSnapshot {
  const onboarding: TrainingOnboardingSnapshot = { goal: "Performance", secondaryGoal: "none", strengthExperience: "intermediate", cardioExperience: "beginner", trainingDaysPerWeek: 3, equipment: ["full_gym"], trainingPreference: "let_kryvio_decide", trainingMinutes: 45, limitationTags: [], recoveryPriority: "standard" }
  const profile = deriveTrainingProfileFromOnboarding(onboarding, { accountId: "account-a", environment: "preview", requestId: "request-1234", idempotencyKey: "idempotency-1234", now: "2026-07-31T08:00:00.000Z" })
  const { accountId: _accountId, environment: _environment, requestId: _requestId, idempotencyKey: _idempotencyKey, version: _version, policyVersion: _policyVersion, setupVersion: _setupVersion, createdAt: _createdAt, updatedAt: _updatedAt, ...answers } = profile
  return { answers, step: 2, phase: "preview", updatedAt: "2026-07-31T09:00:00.000Z" }
}

function memoryStorage() {
  const values = new Map<string, string>()
  return {
    values,
    storage: {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => { values.set(key, value) },
      removeItem: (key: string) => { values.delete(key) },
    },
  }
}

describe("web training setup draft cache", () => {
  it("restores only the same account and origin", () => {
    const { storage } = memoryStorage()
    writeWebTrainingSetupDraft("account-a", "https://preview.kryvio.app", snapshot(), storage)
    expect(readWebTrainingSetupDraft("account-a", "https://preview.kryvio.app", storage)).toEqual(snapshot())
    expect(readWebTrainingSetupDraft("account-b", "https://preview.kryvio.app", storage)).toBeNull()
    expect(readWebTrainingSetupDraft("account-a", "https://kryvio.app", storage)).toBeNull()
  })

  it("clears terminal or malformed drafts", () => {
    const { values, storage } = memoryStorage()
    writeWebTrainingSetupDraft("account-a", "https://preview.kryvio.app", snapshot(), storage)
    clearWebTrainingSetupDraft("account-a", storage)
    expect(values.has(webTrainingSetupDraftKey("account-a"))).toBe(false)
    values.set(webTrainingSetupDraftKey("account-a"), "{not-json")
    expect(readWebTrainingSetupDraft("account-a", "https://preview.kryvio.app", storage)).toBeNull()
  })
})
