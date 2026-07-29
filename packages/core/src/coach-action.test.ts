import { describe, expect, it } from "vitest"
import { buildCalorieTargetCoachAction, type BuildCalorieTargetActionInput } from "./coach-action"

const now = "2026-07-29T10:00:00.000Z"

function input(overrides: Partial<BuildCalorieTargetActionInput> = {}): BuildCalorieTargetActionInput {
  return {
    userId: "11111111-1111-4111-8111-111111111111",
    environment: "preview",
    requestId: "22222222-2222-4222-8222-222222222222",
    recommendation: {
      id: "33333333-3333-4333-8333-333333333333",
      version: "33333333-3333-4333-8333-333333333333:recommendation-v1:rules:2026-07-29T09:00:00.000Z",
      dateKey: "2026-07-29",
      category: "nutrition",
      ruleVersion: "recommendation-v1",
      modelVersion: null,
      generatedAt: "2026-07-29T09:00:00.000Z",
      expiresAt: "2026-07-29T22:00:00.000Z",
    },
    profile: { age: 28, caloriesTarget: 2_100 },
    expenditure: {
      dateKey: "2026-07-29",
      status: "adapting",
      estimatedTdee: 2_475,
      previousTdee: 2_425,
      confidence: "medium",
      algorithmVersion: "v42.1",
      calculatedAt: "2026-07-29T09:30:00.000Z",
    },
    safetyClear: true,
    now,
    ...overrides,
  }
}

describe("productive reversible Coach action", () => {
  it("builds a confirmed-before-apply calorie target diff from the existing expenditure delta", () => {
    const action = buildCalorieTargetCoachAction(input())
    expect(action).toMatchObject({
      actionId: "coach-33333333-3333-4333-8333-333333333333",
      actionType: "adjust_calorie_target",
      environment: "preview",
      beforeSnapshot: { caloriesTarget: 2_100 },
      proposedAfterSnapshot: { caloriesTarget: 2_150 },
      confirmationRequired: true,
      status: "proposed",
      resultVersion: 0,
      sourceVersion: "v42.1",
    })
  })

  it("preserves the user's existing goal offset instead of replacing the target with TDEE", () => {
    const action = buildCalorieTargetCoachAction(input({ profile: { age: 28, caloriesTarget: 1_900 } }))
    expect(action?.proposedAfterSnapshot.caloriesTarget).toBe(1_950)
  })

  it.each([
    ["safety stop", { safetyClear: false }],
    ["minor", { profile: { age: 17, caloriesTarget: 2_100 } }],
    ["wrong recommendation category", { recommendation: { ...input().recommendation!, category: "training" } }],
    ["different day", { expenditure: { ...input().expenditure!, dateKey: "2026-07-28" } }],
    ["calibrating", { expenditure: { ...input().expenditure!, status: "calibrating" as const } }],
    ["low confidence", { expenditure: { ...input().expenditure!, confidence: "low" as const } }],
    ["missing estimate", { expenditure: { ...input().expenditure!, estimatedTdee: null } }],
    ["zero delta", { expenditure: { ...input().expenditure!, estimatedTdee: 2_425 } }],
    ["unsafe delta", { expenditure: { ...input().expenditure!, estimatedTdee: 2_501, previousTdee: 2_425 } }],
    ["stale source", { expenditure: { ...input().expenditure!, calculatedAt: "2026-07-27T09:00:00.000Z" } }],
    ["expired recommendation", { recommendation: { ...input().recommendation!, expiresAt: "2026-07-29T09:59:59.000Z" } }],
    ["target bound", { profile: { age: 28, caloriesTarget: 4_975 } }],
  ])("does not offer an action for %s", (_name, patch) => {
    expect(buildCalorieTargetCoachAction(input(patch as Partial<BuildCalorieTargetActionInput>))).toBeNull()
  })

  it("rejects malformed account and request identifiers", () => {
    expect(buildCalorieTargetCoachAction(input({ userId: "account-a" }))).toBeNull()
    expect(buildCalorieTargetCoachAction(input({ requestId: "request-a" }))).toBeNull()
  })
})
