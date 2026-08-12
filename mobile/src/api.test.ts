import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import type { Session } from "@supabase/supabase-js"
import { dayKeyAt } from "@kryvio/core"

vi.mock("./runtime", () => ({ apiBase: () => "https://kryvio.example", apiPlatform: () => "android" }))
vi.mock("./supabase", () => ({ supabase: null }))
vi.mock("./offline", () => ({ persistOrQueue: vi.fn() }))
vi.mock("./qaTestClock", () => ({
  qaNowForUser: vi.fn(async () => new Date()),
  qaRequestHeadersForUser: vi.fn(async () => ({})),
}))

import { loadMobileData, resolveMobilePostWorkoutReview, saveMobileCheckIn, scanFood, updateWorkout } from "./api"
import { persistOrQueue } from "./offline"
import { qaNowForUser, qaRequestHeadersForUser } from "./qaTestClock"

const session = { access_token: "aal2-token", user: { id: "user-1" } } as Session

describe("mobile bootstrap errors", () => {
  beforeEach(() => {
    vi.stubGlobal("window", globalThis)
    vi.stubGlobal("navigator", { onLine: true })
    vi.mocked(persistOrQueue).mockReset()
    vi.mocked(qaNowForUser).mockImplementation(async () => new Date())
    vi.mocked(qaRequestHeadersForUser).mockResolvedValue({})
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it.each([
    [401, "unauthorized"],
    [403, "beta_access_required"],
    [500, "server_error"],
  ])("turns HTTP %s into a typed %s error", async (status, code) => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ error: "request_failed" }), { status, headers: { "Content-Type": "application/json" } }))
    vi.stubGlobal("fetch", fetchMock)
    await expect(loadMobileData(session)).rejects.toMatchObject({ name: "MobileBootstrapError", code, status })
    expect(fetchMock).toHaveBeenCalledWith("https://kryvio.example/api/app/bootstrap", expect.objectContaining({
      headers: expect.objectContaining({ "X-Kryvio-Platform": "android" }),
    }))
  })

  it("distinguishes an offline request failure", async () => {
    vi.stubGlobal("navigator", { onLine: false })
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("network unavailable")))
    await expect(loadMobileData(session)).rejects.toMatchObject({ name: "MobileBootstrapError", code: "offline", retryable: true })
  })

  it("adds a persisted QA clock only to the Preview bootstrap request", async () => {
    vi.mocked(qaRequestHeadersForUser).mockResolvedValue({ "X-Kryvio-Test-Now": "2026-07-28T00:02:00.000Z" })
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ error: "unauthorized" }), {
      status: 401,
      headers: { "Content-Type": "application/json" },
    }))
    vi.stubGlobal("fetch", fetchMock)

    await expect(loadMobileData(session)).rejects.toMatchObject({ code: "unauthorized" })
    expect(new Headers(fetchMock.mock.calls[0]?.[1]?.headers).get("X-Kryvio-Test-Now")).toBe("2026-07-28T00:02:00.000Z")
  })

  it("aborts a hanging bootstrap after twelve seconds", async () => {
    vi.useFakeTimers()
    vi.stubGlobal("fetch", vi.fn((_url: string, init?: RequestInit) => new Promise((_resolve, reject) => {
      init?.signal?.addEventListener("abort", () => reject(new DOMException("aborted", "AbortError")))
    })))
    const operation = loadMobileData(session)
    const assertion = expect(operation).rejects.toMatchObject({ name: "MobileBootstrapError", code: "timeout", retryable: true })
    await vi.advanceTimersByTimeAsync(12_000)
    await assertion
  })

  it("uses the canonical V8 product truth without rebuilding a recommendation", async () => {
    const recommendation = {
      id: "recommendation-1", triggerEvent: "bootstrap", category: "training", titleKey: "decisionTrain", summaryKey: "reasonControlledTraining",
      evidence: [], missingSignals: [], confidence: 0.7, relevance: 0.8, urgency: 0.7, actionability: 1, safety: false, state: "active",
      primaryAction: { id: "open_training", route: "/workouts", labelKey: "open", requiresConfirmation: false }, generatedAt: "2026-07-19T08:00:00.000Z",
      expiresAt: "2026-07-20T00:00:00.000Z", ruleVersion: "v47.1", priorityScore: 800, rank: 1,
    }
    const entitlement = { plan: "ultra", status: "active", cookbook: true, deviceSync: true, adaptiveMobility: true, aiRecipes: true }
    const nutritionToday = {
      version: 4, consumed: { calories: 500, protein: 40, carbs: 50, fat: 15 }, targets: { calories: 2200, protein: 150, carbs: 240, fat: 70 },
      remaining: { calories: 1700, protein: 110, carbs: 190, fat: 55 }, micronutrients: [], micronutrientCoverage: 0, updatedAt: "2026-07-19T08:00:00.000Z",
    }
    const truth = {
      payloadVersion: 8, currentUser: { id: "user-1", displayName: "QA User" }, profile: null, locale: "en", capabilities: {}, currentPlan: "ultra",
      subscriptionState: "active", nutritionToday, currentCheckin: null, currentWorkout: null, readiness: null, recommendation, planAdjustments: [], importantSignals: [],
      connectionState: { status: "missing", signalCount: 0, currentSignals: 0, staleSignals: 0, missingSignals: 0, permissionRequiredSignals: 0, errorSignals: 0, sync: [] },
      notificationState: { morningBriefingEnabled: false, morningBriefingTime: null, runtimePermission: "unknown" }, lastUpdatedAt: "2026-07-19T08:00:00.000Z",
    }
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify({
      version: 8, generatedAt: truth.lastUpdatedAt, profile: null, settings: { locale: "en" }, entitlement, betaAccess: { granted: true, status: "owner", plan: "ultra", source: "owner" },
      exerciseMedia: [], meals: [], mealHistory: [], templates: [], workouts: [], activeSession: null, health: null, healthHistory: [], recovery: null, recoveryHistory: [],
      checkIn: null, checkIns: [], decision: null, decisions: [], device: null, devices: [], coachProposals: [], weeklyReview: { workouts: 0, mealsLogged: 0, checkIns: 0, consistency: 0, focus: "connect_health" },
      betaReview: { eligible: false, day: 0, completed: false }, starter: { required: true, templateCreated: false, nextAction: "connect_health" }, nutritionToday, truth,
    }), { status: 200, headers: { "Content-Type": "application/json" } })))

    const data = await loadMobileData(session)
    expect(data.truth.recommendation).toEqual(recommendation)
    expect(data.recommendations).toEqual([])
    expect(data.truth.currentUser).toEqual({ id: "user-1", displayName: "QA User" })
  })

  it("queues a completed workout with its original local day and timezone", async () => {
    vi.mocked(persistOrQueue).mockResolvedValue({ queued: false, value: {} })
    const endedAt = "2026-07-19T21:30:00.000Z"

    await updateWorkout(session, {
      id: "session-1",
      name: "Full body",
      type: "Full Body",
      activityType: "strength",
      durationMin: 40,
      progress: 100,
      exercises: [],
      completed: true,
      status: "completed",
      endedAt,
      elapsedSeconds: 2_400,
      metrics: { durationSeconds: 2_400, perceivedExertion: 8 },
      source: "manual",
      createdAt: "2026-07-19T20:45:00.000Z",
    })

    const operation = vi.mocked(persistOrQueue).mock.calls[0]?.[0]
    const body = (operation?.payload as { body?: Record<string, unknown> })?.body
    expect(body?.timezone).toEqual(expect.any(String))
    expect(body?.completedDayKey).toBe(dayKeyAt(endedAt, String(body?.timezone)))
    expect(body?.endedAt).toBe(endedAt)
  })

  it("queues one bounded check-in snapshot with a stable local-day identity", async () => {
    vi.mocked(persistOrQueue).mockResolvedValue({ queued: true })
    vi.mocked(qaNowForUser).mockResolvedValue(new Date("2026-07-28T00:02:00.000Z"))

    await expect(saveMobileCheckIn(session, {
      sleepHours: 18,
      energy: 0,
      stress: 8,
      soreness: 3.6,
      notes: "n".repeat(1_200),
      locale: "de",
    })).resolves.toMatchObject({ queued: true })

    const operation = vi.mocked(persistOrQueue).mock.calls[0]?.[0]
    const payload = operation?.payload as { body: Record<string, unknown>; timezone: string; idempotencyKey: string }
    expect(operation).toMatchObject({
      id: `checkin:${dayKeyAt("2026-07-28T00:02:00.000Z", payload.timezone)}`,
      operationType: "check_in_upsert",
      idempotencyKey: payload.idempotencyKey,
    })
    expect(payload.body).toMatchObject({ sleepHours: 16, energy: 1, stress: 5, soreness: 4, locale: "de", platform: "android" })
    expect(String(payload.body.notes)).toHaveLength(1_000)
    expect(payload.body.dateKey).toBe(dayKeyAt("2026-07-28T00:02:00.000Z", payload.timezone))
    expect(operation?.createdAt).toBe("2026-07-28T00:02:00.000Z")
  })

  it("uses a caller-stable Food Scan request id for provider retries", async () => {
    const fetchMock = vi.fn().mockImplementation(async () => new Response(JSON.stringify({ version: 3, items: [] }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    }))
    vi.stubGlobal("fetch", fetchMock)

    await scanFood(session, "data:image/png;base64,image", "en", "stable-scan-request")
    await scanFood(session, "data:image/png;base64,image", "en", "stable-scan-request")

    expect(fetchMock).toHaveBeenCalledTimes(2)
    expect(fetchMock.mock.calls.map((call) => new Headers((call[1] as RequestInit).headers).get("Idempotency-Key"))).toEqual([
      "stable-scan-request",
      "stable-scan-request",
    ])
  })

  it("queues a version-bound post-workout resolution without identity fields", async () => {
    vi.mocked(persistOrQueue).mockResolvedValue({ queued: true })
    const reviewVersion = "c".repeat(64)

    await expect(resolveMobilePostWorkoutReview(session, {
      workoutId: "workout-1",
      planId: "plan-1",
      planVersion: 2,
      sessionId: "session-1",
      feedback: { difficulty: "challenging", technique: "controlled", movementConcern: false, energy: "normal" },
      reviewVersion,
      resolution: "accepted",
    }, "11111111-1111-4111-8111-111111111111")).resolves.toEqual({ queued: true, event: null })

    const operation = vi.mocked(persistOrQueue).mock.calls[0]?.[0]
    expect(operation).toMatchObject({
      id: `training-adaptation:workout-1:${reviewVersion}`,
      operationType: "training_adaptation_resolve",
      idempotencyKey: "11111111-1111-4111-8111-111111111111",
    })
    expect(JSON.stringify(operation?.payload)).not.toContain(session.user.id)
    expect(JSON.stringify(operation?.payload)).not.toContain("production")
  })
})
