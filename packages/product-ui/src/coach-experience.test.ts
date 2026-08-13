import { describe, expect, it } from "vitest"
import { buildCoachExperienceView, coachActionMatchesDecision } from "./coach-view"
import type { DailyIntelligenceViewModel } from "./daily-intelligence"

function dailyView(overrides: Partial<DailyIntelligenceViewModel> = {}): DailyIntelligenceViewModel {
  const decision: DailyIntelligenceViewModel["decision"] = {
    source: "product_truth",
    recommendationId: "rec-47",
    recommendationVersion: "rec-47:v47.1:rules:2026-07-22T06:00:00.000Z",
    category: "training",
    title: "Train with control today.",
    reason: "Sleep was below your personal range.",
    actionLabel: "View training",
    route: "/workouts",
    generatedAt: "2026-07-22T06:00:00.000Z",
  }
  const readiness = {
    statusLabel: "Solid base",
    meaning: "Solid base",
    guidance: "Keep intensity controlled.",
    score: null,
    scoreText: null,
    rangeMin: 81,
    rangeMax: 97,
    rangeText: "81–97",
    rangeLabel: "Estimated range",
    estimateLabel: "Readiness",
    value: "81–97",
    confidence: "medium",
    confidenceLabel: "Medium",
    freshness: "stale",
    freshnessLabel: "Some data is stale",
    missingSignals: ["HRV"],
    isStale: true,
    isUnavailable: false,
    insufficientData: false,
    hasExactEstimate: false,
    hasRange: true,
    accessibleSummary: "Recovery. Solid base. Estimated range 81 to 97. Confidence medium. HRV is missing.",
  } as DailyIntelligenceViewModel["readiness"]
  const evidence: DailyIntelligenceViewModel["evidence"] = {
    recommendationId: decision.recommendationId,
    recommendationVersion: decision.recommendationVersion,
    category: decision.category,
    title: decision.title,
    reason: decision.reason,
    confidence: "medium",
    confidenceLabel: "Medium",
    generatedAt: "06:00",
    evidence: [{ key: "sleep", label: "Sleep", value: "Below personal range", detail: "Stale", status: "limiting", repairAction: "sync_now" }],
    unused: [],
    missing: [{ key: "hrv", label: "HRV", value: "No current data", detail: "Check Health Connect", status: "missing", repairAction: "sync_now" }],
    permissionAttention: 0,
    availableSignals: 2,
    usedSignals: 1,
  }

  return {
    locale: "en",
    dayKey: "2026-07-22",
    period: "morning",
    greeting: "Good morning.",
    coachContextRef: {
      dayKey: "2026-07-22",
      decisionId: decision.recommendationId,
      decisionVersion: decision.recommendationVersion,
      decisionConfidence: "medium",
      readinessScore: null,
      readinessRange: { low: 81, high: 97 },
      readinessConfidence: "medium",
      missingEvidenceKeys: ["hrv"],
      trainingStatus: "planned",
      nutritionRemaining: { calories: 600, protein: 28 },
      planAdjustmentPrepared: false,
    },
    decision,
    readiness,
    evidence,
    recoveryHero: {
      recommendationTitle: decision.title,
      recommendationReason: decision.reason,
      actionLabel: decision.actionLabel,
      route: decision.route,
      usesDailyDecision: true,
    },
    recoveryDrivers: [],
    dailyPlan: [
      { id: "nutrition", label: "Nutrition", status: "On target", detail: null, route: "/nutrition", tone: "current" },
      { id: "training", label: "Training", status: "Still open", detail: "Full body", route: "/workouts", tone: "attention" },
    ],
    primarySignals: [],
    secondarySignals: [],
    prepared: [],
    preparationSteps: [],
    briefingQuestion: null,
    adaptiveExperience: true,
    lastUpdatedAt: "2026-07-22T06:00:00.000Z",
    ...overrides,
  }
}

describe("Coach canonical presentation", () => {
  it("reuses the exact canonical decision, readiness, and evidence objects", () => {
    const daily = dailyView()
    const coach = buildCoachExperienceView(daily)

    expect(coach.decision).toBe(daily.decision)
    expect(coach.readiness).toBe(daily.readiness)
    expect(coach.evidence).toBe(daily.evidence)
    expect(coach.evidence.recommendationId).toBe(coach.decision.recommendationId)
    expect(coach.evidence.recommendationVersion).toBe(coach.decision.recommendationVersion)
  })

  it("preserves a range-only readiness state without inventing a score", () => {
    const coach = buildCoachExperienceView(dailyView())

    expect(coach.readiness.score).toBeNull()
    expect(coach.readiness.scoreText).toBeNull()
    expect(coach.readiness.rangeText).toBe("81–97")
    expect(coach.readiness.statusLabel).toBe("Solid base")
  })

  it("preserves canonical stale and missing-signal confidence", () => {
    const coach = buildCoachExperienceView(dailyView())

    expect(coach.readiness.isStale).toBe(true)
    expect(coach.readiness.missingSignals).toContain("HRV")
    expect(coach.evidence.missing[0]).toMatchObject({ key: "hrv", status: "missing" })
    expect(coach.evidence.confidence).toBe("medium")
    expect(coach.evidence.confidenceLabel).toBe("Medium")
    expect(JSON.stringify(coach)).not.toContain("100%")
  })

  it("chooses one canonical open task instead of creating a Coach task", () => {
    const coach = buildCoachExperienceView(dailyView())

    expect(coach.openTask).toMatchObject({ id: "training", route: "/workouts", tone: "attention" })
  })

  it("only presents action routes that match the canonical decision category", () => {
    const training = dailyView().decision
    expect(coachActionMatchesDecision("/workouts", training)).toBe(true)
    expect(coachActionMatchesDecision("/nutrition", training)).toBe(false)

    const recovery = { ...training, category: "data" as const, route: "/recovery" }
    expect(coachActionMatchesDecision("/recovery", recovery)).toBe(true)
    expect(coachActionMatchesDecision("/supplements", recovery)).toBe(false)
  })
})
