import { describe, expect, it } from "vitest"
import type { HealthSignalState, ProductLocale } from "@kryvio/core"
import {
  createDevicesTrustView,
  deviceSignalKeys,
  localizedHealthSource,
  type DevicePermissionState,
  type DeviceSignalInput,
  type DeviceSignalKey,
  type DevicesTrustInput,
} from "./devices-view"

const now = new Date("2026-07-22T12:00:00.000Z")

describe("createDevicesTrustView", () => {
  it("keeps permission coverage separate from available and current data", () => {
    const view = createView({
      permission: { state: "granted", allowed: 10, total: 10 },
      signals: [
        signal("sleep", "current", 443, "2026-07-22T08:00:00.000Z"),
        signal("hrv", "missing", null),
        signal("restingHeartRate", "stale", 52, "2026-07-09T08:00:00.000Z"),
        signal("steps", "missing", null),
        signal("activeEnergy", "missing", null),
        signal("workouts", "missing", null),
      ],
    })

    expect(view.permissionSummary).toBe("10 of 10 allowed")
    expect(view.availableDataSummary).toBe("2 signals available")
    expect(view.currentDataSummary).toBe("1 signal current")
    expect(view.needsAttentionSummary).toContain("HRV")
    expect(view.sync.phase).toBe("partial")
    expect(`${view.sync.label} ${view.sync.description}`).not.toMatch(/health is current/i)
  })

  it("never turns missing values into zero", () => {
    const view = createView({ signals: deviceSignalKeys.map((key) => signal(key, "missing", null)) })

    expect(view.availableDataSummary).toBe("0 signals available")
    expect(view.signals.every((item) => item.available === false)).toBe(true)
    expect(view.signals.every((item) => item.value === "No recent data")).toBe(true)
  })

  it("shows partial permissions without implying data coverage", () => {
    const view = createView({
      permission: { state: "partial", allowed: 3, total: 6 },
      signals: deviceSignalKeys.map((key, index) => signal(key, index < 3 ? "current" : "permission_required", index < 3 ? 10 : null, null, index < 3 ? "granted" : "denied")),
    })

    expect(view.permissionSummary).toBe("3 of 6 allowed")
    expect(view.currentDataSummary).toBe("3 signals current")
    expect(view.sync.phase).toBe("partial")
    expect(view.signals.find((item) => item.key === "activeEnergy")?.permission).toBe("Permission missing")
  })

  it("marks stale data per signal and gives it a repair action", () => {
    const view = createView({ signals: [signal("activeEnergy", "stale", 410, "2026-07-09T12:00:00.000Z")] })
    const energy = view.signals[0]

    expect(energy.status).toBe("stale")
    expect(energy.freshness).toContain("Last data")
    expect(energy.repairAction).toBe("sync_now")
    expect(energy.repairLabel).toBe("Reconnect or sync")
  })

  it("uses complete only when every presented signal is current", () => {
    const view = createView({
      permission: { state: "granted", allowed: 6, total: 6 },
      signals: deviceSignalKeys.map((key) => signal(key, "current", key === "sleep" ? 443 : 10, "2026-07-22T09:00:00.000Z")),
      operation: "current",
    })

    expect(view.sync.phase).toBe("complete")
    expect(view.currentDataSummary).toBe("6 signals current")
    expect(view.needsAttentionSummary).toBeNull()
  })

  it.each([
    ["checking", "preparing"],
    ["requesting", "requesting_permission"],
    ["reading", "reading"],
    ["syncing", "processing"],
    ["error", "failed"],
  ] as const)("maps the real %s operation to %s", (operation, phase) => {
    expect(createView({ operation }).sync.phase).toBe(phase)
  })

  it("preserves cached signal details while offline", () => {
    const view = createView({
      offline: true,
      signals: [signal("sleep", "stale", 443, "2026-07-20T08:00:00.000Z")],
    })

    expect(view.sync.phase).toBe("offline")
    expect(view.signals[0].value).toContain("7")
    expect(view.signals[0].status).toBe("stale")
  })

  it("distinguishes a disconnected source from a read failure", () => {
    const disconnected = createView({ connected: false, operation: "idle" })
    const failed = createView({ connected: true, operation: "error" })

    expect(disconnected.connectionLabel).toBe("Not connected")
    expect(disconnected.primaryActionLabel).toBe("Connect health")
    expect(failed.sync.phase).toBe("failed")
    expect(failed.sync.label).toBe("Sync failed")
  })

  it("does not call a connected source complete when no signal rows exist", () => {
    const view = createView({ signals: [], operation: "current" })

    expect(view.connected).toBe(true)
    expect(view.sync.phase).toBe("partial")
    expect(view.availableDataSummary).toBe("0 signals available")
  })

  it("trusts a denied native read over an older granted permission snapshot", () => {
    const hrv = signal("hrv", "current", 48)
    hrv.live = { status: "denied", value: null, updatedAt: null }
    const view = createView({ signals: [hrv] })

    expect(view.signals[0].status).toBe("permission_required")
    expect(view.signals[0].permission).toBe("Permission missing")
    expect(view.signals[0].repairAction).toBe("grant_permission")
  })

  it("formats last sync and trust copy in DE, EN and TR", () => {
    const expectations: Array<[ProductLocale, string, string]> = [
      ["de", "Heute", "Berechtigungen"],
      ["en", "Today", "Permissions"],
      ["tr", "Bugün", "İzinler"],
    ]

    for (const [locale, day, permissionLabel] of expectations) {
      const view = createView({ locale, lastSyncedAt: "2026-07-22T10:42:00.000Z" })
      expect(view.lastSyncSummary).toContain(day)
      expect(view.labels.permissions).toBe(permissionLabel)
    }
  })

  it("localizes known source IDs and hides unknown technical IDs", () => {
    expect(localizedHealthSource("health_connect", "de")).toBe("Health Connect")
    expect(localizedHealthSource("samsung-health", "tr")).toBe("Samsung Health")
    expect(localizedHealthSource("com.vendor.private.health.provider", "en")).toBeNull()
  })
})

function createView(overrides: Partial<DevicesTrustInput> = {}) {
  return createDevicesTrustView({
    locale: "en",
    provider: "Health Connect",
    connected: true,
    permission: { state: "granted", allowed: 6, total: 6 },
    signals: deviceSignalKeys.map((key) => signal(key, "current", key === "sleep" ? 443 : 10, "2026-07-22T09:00:00.000Z")),
    operation: "current",
    lastSyncedAt: "2026-07-22T10:42:00.000Z",
    now,
    ...overrides,
  })
}

function signal(key: DeviceSignalKey, status: HealthSignalState["status"], value: number | null, updatedAt: string | null = null, permission: DevicePermissionState = "granted"): DeviceSignalInput {
  const units: Record<DeviceSignalKey, HealthSignalState["unit"]> = {
    sleep: "min",
    hrv: "ms",
    restingHeartRate: "bpm",
    steps: "steps",
    activeEnergy: "kcal",
    workouts: "sessions",
  }
  return {
    key,
    status,
    value,
    unit: units[key],
    source: value === null ? null : "health_connect",
    updatedAt,
    ageHours: updatedAt ? Math.max(0, (now.getTime() - Date.parse(updatedAt)) / 3_600_000) : null,
    repairAction: status === "permission_required" ? "grant_permission" : status === "missing" || status === "stale" || status === "error" ? "sync_now" : null,
    permission,
    usedByKryvio: value !== null,
  }
}
