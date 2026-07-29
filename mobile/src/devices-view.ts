import type { HealthSignalState, ProductLocale } from "@kryvio/core"
import {
  createDevicesTrustView,
  deviceSignalKeys,
  type DevicePermissionState,
  type DeviceSignalInput,
  type DeviceSignalKey,
  type DevicesTrustViewModel,
} from "@kryvio/product-ui/devices-view"
import { classifyProductState } from "@kryvio/product-ui/state-presentation"
import type { NativeHealthReadState, NativeHealthSignal, NativeHealthSnapshot } from "./health"

type NativePermissionMap = Record<string, unknown>

export function createNativeDevicesTrustView(input: {
  locale: ProductLocale
  provider: string
  connected: boolean
  permissions: NativePermissionMap
  signals: HealthSignalState[]
  healthRead: NativeHealthReadState
  syncing: boolean
  offline: boolean
  usedSignalKeys?: string[]
  lastSyncedAt?: string | null
  now?: Date
}): DevicesTrustViewModel {
  const permissionEntries = Object.entries(input.permissions)
  const allowed = permissionEntries.filter(([, value]) => value === "granted").length
  const permissionState = permissionEntries.length === 0 ? "not_requested" : allowed === permissionEntries.length ? "granted" : allowed > 0 ? "partial" : "denied"
  const byKey = new Map(input.signals.map((signal) => [signal.key, signal]))
  const signals = deviceSignalKeys.map((key): DeviceSignalInput => {
    const canonical = byKey.get(key) ?? missingSignal(key)
    const nativeKey = nativeSignalKey(key)
    const diagnostic = input.healthRead.snapshot?.diagnostics[nativeKey]
    return {
      ...canonical,
      key,
      permission: permissionForSignal(input.permissions, key),
      live: diagnostic ? {
        status: diagnostic.status,
        value: nativeSignalValue(input.healthRead.snapshot, key),
        updatedAt: diagnostic.latestAt,
      } : null,
      usedByKryvio: input.usedSignalKeys?.includes(recommendationSignalKey(key)) ?? false,
    }
  })

  return createDevicesTrustView({
    locale: input.locale,
    provider: input.provider,
    connected: input.connected,
    permission: { state: permissionState, allowed, total: permissionEntries.length },
    signals,
    operation: input.healthRead.phase,
    processing: input.syncing,
    offline: input.offline,
    failureKind: input.healthRead.errorCode
      ? classifyProductState({ code: input.healthRead.errorCode }, { online: !input.offline })
      : null,
    lastSyncedAt: input.lastSyncedAt,
    now: input.now,
  })
}

function recommendationSignalKey(key: DeviceSignalKey) {
  return key === "workouts" ? "trainingLoad" : key
}

export function permissionForSignal(permissions: NativePermissionMap, key: DeviceSignalKey): DevicePermissionState {
  const aliases: Record<DeviceSignalKey, string[]> = {
    sleep: ["sleep"],
    hrv: ["heartRateVariability", "hrv"],
    restingHeartRate: ["restingHeartRate", "heartRate"],
    steps: ["steps"],
    activeEnergy: ["calories", "activeEnergy", "activeEnergyBurned", "totalCalories"],
    workouts: ["workouts"],
  }
  const value = aliases[key].map((alias) => permissions[alias]).find((candidate) => candidate !== undefined)
  return value === "granted" ? "granted" : value === "denied" ? "denied" : value === "not_requested" ? "not_requested" : "unknown"
}

function nativeSignalKey(key: DeviceSignalKey): NativeHealthSignal {
  if (key === "hrv") return "heartRateVariability"
  if (key === "activeEnergy") return "calories"
  return key
}

function nativeSignalValue(snapshot: NativeHealthSnapshot | null, key: DeviceSignalKey) {
  if (!snapshot) return null
  if (key === "sleep") return snapshot.sleepMinutes
  if (key === "hrv") return snapshot.hrvMs
  if (key === "restingHeartRate") return snapshot.restingHeartRate
  if (key === "steps") return snapshot.steps
  if (key === "activeEnergy") return snapshot.activeEnergyKcal
  return snapshot.workoutCount
}

function missingSignal(key: DeviceSignalKey): HealthSignalState {
  const units: Record<DeviceSignalKey, HealthSignalState["unit"]> = {
    sleep: "min",
    hrv: "ms",
    restingHeartRate: "bpm",
    steps: "steps",
    activeEnergy: "kcal",
    workouts: "sessions",
  }
  return { key, status: "missing", value: null, unit: units[key], source: null, updatedAt: null, ageHours: null, repairAction: "sync_now" }
}
