import type { CalibrationProgress, ProductLocale, SyncStatus } from "./contracts"

export const KRYVIO_FULL_BODY_STARTER_KEY = "kryvio.full_body_starter" as const

export type KryvioSystemWorkoutKey = typeof KRYVIO_FULL_BODY_STARTER_KEY

export type WorkoutDisplayMetadata = {
  id?: unknown
  templateId?: unknown
  template_id?: unknown
  source?: unknown
  name?: unknown
  systemTemplateKey?: unknown
  system_template_key?: unknown
  displayNameKey?: unknown
  display_name_key?: unknown
}

type StarterExerciseLike = { id?: string; name?: string }

const starterWorkoutCopy = {
  de: { workout: "Kryvio Ganzkörper-Einstieg", untitled: "Unbenannter Trainingsplan", squat: "Kniebeuge", push: "Brustdrücken", pull: "Rudern" },
  en: { workout: "Kryvio Full Body Starter", untitled: "Untitled workout plan", squat: "Squat", push: "Chest press", pull: "Row" },
  tr: { workout: "Kryvio Tüm Vücut Başlangıç", untitled: "Adsız antrenman planı", squat: "Squat", push: "Göğüs press", pull: "Kürek çekiş" },
} as const

const legacyStarterNames = new Set([
  "Kryvio Ganzkörper Einstieg",
  "Kryvio Ganzkörper-Einstieg",
  "Kryvio Full Body Start",
  "Kryvio Full Body Starter",
  "Kryvio Full-Body Starter",
  "Kryvio Tüm Vücut Başlangıç",
])

export function systemWorkoutTemplateKey(workout: WorkoutDisplayMetadata): KryvioSystemWorkoutKey | null {
  const explicitKey = explicitSystemWorkoutKey(workout)
  if (explicitKey.present) return explicitKey.value === KRYVIO_FULL_BODY_STARTER_KEY ? explicitKey.value : null
  return isKnownLegacyStarter(workout) ? KRYVIO_FULL_BODY_STARTER_KEY : null
}

export function isKryvioStarterWorkout(workout: WorkoutDisplayMetadata): boolean {
  return systemWorkoutTemplateKey(workout) === KRYVIO_FULL_BODY_STARTER_KEY
}

export function localizedWorkoutName(workout: WorkoutDisplayMetadata, locale: ProductLocale): string {
  const storedName = typeof workout.name === "string" ? workout.name : ""
  const explicitKey = explicitSystemWorkoutKey(workout)
  const key = systemWorkoutTemplateKey(workout)
  if (key) return starterWorkoutCopy[locale]?.workout ?? starterWorkoutCopy.en.workout ?? storedName
  if (explicitKey.present && explicitKey.value === "" && isLegacySystemMarker(workout)) return starterWorkoutCopy.en.workout
  return storedName.trim() ? storedName : starterWorkoutCopy[locale]?.untitled ?? starterWorkoutCopy.en.untitled
}

export function workoutNameForPersistence(workout: WorkoutDisplayMetadata, displayedName: string, locale: ProductLocale): string {
  const nextName = displayedName.trim()
  if (!systemWorkoutTemplateKey(workout) || nextName !== localizedWorkoutName(workout, locale)) return nextName
  const storedName = typeof workout.name === "string" ? workout.name.trim() : ""
  return storedName || starterWorkoutCopy.en.workout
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

function explicitSystemWorkoutKey(workout: WorkoutDisplayMetadata): { present: boolean; value: string } {
  const keys: Array<keyof WorkoutDisplayMetadata> = ["systemTemplateKey", "system_template_key", "displayNameKey", "display_name_key"]
  for (const key of keys) {
    if (Object.prototype.hasOwnProperty.call(workout, key)) {
      return { present: true, value: typeof workout[key] === "string" ? workout[key].trim() : "" }
    }
  }
  return { present: false, value: "" }
}

function isKnownLegacyStarter(workout: WorkoutDisplayMetadata) {
  return isLegacySystemMarker(workout)
    && typeof workout.name === "string"
    && legacyStarterNames.has(workout.name.trim())
}

function isLegacySystemMarker(workout: WorkoutDisplayMetadata) {
  const id = typeof workout.id === "string" ? workout.id : ""
  const templateId = typeof workout.templateId === "string"
    ? workout.templateId
    : typeof workout.template_id === "string" ? workout.template_id : ""
  const source = typeof workout.source === "string" ? workout.source : ""
  return (source === "onboarding" && id.startsWith("starter-"))
    || (source === "template" && templateId.startsWith("starter-"))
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
