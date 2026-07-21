import { describe, expect, it } from "vitest"
import type { IntelligenceActivityItem } from "@kryvio/core"
import { intelligenceActivityPresentation } from "./intelligence-activity"

const item: IntelligenceActivityItem = {
  id: "recommendation:1",
  kind: "recommendation",
  trigger: "meal",
  occurredAt: "2026-07-18T12:00:00.000Z",
  titleKey: "decisionFuel",
  summaryKey: "reasonNutritionGap",
  category: "nutrition",
  evidence: [{ signal: "protein", value: 28, unit: "g", direction: "limiting", summaryKey: "nutritionProteinGapEvidence", source: "meal_log", measuredAt: null }],
  missingSignals: [],
  confidence: 0.72,
  action: { id: "open_nutrition", route: "/nutrition", labelKey: "decisionFuel", requiresConfirmation: false },
  area: null,
  state: "active",
  reversible: false,
}

describe("Intelligence Activity presentation", () => {
  it("explains a real recommendation change without exposing a percentage confidence", () => {
    expect(intelligenceActivityPresentation("de", item)).toEqual({
      title: "Ernährungslücke schließen",
      body: "Deine aktuelle Energie- oder Proteinlücke ist die nächste sinnvolle Aktion.",
      trigger: "Mahlzeit",
      confidence: "Mittel",
      actionLabel: "Öffnen",
    })
  })

  it("describes an accepted workout adjustment as a confirmed system action", () => {
    expect(intelligenceActivityPresentation("en", { ...item, id: "adjustment:1", kind: "plan_adjustment", trigger: "check_in", titleKey: "activityAdjustment.workout_volume", summaryKey: "reasonControlledTraining", category: null, evidence: [], confidence: null, area: "workout_volume", state: "accepted", reversible: true })).toMatchObject({
      title: "Training volume adjusted",
      body: "The confirmed change was applied to your plan.",
      trigger: "Check-in",
    })
  })
})
