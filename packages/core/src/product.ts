import type { CalibrationProgress, ProductLocale, SyncStatus } from "./contracts"

type StarterWorkoutLike = {
  id?: string
  templateId?: string
  source?: string
  name?: string
}

type StarterExerciseLike = { id?: string; name?: string }

const starterWorkoutCopy = {
  de: { workout: "Kryvio Ganzkörper Einstieg", squat: "Kniebeuge", push: "Brustdrücken", pull: "Rudern" },
  en: { workout: "Kryvio Full-Body Starter", squat: "Squat", push: "Chest press", pull: "Row" },
  tr: { workout: "Kryvio Tüm Vücut Başlangıç", squat: "Squat", push: "Göğüs press", pull: "Kürek çekiş" },
} as const

export function isKryvioStarterWorkout(workout: StarterWorkoutLike): boolean {
  return Boolean(
    workout.id?.startsWith("starter-")
    || workout.templateId?.startsWith("starter-")
    || workout.source === "onboarding",
  )
}

export function localizedWorkoutName(workout: StarterWorkoutLike, locale: ProductLocale): string {
  return isKryvioStarterWorkout(workout) ? starterWorkoutCopy[locale].workout : String(workout.name || "")
}

export function localizedExerciseName(exercise: StarterExerciseLike, locale: ProductLocale): string {
  const key = exercise.id?.startsWith("starter-squat")
    ? "squat"
    : exercise.id?.startsWith("starter-push")
      ? "push"
      : exercise.id?.startsWith("starter-pull")
        ? "pull"
        : null
  return key ? starterWorkoutCopy[locale][key] : String(exercise.name || "")
}

export function createCalibrationProgress(input: {
  baselineDays?: unknown
  confidence?: unknown
  signalScores?: unknown
}): CalibrationProgress {
  const validDays = clampNumber(input.baselineDays, 0, 28)
  const confidence = clampNumber(input.confidence, 0, 1)
  const signalScores = isRecord(input.signalScores) ? input.signalScores : {}
  return {
    validDays,
    personalizationDays: 7,
    fullBaselineDays: 28,
    personalized: validDays >= 7,
    percent: Math.round((validDays / 28) * 100),
    availableSignals: Object.keys(signalScores).filter((key) => Number.isFinite(Number(signalScores[key]))),
    confidence,
  }
}

export function createSyncStatus(input: Partial<SyncStatus>): SyncStatus {
  return {
    phase: input.phase ?? "idle",
    source: input.source || "none",
    permission: input.permission ?? "not_requested",
    lastSyncedAt: validDate(input.lastSyncedAt) ? input.lastSyncedAt : undefined,
    freshnessHours: finite(input.freshnessHours) ? Math.max(0, Number(input.freshnessHours)) : undefined,
    errorCode: input.errorCode,
    pendingOperations: Math.max(0, Math.floor(Number(input.pendingOperations) || 0)),
  }
}

export function scoreRangeLabel(range?: { low: number; high: number } | null) {
  return range ? `${Math.round(range.low)}–${Math.round(range.high)}` : "—"
}

export function parseKryvioDeepLink(url: string): { route: string; code?: string; checkout?: string; nonce?: string } | null {
  try {
    const parsed = new URL(url)
    const isCustom = parsed.protocol === "kryvio:"
    const isAppLink = parsed.protocol === "https:" && parsed.hostname === "kryvio-v24-adaptive-i18n.vercel.app"
    if (!isCustom && !isAppLink) return null
    let route = isCustom ? `${parsed.hostname}${parsed.pathname}`.replace(/^\/+|\/+$/g, "") || "today" : ""
    if (isAppLink && parsed.pathname === "/mobile-auth/callback") route = parsed.searchParams.get("flow") === "recovery" ? "auth/update-password" : "auth/callback"
    if (isAppLink && parsed.pathname === "/mobile-return") route = "premium"
    if (!/^(auth\/(callback|update-password)|premium|devices|today)$/.test(route)) return null
    return {
      route,
      code: safeToken(parsed.searchParams.get("code")),
      checkout: safeCheckout(parsed.searchParams.get("checkout")),
      nonce: safeToken(parsed.searchParams.get("nonce")),
    }
  } catch {
    return null
  }
}

export function isSafeProductRoute(value: string): boolean {
  return /^(today|nutrition|training|coach|community|devices|premium|profile|settings)$/.test(value)
}

function clampNumber(value: unknown, min: number, max: number) {
  const number = Number(value)
  return Number.isFinite(number) ? Math.min(max, Math.max(min, number)) : min
}

function finite(value: unknown) {
  return Number.isFinite(Number(value))
}

function validDate(value?: string) {
  return Boolean(value && !Number.isNaN(Date.parse(value)))
}

function safeToken(value: string | null) {
  return value && /^[A-Za-z0-9._~-]{8,2048}$/.test(value) ? value : undefined
}

function safeCheckout(value: string | null) {
  return value === "success" || value === "canceled" ? value : undefined
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value && typeof value === "object" && !Array.isArray(value))
}
