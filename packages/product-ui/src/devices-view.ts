import {
  formatDate,
  formatMetric,
  formatNumber,
  formatRelativeAge,
  formatTime,
  type HealthSignalState,
  type ProductLocale,
} from "@kryvio/core"
import type { ProductStateKind } from "./state-presentation"

export const deviceSignalKeys = ["sleep", "hrv", "restingHeartRate", "steps", "activeEnergy", "workouts"] as const

export type DeviceSignalKey = (typeof deviceSignalKeys)[number]
export type DevicePermissionState = "granted" | "denied" | "not_requested" | "unknown"
export type DevicePermissionSummaryState = DevicePermissionState | "partial"
export type DeviceReadOperation = "idle" | "checking" | "requesting" | "reading" | "syncing" | "current" | "empty" | "denied" | "unavailable" | "error"
export type DeviceSyncPhase = "preparing" | "requesting_permission" | "reading" | "processing" | "complete" | "partial" | "failed" | "offline"

export type DeviceLiveSignalInput = {
  status: "loaded" | "empty" | "denied" | "timeout" | "error"
  value: number | null
  updatedAt: string | null
}

export type DeviceSignalInput = Pick<HealthSignalState, "key" | "status" | "value" | "unit" | "source" | "updatedAt" | "ageHours" | "repairAction"> & {
  key: DeviceSignalKey
  permission: DevicePermissionState
  live?: DeviceLiveSignalInput | null
  usedByKryvio?: boolean
}

export type DeviceSignalViewModel = {
  key: DeviceSignalKey
  label: string
  status: HealthSignalState["status"]
  available: boolean
  value: string
  freshness: string
  permission: string
  source: string | null
  usedByKryvio: boolean
  usedLabel: string
  repairAction: HealthSignalState["repairAction"]
  repairLabel: string | null
  accessibleLabel: string
}

export type DevicesTrustViewModel = {
  locale: ProductLocale
  provider: string
  connectionLabel: string
  connected: boolean
  permissionSummary: string
  availableDataSummary: string
  currentDataSummary: string
  usedByKryvioSummary: string
  needsAttentionSummary: string | null
  lastSyncSummary: string
  sync: {
    phase: DeviceSyncPhase
    stateKind: ProductStateKind | null
    label: string
    description: string
    busy: boolean
  }
  primaryActionLabel: string
  signalsTitle: string
  privacyTitle: string
  privacyBody: string
  signals: DeviceSignalViewModel[]
  accessibleSummary: string
  labels: {
    permissions: string
    availableData: string
    currentData: string
    usedByKryvio: string
    needsAttention: string
    lastSync: string
  }
}

export type DevicesTrustInput = {
  locale: ProductLocale
  provider: string
  connected: boolean
  permission: {
    state: DevicePermissionSummaryState
    allowed: number
    total: number
  }
  signals: DeviceSignalInput[]
  operation: DeviceReadOperation
  processing?: boolean
  offline?: boolean
  failureKind?: ProductStateKind | null
  lastSyncedAt?: string | null
  now?: Date
}

const copy = {
  de: {
    connected: "Verbunden", notConnected: "Nicht verbunden", permissions: "Berechtigungen", permissionAllowed: "Berechtigung erlaubt", permissionDenied: "Berechtigung fehlt", permissionNotRequested: "Noch nicht angefragt", permissionUnknown: "In der nativen App prüfen",
    allowed: (allowed: number, total: number) => `${allowed} von ${total} erlaubt`, availableData: "Verfügbare Daten", currentData: "Aktuelle Daten", usedByKryvio: "Für die aktuelle Entscheidung verwendet", needsAttention: "Prüfen", lastSync: "Letzter Sync", noSync: "Noch kein Sync",
    signals: "Health-Signale", signal: "Signal", signalsPlural: "Signale", available: "verfügbar", current: "aktuell", used: "verwendet", noRecentData: "Keine aktuellen Daten", readError: "Daten konnten nicht gelesen werden", permissionRequired: "Berechtigung erforderlich",
    updatedToday: "Heute aktualisiert", currentAvailable: "Aktuelle Daten verfügbar", lastData: (age: string) => `Letzte Daten ${age}`, usedYes: "In der aktuellen Entscheidung verwendet", usedNo: "Nicht in der aktuellen Entscheidung verwendet",
    syncNow: "Jetzt synchronisieren", connect: "Health verbinden", checkSource: "Quelle prüfen", checkPermission: "Berechtigung prüfen", reconnect: "Neu verbinden oder synchronisieren",
    phases: { preparing: "Sync wird vorbereitet", requesting_permission: "Berechtigung wird angefragt", reading: "Health-Daten werden gelesen", processing: "Daten werden verarbeitet", complete: "Sync abgeschlossen", partial: "Teilweise synchronisiert", failed: "Sync fehlgeschlagen", offline: "Offline" },
    phaseBody: { preparing: "Kryvio prüft die verfügbare Health-Quelle.", requesting_permission: "Die Systemfreigabe wird geöffnet.", reading: "Freigegebene Signale werden direkt auf diesem Gerät gelesen.", processing: "Gelesene Tageszusammenfassungen werden geprüft und synchronisiert.", complete: "Der Sync ist abgeschlossen. Die Aktualität jedes Signals steht unten.", partial: "Einige Signale fehlen, sind veraltet oder benötigen eine Berechtigung.", failed: "Die Health-Daten konnten nicht vollständig synchronisiert werden.", offline: "Vorhandene Daten bleiben sichtbar. Für neue Daten ist eine Verbindung erforderlich." },
    privacyTitle: "Datenschutz", privacyBody: "Rohdaten bleiben auf deinem Gerät. Kryvio synchronisiert nur die bereits definierten Tageszusammenfassungen.",
    signalLabels: { sleep: "Schlaf", hrv: "HRV", restingHeartRate: "Ruhepuls", steps: "Schritte", activeEnergy: "Aktive Energie", workouts: "Trainings" },
    sessions: "Einheiten", hours: "Std.", minutes: "Min.", sourceLabels: { health_connect: "Health Connect", healthkit: "Apple Health", apple_health: "Apple Health", samsung_health: "Samsung Health", google_fit: "Google Fit", manual: "Manuell", kryvio: "Kryvio" },
  },
  en: {
    connected: "Connected", notConnected: "Not connected", permissions: "Permissions", permissionAllowed: "Permission allowed", permissionDenied: "Permission missing", permissionNotRequested: "Not requested", permissionUnknown: "Check in the native app",
    allowed: (allowed: number, total: number) => `${allowed} of ${total} allowed`, availableData: "Available data", currentData: "Current data", usedByKryvio: "Used for the current decision", needsAttention: "Needs attention", lastSync: "Last sync", noSync: "No sync yet",
    signals: "Health signals", signal: "signal", signalsPlural: "signals", available: "available", current: "current", used: "used", noRecentData: "No recent data", readError: "Data could not be read", permissionRequired: "Permission required",
    updatedToday: "Updated today", currentAvailable: "Current data available", lastData: (age: string) => `Last data ${age}`, usedYes: "Used in the current decision", usedNo: "Not used in the current decision",
    syncNow: "Sync now", connect: "Connect health", checkSource: "Check source", checkPermission: "Check permission", reconnect: "Reconnect or sync",
    phases: { preparing: "Preparing sync", requesting_permission: "Requesting permission", reading: "Reading health data", processing: "Processing data", complete: "Sync complete", partial: "Partially synced", failed: "Sync failed", offline: "Offline" },
    phaseBody: { preparing: "Kryvio is checking the available health source.", requesting_permission: "The system permission prompt is opening.", reading: "Allowed signals are being read directly on this device.", processing: "Read daily summaries are being checked and synced.", complete: "Sync is complete. Freshness is shown for each signal below.", partial: "Some signals are missing, stale, or need permission.", failed: "Health data could not be fully synced.", offline: "Existing data remains visible. A connection is required for new data." },
    privacyTitle: "Privacy", privacyBody: "Raw records stay on your device. Kryvio syncs only the defined daily summaries.",
    signalLabels: { sleep: "Sleep", hrv: "HRV", restingHeartRate: "Resting heart rate", steps: "Steps", activeEnergy: "Active energy", workouts: "Workouts" },
    sessions: "sessions", hours: "h", minutes: "min", sourceLabels: { health_connect: "Health Connect", healthkit: "Apple Health", apple_health: "Apple Health", samsung_health: "Samsung Health", google_fit: "Google Fit", manual: "Manual", kryvio: "Kryvio" },
  },
  tr: {
    connected: "Bağlı", notConnected: "Bağlı değil", permissions: "İzinler", permissionAllowed: "İzin verildi", permissionDenied: "İzin eksik", permissionNotRequested: "Henüz istenmedi", permissionUnknown: "Native uygulamada kontrol et",
    allowed: (allowed: number, total: number) => `${total} izinden ${allowed} tanesine izin verildi`, availableData: "Mevcut veriler", currentData: "Güncel veriler", usedByKryvio: "Güncel karar için kullanılıyor", needsAttention: "Kontrol gerekli", lastSync: "Son senkronizasyon", noSync: "Henüz senkronizasyon yok",
    signals: "Sağlık sinyalleri", signal: "sinyal", signalsPlural: "sinyal", available: "mevcut", current: "güncel", used: "kullanılıyor", noRecentData: "Güncel veri yok", readError: "Veri okunamadı", permissionRequired: "İzin gerekli",
    updatedToday: "Bugün güncellendi", currentAvailable: "Güncel veri mevcut", lastData: (age: string) => `Son veri ${age}`, usedYes: "Güncel kararda kullanılıyor", usedNo: "Güncel kararda kullanılmıyor",
    syncNow: "Şimdi senkronize et", connect: "Health'i bağla", checkSource: "Kaynağı kontrol et", checkPermission: "İzni kontrol et", reconnect: "Yeniden bağla veya senkronize et",
    phases: { preparing: "Senkronizasyon hazırlanıyor", requesting_permission: "İzin isteniyor", reading: "Sağlık verileri okunuyor", processing: "Veriler işleniyor", complete: "Senkronizasyon tamamlandı", partial: "Kısmen senkronize edildi", failed: "Senkronizasyon başarısız", offline: "Çevrimdışı" },
    phaseBody: { preparing: "Kryvio kullanılabilir sağlık kaynağını kontrol ediyor.", requesting_permission: "Sistem izin penceresi açılıyor.", reading: "İzin verilen sinyaller doğrudan bu cihazda okunuyor.", processing: "Okunan günlük özetler kontrol edilip senkronize ediliyor.", complete: "Senkronizasyon tamamlandı. Her sinyalin güncelliği aşağıda gösterilir.", partial: "Bazı sinyaller eksik, eski veya izin gerektiriyor.", failed: "Sağlık verileri tamamen senkronize edilemedi.", offline: "Mevcut veriler görünür kalır. Yeni veriler için bağlantı gerekir." },
    privacyTitle: "Gizlilik", privacyBody: "Ham kayıtlar cihazında kalır. Kryvio yalnızca tanımlı günlük özetleri senkronize eder.",
    signalLabels: { sleep: "Uyku", hrv: "HRV", restingHeartRate: "Dinlenik nabız", steps: "Adımlar", activeEnergy: "Aktif enerji", workouts: "Antrenmanlar" },
    sessions: "antrenman", hours: "sa", minutes: "dk", sourceLabels: { health_connect: "Health Connect", healthkit: "Apple Health", apple_health: "Apple Health", samsung_health: "Samsung Health", google_fit: "Google Fit", manual: "Manuel", kryvio: "Kryvio" },
  },
} as const

export function getDevicesCopy(locale: ProductLocale) {
  return copy[locale]
}

export function createDevicesTrustView(input: DevicesTrustInput): DevicesTrustViewModel {
  const c = copy[input.locale]
  const now = input.now ?? new Date()
  const signals = input.signals
    .filter((signal): signal is DeviceSignalInput => deviceSignalKeys.includes(signal.key))
    .map((signal) => createSignalView(signal, input.locale, now))
  const availableCount = signals.filter((signal) => signal.available).length
  const currentCount = signals.filter((signal) => signal.status === "current").length
  const usedCount = signals.filter((signal) => signal.usedByKryvio).length
  const needsAttention = signals.filter((signal) => signal.status === "stale" || signal.status === "permission_required" || signal.status === "error" || (signal.status === "missing" && signal.repairAction !== null))
  const phase = resolveSyncPhase(input, needsAttention.length, currentCount)
  const hasTimeout = input.signals.some((signal) => signal.live?.status === "timeout")
  const hasStale = signals.some((signal) => signal.status === "stale")
  const stateKind: ProductStateKind | null = input.failureKind ?? (input.offline
    ? "offline"
    : input.operation === "denied"
      ? "permission_denied"
      : hasTimeout && input.operation === "error"
        ? "timeout"
        : input.operation === "error" || input.operation === "unavailable"
          ? "server_error"
          : phase === "partial" && hasStale
            ? "stale"
            : null)
  const permissionSummary = input.permission.total > 0
    ? c.allowed(Math.max(0, input.permission.allowed), Math.max(0, input.permission.total))
    : c.permissionUnknown
  const availableDataSummary = countLabel(availableCount, c.signal, c.signalsPlural, c.available)
  const currentDataSummary = countLabel(currentCount, c.signal, c.signalsPlural, c.current)
  const usedByKryvioSummary = countLabel(usedCount, c.signal, c.signalsPlural, c.used)
  const needsAttentionSummary = needsAttention.length ? needsAttention.map((signal) => signal.label).join(", ") : null
  const lastSyncSummary = formatLastSync(input.lastSyncedAt, input.locale, now, c.noSync)
  const connectionLabel = input.connected ? c.connected : c.notConnected
  const syncLabel = input.connected || !["complete", "partial"].includes(phase) ? c.phases[phase] : c.notConnected
  const syncDescription = input.connected || !["complete", "partial"].includes(phase) ? c.phaseBody[phase] : c.phaseBody.partial
  const primaryActionLabel = input.connected ? c.syncNow : c.connect
  const accessibleSummary = [input.provider, connectionLabel, `${c.permissions}: ${permissionSummary}`, `${c.availableData}: ${availableDataSummary}`, `${c.currentData}: ${currentDataSummary}`, `${c.usedByKryvio}: ${usedByKryvioSummary}`, needsAttentionSummary ? `${c.needsAttention}: ${needsAttentionSummary}` : null, `${c.lastSync}: ${lastSyncSummary}`].filter(Boolean).join(". ")

  return {
    locale: input.locale,
    provider: input.provider,
    connectionLabel,
    connected: input.connected,
    permissionSummary,
    availableDataSummary,
    currentDataSummary,
    usedByKryvioSummary,
    needsAttentionSummary,
    lastSyncSummary,
    sync: { phase, stateKind, label: syncLabel, description: syncDescription, busy: ["preparing", "requesting_permission", "reading", "processing"].includes(phase) },
    primaryActionLabel,
    signalsTitle: c.signals,
    privacyTitle: c.privacyTitle,
    privacyBody: c.privacyBody,
    signals,
    accessibleSummary,
    labels: { permissions: c.permissions, availableData: c.availableData, currentData: c.currentData, usedByKryvio: c.usedByKryvio, needsAttention: c.needsAttention, lastSync: c.lastSync },
  }
}

export function localizedHealthSource(source: string | null | undefined, locale: ProductLocale) {
  const normalized = String(source ?? "").trim().toLocaleLowerCase().replaceAll("-", "_").replaceAll(" ", "_")
  if (!normalized) return null
  return copy[locale].sourceLabels[normalized as keyof typeof copy[typeof locale]["sourceLabels"]] ?? null
}

function createSignalView(input: DeviceSignalInput, locale: ProductLocale, now: Date): DeviceSignalViewModel {
  const c = copy[locale]
  const liveAvailable = input.live?.status === "loaded" && finite(input.live.value) !== null
  const canonicalAvailable = (input.status === "current" || input.status === "stale") && finite(input.value) !== null
  const value = liveAvailable ? finite(input.live?.value) : canonicalAvailable ? finite(input.value) : null
  const effectivePermission = input.live?.status === "denied" ? "denied" : input.permission
  const permissionRequired = effectivePermission === "denied" || effectivePermission === "not_requested"
  const liveError = input.live?.status === "error" || input.live?.status === "timeout"
  const status: HealthSignalState["status"] = permissionRequired
    ? "permission_required"
    : liveError && !liveAvailable
      ? "error"
      : liveAvailable
        ? "current"
        : input.status
  const updatedAt = liveAvailable ? input.live?.updatedAt : input.updatedAt
  const ageHours = ageAt(updatedAt, now) ?? input.ageHours
  const valueLabel = value === null ? status === "permission_required" ? c.permissionRequired : status === "error" ? c.readError : c.noRecentData : formatSignalValue(input.key, value, input.unit, locale)
  const freshness = status === "stale"
    ? ageHours !== null ? c.lastData(formatRelativeAge(ageHours, locale)) : c.noRecentData
    : status === "current"
      ? ageHours !== null && ageHours < 24 ? c.updatedToday : ageHours !== null ? c.lastData(formatRelativeAge(ageHours, locale)) : c.currentAvailable
      : status === "permission_required" ? c.permissionRequired : status === "error" ? c.readError : c.noRecentData
  const permission = effectivePermission === "granted" ? c.permissionAllowed : effectivePermission === "denied" ? c.permissionDenied : effectivePermission === "not_requested" ? c.permissionNotRequested : c.permissionUnknown
  const usedByKryvio = input.usedByKryvio ?? canonicalAvailable
  const repairAction = permissionRequired
    ? "grant_permission"
    : liveError && !liveAvailable
      ? input.repairAction ?? "sync_now"
      : input.repairAction
  const repairLabel = repairAction === "connect_health" ? c.connect : repairAction === "grant_permission" ? c.checkPermission : repairAction === "sync_now" ? status === "stale" ? c.reconnect : c.checkSource : null
  const source = localizedHealthSource(input.source, locale)
  const label = c.signalLabels[input.key]
  const usedLabel = usedByKryvio ? c.usedYes : c.usedNo
  const accessibleLabel = [label, valueLabel, freshness, permission, usedLabel, source].filter(Boolean).join(". ")
  return { key: input.key, label, status, available: value !== null, value: valueLabel, freshness, permission, source, usedByKryvio, usedLabel, repairAction, repairLabel, accessibleLabel }
}

function resolveSyncPhase(input: DevicesTrustInput, attentionCount: number, currentCount: number): DeviceSyncPhase {
  if (input.offline) return "offline"
  if (input.operation === "checking") return "preparing"
  if (input.operation === "requesting") return "requesting_permission"
  if (input.operation === "reading") return "reading"
  if (input.processing || input.operation === "syncing") return "processing"
  if (input.operation === "denied" || input.operation === "unavailable" || input.operation === "error") return "failed"
  if (!input.connected) return "partial"
  if (input.signals.length === 0) return "partial"
  const incompletePermission = input.permission.total > 0 && input.permission.state !== "granted"
  if (input.operation === "empty" || attentionCount > 0 || currentCount < input.signals.length || incompletePermission) return "partial"
  return "complete"
}

function formatSignalValue(key: DeviceSignalKey, value: number, unit: HealthSignalState["unit"], locale: ProductLocale) {
  const c = copy[locale]
  if (key === "sleep") {
    const totalMinutes = Math.max(0, Math.round(value))
    const hours = Math.floor(totalMinutes / 60)
    const minutes = totalMinutes % 60
    return hours > 0 ? `${hours}\u00a0${c.hours}${minutes ? ` ${minutes}\u00a0${c.minutes}` : ""}` : `${minutes}\u00a0${c.minutes}`
  }
  if (key === "steps") return `${formatNumber(value, locale, { maximumFractionDigits: 0 })}\u00a0${c.signalLabels.steps}`
  if (key === "workouts") return `${formatNumber(value, locale, { maximumFractionDigits: 0 })}\u00a0${c.sessions}`
  return formatMetric(value, unit === "sessions" ? "" : unit, locale, { maximumFractionDigits: key === "hrv" ? 1 : 0 })
}

function formatLastSync(value: string | null | undefined, locale: ProductLocale, now: Date, fallback: string) {
  if (!value) return fallback
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return fallback
  const sameDay = date.getFullYear() === now.getFullYear() && date.getMonth() === now.getMonth() && date.getDate() === now.getDate()
  if (sameDay) return `${locale === "de" ? "Heute" : locale === "tr" ? "Bugün" : "Today"}, ${formatTime(date, locale)}`
  return `${formatDate(date, locale, { day: "2-digit", month: "short" })}, ${formatTime(date, locale)}`
}

function countLabel(count: number, singular: string, plural: string, suffix: string) {
  return `${count} ${count === 1 ? singular : plural} ${suffix}`
}

function ageAt(value: string | null | undefined, now: Date) {
  if (!value) return null
  const timestamp = Date.parse(value)
  return Number.isFinite(timestamp) ? Math.max(0, (now.getTime() - timestamp) / 3_600_000) : null
}

function finite(value: unknown) {
  if (value === null || value === undefined || value === "" || typeof value === "boolean") return null
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : null
}
