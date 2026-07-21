import { describe, expect, it } from "vitest"
import type { RankedRecommendation } from "@kryvio/core"
import { recommendationPresentation } from "./recommendations"

const recommendation: RankedRecommendation = {
  id: "recommendation-1",
  triggerEvent: "meal",
  category: "nutrition",
  titleKey: "decisionFuel",
  summaryKey: "reasonNutritionGap",
  evidence: [
    { signal: "protein", value: 28, unit: "g", direction: "limiting", summaryKey: "nutritionProteinGapEvidence", source: "meal_log", measuredAt: null },
    { signal: "sleep", value: 408, unit: "min", direction: "neutral", summaryKey: "recoverySleepEvidence", source: "health_connect", measuredAt: "2026-07-18T06:00:00.000Z" },
  ],
  missingSignals: ["hrv"],
  confidence: 0.72,
  relevance: 1,
  urgency: 0.8,
  actionability: 1,
  safety: false,
  state: "active",
  primaryAction: { id: "open_nutrition", route: "/nutrition", labelKey: "openNutrition", requiresConfirmation: false },
  generatedAt: "2026-07-18T08:00:00.000Z",
  expiresAt: "2026-07-19T00:00:00.000Z",
  ruleVersion: "v47.1",
  priorityScore: 1000,
  rank: 1,
}

describe("recommendationPresentation", () => {
  it("formats one server recommendation consistently for German product surfaces", () => {
    expect(recommendationPresentation("de", recommendation)).toEqual({
      title: "Ernährungslücke schließen",
      summary: "Deine aktuelle Energie- oder Proteinlücke ist die nächste sinnvolle Aktion.",
      evidenceLines: ["Protein offen: 28 g", "Fehlende Signale: HRV"],
      route: "/nutrition",
      category: "nutrition",
    })
  })

  it("does not expose an unsafe server route", () => {
    const unsafe = { ...recommendation, primaryAction: { ...recommendation.primaryAction, route: "https://example.com" } }
    expect(recommendationPresentation("en", unsafe).route).toBe("/nutrition")
  })

  it("repairs a legacy cross-domain title, reason and route before presentation", () => {
    const legacy = {
      ...recommendation,
      titleKey: "decisionTrain",
      summaryKey: "reasonSleepLow",
      primaryAction: { ...recommendation.primaryAction, id: "open_training", route: "/workouts", labelKey: "decisionTrain" },
    }

    expect(recommendationPresentation("de", legacy)).toMatchObject({
      title: "Ernährungslücke schließen",
      summary: "Deine aktuelle Energie- oder Proteinlücke ist die nächste sinnvolle Aktion.",
      route: "/nutrition",
      evidenceLines: ["Protein offen: 28 g", "Fehlende Signale: HRV"],
    })
  })
})
