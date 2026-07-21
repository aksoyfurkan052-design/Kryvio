import { describe, expect, it } from "vitest"
import { buildAnalyticsPayload, buildHealthSignalStates, dailyLoopEventValues, sessionTrainingLoad } from "./analytics"
import { buildHealthDashboardSnapshot } from "./health"

describe("V45 data-first analytics", () => {
  it("keeps Part 5 analytics events privacy-safe and centrally allowlisted", () => {
    expect(dailyLoopEventValues).toContain("morning_briefing_viewed")
    expect(dailyLoopEventValues).toContain("today_primary_action_opened")
    expect(dailyLoopEventValues).toContain("recommendation_explanation_opened")
    expect(dailyLoopEventValues).toContain("prepared_by_kryvio_opened")
    expect(dailyLoopEventValues.some((event) => /(hrv|sleep|weight|meal|coach)/i.test(event))).toBe(false)
  })

  it("creates a stable 7-day series without turning missing values into zero", () => {
    const payload = buildAnalyticsPayload({
      range: "7d",
      now: new Date("2026-07-15T08:00:00.000Z"),
      health: [
        { date_key: "2026-07-14", sleep_minutes: 430, hrv_ms: 58, resting_heart_rate: 53 },
        { date_key: "2026-07-15", sleep_minutes: 0, hrv_ms: null, resting_heart_rate: 52 },
      ],
    })

    expect(payload.series.sleep.points).toHaveLength(7)
    expect(payload.series.sleep.points.at(-1)?.value).toBeNull()
    expect(payload.series.sleep.current).toBe(430)
    expect(payload.series.hrv.coverage).toBeCloseTo(1 / 7, 3)
  })

  it("does not manufacture readiness trends from uncertainty-range midpoints", () => {
    const payload = buildAnalyticsPayload({
      range: "7d",
      now: new Date("2026-07-15T08:00:00.000Z"),
      recovery: [
        { date_key: "2026-07-14", readiness_low: 52, readiness_high: 74 },
        { date_key: "2026-07-15", readiness: 63, readiness_low: 55, readiness_high: 71 },
      ],
    })

    expect(payload.series.readiness.points.at(-2)?.value).toBeNull()
    expect(payload.series.readiness.points.at(-1)?.value).toBe(63)
    expect(payload.series.readiness.current).toBe(63)
  })

  it("calculates training load only when duration and RPE are available", () => {
    expect(sessionTrainingLoad({ elapsed_seconds: 2_400, metrics: { sessionRpe: 7.5 } })).toEqual({ value: 300, complete: true })
    expect(sessionTrainingLoad({ duration_min: 45, exercises: [{ sets: [{ rpe: 7 }, { rpe: 9 }] }] })).toEqual({ value: 360, complete: true })
    expect(sessionTrainingLoad({ duration_min: 45, metrics: {} })).toEqual({ value: null, complete: false })
  })

  it("marks missing health signals with a repair action instead of a zero value", () => {
    const snapshot = buildHealthDashboardSnapshot([], new Date("2026-07-15T08:00:00.000Z"))
    const signals = buildHealthSignalStates(snapshot, { permission_status: "granted" })
    const sleep = signals.find((signal) => signal.key === "sleep")

    expect(sleep).toMatchObject({ status: "missing", value: null, repairAction: "sync_now" })
  })

  it("maps native JSON permissions per health signal", () => {
    const snapshot = buildHealthDashboardSnapshot([], new Date("2026-07-15T08:00:00.000Z"))
    const signals = buildHealthSignalStates(snapshot, {
      status: "connected",
      permission_status: {
        sleep: "granted",
        heartRateVariability: "denied",
        restingHeartRate: "granted",
        steps: "denied",
        calories: "granted",
      },
    })

    expect(signals.find((signal) => signal.key === "sleep")).toMatchObject({ status: "missing", repairAction: "sync_now" })
    expect(signals.find((signal) => signal.key === "hrv")).toMatchObject({ status: "permission_required", repairAction: "grant_permission" })
    expect(signals.find((signal) => signal.key === "steps")).toMatchObject({ status: "permission_required", repairAction: "grant_permission" })
    expect(signals.find((signal) => signal.key === "activeEnergy")).toMatchObject({ status: "missing", repairAction: "sync_now" })
  })

  it("asks to connect health when no provider is registered", () => {
    const snapshot = buildHealthDashboardSnapshot([], new Date("2026-07-15T08:00:00.000Z"))
    const sleep = buildHealthSignalStates(snapshot).find((signal) => signal.key === "sleep")
    expect(sleep).toMatchObject({ status: "permission_required", repairAction: "connect_health" })
  })

  it("marks incomplete workout-load days as unavailable", () => {
    const payload = buildAnalyticsPayload({
      range: "7d",
      now: new Date("2026-07-15T08:00:00.000Z"),
      workouts: [{ status: "completed", ended_at: "2026-07-15T07:00:00.000Z", duration_min: 45, metrics: {} }],
    })
    expect(payload.series.trainingLoad.points.at(-1)).toEqual({ dateKey: "2026-07-15", value: null, complete: false })
    expect(payload.series.trainingLoad.status).toBe("empty")
  })
})
