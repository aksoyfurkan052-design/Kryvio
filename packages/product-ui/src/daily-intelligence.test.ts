import { describe, expect, it } from "vitest"
import {
  buildProductTruth,
  createDayContext,
  createNutritionTodayV4,
  localizedWorkoutName,
  resolveProductCapabilities,
  type DashboardViewModel,
  type EntitlementSnapshot,
  type HealthSignalState,
  type IntelligenceActivityItem,
  type PlanAdjustment,
  type RankedRecommendation,
  type RecoveryStateV2,
} from "@kryvio/core"
import {
  MORNING_BRIEFING_VERSION,
  buildDailyIntelligenceView,
  createBriefingReceipt,
  hasUnseenBriefingPreparation,
  parseBriefingReceipt,
  recommendationVersion,
  resolveBriefingPresentationMode,
  shouldPresentBriefing,
} from "./daily-intelligence"
import { dailyCopy } from "./daily-copy"

const entitlement: EntitlementSnapshot = {
  plan: "ultra",
  status: "active",
  cookbook: true,
  deviceSync: true,
  adaptiveMobility: true,
  aiRecipes: true,
}

const recovery: RecoveryStateV2 = {
  dateKey: "2026-07-20",
  readiness: 64,
  readinessRange: { low: 58, high: 70 },
  forecastRange: { low: 56, high: 72 },
  confidence: 0.82,
  confidenceLevel: "high",
  inputCoverage: 0.64,
  freshness: "current",
  insufficientData: false,
  band: "balanced",
  baselineDays: 14,
  dataAgeHours: 1,
  reasons: ["reasonControlledTraining"],
  missingSignals: ["hrv"],
  signalScores: { sleep: 0.5 },
}

function recommendation(overrides: Partial<RankedRecommendation> = {}): RankedRecommendation {
  return {
    id: "rec-1",
    triggerEvent: "health_sync",
    category: "training",
    titleKey: "decisionTrain",
    summaryKey: "reasonControlledTraining",
    evidence: [{ signal: "sleep", value: 405, unit: "min", direction: "limiting", summaryKey: "sleep", source: "health_connect", measuredAt: "2026-07-20T05:50:00.000Z" }],
    missingSignals: ["hrv"],
    confidence: 0.74,
    relevance: 1,
    urgency: 0.8,
    actionability: 1,
    safety: false,
    state: "active",
    primaryAction: { id: "open_training", route: "/workouts", labelKey: "decisionTrain", requiresConfirmation: false },
    generatedAt: "2026-07-20T06:00:00.000Z",
    expiresAt: "2026-07-21T00:00:00.000Z",
    ruleVersion: "v47.1",
    priorityScore: 1000,
    rank: 1,
    ...overrides,
  }
}

function signal(key: HealthSignalState["key"], status: HealthSignalState["status"], value: number | null): HealthSignalState {
  const units: Record<HealthSignalState["key"], HealthSignalState["unit"]> = {
    sleep: "min", hrv: "ms", restingHeartRate: "bpm", steps: "steps", activeEnergy: "kcal", weight: "kg", workouts: "sessions",
  }
  return {
    key,
    status,
    value,
    unit: units[key],
    source: status === "missing" ? null : "health_connect",
    updatedAt: value === null ? null : "2026-07-20T06:00:00.000Z",
    ageHours: status === "stale" ? 9 : status === "current" ? 1 : null,
    repairAction: status === "current" ? null : status === "permission_required" ? "grant_permission" : "sync_now",
  }
}

function truth(input: { locale?: "en" | "de" | "tr"; displayName?: string | null; recommendation?: RankedRecommendation | null; recovery?: RecoveryStateV2 | null; checkin?: Record<string, unknown> | null; currentWorkout?: Record<string, unknown> | null; plan?: EntitlementSnapshot["plan"]; planAdjustments?: PlanAdjustment[]; healthSignals?: HealthSignalState[] } = {}) {
  const plan = input.plan ?? "ultra"
  const planEntitlement = { ...entitlement, plan }
  return buildProductTruth({
    dayContext: createDayContext({ explicitDayKey: "2026-07-20", timeZone: "Europe/Vienna" }),
    currentUser: { id: "user-1", displayName: input.displayName === undefined ? "Furkan Aksoy" : input.displayName },
    profile: { locale: input.locale ?? "de" },
    locale: input.locale ?? "de",
    capabilities: resolveProductCapabilities(planEntitlement),
    entitlement: planEntitlement,
    nutritionToday: createNutritionTodayV4({ calories: 1700, protein: 122, carbs: 180, fat: 55 }, { calories: 2300, protein: 150, carbs: 250, fat: 70 }, [], "2026-07-20T06:00:00.000Z"),
    currentCheckin: input.checkin === undefined ? { id: "checkin-1" } : input.checkin,
    currentWorkout: input.currentWorkout ?? null,
    readiness: input.recovery === undefined ? recovery : input.recovery,
    recommendations: input.recommendation === null ? [] : [input.recommendation ?? recommendation()],
    planAdjustments: input.planAdjustments ?? [],
    healthSignals: input.healthSignals ?? [
      signal("sleep", "current", 405),
      signal("hrv", "missing", null),
      signal("restingHeartRate", "stale", 58),
      signal("steps", "current", 2400),
    ],
    notificationState: { morningBriefingEnabled: true, morningBriefingTime: "07:30", runtimePermission: "granted" },
    lastUpdatedAt: "2026-07-20T06:05:00.000Z",
  })
}

function dashboardWithPlan(name: string): DashboardViewModel {
  return {
    decision: null,
    recovery,
    healthSignals: [],
    calories: { consumed: 1700, target: 2300, remaining: 600 },
    macros: {
      protein: { consumed: 122, target: 150, remaining: 28 },
      carbs: { consumed: 180, target: 250, remaining: 70 },
      fat: { consumed: 55, target: 70, remaining: 15 },
    },
    nextWorkout: { id: "starter-user-1", name, durationMinutes: 40, route: "/workouts" },
    habits: { checkIn: true, nutritionLogged: true, trainingCompleted: false, supplementsCompleted: 0, supplementsTotal: 0 },
  }
}

describe("daily intelligence view", () => {
  it("uses the user's local time for the greeting and handles a missing name", () => {
    expect(buildDailyIntelligenceView({ truth: truth(), now: "2026-07-20T05:30:00.000Z" }).greeting).toBe("Guten Morgen, Furkan.")
    expect(buildDailyIntelligenceView({ truth: truth({ displayName: null }), now: "2026-07-20T17:30:00.000Z" }).greeting).toBe("Guten Abend.")
    expect(buildDailyIntelligenceView({ truth: truth({ locale: "en" }), now: "2026-07-20T11:30:00.000Z" }).greeting).toBe("Good afternoon, Furkan.")
    expect(buildDailyIntelligenceView({ truth: truth({ locale: "tr" }), now: "2026-07-20T17:30:00.000Z" }).greeting).toBe("İyi akşamlar, Furkan.")
  })

  it("uses the same localized system plan display name on Today and Training", () => {
    const template = { id: "starter-user-1", name: "Kryvio Ganzkörper Einstieg", source: "onboarding" }
    const today = buildDailyIntelligenceView({
      truth: truth({ locale: "tr" }),
      dashboard: dashboardWithPlan(template.name),
      workoutTemplates: [template],
    })
    const todayTrainingName = today.dailyPlan.find((row) => row.id === "training")?.status
    expect(todayTrainingName).toBe("Kryvio Tüm Vücut Başlangıç")
    expect(todayTrainingName).toBe(localizedWorkoutName(template, "tr"))
  })

  it("uses one presentation locale for the full view while Product Truth refreshes", () => {
    const template = { id: "starter-user-1", name: "Kryvio Full Body Starter", source: "onboarding" }
    const serverTruth = truth({ locale: "tr" })
    const today = buildDailyIntelligenceView({
      truth: serverTruth,
      presentationLocale: "de",
      dashboard: dashboardWithPlan(template.name),
      workoutTemplates: [template],
      workoutDisplayLocale: "de",
    })

    expect(today.locale).toBe("de")
    expect(today.greeting).toBe("Guten Morgen, Furkan.")
    expect(today.decision).toMatchObject({ title: "Trainiere heute kontrolliert.", actionLabel: "Training ansehen" })
    expect(today.evidence.confidenceLabel).toBe(dailyCopy("de").confidenceLevels.medium)
    expect(today.dailyPlan.find((row) => row.id === "training")?.status).toBe("Kryvio Ganzkörper-Einstieg")
    expect(serverTruth.locale).toBe("tr")
    expect(template.name).toBe("Kryvio Full Body Starter")
  })

  it("localizes an active starter session without changing its stored name", () => {
    const session = { id: "workout-1", templateId: "starter-user-1", name: "Kryvio Ganzkörper Einstieg", source: "template" }
    const view = buildDailyIntelligenceView({ truth: truth({ locale: "en", currentWorkout: session }) })
    expect(view.dailyPlan.find((row) => row.id === "training")?.status).toBe("Kryvio Full Body Starter")
    expect(session.name).toBe("Kryvio Ganzkörper Einstieg")
  })

  it("keeps decision title, reason, evidence, version and confidence on one recommendation", () => {
    const view = buildDailyIntelligenceView({ truth: truth() })
    expect(view.decision).toMatchObject({ recommendationId: "rec-1", title: "Trainiere heute kontrolliert.", route: "/workouts" })
    expect(view.evidence.recommendationId).toBe(view.decision.recommendationId)
    expect(view.evidence.recommendationVersion).toBe(view.decision.recommendationVersion)
    expect(view.evidence.reason).toBe(view.decision.reason)
    expect(view.evidence.confidence).toBe(view.readiness.confidence)
    expect(view.evidence.confidence).toBe("medium")
    expect(view.evidence.evidence[0]?.value).not.toContain("405")
  })

  it("does not expose exact or 100-percent confidence and preserves stale signals", () => {
    const view = buildDailyIntelligenceView({ truth: truth() })
    expect(view.evidence.confidenceLabel).toBe("Mittel")
    expect(JSON.stringify(view)).not.toContain("100%")
    expect(view.primarySignals.find((item) => item.key === "restingHeartRate")?.freshness).toContain("Stunde")
  })

  it("separates permission attention, available data, and evidence coverage", () => {
    const view = buildDailyIntelligenceView({ truth: truth() })
    expect(view.evidence.permissionAttention).toBe(0)
    expect(view.evidence.availableSignals).toBe(3)
    expect(view.evidence.usedSignals).toBe(1)
  })

  it("presents technical evidence sources as localized product copy", () => {
    const nutritionEvidence = recommendation({
      category: "nutrition",
      titleKey: "decisionFuel",
      summaryKey: "reasonNutritionGap",
      evidence: [{ signal: "protein", value: 180, unit: "g", direction: "limiting", summaryKey: "nutritionProteinGapEvidence", source: "meal_log", measuredAt: null }],
      primaryAction: { id: "open_nutrition", route: "/nutrition", labelKey: "decisionFuel", requiresConfirmation: false },
    })
    const view = buildDailyIntelligenceView({ truth: truth({ locale: "en", recommendation: nutritionEvidence }) })

    expect(view.evidence.evidence[0]?.detail).toContain("Meal log")
    expect(view.evidence.evidence[0]?.detail).not.toContain("meal_log")

    const signalView = buildDailyIntelligenceView({ truth: truth({ locale: "de" }) })
    const signals = [...signalView.primarySignals, ...signalView.secondarySignals]
    expect(signals.find((signal) => signal.key === "steps")?.source).toBe("Health Connect")
    expect(JSON.stringify(signals)).not.toContain("health_connect")
  })

  it("keeps a Nutrition recommendation scoped to meal evidence instead of unrelated missing HRV", () => {
    const nutritionEvidence = recommendation({
      category: "nutrition",
      titleKey: "decisionFuel",
      summaryKey: "reasonNutritionGap",
      evidence: [{ signal: "protein", value: 28, unit: "g", direction: "limiting", summaryKey: "nutritionProteinGapEvidence", source: "meal_log", measuredAt: null }],
      missingSignals: [],
      confidence: 0.9,
      primaryAction: { id: "open_nutrition", route: "/nutrition", labelKey: "decisionFuel", requiresConfirmation: false },
    })
    const view = buildDailyIntelligenceView({ truth: truth({
      locale: "en",
      recommendation: nutritionEvidence,
      healthSignals: [
        signal("sleep", "current", 420),
        signal("hrv", "missing", null),
        signal("restingHeartRate", "current", 54),
      ],
    }) })

    expect(view.evidence.category).toBe("nutrition")
    expect(view.evidence.evidence.map((row) => row.key)).toEqual(["protein"])
    expect(view.evidence.missing.map((row) => row.key)).not.toContain("hrv")
    expect(view.evidence.unused.map((row) => row.key)).toEqual(["sleep", "restingHeartRate"])
    expect(JSON.stringify(view.evidence.unused)).not.toContain('"key":"hrv"')
  })

  it("keeps relevant missing HRV and stale evidence attached to a Recovery recommendation", () => {
    const recoveryRecommendation = recommendation({
      category: "recovery",
      titleKey: "decisionRecovery",
      summaryKey: "reasonRecoveryPriority",
      evidence: [{ signal: "sleep", value: 330, unit: "min", direction: "limiting", summaryKey: "sleep", source: "health_connect", measuredAt: "2026-07-19T21:00:00.000Z" }],
      missingSignals: ["hrv"],
      primaryAction: { id: "open_recovery", route: "/recovery", labelKey: "decisionRecovery", requiresConfirmation: false },
    })
    const view = buildDailyIntelligenceView({ truth: truth({
      locale: "en",
      recommendation: recoveryRecommendation,
      healthSignals: [
        signal("sleep", "stale", 330),
        signal("hrv", "missing", null),
        signal("restingHeartRate", "current", 54),
      ],
    }) })

    expect(view.evidence.evidence[0]).toMatchObject({ key: "sleep", status: "limiting" })
    expect(view.evidence.evidence[0]?.detail).toContain("Stale")
    expect(view.evidence.missing[0]).toMatchObject({ key: "hrv", status: "missing" })
    expect(view.evidence.unused.map((row) => row.key)).toEqual(["restingHeartRate"])
  })

  it("keeps Training evidence canonical and maps low, medium, and high without percentages", () => {
    const completeRecovery: RecoveryStateV2 = {
      ...recovery,
      confidence: 0.95,
      inputCoverage: 1,
      freshness: "current",
      insufficientData: false,
      missingSignals: [],
    }
    const healthSignals = [
      signal("sleep", "current", 420),
      signal("hrv", "current", 62),
      signal("restingHeartRate", "current", 54),
    ]
    const expected = [
      { value: 0.2, level: "low" },
      { value: 0.6, level: "medium" },
      { value: 0.9, level: "high" },
    ] as const

    for (const item of expected) {
      const trainingRecommendation = recommendation({
        evidence: [{ signal: "hrv", value: 62, unit: "ms", direction: "supporting", summaryKey: "hrv", source: "health_connect", measuredAt: "2026-07-20T05:30:00.000Z" }],
        missingSignals: [],
        confidence: item.value,
      })
      const view = buildDailyIntelligenceView({ truth: truth({ locale: "en", recommendation: trainingRecommendation, recovery: completeRecovery, healthSignals }) })
      expect(view.evidence.category).toBe("training")
      expect(view.evidence.evidence.map((row) => row.key)).toEqual(["hrv"])
      expect(view.evidence.confidence).toBe(item.level)
      expect(view.evidence.confidenceLabel).toBe(dailyCopy("en").confidenceLevels[item.level])
      expect(view.evidence.confidenceLabel).not.toContain("%")
    }
  })

  it("keeps Recovery drivers tied to real health signals instead of the global decision category", () => {
    const nutritionEvidence = recommendation({
      category: "nutrition",
      titleKey: "decisionFuel",
      summaryKey: "reasonNutritionGap",
      evidence: [{ signal: "protein", value: 180, unit: "g", direction: "limiting", summaryKey: "nutritionProteinGapEvidence", source: "meal_log", measuredAt: null }],
      primaryAction: { id: "open_nutrition", route: "/nutrition", labelKey: "decisionFuel", requiresConfirmation: false },
    })
    const view = buildDailyIntelligenceView({ truth: truth({ recommendation: nutritionEvidence }) })

    expect(view.recoveryDrivers.map((row) => row.key)).toEqual(["sleep", "hrv", "restingHeartRate"])
    expect(view.recoveryDrivers.find((row) => row.key === "hrv")).toMatchObject({ status: "missing", repairAction: "sync_now" })
    expect(view.recoveryDrivers.map((row) => row.key)).not.toContain("protein")
  })

  it("builds one canonical Coach reference from the same visible daily snapshot", () => {
    const view = buildDailyIntelligenceView({ truth: truth({ locale: "en" }), dashboard: dashboardWithPlan("Full Body") })
    expect(view.coachContextRef).toEqual({
      dayKey: view.dayKey,
      decisionId: view.decision.recommendationId,
      decisionVersion: view.decision.recommendationVersion,
      decisionConfidence: view.evidence.confidence,
      readinessScore: view.readiness.score,
      readinessRange: { low: view.readiness.rangeMin, high: view.readiness.rangeMax },
      readinessConfidence: view.readiness.confidence,
      missingEvidenceKeys: ["hrv"],
      trainingStatus: "planned",
      nutritionRemaining: { calories: 600, protein: 28 },
      planAdjustmentPrepared: false,
    })
  })

  it("does not promote a Nutrition decision as the Recovery action", () => {
    const nutritionEvidence = recommendation({
      category: "nutrition",
      titleKey: "decisionFuel",
      summaryKey: "reasonNutritionGap",
      evidence: [{ signal: "protein", value: 180, unit: "g", direction: "limiting", summaryKey: "nutritionProteinGapEvidence", source: "meal_log", measuredAt: null }],
      primaryAction: { id: "open_nutrition", route: "/nutrition", labelKey: "decisionFuel", requiresConfirmation: false },
    })
    const nutritionView = buildDailyIntelligenceView({ truth: truth({ locale: "en", recommendation: nutritionEvidence }) })
    const trainingView = buildDailyIntelligenceView({ truth: truth({ locale: "en" }) })

    expect(nutritionView.recoveryHero).toMatchObject({
      recommendationTitle: "Train as planned, but keep intensity controlled.",
      actionLabel: null,
      route: null,
      usesDailyDecision: false,
    })
    expect(JSON.stringify(nutritionView.recoveryHero)).not.toContain("protein")
    expect(trainingView.recoveryHero).toMatchObject({
      recommendationTitle: "Train with control today.",
      actionLabel: "View training",
      route: "/workouts",
      usesDailyDecision: true,
    })
  })

  it("formats data-basis signal counts naturally in every locale", () => {
    expect(dailyCopy("en").usedSignalCount(1)).toBe("1 signal used")
    expect(dailyCopy("de").usedSignalCount(2)).toBe("2 Signale verwendet")
    expect(dailyCopy("tr").usedSignalCount(3)).toBe("3 sinyal kullanıldı")
    expect(dailyCopy("de").currentData).toBe("Verfügbare Daten")
    expect(dailyCopy("en").loadingBody).not.toContain("Product Truth")
  })

  it("does not create Ultra preparation activity for Free", () => {
    const free = buildDailyIntelligenceView({ truth: truth({ plan: "free" }), intelligenceActivity: [{
      id: "recommendation:rec-1", kind: "recommendation", trigger: "health_sync", occurredAt: "2026-07-20T06:00:00.000Z", titleKey: "decisionTrain", summaryKey: "reasonControlledTraining", category: "training", evidence: [], missingSignals: [], confidence: 0.7, action: null, area: null, state: "active", reversible: false,
    }] })
    expect(free.adaptiveExperience).toBe(false)
    expect(free.prepared).toEqual([])
  })

  it("deduplicates a canonical plan adjustment and its matching activity event", () => {
    const adjustment: PlanAdjustment = {
      id: "adjustment-1",
      recommendationId: "rec-1",
      area: "workout_volume",
      previousValue: 12,
      proposedValue: 9,
      reasonKeys: ["reasonControlledTraining"],
      source: "rule",
      status: "accepted",
      requiresConfirmation: true,
      reversible: true,
      createdAt: "2026-07-20T06:01:00.000Z",
      resolvedAt: "2026-07-20T06:02:00.000Z",
    }
    const activity: IntelligenceActivityItem = {
      id: "adjustment:adjustment-1",
      kind: "plan_adjustment",
      trigger: "check_in",
      occurredAt: "2026-07-20T06:02:00.000Z",
      titleKey: "activityAdjustment.workout_volume",
      summaryKey: "reasonControlledTraining",
      category: null,
      evidence: [],
      missingSignals: [],
      confidence: null,
      action: null,
      area: "workout_volume",
      state: "accepted",
      reversible: true,
    }
    const view = buildDailyIntelligenceView({ truth: truth({ planAdjustments: [adjustment] }), intelligenceActivity: [activity] })
    expect(view.prepared).toHaveLength(1)
    expect(view.prepared[0]?.id).toContain("adjustment-1")
  })

  it("only creates preparation steps backed by loaded Product Truth fields", () => {
    const view = buildDailyIntelligenceView({ truth: truth({ checkin: null, recovery: null, recommendation: null }) })
    expect(view.preparationSteps.map((item) => item.id)).toEqual(["health", "nutrition"])
    expect(view.preparationSteps).toHaveLength(2)
    expect(view.preparationSteps[0]).toMatchObject({ state: "attention", detail: dailyCopy("de").staleTitle })
  })

  it("offers at most one optional briefing question", () => {
    const view = buildDailyIntelligenceView({ truth: truth({ checkin: null }), questionDismissed: false })
    expect(view.briefingQuestion?.route).toBe("/recovery?checkin=1")
    expect(buildDailyIntelligenceView({ truth: truth({ checkin: null }), questionDismissed: true }).briefingQuestion).toBeNull()
  })
})

describe("morning briefing receipt", () => {
  const version = recommendationVersion(recommendation())

  it("shows on the first meaningful opening, then not on every tab change", () => {
    expect(shouldPresentBriefing({ reason: "automatic", enabled: true, dayKey: "2026-07-20", recommendationVersion: version, receipt: null })).toBe(true)
    const receipt = createBriefingReceipt({ dayKey: "2026-07-20", recommendationVersion: version, action: "viewed", now: "2026-07-20T06:00:00.000Z" })
    expect(shouldPresentBriefing({ reason: "automatic", enabled: true, dayKey: "2026-07-20", recommendationVersion: version, receipt })).toBe(false)
  })

  it("uses full, compact, and genuine-update presentation without changing trigger persistence", () => {
    expect(resolveBriefingPresentationMode({ dayKey: "2026-07-20", receipt: null, significantPreparation: false })).toBe("full")
    const receipt = createBriefingReceipt({ dayKey: "2026-07-20", recommendationVersion: version, action: "viewed", now: "2026-07-20T06:00:00.000Z" })
    expect(resolveBriefingPresentationMode({ dayKey: "2026-07-20", receipt, significantPreparation: false })).toBe("compact")
    expect(resolveBriefingPresentationMode({ dayKey: "2026-07-20", receipt, significantPreparation: true })).toBe("update")
    expect(resolveBriefingPresentationMode({ dayKey: "2026-07-21", receipt, significantPreparation: false })).toBe("full")
  })

  it("resets for a new day or unseen recommendation version", () => {
    const receipt = createBriefingReceipt({ dayKey: "2026-07-20", recommendationVersion: version, action: "viewed" })
    expect(shouldPresentBriefing({ reason: "automatic", enabled: true, dayKey: "2026-07-21", recommendationVersion: version, receipt })).toBe(true)
    expect(shouldPresentBriefing({ reason: "automatic", enabled: true, dayKey: "2026-07-20", recommendationVersion: `${version}:new`, receipt })).toBe(false)
    expect(shouldPresentBriefing({ reason: "automatic", enabled: true, dayKey: "2026-07-20", recommendationVersion: `${version}:new`, receipt, significantPreparation: true })).toBe(true)
  })

  it("treats only preparation after the last view as unseen", () => {
    const receipt = createBriefingReceipt({ dayKey: "2026-07-20", recommendationVersion: version, action: "viewed", now: "2026-07-20T08:00:00.000Z" })
    const prepared = [{ id: "prepared-1", title: "Prepared", detail: "Prepared", occurredAt: "2026-07-20T07:00:00.000Z", route: null, reopensBriefing: true }]
    expect(hasUnseenBriefingPreparation(prepared, receipt)).toBe(false)
    expect(hasUnseenBriefingPreparation([{ ...prepared[0], occurredAt: "2026-07-20T09:00:00.000Z" }], receipt)).toBe(true)
  })

  it("keeps refreshed weekly reports visible without reopening a skipped briefing", () => {
    const receipt = createBriefingReceipt({ dayKey: "2026-07-20", recommendationVersion: version, action: "skipped", now: "2026-07-20T08:00:00.000Z" })
    const weeklyReview = [{ id: "weekly-1", title: "Weekly review", detail: "Prepared", occurredAt: "2026-07-20T09:00:00.000Z", route: "/recovery?view=weekly", reopensBriefing: false }]
    expect(hasUnseenBriefingPreparation(weeklyReview, receipt)).toBe(false)
  })

  it("allows notification and explicit opening but never over an active workout", () => {
    const receipt = createBriefingReceipt({ dayKey: "2026-07-20", recommendationVersion: version, action: "skipped" })
    expect(shouldPresentBriefing({ reason: "notification", enabled: true, dayKey: "2026-07-20", recommendationVersion: version, receipt })).toBe(true)
    expect(shouldPresentBriefing({ reason: "explicit", enabled: false, dayKey: "2026-07-20", recommendationVersion: version, receipt })).toBe(true)
    expect(shouldPresentBriefing({ reason: "explicit", enabled: true, dayKey: "2026-07-20", recommendationVersion: version, receipt, activeWorkout: true })).toBe(false)
  })

  it("stores skip without blocking access and parses only the current contract", () => {
    const receipt = createBriefingReceipt({ dayKey: "2026-07-20", recommendationVersion: version, action: "skipped", now: "2026-07-20T06:00:00.000Z" })
    expect(receipt.skippedAt).toBe("2026-07-20T06:00:00.000Z")
    expect(parseBriefingReceipt(JSON.stringify(receipt))).toEqual(receipt)
    expect(parseBriefingReceipt(JSON.stringify({ ...receipt, briefingVersion: "old" }))).toBeNull()
    expect(receipt.briefingVersion).toBe(MORNING_BRIEFING_VERSION)
  })
})
