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

const adaptiveSessionCopy = {
  de: { full_body_a: "Ganzk\u00f6rper A", full_body_b: "Ganzk\u00f6rper B", upper_a: "Oberk\u00f6rper A", upper_b: "Oberk\u00f6rper B", lower_a: "Unterk\u00f6rper A", lower_b: "Unterk\u00f6rper B", push: "Push", pull: "Pull", legs: "Beine", strength: "Kraft", endurance: "Ausdauer", recovery: "Erholung" },
  en: { full_body_a: "Full Body A", full_body_b: "Full Body B", upper_a: "Upper A", upper_b: "Upper B", lower_a: "Lower A", lower_b: "Lower B", push: "Push", pull: "Pull", legs: "Legs", strength: "Strength", endurance: "Endurance", recovery: "Recovery" },
  tr: { full_body_a: "T\u00fcm v\u00fccut A", full_body_b: "T\u00fcm v\u00fccut B", upper_a: "\u00dcst v\u00fccut A", upper_b: "\u00dcst v\u00fccut B", lower_a: "Alt v\u00fccut A", lower_b: "Alt v\u00fccut B", push: "Push", pull: "Pull", legs: "Bacak", strength: "G\u00fc\u00e7", endurance: "Dayan\u0131kl\u0131l\u0131k", recovery: "Toparlanma" },
} as const

const adaptiveExerciseCopy = {
  de: {
    barbell_bench_press: "Langhantel-Bankdr\u00fccken", dumbbell_bench_press: "Kurzhantel-Bankdr\u00fccken", incline_push_up: "Erh\u00f6hter Liegest\u00fctz",
    seated_cable_row: "Sitzendes Kabelrudern", one_arm_dumbbell_row: "Einarmiges Kurzhantelrudern", band_row: "Rudern mit Band",
    machine_shoulder_press: "Schulterpresse an der Maschine", dumbbell_shoulder_press: "Kurzhantel-Schulterdr\u00fccken", pike_push_up: "Pike-Liegest\u00fctz",
    lat_pulldown: "Latzug", assisted_pull_up: "Unterst\u00fctzter Klimmzug", band_pulldown: "Latzug mit Band",
    leg_press: "Beinpresse", goblet_squat: "Goblet Squat", box_squat: "Box Squat", romanian_deadlift: "Rum\u00e4nisches Kreuzheben",
    cable_pull_through: "Kabel Pull-through", bodyweight_hip_hinge: "Hip Hinge ohne Zusatzgewicht", split_squat: "Split Squat", step_up: "Step-up",
    leg_curl: "Beinbeuger", band_leg_curl: "Beinbeuger mit Band", standing_calf_raise: "Wadenheben stehend", cable_lateral_raise: "Seitheben am Kabel",
    dumbbell_lateral_raise: "Kurzhantel-Seitheben", biceps_curl: "Bizepscurl", triceps_extension: "Trizepsstrecken", dead_bug: "Dead Bug",
  },
  en: {
    barbell_bench_press: "Barbell bench press", dumbbell_bench_press: "Dumbbell bench press", incline_push_up: "Incline push-up",
    seated_cable_row: "Seated cable row", one_arm_dumbbell_row: "One-arm dumbbell row", band_row: "Band row",
    machine_shoulder_press: "Machine shoulder press", dumbbell_shoulder_press: "Dumbbell shoulder press", pike_push_up: "Pike push-up",
    lat_pulldown: "Lat pulldown", assisted_pull_up: "Assisted pull-up", band_pulldown: "Band pulldown",
    leg_press: "Leg press", goblet_squat: "Goblet squat", box_squat: "Box squat", romanian_deadlift: "Romanian deadlift",
    cable_pull_through: "Cable pull-through", bodyweight_hip_hinge: "Bodyweight hip hinge", split_squat: "Split squat", step_up: "Step-up",
    leg_curl: "Leg curl", band_leg_curl: "Band leg curl", standing_calf_raise: "Standing calf raise", cable_lateral_raise: "Cable lateral raise",
    dumbbell_lateral_raise: "Dumbbell lateral raise", biceps_curl: "Biceps curl", triceps_extension: "Triceps extension", dead_bug: "Dead bug",
  },
  tr: {
    barbell_bench_press: "Barbell bench press", dumbbell_bench_press: "Dumbbell bench press", incline_push_up: "Y\u00fckseltilmi\u015f \u015f\u0131nav",
    seated_cable_row: "Oturarak cable row", one_arm_dumbbell_row: "Tek kol dumbbell row", band_row: "Band row",
    machine_shoulder_press: "Makinede omuz press", dumbbell_shoulder_press: "Dumbbell omuz press", pike_push_up: "Pike \u015f\u0131nav",
    lat_pulldown: "Lat pulldown", assisted_pull_up: "Destekli barfiks", band_pulldown: "Band pulldown",
    leg_press: "Leg press", goblet_squat: "Goblet squat", box_squat: "Box squat", romanian_deadlift: "Romanian deadlift",
    cable_pull_through: "Cable pull-through", bodyweight_hip_hinge: "V\u00fccut a\u011f\u0131rl\u0131\u011f\u0131yla hip hinge", split_squat: "Split squat", step_up: "Step-up",
    leg_curl: "Leg curl", band_leg_curl: "Band leg curl", standing_calf_raise: "Ayakta calf raise", cable_lateral_raise: "Cable lateral raise",
    dumbbell_lateral_raise: "Dumbbell lateral raise", biceps_curl: "Biceps curl", triceps_extension: "Triceps extension", dead_bug: "Dead bug",
  },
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
  if (storedName.startsWith("kryvio.adaptive.")) return localizedAdaptiveSessionName(storedName.slice("kryvio.adaptive.".length), locale)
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
  const storedName = String(exercise.name || "")
  if (storedName.startsWith("kryvio.exercise.")) return localizedAdaptiveExerciseName(storedName.slice("kryvio.exercise.".length), locale)
  const key = exercise.id?.startsWith("starter-squat")
    ? "squat"
    : exercise.id?.startsWith("starter-push")
      ? "push"
      : exercise.id?.startsWith("starter-pull")
        ? "pull"
        : null
  return key ? starterWorkoutCopy[locale][key] : storedName
}

export function localizedAdaptiveSessionName(nameKey: string, locale: ProductLocale): string {
  const labels = adaptiveSessionCopy[locale] ?? adaptiveSessionCopy.en
  return nameKey in labels ? labels[nameKey as keyof typeof labels] : nameKey.replaceAll("_", " ")
}

export function localizedAdaptiveExerciseName(exerciseKey: string, locale: ProductLocale): string {
  const labels = adaptiveExerciseCopy[locale] ?? adaptiveExerciseCopy.en
  return exerciseKey in labels ? labels[exerciseKey as keyof typeof labels] : exerciseKey.replaceAll("_", " ")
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
