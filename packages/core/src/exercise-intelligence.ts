import type { IntelligenceConfidence, IntelligenceEnvironment } from "./intelligence-contracts"
import type { NutritionPhase } from "./nutrition-phase"

export const EXERCISE_IDENTITY_SCHEMA_VERSION = 1 as const
export const INTELLIGENCE_FEATURE_POLICY_VERSION = "kryvio-exercise-features-v1" as const

export type ExerciseLoadSemantics =
  | "external_total"
  | "external_per_hand"
  | "external_per_side"
  | "assistance"
  | "bodyweight"
  | "bodyweight_plus_external"
  | "duration"
  | "distance"
  | "unknown"

export type ExerciseLaterality = "bilateral" | "unilateral" | "alternating" | "unknown"

export interface ExerciseIdentity {
  identityKey: string
  canonicalExerciseId: string
  userCreatedExerciseId: string | null
  planExerciseInstanceId: string
  variantId: string
  equipmentClass: string
  implementId: string | null
  loadSemantics: ExerciseLoadSemantics
  laterality: ExerciseLaterality
  rangeOfMotion: string
  movementPattern: string
  substitutionGroup: string | null
  schemaVersion: typeof EXERCISE_IDENTITY_SCHEMA_VERSION
}

export type ExerciseSetClass =
  | "warm_up"
  | "working"
  | "top_set"
  | "back_off"
  | "optional"
  | "skipped"
  | "failed"
  | "invalid"
  | "amrap"
  | "drop_set"
  | "cluster"
  | "rest_pause"
  | "assisted"
  | "technique"
  | "rehab"
  | "partial"

export interface ExerciseSetObservation {
  id: string
  classification: ExerciseSetClass
  completed: boolean
  load: number | null
  reps: number | null
  rir: number | null
  technique: "controlled" | "uncertain" | "compromised" | "unreported"
}

export interface ExerciseSessionObservation {
  id: string
  accountId: string
  environment: IntelligenceEnvironment
  exerciseIdentity: ExerciseIdentity
  occurredAt: string
  planInstanceId: string
  planVersion: number
  sessionSlotKey: string
  repRange: { minimum: number; maximum: number }
  requiredSetCount: number
  optionalSetCount: number
  availableIncrement: number | null
  incrementUnit: "kg" | "lb" | "assistance" | "bodyweight"
  sets: ExerciseSetObservation[]
  recovery: { state: "normal" | "reduced" | "recovery_focused" | "unknown"; freshness: "current" | "aging" | "stale" | "missing" }
  nutritionPhase: NutritionPhase
  painConstraint: boolean
  sorenessConstraint: boolean
  durationSeconds: number
  comparableAcrossPlanVersions?: boolean
}

export type TrendState = "improving" | "stable" | "declining" | "unknown"

export interface ExerciseSessionFeature {
  id: string
  occurredAt: string
  averageLoad: number | null
  averageReps: number | null
  averageRir: number | null
  completionRate: number
  upperRangeCompletion: number
  validWorkingSetCount: number
  controlledTechnique: boolean
  painConstraint: boolean
  sorenessConstraint: boolean
  recoveryState: ExerciseSessionObservation["recovery"]["state"]
  recoveryFreshness: ExerciseSessionObservation["recovery"]["freshness"]
  nutritionPhase: NutritionPhase
}

export interface ExerciseFeatureSet {
  accountId: string | null
  environment: IntelligenceEnvironment | null
  exerciseIdentity: ExerciseIdentity | null
  comparableSessions: ExerciseSessionFeature[]
  excludedSessions: Array<{ id: string; reason: "identity_mismatch" | "plan_mismatch" | "slot_mismatch" | "rep_range_mismatch" | "stale" | "insufficient_working_sets" }>
  validWorkingSetCount: number
  currentLoadTrend: TrendState
  repetitionTrend: TrendState
  completionTrend: TrendState
  confidence: IntelligenceConfidence
  evidenceWindowStart: string | null
  evidenceWindowEnd: string | null
  policyVersion: typeof INTELLIGENCE_FEATURE_POLICY_VERSION
}

const SET_CLASSES: ExerciseSetClass[] = ["warm_up", "working", "top_set", "back_off", "optional", "skipped", "failed", "invalid", "amrap", "drop_set", "cluster", "rest_pause", "assisted", "technique", "rehab", "partial"]

export function buildExerciseIdentity(input: Omit<ExerciseIdentity, "identityKey" | "schemaVersion">): ExerciseIdentity {
  const normalized = {
    canonicalExerciseId: identityPart(input.canonicalExerciseId),
    userCreatedExerciseId: input.userCreatedExerciseId ? identityPart(input.userCreatedExerciseId) : null,
    planExerciseInstanceId: identityPart(input.planExerciseInstanceId),
    variantId: identityPart(input.variantId),
    equipmentClass: identityPart(input.equipmentClass),
    implementId: input.implementId ? identityPart(input.implementId) : null,
    loadSemantics: input.loadSemantics,
    laterality: input.laterality,
    rangeOfMotion: identityPart(input.rangeOfMotion),
    movementPattern: identityPart(input.movementPattern),
    substitutionGroup: input.substitutionGroup ? identityPart(input.substitutionGroup) : null,
  }
  const identityKey = [
    "exercise-v1",
    normalized.canonicalExerciseId,
    normalized.userCreatedExerciseId ?? "none",
    normalized.planExerciseInstanceId,
    normalized.variantId,
    normalized.equipmentClass,
    normalized.implementId ?? "none",
    normalized.loadSemantics,
    normalized.laterality,
    normalized.rangeOfMotion,
    normalized.movementPattern,
    normalized.substitutionGroup ?? "none",
  ].map(encodeURIComponent).join(":")
  return { ...normalized, identityKey, schemaVersion: EXERCISE_IDENTITY_SCHEMA_VERSION }
}

export function classifyExerciseSet(input: {
  completed: boolean
  load: number | null
  reps: number | null
  explicitClass?: ExerciseSetClass
  failed?: boolean
  optional?: boolean
  amrap?: boolean
  dropSet?: boolean
  cluster?: boolean
  restPause?: boolean
  assisted?: boolean
  technique?: boolean
  rehab?: boolean
  partial?: boolean
}): ExerciseSetClass {
  if (input.explicitClass && SET_CLASSES.includes(input.explicitClass)) return input.explicitClass
  if ((input.load !== null && (!Number.isFinite(input.load) || input.load < 0)) || (input.reps !== null && (!Number.isFinite(input.reps) || input.reps < 0))) return "invalid"
  if (input.failed) return "failed"
  if (!input.completed) return input.partial ? "partial" : "skipped"
  if (input.rehab) return "rehab"
  if (input.technique) return "technique"
  if (input.dropSet) return "drop_set"
  if (input.cluster) return "cluster"
  if (input.restPause) return "rest_pause"
  if (input.amrap) return "amrap"
  if (input.assisted) return "assisted"
  if (input.optional) return "optional"
  return "working"
}

export function isProgressionEligibleSet(set: ExerciseSetObservation): boolean {
  return set.completed
    && (set.classification === "working" || set.classification === "top_set" || set.classification === "back_off")
    && set.reps !== null
    && Number.isFinite(set.reps)
    && set.reps >= 0
    && (set.load === null || Number.isFinite(set.load))
    && set.technique !== "compromised"
}

export function areExerciseSessionsComparable(left: ExerciseSessionObservation, right: ExerciseSessionObservation): boolean {
  if (left.accountId !== right.accountId || left.environment !== right.environment) return false
  if (left.exerciseIdentity.identityKey !== right.exerciseIdentity.identityKey) return false
  if (left.planInstanceId !== right.planInstanceId) return false
  if (left.sessionSlotKey !== right.sessionSlotKey) return false
  if (left.repRange.minimum !== right.repRange.minimum || left.repRange.maximum !== right.repRange.maximum) return false
  if (left.incrementUnit !== right.incrementUnit) return false
  if (left.planVersion !== right.planVersion && !(left.comparableAcrossPlanVersions && right.comparableAcrossPlanVersions)) return false
  return true
}

export function buildExerciseFeatureSet(
  sessions: ExerciseSessionObservation[],
  options: { now?: string; staleAfterDays?: number; maxSessions?: number } = {},
): ExerciseFeatureSet {
  const now = new Date(options.now ?? Date.now())
  const staleAfterMs = Math.max(1, options.staleAfterDays ?? 120) * 86_400_000
  const maxSessions = Math.min(4, Math.max(1, options.maxSessions ?? 4))
  const sorted = [...sessions].sort((left, right) => left.occurredAt.localeCompare(right.occurredAt) || left.id.localeCompare(right.id))
  const dominantIdentity = mostFrequentIdentity(sorted)
  const identitySessions = sorted.filter((item) => item.exerciseIdentity.identityKey === dominantIdentity)
  const currentIdentitySessions = identitySessions.filter((item) => validDate(item.occurredAt) && now.getTime() - Date.parse(item.occurredAt) <= staleAfterMs)
  const anchor = currentIdentitySessions.at(-1) ?? identitySessions.at(-1) ?? null
  const excludedSessions: ExerciseFeatureSet["excludedSessions"] = []
  const comparable: ExerciseSessionFeature[] = []

  for (const item of sorted) {
    if (!anchor || item.exerciseIdentity.identityKey !== anchor.exerciseIdentity.identityKey) {
      excludedSessions.push({ id: item.id, reason: "identity_mismatch" })
      continue
    }
    if (!validDate(item.occurredAt) || now.getTime() - Date.parse(item.occurredAt) > staleAfterMs) {
      excludedSessions.push({ id: item.id, reason: "stale" })
      continue
    }
    const mismatch = comparabilityMismatch(anchor, item)
    if (mismatch) {
      excludedSessions.push({ id: item.id, reason: mismatch })
      continue
    }
    const feature = sessionFeature(item)
    if (feature.validWorkingSetCount === 0) {
      excludedSessions.push({ id: item.id, reason: "insufficient_working_sets" })
      continue
    }
    comparable.push(feature)
  }

  const selected = comparable.slice(-maxSessions)
  return {
    accountId: anchor?.accountId ?? null,
    environment: anchor?.environment ?? null,
    exerciseIdentity: anchor ? { ...anchor.exerciseIdentity } : null,
    comparableSessions: selected,
    excludedSessions: excludedSessions.sort((left, right) => left.id.localeCompare(right.id)),
    validWorkingSetCount: selected.reduce((sum, item) => sum + item.validWorkingSetCount, 0),
    currentLoadTrend: trend(selected.map((item) => effectiveLoad(item.averageLoad, anchor?.exerciseIdentity.loadSemantics ?? "unknown"))),
    repetitionTrend: trend(selected.map((item) => item.averageReps)),
    completionTrend: trend(selected.map((item) => item.completionRate)),
    confidence: selected.length >= 4 ? "high" : selected.length >= 2 ? "medium" : "low",
    evidenceWindowStart: selected[0]?.occurredAt ?? null,
    evidenceWindowEnd: selected.at(-1)?.occurredAt ?? null,
    policyVersion: INTELLIGENCE_FEATURE_POLICY_VERSION,
  }
}

function sessionFeature(session: ExerciseSessionObservation): ExerciseSessionFeature {
  const sets = session.sets.filter(isProgressionEligibleSet)
  const completedRequired = sets.slice(0, session.requiredSetCount).filter((set) => set.completed).length
  return {
    id: session.id,
    occurredAt: session.occurredAt,
    averageLoad: meanNullable(sets.map((set) => set.load)),
    averageReps: meanNullable(sets.map((set) => set.reps)),
    averageRir: meanNullable(sets.map((set) => set.rir)),
    completionRate: session.requiredSetCount > 0 ? round(completedRequired / session.requiredSetCount) : sets.length ? 1 : 0,
    upperRangeCompletion: session.requiredSetCount > 0 ? round(sets.slice(0, session.requiredSetCount).filter((set) => (set.reps ?? -1) >= session.repRange.maximum).length / session.requiredSetCount) : 0,
    validWorkingSetCount: sets.length,
    controlledTechnique: sets.length > 0 && sets.every((set) => set.technique === "controlled"),
    painConstraint: session.painConstraint,
    sorenessConstraint: session.sorenessConstraint,
    recoveryState: session.recovery.state,
    recoveryFreshness: session.recovery.freshness,
    nutritionPhase: session.nutritionPhase,
  }
}

function comparabilityMismatch(anchor: ExerciseSessionObservation, item: ExerciseSessionObservation): ExerciseFeatureSet["excludedSessions"][number]["reason"] | null {
  if (anchor.accountId !== item.accountId || anchor.environment !== item.environment) return "identity_mismatch"
  if (anchor.planInstanceId !== item.planInstanceId || (anchor.planVersion !== item.planVersion && !(anchor.comparableAcrossPlanVersions && item.comparableAcrossPlanVersions))) return "plan_mismatch"
  if (anchor.sessionSlotKey !== item.sessionSlotKey) return "slot_mismatch"
  if (anchor.repRange.minimum !== item.repRange.minimum || anchor.repRange.maximum !== item.repRange.maximum) return "rep_range_mismatch"
  return null
}

function mostFrequentIdentity(sessions: ExerciseSessionObservation[]) {
  const counts = new Map<string, number>()
  for (const item of sessions) counts.set(item.exerciseIdentity.identityKey, (counts.get(item.exerciseIdentity.identityKey) ?? 0) + 1)
  return [...counts.entries()].sort((left, right) => right[1] - left[1] || left[0].localeCompare(right[0]))[0]?.[0] ?? ""
}

function effectiveLoad(value: number | null, semantics: ExerciseLoadSemantics) {
  if (value === null) return null
  return semantics === "assistance" ? -value : value
}

function trend(values: Array<number | null>): TrendState {
  const valid = values.filter((value): value is number => value !== null && Number.isFinite(value))
  if (valid.length < 2) return "unknown"
  const delta = valid.at(-1)! - valid[0]
  const threshold = Math.max(0.05, Math.abs(valid[0]) * 0.015)
  return delta > threshold ? "improving" : delta < -threshold ? "declining" : "stable"
}

function meanNullable(values: Array<number | null>) {
  const valid = values.filter((value): value is number => value !== null && Number.isFinite(value))
  return valid.length ? round(valid.reduce((sum, value) => sum + value, 0) / valid.length) : null
}

function identityPart(value: string) {
  const normalized = value.trim().toLowerCase().replace(/[^a-z0-9._-]+/g, "_").replace(/^_+|_+$/g, "")
  if (!normalized || normalized.length > 120) throw new Error("invalid_exercise_identity_part")
  return normalized
}

function validDate(value: string) {
  return Number.isFinite(Date.parse(value))
}

function round(value: number) {
  return Math.round(value * 1000) / 1000
}
