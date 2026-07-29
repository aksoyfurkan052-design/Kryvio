import { describe, expect, it } from "vitest"
import {
  proposalRecommendationState,
  recommendationRefFromProposal,
  recommendationRefFromRow,
  replayCoachResolution,
} from "./coachActionResolution"

const recommendation = {
  id: "9ab06532-628f-4812-bf95-b93a2c4133ac",
  date_key: "2026-07-27",
  rule_version: "v47.1",
  model_version: null,
  generated_at: "2026-07-27T06:00:00.000Z",
}

describe("coach action durability", () => {
  it("uses the same canonical recommendation-version contract as Today", () => {
    expect(recommendationRefFromRow(recommendation)).toEqual({
      id: recommendation.id,
      dateKey: "2026-07-27",
      version: `${recommendation.id}:v47.1:rules:2026-07-27T06:00:00.000Z`,
    })
  })

  it("accepts only the exact recommendation id, version, and day", () => {
    const current = recommendationRefFromRow(recommendation)
    const payload = {
      recommendationId: current?.id,
      recommendationVersion: current?.version,
      recommendationDateKey: current?.dateKey,
    }

    expect(recommendationRefFromProposal(payload)).toEqual(current)
    expect(proposalRecommendationState(payload, current)).toBe("current")
    expect(proposalRecommendationState({ ...payload, recommendationVersion: `${current?.version}:new` }, current)).toBe("stale")
    expect(proposalRecommendationState(payload, null)).toBe("stale")
  })

  it("marks pre-contract proposals as legacy rather than inventing evidence", () => {
    expect(proposalRecommendationState({ field: "session", before: "planned", after: "open" }, null)).toBe("legacy")
  })

  it("returns an idempotent replay for the same resolution", () => {
    expect(replayCoachResolution({
      id: "coach-7fb5e7c8-681c-4d65-bc41-01307324379e",
      action_type: "adjust_targets",
      route: "/nutrition",
      payload: { before: 2200, after: 2250 },
      status: "accepted",
      resolved_at: "2026-07-27T08:00:00.000Z",
    }, "accepted")).toEqual({
      proposalId: "coach-7fb5e7c8-681c-4d65-bc41-01307324379e",
      status: "accepted",
      route: "/nutrition",
      actionType: "adjust_targets",
      applied: true,
      before: { caloriesTarget: 2200 },
      after: { caloriesTarget: 2250 },
      replayed: true,
    })
  })

  it("does not reinterpret a different prior resolution as success", () => {
    expect(replayCoachResolution({
      id: "coach-e18adba9-f8f1-48ec-92a9-ff049f6aa55c",
      action_type: "open_nutrition",
      route: "/nutrition",
      payload: {},
      status: "dismissed",
    }, "accepted")).toBeNull()
  })
})
