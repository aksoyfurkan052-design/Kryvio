import { describe, expect, it } from "vitest"
import type { MobileData } from "./api"
import { applyNativeHealthSync } from "./healthSyncState"
import type { NativeHealthSyncResult } from "./health"

const generatedAt = "2026-07-20T20:00:00.000Z"

describe("applyNativeHealthSync", () => {
  it("applies the verified replan response without rebuilding a second bootstrap", () => {
    const result = applyNativeHealthSync(currentData(), syncResult())

    expect(result?.healthSignals.find((signal) => signal.key === "steps")).toMatchObject({ status: "current", value: 1_200 })
    expect(result?.dashboard.recovery?.readinessRange).toEqual({ low: 52, high: 74 })
    expect(result?.dashboard.decision?.id).toBe("decision-2")
    expect(result?.truth).toMatchObject({ payloadVersion: 8, readiness: { readinessRange: { low: 52, high: 74 } } })
    expect(result?.truth.recommendation?.id).toBe("recommendation-2")
    expect(result?.recommendations[0]?.id).toBe(result?.truth.recommendation?.id)
  })

  it("requires a complete server refresh so callers can use the bootstrap fallback", () => {
    expect(applyNativeHealthSync(currentData(), { synced: 1, weightSynced: 0, queued: 0 })).toBeNull()
  })

  it("rejects a refresh without an active recommendation", () => {
    const result = syncResult()
    result.refresh!.intelligence.recommendations = []

    expect(applyNativeHealthSync(currentData(), result)).toBeNull()
  })
})

function currentData() {
  return {
    profile: { name: "Furkan", locale: "en" },
    entitlement: { plan: "ultra", status: "active", cookbook: true, deviceSync: true, adaptiveMobility: true, aiRecipes: true },
    capabilities: { adaptiveDailyDecision: true },
    nutritionToday: { version: 4, consumed: { calories: 0, protein: 0, carbs: 0, fat: 0 }, targets: { calories: 2_000, protein: 180, carbs: 200, fat: 70 }, remaining: { calories: 2_000, protein: 180, carbs: 200, fat: 70 }, micronutrients: [], coverage: 0, calculatedAt: generatedAt },
    checkIn: null,
    activeSession: null,
    workouts: [],
    healthHistory: [],
    recoveryHistory: [],
    decisions: [],
    weightHistory: [],
    device: null,
    devices: [],
    syncDiagnostics: [],
    energyExpenditure: null,
    activeEnergyFuel: { currentKcal: 0, capKcal: 600, source: "none" },
    dashboard: {
      decision: null,
      recovery: null,
      healthSignals: [],
      calories: { consumed: 0, target: 2_000, remaining: 2_000 },
      macros: {
        protein: { consumed: 0, target: 180, remaining: 180 },
        carbs: { consumed: 0, target: 200, remaining: 200 },
        fat: { consumed: 0, target: 70, remaining: 70 },
      },
      nextWorkout: null,
      habits: { checkIn: false, nutritionLogged: false, trainingCompleted: false, supplementsCompleted: 0, supplementsTotal: 0 },
    },
    recommendations: [],
    intelligenceActivity: [],
    weeklyIntelligence: null,
    truth: {
      payloadVersion: 8,
      dayContext: { dayKey: "2026-07-20", timeZone: "Europe/Vienna", startAt: "2026-07-19T22:00:00.000Z", endAt: "2026-07-20T22:00:00.000Z", generatedAt },
      currentUser: { id: "user-1", displayName: "Furkan" },
      profile: { name: "Furkan", locale: "en" },
      locale: "en",
      capabilities: { adaptiveDailyDecision: true },
      currentPlan: "ultra",
      subscriptionState: "active",
      nutritionToday: { version: 4, consumed: { calories: 0, protein: 0, carbs: 0, fat: 0 }, targets: { calories: 2_000, protein: 180, carbs: 200, fat: 70 }, remaining: { calories: 2_000, protein: 180, carbs: 200, fat: 70 }, micronutrients: [], coverage: 0, calculatedAt: generatedAt },
      currentCheckin: null,
      currentWorkout: null,
      readiness: null,
      recommendation: null,
      planAdjustments: [],
      importantSignals: [],
      connectionState: { status: "missing", signalCount: 0, currentSignals: 0, staleSignals: 0, missingSignals: 0, permissionRequiredSignals: 0, errorSignals: 0, sync: [] },
      notificationState: { morningBriefingEnabled: true, morningBriefingTime: "07:30", runtimePermission: "granted" },
      lastUpdatedAt: generatedAt,
    },
  } as unknown as MobileData
}

function syncResult(): NativeHealthSyncResult {
  return {
    synced: 1,
    weightSynced: 0,
    queued: 0,
    submittedSummaries: [{
      dateKey: "2026-07-20",
      source: "health_connect",
      sourceRecordId: "summary-1",
      timezone: "Europe/Vienna",
      steps: 1_200,
      activeEnergyKcal: 170,
      sleepMinutes: 285,
      deepSleepMinutes: 45,
      remSleepMinutes: 60,
      hrvMs: null,
      hrvMethod: "rmssd",
      restingHeartRate: 60,
      workoutLoad: 0,
      coverage: 0.6,
      sourceUpdatedAt: generatedAt,
    }],
    device: {
      provider: "health_connect",
      platform: "android",
      permissionStatus: { sleep: "granted", steps: "granted", calories: "granted", heartRateVariability: "granted", restingHeartRate: "granted" },
      measurementMethods: { hrv: "rmssd", aggregation: "daily_preferred_source" },
    },
    refresh: {
      generatedAt,
      recovery: {
        dateKey: "2026-07-20",
        readiness: 63,
        readinessRange: { low: 52, high: 74 },
        forecastRange: null,
        confidence: 0.64,
        confidenceLevel: "medium",
        inputCoverage: 0.6,
        freshness: "current",
        insufficientData: false,
        band: "balanced",
        baselineDays: 12,
        dataAgeHours: 0,
        reasons: ["sleep_support"],
        missingSignals: ["hrv"],
        signalScores: { sleep: 70 },
      },
      decision: {
        id: "decision-2",
        dateKey: "2026-07-20",
        action: "nutrition",
        actionLabelKey: "decisionFuel",
        route: "/nutrition",
        reasons: ["protein_gap"],
        alternatives: [],
        confidence: 0.64,
        confidenceLevel: "medium",
        generatedAt,
      },
      intelligence: {
        event: "health_sync",
        refreshedScopes: ["recovery", "decision"],
        recommendations: [{
          id: "recommendation-2",
          triggerEvent: "health_sync",
          category: "nutrition",
          titleKey: "decisionFuel",
          summaryKey: "reasonNutritionGap",
          evidence: [{ signal: "protein", value: 180, unit: "g", direction: "limiting", summaryKey: "reasonNutritionGap", source: "meal_log", measuredAt: generatedAt }],
          missingSignals: ["hrv"],
          confidence: 0.64,
          relevance: 1,
          urgency: 0.8,
          actionability: 1,
          safety: false,
          state: "active",
          primaryAction: { id: "open_nutrition", route: "/nutrition", labelKey: "decisionFuel", requiresConfirmation: false },
          generatedAt,
          expiresAt: "2026-07-21T20:00:00.000Z",
          ruleVersion: "v47.1",
          priorityScore: 800,
          rank: 1,
        }],
        primaryRecommendation: null,
        weeklyReview: null,
        activity: [],
        generatedAt,
        idempotentReplay: false,
      },
      energyExpenditure: null,
    },
  }
}
