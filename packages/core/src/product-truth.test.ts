import { describe, expect, it } from "vitest"
import { createNutritionTodayV4 } from "./nutrition"
import { resolveProductCapabilities } from "./entitlements"
import { buildConnectionState, buildProductTruth, selectPrimaryRecommendation } from "./product-truth"
import type { EntitlementSnapshot, HealthSignalState, RecoveryStateV2 } from "./contracts"
import type { RankedRecommendation } from "./intelligence"

const entitlement: EntitlementSnapshot = {
  plan: "ultra",
  status: "active",
  cookbook: true,
  deviceSync: true,
  adaptiveMobility: true,
  aiRecipes: true,
}

const recovery: RecoveryStateV2 = {
  dateKey: "2026-07-19",
  readiness: 67,
  readinessRange: { low: 63, high: 71 },
  forecastRange: { low: 55, high: 72 },
  confidence: 0.7,
  confidenceLevel: "medium",
  inputCoverage: 0.8,
  freshness: "current",
  insufficientData: false,
  band: "balanced",
  baselineDays: 14,
  dataAgeHours: 1,
  reasons: ["reasonControlledTraining"],
  missingSignals: [],
  signalScores: { sleep: 0.7 },
}

function recommendation(id: string, rank: number, priorityScore: number): RankedRecommendation {
  return {
    id,
    triggerEvent: "bootstrap",
    category: "training",
    titleKey: `title-${id}`,
    summaryKey: `summary-${id}`,
    evidence: [],
    missingSignals: [],
    confidence: 0.7,
    relevance: 0.8,
    urgency: 0.7,
    actionability: 1,
    safety: false,
    state: "active",
    primaryAction: { id: `action-${id}`, route: "/workouts", labelKey: "open", requiresConfirmation: false },
    generatedAt: "2026-07-19T07:00:00.000Z",
    expiresAt: "2026-07-20T00:00:00.000Z",
    ruleVersion: "v47.1",
    priorityScore,
    rank,
  }
}

function signal(key: HealthSignalState["key"], status: HealthSignalState["status"]): HealthSignalState {
  const units: Record<HealthSignalState["key"], HealthSignalState["unit"]> = {
    sleep: "min", hrv: "ms", restingHeartRate: "bpm", steps: "steps", activeEnergy: "kcal", weight: "kg", workouts: "sessions",
  }
  return { key, status, value: status === "current" ? 1 : null, unit: units[key], source: "health_connect", updatedAt: null, ageHours: null, repairAction: status === "permission_required" ? "grant_permission" : null }
}

describe("canonical product truth", () => {
  it("selects the active primary recommendation by stable rank", () => {
    const first = recommendation("first", 1, 800)
    const second = recommendation("second", 2, 900)
    expect(selectPrimaryRecommendation([second, first])).toBe(first)
  })

  it("keeps recommendation content and action on the same canonical instance", () => {
    const primary = recommendation("primary", 1, 900)
    const truth = buildProductTruth({
      currentUser: { id: "user-1", displayName: "Furkan" },
      profile: { locale: "de" },
      locale: "de",
      capabilities: resolveProductCapabilities(entitlement),
      entitlement,
      nutritionToday: createNutritionTodayV4({ calories: 0, protein: 0, carbs: 0, fat: 0 }, { calories: 2200, protein: 150, carbs: 240, fat: 70 }, [], "2026-07-19T08:00:00.000Z"),
      currentCheckin: { id: "checkin-1" },
      currentWorkout: { id: "workout-1" },
      readiness: recovery,
      recommendations: [primary],
      healthSignals: [signal("sleep", "current")],
      lastUpdatedAt: "2026-07-19T08:00:00.000Z",
    })

    expect(truth.recommendation).toBe(primary)
    expect(truth.recommendation?.primaryAction).toBe(primary.primaryAction)
    expect(truth.readiness).toBe(recovery)
    expect(truth.currentCheckin).toEqual({ id: "checkin-1" })
    expect(truth.currentWorkout).toEqual({ id: "workout-1" })
  })

  it("separates permission, freshness, missing data, and sync errors", () => {
    const connection = buildConnectionState([
      signal("sleep", "current"),
      signal("hrv", "permission_required"),
      signal("steps", "stale"),
      signal("activeEnergy", "missing"),
    ])
    expect(connection).toMatchObject({
      status: "permission_required",
      currentSignals: 1,
      permissionRequiredSignals: 1,
      staleSignals: 1,
      missingSignals: 1,
    })
  })

  it("never reports a current connection without current data", () => {
    expect(buildConnectionState([signal("sleep", "stale"), signal("hrv", "missing")]).status).toBe("stale")
    expect(buildConnectionState([signal("sleep", "missing")]).status).toBe("missing")
  })

  it("defaults unsupported locales to English and keeps runtime notification permission unknown", () => {
    const truth = buildProductTruth({
      currentUser: { id: "user-1" },
      profile: null,
      locale: "fr",
      capabilities: resolveProductCapabilities(entitlement),
      entitlement,
      nutritionToday: createNutritionTodayV4({ calories: 0, protein: 0, carbs: 0, fat: 0 }, { calories: 0, protein: 0, carbs: 0, fat: 0 }, [], "2026-07-19T08:00:00.000Z"),
      currentCheckin: null,
      currentWorkout: null,
      readiness: null,
      recommendations: [],
      healthSignals: [],
      notificationState: { morningBriefingEnabled: true, morningBriefingTime: "07:30" },
      lastUpdatedAt: "2026-07-19T08:00:00.000Z",
    })
    expect(truth.locale).toBe("en")
    expect(truth.notificationState).toEqual({ morningBriefingEnabled: true, morningBriefingTime: "07:30", runtimePermission: "unknown" })
  })
})
