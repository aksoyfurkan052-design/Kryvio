import { describe, expect, it } from "vitest"
import {
  buildIntelligenceActivity,
  buildPersonalBaseline,
  buildWeeklyReview,
  invalidationScopesForEvent,
  normalizeRecommendationCandidate,
  recommendationIntegrityIssues,
  rankRecommendations,
  type RecommendationCandidate,
} from "./intelligence"

function recommendation(overrides: Partial<RecommendationCandidate> = {}): RecommendationCandidate {
  return {
    id: "rec-1",
    triggerEvent: "meal",
    category: "nutrition",
    titleKey: "decisionProteinGap",
    summaryKey: "decisionProteinGapSummary",
    evidence: [],
    missingSignals: [],
    confidence: 0.8,
    relevance: 0.8,
    urgency: 0.7,
    actionability: 1,
    safety: false,
    state: "active",
    primaryAction: { id: "open_nutrition", route: "/nutrition", labelKey: "openNutrition", requiresConfirmation: false },
    generatedAt: "2026-07-17T08:00:00.000Z",
    expiresAt: "2026-07-18T00:00:00.000Z",
    ruleVersion: "v47.1",
    ...overrides,
  }
}

describe("V47 intelligence", () => {
  it("always ranks an active safety action before a more attractive normal action", () => {
    const ranked = rankRecommendations([
      recommendation({ id: "nutrition", relevance: 1, urgency: 1, confidence: 1 }),
      recommendation({ id: "safety", category: "safety", safety: true, relevance: 0.3, urgency: 0.2, confidence: 0.5 }),
    ], new Date("2026-07-17T12:00:00.000Z"))

    expect(ranked.map((item) => item.id)).toEqual(["safety", "nutrition"])
    expect(ranked[0].priorityScore).toBeGreaterThan(ranked[1].priorityScore)
  })

  it("removes expired, completed and dismissed recommendations", () => {
    const ranked = rankRecommendations([
      recommendation({ id: "expired", expiresAt: "2026-07-16T00:00:00.000Z" }),
      recommendation({ id: "completed", state: "completed" }),
      recommendation({ id: "dismissed", state: "dismissed" }),
      recommendation({ id: "active" }),
    ], new Date("2026-07-17T12:00:00.000Z"))

    expect(ranked.map((item) => item.id)).toEqual(["active"])
  })

  it("uses a robust median baseline and waits seven valid days for personalization", () => {
    const points = [50, 51, 49, 52, 50, 51, 500].map((value, index) => ({ dateKey: `2026-07-${String(index + 1).padStart(2, "0")}`, value }))
    const baseline = buildPersonalBaseline({ signal: "restingHeartRate", unit: "bpm", method: "daily_average", points })

    expect(baseline.status).toBe("personalizing")
    expect(baseline.sampleCount).toBe(7)
    expect(baseline.center).toBe(51)
    expect(baseline.normalHigh).toBeLessThan(100)
  })

  it("invalidates only scopes affected by a meal", () => {
    expect(invalidationScopesForEvent("meal")).toEqual(["nutrition", "decision", "meal_feedback"])
    expect(invalidationScopesForEvent("supplement")).toEqual(["routine", "weekly_review"])
  })

  it("does not invent a weekly pattern when coverage is too low", () => {
    const review = buildWeeklyReview({
      periodStart: "2026-07-10",
      periodEnd: "2026-07-16",
      nutritionDays: 1,
      proteinTargetDays: 1,
      workoutsCompleted: 1,
      workoutsPlanned: 4,
      checkInDays: 1,
      eligibleDays: 7,
    })

    expect(review.insufficientData).toBe(true)
    expect(review.insights).toHaveLength(0)
    expect(review.focus).toBe("build_data")
  })

  it("keeps title, reason, evidence and route coherent for a nutrition decision", () => {
    const inconsistent = recommendation({
      category: "nutrition",
      titleKey: "decisionFuel",
      summaryKey: "reasonSleepLow",
      evidence: [
        { signal: "sleep", value: 360, unit: "min", direction: "limiting", summaryKey: "recoverySleepEvidence", source: "health_connect", measuredAt: null },
        { signal: "protein", value: 28, unit: "g", direction: "limiting", summaryKey: "nutritionProteinGapEvidence", source: "meal_log", measuredAt: null },
      ],
      primaryAction: { id: "open_training", route: "/workouts", labelKey: "decisionTrain", requiresConfirmation: false },
    })

    expect(recommendationIntegrityIssues(inconsistent)).toEqual([
      "summary_category_mismatch",
      "evidence_category_mismatch",
      "action_route_mismatch",
      "action_label_mismatch",
    ])

    const normalized = normalizeRecommendationCandidate(inconsistent)
    expect(normalized.summaryKey).toBe("reasonNutritionGap")
    expect(normalized.evidence.map((item) => item.signal)).toEqual(["protein"])
    expect(normalized.primaryAction).toEqual({
      id: "open_nutrition",
      route: "/nutrition",
      labelKey: "decisionFuel",
      requiresConfirmation: false,
    })
    expect(recommendationIntegrityIssues(normalized)).toEqual([])
  })

  it("normalizes stored legacy recommendations before ranking them", () => {
    const [ranked] = rankRecommendations([
      recommendation({ category: "training", titleKey: "decisionFuel", summaryKey: "reasonNutritionGap", primaryAction: { id: "open_nutrition", route: "/nutrition", labelKey: "decisionFuel", requiresConfirmation: false } }),
    ], new Date("2026-07-17T12:00:00.000Z"))

    expect(ranked.titleKey).toBe("decisionTrain")
    expect(ranked.summaryKey).toBe("reasonControlledTraining")
    expect(ranked.primaryAction.route).toBe("/workouts")
  })

  it("records only material recommendation changes in Ultra Activity", () => {
    const first = rankRecommendations([recommendation({ id: "first", generatedAt: "2026-07-17T08:00:00.000Z" })], new Date("2026-07-17T08:01:00.000Z"))[0]
    const duplicate = { ...first, id: "duplicate", generatedAt: "2026-07-17T08:05:00.000Z" }
    const changed = {
      ...first,
      id: "changed",
      generatedAt: "2026-07-17T09:00:00.000Z",
      evidence: [{ signal: "protein", value: 18, unit: "g", direction: "limiting", summaryKey: "nutritionProteinGapEvidence", source: "meal_log", measuredAt: null }] as RecommendationCandidate["evidence"],
    }

    const activity = buildIntelligenceActivity({ recommendations: [duplicate, changed, first] })

    expect(activity).toHaveLength(2)
    expect(activity.map((item) => item.id)).toEqual(["recommendation:changed", "recommendation:first"])
  })

  it("shows accepted reversible adjustments but not unconfirmed proposals", () => {
    const activity = buildIntelligenceActivity({
      recommendations: [],
      adjustments: [
        { id: "proposed", recommendationId: null, area: "workout_volume", previousValue: 12, proposedValue: 9, reasonKeys: ["reasonControlledTraining"], source: "rule", status: "proposed", requiresConfirmation: true, reversible: true, createdAt: "2026-07-17T07:00:00.000Z", resolvedAt: null },
        { id: "accepted", recommendationId: null, area: "workout_volume", previousValue: 12, proposedValue: 9, reasonKeys: ["reasonControlledTraining"], source: "rule", status: "accepted", requiresConfirmation: true, reversible: true, createdAt: "2026-07-17T07:00:00.000Z", resolvedAt: "2026-07-17T07:05:00.000Z" },
      ],
    })

    expect(activity).toHaveLength(1)
    expect(activity[0]).toMatchObject({ id: "adjustment:accepted", area: "workout_volume", reversible: true, state: "accepted" })
  })
})
