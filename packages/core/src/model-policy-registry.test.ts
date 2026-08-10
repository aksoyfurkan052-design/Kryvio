import { describe, expect, it } from "vitest"
import { registryActivationDecision, type IntelligencePolicyRegistryEntry } from "./model-policy-registry"

const entry: IntelligencePolicyRegistryEntry = {
  policyId: "progression",
  version: "v1",
  codeHash: "a".repeat(64),
  evaluationResultId: "evaluation-1",
  intendedScope: ["training_progression"],
  prohibitedScope: ["medical_diagnosis"],
  createdAt: "2026-08-04T08:00:00.000Z",
  approvedAt: null,
  status: "draft",
  rollbackTarget: null,
  schemaVersion: 1,
}

describe("model and policy registry", () => {
  it("fails closed when a policy file merely exists", () => {
    expect(registryActivationDecision(entry, "production").allowed).toBe(false)
  })

  it("requires explicit production state and approval", () => {
    const approved = { ...entry, approvedAt: "2026-08-04T09:00:00.000Z", status: "production" as const }
    expect(registryActivationDecision(approved, "production")).toEqual({ allowed: true, reasons: [] })
  })
})
