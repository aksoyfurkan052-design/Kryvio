import { describe, expect, it, vi } from "vitest"

vi.mock("server-only", () => ({}))

import { ADAPTIVE_TRAINING_POLICY_VERSION } from "@kryvio/core"
import { adaptiveTrainingPlanSnapshotFromValue } from "./adaptiveTrainingPlanSnapshot"

const snapshot = {
  id: "plan-1",
  version: 3,
  policyVersion: ADAPTIVE_TRAINING_POLICY_VERSION,
  sessions: [],
  nutritionPhase: "maintenance",
  generatedAt: "2026-08-10T08:00:00.000Z",
  automaticPermanentChanges: false,
  userConfirmationRequired: true,
} as const

describe("adaptive training plan snapshot adapter", () => {
  it("preserves the canonical snapshot without importing the training engine", () => {
    expect(adaptiveTrainingPlanSnapshotFromValue(snapshot)).toBe(snapshot)
  })

  it("keeps the previous fail-closed policy and confirmation guards", () => {
    expect(() => adaptiveTrainingPlanSnapshotFromValue({ ...snapshot, policyVersion: "other" })).toThrow("invalid_training_plan_snapshot")
    expect(() => adaptiveTrainingPlanSnapshotFromValue({ ...snapshot, userConfirmationRequired: false })).toThrow("invalid_training_plan_snapshot")
  })
})
