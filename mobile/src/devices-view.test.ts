import { describe, expect, it } from "vitest"
import type { HealthSignalState } from "@kryvio/core"
import { createNativeDevicesTrustView, permissionForSignal } from "./devices-view"
import type { NativeHealthReadState, NativeHealthSignal, NativeHealthSignalDiagnostic, NativeHealthSnapshot } from "./health"

const now = new Date("2026-07-22T12:00:00.000Z")

describe("createNativeDevicesTrustView", () => {
  it("keeps all permissions plus missing native data as a partial state", () => {
    const view = createNativeDevicesTrustView({
      locale: "en",
      provider: "Health Connect",
      connected: true,
      permissions: permissions("granted"),
      signals: canonicalSignals({ hrv: "missing" }),
      healthRead: readState("current", snapshot({ heartRateVariability: "empty" })),
      syncing: false,
      offline: false,
      lastSyncedAt: "2026-07-22T10:42:00.000Z",
      now,
    })

    expect(view.permissionSummary).toBe("7 of 7 allowed")
    expect(view.sync.phase).toBe("partial")
    expect(view.signals.find((signal) => signal.key === "hrv")).toMatchObject({ available: false, value: "No recent data" })
    expect(view.needsAttentionSummary).toContain("HRV")
  })

  it("uses real read and processing phases without percentages", () => {
    const reading = createView(readState("reading", null), false)
    const processing = createView(readState("syncing", snapshot()), true)

    expect(reading.sync).toMatchObject({ phase: "reading", busy: true })
    expect(processing.sync).toMatchObject({ phase: "processing", busy: true })
    expect(`${reading.sync.label} ${processing.sync.label}`).not.toContain("%")
  })

  it("reports partial permission aliases per signal", () => {
    const map = permissions("granted")
    map.heartRateVariability = "denied"
    const view = createNativeDevicesTrustView({
      locale: "de",
      provider: "Health Connect",
      connected: true,
      permissions: map,
      signals: canonicalSignals(),
      healthRead: readState("denied", snapshot({ heartRateVariability: "denied" })),
      syncing: false,
      offline: false,
      now,
    })

    expect(permissionForSignal(map, "hrv")).toBe("denied")
    expect(view.permissionSummary).toBe("6 von 7 erlaubt")
    expect(view.signals.find((signal) => signal.key === "hrv")?.status).toBe("permission_required")
    expect(view.sync.phase).toBe("failed")
  })

  it("preserves a stale canonical signal when the native read has no newer record", () => {
    const signals = canonicalSignals()
    const activeEnergy = signals.find((signal) => signal.key === "activeEnergy")!
    activeEnergy.status = "stale"
    activeEnergy.updatedAt = "2026-07-09T12:00:00.000Z"
    activeEnergy.ageHours = 312
    activeEnergy.repairAction = "sync_now"
    const view = createNativeDevicesTrustView({
      locale: "en",
      provider: "Health Connect",
      connected: true,
      permissions: permissions("granted"),
      signals,
      healthRead: readState("current", snapshot({ calories: "empty" })),
      syncing: false,
      offline: false,
      now,
    })

    expect(view.signals.find((signal) => signal.key === "activeEnergy")).toMatchObject({ status: "stale", available: true, repairLabel: "Reconnect or sync" })
    expect(view.sync.phase).toBe("partial")
  })

  it("renders cached state as offline without erasing signal values", () => {
    const view = createNativeDevicesTrustView({
      locale: "tr",
      provider: "Health Connect",
      connected: true,
      permissions: permissions("granted"),
      signals: canonicalSignals(),
      healthRead: readState("current", snapshot()),
      syncing: false,
      offline: true,
      now,
    })

    expect(view.sync.phase).toBe("offline")
    expect(view.signals.find((signal) => signal.key === "sleep")?.available).toBe(true)
  })

  it("marks only evidence from the canonical recommendation as used", () => {
    const view = createNativeDevicesTrustView({
      locale: "en",
      provider: "Health Connect",
      connected: true,
      permissions: permissions("granted"),
      signals: canonicalSignals(),
      healthRead: readState("current", snapshot()),
      syncing: false,
      offline: false,
      usedSignalKeys: ["sleep", "trainingLoad"],
      now,
    })

    expect(view.signals.find((signal) => signal.key === "sleep")?.usedByKryvio).toBe(true)
    expect(view.signals.find((signal) => signal.key === "workouts")?.usedByKryvio).toBe(true)
    expect(view.signals.find((signal) => signal.key === "hrv")?.usedByKryvio).toBe(false)
    expect(view.usedByKryvioSummary).toBe("2 signals used")
  })
})

function createView(healthRead: NativeHealthReadState, syncing: boolean) {
  return createNativeDevicesTrustView({
    locale: "en",
    provider: "Health Connect",
    connected: true,
    permissions: permissions("granted"),
    signals: canonicalSignals(),
    healthRead,
    syncing,
    offline: false,
    now,
  })
}

function permissions(state: "granted" | "denied") {
  return {
    sleep: state,
    steps: state,
    calories: state,
    heartRate: state,
    heartRateVariability: state,
    restingHeartRate: state,
    workouts: state,
  }
}

function canonicalSignals(overrides: Partial<Record<"hrv", HealthSignalState["status"]>> = {}): HealthSignalState[] {
  return [
    canonical("sleep", "current", 443, "min"),
    canonical("hrv", overrides.hrv ?? "current", overrides.hrv === "missing" ? null : 48, "ms"),
    canonical("restingHeartRate", "current", 52, "bpm"),
    canonical("steps", "current", 6_420, "steps"),
    canonical("activeEnergy", "current", 410, "kcal"),
    canonical("workouts", "current", 1, "sessions"),
  ]
}

function canonical(key: HealthSignalState["key"], status: HealthSignalState["status"], value: number | null, unit: HealthSignalState["unit"]): HealthSignalState {
  return {
    key,
    status,
    value,
    unit,
    source: value === null ? null : "health_connect",
    updatedAt: value === null ? null : "2026-07-22T09:00:00.000Z",
    ageHours: value === null ? null : 3,
    repairAction: status === "current" ? null : "sync_now",
  }
}

function readState(phase: NativeHealthReadState["phase"], value: NativeHealthSnapshot | null): NativeHealthReadState {
  return { phase, snapshot: value, updatedAt: "2026-07-22T10:42:00.000Z" }
}

function snapshot(overrides: Partial<Record<NativeHealthSignal, NativeHealthSignalDiagnostic["status"]>> = {}): NativeHealthSnapshot {
  const diagnostics = Object.fromEntries((["sleep", "steps", "calories", "heartRate", "heartRateVariability", "restingHeartRate", "workouts"] as NativeHealthSignal[]).map((signal) => {
    const status = overrides[signal] ?? (signal === "heartRate" ? "empty" : "loaded")
    return [signal, { signal, status, recordCount: status === "loaded" ? 1 : 0, latestAt: status === "loaded" ? "2026-07-22T09:00:00.000Z" : null }]
  })) as Record<NativeHealthSignal, NativeHealthSignalDiagnostic>
  return {
    rangeStart: "2026-07-21T12:00:00.000Z",
    rangeEnd: "2026-07-22T12:00:00.000Z",
    hasData: true,
    steps: overrides.steps === "empty" ? null : 6_420,
    activeEnergyKcal: overrides.calories === "empty" ? null : 410,
    averageHeartRate: null,
    restingHeartRate: overrides.restingHeartRate === "empty" ? null : 52,
    sleepMinutes: overrides.sleep === "empty" ? null : 443,
    hrvMs: overrides.heartRateVariability === "empty" ? null : 48,
    workoutCount: overrides.workouts === "empty" ? null : 1,
    diagnostics,
  }
}
