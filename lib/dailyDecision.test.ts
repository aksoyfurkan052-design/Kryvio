import { describe, expect, it } from "vitest"
import { initialState } from "@/lib/demo"
import { buildDailyDecisionFromInput } from "@/lib/dailyDecision"
import { buildRecoveryState } from "@/lib/recovery"
import type { DailyCheckIn } from "@/lib/types"
import { assessRecoverySafety, type BodyConcern } from "@kryvio/core"

const profile = { ...initialState.user, sleepGoalHours: 8 }

function checkIn(overrides: Partial<DailyCheckIn> = {}): DailyCheckIn {
  return {
    id: "checkin-user-2026-07-01",
    dateKey: "2026-07-01",
    sleepHours: 8,
    energy: 4,
    stress: 2,
    soreness: 2,
    notes: "",
    source: "manual",
    createdAt: new Date().toISOString(),
    ...overrides,
  }
}

function decision(checkInValue: DailyCheckIn | null, nutrition = { caloriesConsumed: 2_000, proteinConsumed: 150 }) {
  const recovery = buildRecoveryState(profile, [], checkInValue ? [checkInValue] : [], "2026-07-01")
  return buildDailyDecisionFromInput({
    id: "decision-user-2026-07-01",
    dateKey: "2026-07-01",
    recovery,
    checkIn: checkInValue,
    caloriesConsumed: nutrition.caloriesConsumed,
    proteinConsumed: nutrition.proteinConsumed,
    caloriesTarget: 2_200,
    proteinTarget: 160,
    workoutName: "Full Body Strength",
    nowHour: 8,
    sourceEvent: "check_in",
  })
}

describe("V36 daily decision", () => {
  it("asks for a check-in when no real signal exists", () => {
    const result = decision(null)
    expect(result.action).toBe("recovery")
    expect(result.route).toBe("/dashboard?checkin=1")
    expect(result.actionLabelKey).toBe("decisionCheckIn")
    expect(result.confidenceLevel).toBe("low")
  })

  it("continues with a broad low-confidence plan after a manual check-in", () => {
    const result = decision(checkIn())
    expect(result.route).toBe("/workouts")
    expect(result.workoutSuggestion.intensity).toBe("controlled")
    expect(result.confidenceLevel).toBe("low")
    expect(result.reasons).toContain("recoveryHrvLearning")
  })

  it("prioritizes mobility when the check-in shows poor recovery", () => {
    const result = decision(checkIn({ sleepHours: 4, energy: 1, stress: 5, soreness: 5 }))
    expect(result.action).toBe("recovery")
    expect(result.route).toBe("/workouts?mode=mobility")
    expect(result.workoutSuggestion.intensity).toBe("recovery")
  })

  it("opens nutrition when the protein gap is the clearest action", () => {
    const result = decision(checkIn(), { caloriesConsumed: 1_200, proteinConsumed: 60 })
    expect(result.action).toBe("nutrition")
    expect(result.route).toBe("/nutrition")
    expect(result.foodGap.protein).toBe(100)
  })

  it("keeps alternatives distinct from the dominant route", () => {
    const result = decision(checkIn())
    expect(new Set(result.alternatives).size).toBe(result.alternatives.length)
    expect(result.alternatives).not.toContain(result.route)
  })

  it("blocks normal and recovery workouts when the check-in has an acute warning", () => {
    const bodyConcerns: BodyConcern[] = [{ id: "knee", region: "right_knee", symptom: "sharp_sudden_pain", intensity: 7, duration: "today", trend: "stable", suddenEvent: false, movementRestricted: false, visibleSwellingOrDeformity: false, numbnessOrWeakness: false }]
    const safetyAssessment = assessRecoverySafety({ bodyConcerns, urgentSignals: [] })
    const result = decision(checkIn({ bodyConcerns, urgentSignals: [], safetyAssessment }))
    expect(result.actionLabelKey).toBe("decisionPauseTraining")
    expect(result.route).toBe("/dashboard?checkin=1")
    expect(result.workoutSuggestion.durationMin).toBe(0)
    expect(result.alternatives).toEqual([])
  })

  it("keeps training available but excludes affected areas for ordinary soreness", () => {
    const bodyConcerns: BodyConcern[] = [{ id: "thigh", region: "right_front_thigh", symptom: "soreness", intensity: 3, duration: "today", trend: "stable", suddenEvent: false, movementRestricted: false, visibleSwellingOrDeformity: false, numbnessOrWeakness: false }]
    const safetyAssessment = assessRecoverySafety({ bodyConcerns, urgentSignals: [] })
    const result = decision(checkIn({ bodyConcerns, urgentSignals: [], safetyAssessment }))
    expect(result.workoutSuggestion.safetyDisposition).toBe("modify")
    expect(result.workoutSuggestion.excludedBodyRegions).toEqual(["right_front_thigh"])
    expect(result.reasons[0]).toBe("safetyAffectedAreasExcluded")
  })
})
