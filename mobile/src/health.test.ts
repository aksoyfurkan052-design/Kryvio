import { beforeEach, describe, expect, it, vi } from "vitest"

const healthMock = vi.hoisted(() => ({
  isAvailable: vi.fn(),
  requestAuthorization: vi.fn(),
  checkAuthorization: vi.fn(),
  queryAggregated: vi.fn(),
  readSamples: vi.fn(),
  queryWorkouts: vi.fn(),
}))

vi.mock("@capacitor/core", () => ({ Capacitor: { getPlatform: () => "android" } }))
vi.mock("@capgo/capacitor-health", () => ({ Health: healthMock }))

import { countAvailableCurrentHealthSignals, readNativeHealthSnapshot, resolveCurrentHealthMetrics, type NativeHealthSnapshot } from "./health"
import type { HealthSignalState } from "@kryvio/core"

const fixedNow = new Date("2026-07-13T12:00:00.000Z")
const status = {
  readAuthorized: ["sleep", "steps", "calories", "heartRate", "heartRateVariability", "restingHeartRate", "workouts"],
  readDenied: [],
  writeAuthorized: [],
  writeDenied: [],
} as any

describe("native Health Connect snapshot", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    healthMock.queryAggregated.mockImplementation(async ({ dataType }: { dataType: string }) => ({
      samples: [{ dataType, startDate: "2026-07-13T00:00:00.000Z", endDate: fixedNow.toISOString(), value: dataType === "steps" ? 11_586 : dataType === "calories" ? 486 : dataType === "heartRate" ? 82 : 58, unit: dataType === "steps" ? "count" : dataType === "calories" ? "kilocalorie" : "bpm" }],
    }))
    healthMock.readSamples.mockImplementation(async ({ dataType }: { dataType: string }) => ({
      samples: dataType === "sleep"
        ? [{ dataType, startDate: "2026-07-13T00:00:00.000Z", endDate: "2026-07-13T07:30:00.000Z", value: 450, unit: "minute", sleepState: "asleep" }]
        : [{ dataType, startDate: "2026-07-13T07:00:00.000Z", endDate: "2026-07-13T07:01:00.000Z", value: 47, unit: "millisecond", sourceId: "watch" }],
    }))
    healthMock.queryWorkouts.mockResolvedValue({ workouts: [{ activityType: "strength", duration: 2400, startDate: "2026-07-13T08:00:00.000Z", endDate: "2026-07-13T08:40:00.000Z" }] })
  })

  it("aggregates the exact last 24 hours and exposes per-signal diagnostics", async () => {
    const snapshot = await readNativeHealthSnapshot(status, fixedNow)

    expect(snapshot.rangeStart).toBe("2026-07-12T12:00:00.000Z")
    expect(snapshot.rangeEnd).toBe("2026-07-13T12:00:00.000Z")
    expect(snapshot).toMatchObject({ hasData: true, steps: 11_586, activeEnergyKcal: 486, averageHeartRate: 82, restingHeartRate: 58, sleepMinutes: 450, hrvMs: 47, workoutCount: 1 })
    expect(snapshot.diagnostics.steps.status).toBe("loaded")
    expect(healthMock.queryAggregated).toHaveBeenCalledWith(expect.objectContaining({ dataType: "heartRate", startDate: snapshot.rangeStart, endDate: snapshot.rangeEnd }))
  })

  it("distinguishes an empty provider response from a permission failure", async () => {
    healthMock.queryAggregated.mockResolvedValue({ samples: [] })
    healthMock.readSamples.mockResolvedValue({ samples: [] })
    healthMock.queryWorkouts.mockResolvedValue({ workouts: [] })

    const snapshot = await readNativeHealthSnapshot(status, fixedNow)

    expect(snapshot.hasData).toBe(false)
    expect(Object.values(snapshot.diagnostics).every((item) => item.status === "empty")).toBe(true)
  })

  it("does not call native readers for denied scopes", async () => {
    const snapshot = await readNativeHealthSnapshot({ ...status, readAuthorized: [], readDenied: status.readAuthorized }, fixedNow)

    expect(snapshot.hasData).toBe(false)
    expect(snapshot.diagnostics.sleep.status).toBe("denied")
    expect(healthMock.queryAggregated).not.toHaveBeenCalled()
    expect(healthMock.readSamples).not.toHaveBeenCalled()
  })

  it("surfaces provider read errors instead of converting them to empty data", async () => {
    healthMock.queryAggregated.mockRejectedValue(new Error("provider unavailable"))
    healthMock.readSamples.mockRejectedValue(new Error("provider unavailable"))
    healthMock.queryWorkouts.mockRejectedValue(new Error("provider unavailable"))

    const snapshot = await readNativeHealthSnapshot(status, fixedNow)

    expect(snapshot.hasData).toBe(false)
    expect(snapshot.diagnostics.steps).toMatchObject({ status: "error", errorCode: "provider_unavailable" })
  })
})

describe("current Health presentation", () => {
  const signals: HealthSignalState[] = [
    { key: "sleep", status: "current", value: 484, unit: "min", source: "health_connect", updatedAt: fixedNow.toISOString(), ageHours: 1, repairAction: null },
    { key: "hrv", status: "missing", value: null, unit: "ms", source: "health_connect", updatedAt: null, ageHours: null, repairAction: "sync_now" },
    { key: "restingHeartRate", status: "current", value: 44, unit: "bpm", source: "health_connect", updatedAt: fixedNow.toISOString(), ageHours: 1, repairAction: null },
    { key: "steps", status: "current", value: 31, unit: "steps", source: "health_connect", updatedAt: fixedNow.toISOString(), ageHours: 1, repairAction: null },
    { key: "activeEnergy", status: "stale", value: 170, unit: "kcal", source: "health_connect", updatedAt: "2026-07-05T10:00:00.000Z", ageHours: 193, repairAction: "sync_now" },
    { key: "workouts", status: "missing", value: null, unit: "sessions", source: "kryvio", updatedAt: null, ageHours: null, repairAction: null },
  ]
  const diagnostics = Object.fromEntries(["sleep", "steps", "calories", "heartRate", "heartRateVariability", "restingHeartRate", "workouts"].map((signal) => [signal, { signal, status: signal === "steps" ? "loaded" : "empty", recordCount: signal === "steps" ? 1 : 0, latestAt: null }])) as NativeHealthSnapshot["diagnostics"]
  const snapshot: NativeHealthSnapshot = {
    rangeStart: "2026-07-16T12:00:00.000Z",
    rangeEnd: fixedNow.toISOString(),
    hasData: true,
    steps: 8_214,
    activeEnergyKcal: null,
    averageHeartRate: null,
    restingHeartRate: null,
    sleepMinutes: null,
    hrvMs: null,
    workoutCount: null,
    diagnostics,
  }

  it("prefers today's server aggregate over a rolling 24-hour native value", () => {
    expect(resolveCurrentHealthMetrics(signals, snapshot)).toMatchObject({ sleepMinutes: 484, restingHeartRate: 44, steps: 31 })
  })

  it("does not present stale or missing signals as current", () => {
    const resolved = resolveCurrentHealthMetrics(signals, snapshot)
    expect(resolved.activeEnergyKcal).toBeNull()
    expect(resolved.hrvMs).toBeNull()
    expect(countAvailableCurrentHealthSignals(signals, snapshot)).toBe(3)
  })

  it("uses a loaded native value when no current server aggregate exists", () => {
    expect(resolveCurrentHealthMetrics(signals.filter((signal) => signal.key !== "steps"), snapshot).steps).toBe(8_214)
  })
})
