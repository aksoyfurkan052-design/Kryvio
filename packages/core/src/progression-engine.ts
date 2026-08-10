import type {
  IntelligenceConfidence,
  IntelligenceEnvironment,
  MissingEvidence,
  SafetyConstraint,
} from "./intelligence-contracts"
import { lowerIntelligenceConfidence } from "./intelligence-contracts"
import {
  buildExerciseFeatureSet,
  type ExerciseIdentity,
  type ExerciseSessionObservation,
} from "./exercise-intelligence"

export const PROGRESSION_POLICY_VERSION = "kryvio-progression-v1" as const
export const EXERCISE_RESPONSE_PROFILE_VERSION = "kryvio-exercise-response-v1" as const

export type ProgressionCandidateType =
  | "increase_load"
  | "increase_repetition_target"
  | "hold_load_build_reps"
  | "maintain"
  | "repeat_session"
  | "reduce_optional_volume"
  | "reduce_load"
  | "increase_rest_interval"
  | "substitute_exercise"
  | "review_technique"
  | "review_recovery"
  | "consider_deload"
  | "insufficient_evidence"

export interface ExercisePrescription {
  load: number | null
  repRange: { minimum: number; maximum: number }
  requiredSets: number
  optionalSets: number
  restSeconds: number
}

export interface ProgressionDecision {
  id: string
  accountId: string
  environment: IntelligenceEnvironment
  exerciseIdentity: ExerciseIdentity
  nextSessionId: string
  candidateType: ProgressionCandidateType
  currentPrescription: ExercisePrescription
  proposedPrescription: ExercisePrescription
  usedSessions: string[]
  excludedSessions: Array<{ id: string; reason: string }>
  confidence: IntelligenceConfidence
  evidence: Array<{ code: string; sourceIds: string[] }>
  missingEvidence: MissingEvidence[]
  blockers: string[]
  safetyConstraints: SafetyConstraint[]
  whyKeys: string[]
  whatWouldChangeKeys: string[]
  generatedAt: string
  expiresAt: string
  recommendationId: string | null
  recommendationVersion: string | null
  policyVersion: typeof PROGRESSION_POLICY_VERSION
  modelVersion: null
  idempotencyKey: string
  automaticApply: false
  userConfirmationRequired: boolean
  reversible: true
  usesOneRepMax: false
  changesCalorieTarget: false
  createsDiagnosis: false
}

export interface ProgressionOutcomeObservation {
  id: string
  accountId: string
  environment: IntelligenceEnvironment
  exerciseIdentityKey: string
  decisionId: string
  candidateType: ProgressionCandidateType
  resolution: "accepted" | "rejected" | "expired"
  completed: boolean
  targetAchieved: boolean
  reverted: boolean
  occurredAt: string
  policyVersion: string
  resultVersion: number
}

export interface ConfidenceValue {
  value: number | null
  confidence: IntelligenceConfidence
  evidenceCount: number
}

export interface LoadStepObservation {
  outcomeId: string
  decisionId: string
  candidateType: ProgressionCandidateType
  occurredAt: string
  completed: boolean
  targetAchieved: boolean
  reverted: boolean
}

export interface ExerciseResponseProfile {
  id: string
  accountId: string
  environment: IntelligenceEnvironment
  exerciseIdentity: ExerciseIdentity
  comparableSessionCount: number
  validWorkingSetCount: number
  observedSessionCount: number
  observedOutcomeCount: number
  currentLoadTrend: "improving" | "stable" | "declining" | "unknown"
  repetitionTrend: "improving" | "stable" | "declining" | "unknown"
  completionTrend: "improving" | "stable" | "declining" | "unknown"
  rirCalibration: ConfidenceValue
  successfulLoadStepHistory: LoadStepObservation[]
  failedLoadStepHistory: LoadStepObservation[]
  preferredProgressionMode: "load" | "repetitions" | "volume" | "mixed" | "unknown"
  availableIncrement: number | null
  incrementUnit: ExerciseSessionObservation["incrementUnit"]
  recoverySensitivity: ConfidenceValue
  fatigueSensitivity: ConfidenceValue
  loadAcceptanceRate: number | null
  repetitionAcceptanceRate: number | null
  completionRate: number | null
  responseTrend: "positive" | "stable" | "negative" | "unknown"
  evidenceSessionIds: string[]
  evidenceOutcomeIds: string[]
  rejectedOutcomeIds: string[]
  confidence: IntelligenceConfidence
  evidenceWindowStart: string | null
  evidenceWindowEnd: string | null
  updatedAt: string
  expiresAt: string
  policyVersion: typeof EXERCISE_RESPONSE_PROFILE_VERSION
  safetyPolicyMutable: false
}

export interface GenerateProgressionDecisionInput {
  accountId: string
  environment: IntelligenceEnvironment
  exerciseIdentity: ExerciseIdentity
  sessions: ExerciseSessionObservation[]
  currentPrescription: ExercisePrescription
  nextSessionId: string
  recommendationId?: string | null
  recommendationVersion?: string | null
  now: string
}

export function generateProgressionDecision(input: GenerateProgressionDecisionInput): ProgressionDecision {
  assertDecisionInput(input)
  const scopedSessions = input.sessions.filter((session) =>
    session.accountId === input.accountId
    && session.environment === input.environment
    && session.exerciseIdentity.identityKey === input.exerciseIdentity.identityKey)
  const features = buildExerciseFeatureSet(scopedSessions, { now: input.now, staleAfterDays: 120, maxSessions: 4 })
  const latestRaw = [...scopedSessions]
    .filter((session) => Date.parse(session.occurredAt) <= Date.parse(input.now))
    .sort((left, right) => left.occurredAt.localeCompare(right.occurredAt) || left.id.localeCompare(right.id))
    .at(-1)
  const comparable = features.comparableSessions
  const latest = comparable.at(-1)
  const missingEvidence: MissingEvidence[] = []
  const blockers: string[] = []
  const safetyConstraints: SafetyConstraint[] = []
  let candidateType: ProgressionCandidateType
  const proposed = clonePrescription(input.currentPrescription)

  if (latestRaw?.painConstraint) {
    candidateType = "review_technique"
    blockers.push("pain_constraint")
    safetyConstraints.push({
      code: "pain_constraint",
      domain: "training",
      severity: "blocking",
      sourceId: latestRaw.id,
      detailKey: "intelligence.safety.pain_constraint",
      createsDiagnosis: false,
    })
  } else if (comparable.length < 2) {
    candidateType = "insufficient_evidence"
    missingEvidence.push({
      code: "current_comparable_sessions",
      domain: "training",
      required: true,
      detailKey: "intelligence.missing.current_comparable_sessions",
    })
  } else if (shouldScreenForDeload(features)) {
    candidateType = "consider_deload"
    if (input.currentPrescription.optionalSets > 0) {
      proposed.optionalSets = Math.max(0, input.currentPrescription.optionalSets - 1)
    }
  } else if (shouldIncreaseRest(features)) {
    candidateType = "increase_rest_interval"
    proposed.restSeconds = Math.min(600, input.currentPrescription.restSeconds + 30)
  } else if (features.completionTrend === "declining" && comparable.slice(-2).every((session) => session.recoveryState !== "normal")) {
    if (input.currentPrescription.optionalSets > 0) {
      candidateType = "reduce_optional_volume"
      proposed.optionalSets = Math.max(0, input.currentPrescription.optionalSets - 1)
    } else {
      candidateType = "repeat_session"
    }
  } else if (canProgressLoad(input.exerciseIdentity, comparable)) {
    candidateType = "increase_load"
    proposed.load = nextEquipmentLoad(
      input.currentPrescription.load,
      latestRaw?.availableIncrement ?? null,
      input.exerciseIdentity.loadSemantics,
    )
    proposed.repRange = {
      minimum: input.currentPrescription.repRange.minimum,
      maximum: Math.min(
        input.currentPrescription.repRange.maximum,
        input.currentPrescription.repRange.minimum + 2,
      ),
    }
    if (proposed.load === input.currentPrescription.load) candidateType = "hold_load_build_reps"
  } else if (features.repetitionTrend === "improving" || features.repetitionTrend === "stable") {
    candidateType = "hold_load_build_reps"
  } else {
    candidateType = "repeat_session"
  }

  let confidence = features.confidence
  if (missingEvidence.some((item) => item.required)) confidence = "low"
  if (latest?.nutritionPhase === "deficit" || comparable.some((session) => session.recoveryFreshness !== "current")) {
    confidence = lowerIntelligenceConfidence(confidence)
  }
  if (safetyConstraints.length > 0) confidence = "low"

  const sourceIds = comparable.map((session) => session.id)
  const idSeed = [input.accountId, input.environment, input.exerciseIdentity.identityKey, input.nextSessionId, input.now, candidateType].join("|")
  const id = `progression:${stableHash(idSeed)}`
  return {
    id,
    accountId: input.accountId,
    environment: input.environment,
    exerciseIdentity: { ...input.exerciseIdentity },
    nextSessionId: input.nextSessionId,
    candidateType,
    currentPrescription: clonePrescription(input.currentPrescription),
    proposedPrescription: proposed,
    usedSessions: sourceIds,
    excludedSessions: [...features.excludedSessions],
    confidence,
    evidence: sourceIds.length > 0 ? [{ code: "comparable_exercise_sessions", sourceIds }] : [],
    missingEvidence,
    blockers,
    safetyConstraints,
    whyKeys: [`intelligence.progression.why.${candidateType}`],
    whatWouldChangeKeys: [`intelligence.progression.change.${candidateType}`],
    generatedAt: input.now,
    expiresAt: addDays(input.now, 14),
    recommendationId: input.recommendationId ?? null,
    recommendationVersion: input.recommendationVersion ?? null,
    policyVersion: PROGRESSION_POLICY_VERSION,
    modelVersion: null,
    idempotencyKey: `progression-apply:${stableHash(`${id}|${input.nextSessionId}`)}`,
    automaticApply: false,
    userConfirmationRequired: candidateType !== "insufficient_evidence" && candidateType !== "repeat_session" && candidateType !== "hold_load_build_reps",
    reversible: true,
    usesOneRepMax: false,
    changesCalorieTarget: false,
    createsDiagnosis: false,
  }
}

function shouldScreenForDeload(features: ReturnType<typeof buildExerciseFeatureSet>) {
  const recent = features.comparableSessions.slice(-4)
  if (recent.length < 4) return false
  const repeatedRecoveryConstraint = recent.slice(-3).every((session) => session.recoveryState !== "normal")
  const performanceNotImproving = features.repetitionTrend === "declining"
    || features.completionTrend === "declining"
    || (features.repetitionTrend === "stable" && features.currentLoadTrend === "stable")
  return repeatedRecoveryConstraint && performanceNotImproving
}

function shouldIncreaseRest(features: ReturnType<typeof buildExerciseFeatureSet>) {
  const recent = features.comparableSessions.slice(-4)
  if (recent.length < 4) return false
  const repeatedHighEffort = recent.every((session) => session.averageRir !== null && session.averageRir <= 1)
  return repeatedHighEffort
    && features.currentLoadTrend === "stable"
    && features.repetitionTrend === "stable"
    && features.completionTrend !== "improving"
}

export function buildExerciseResponseProfile(input: {
  accountId: string
  environment: IntelligenceEnvironment
  exerciseIdentity: ExerciseIdentity
  sessions: ExerciseSessionObservation[]
  outcomes: ProgressionOutcomeObservation[]
  now: string
}): ExerciseResponseProfile {
  const scopedSessions = input.sessions.filter((session) =>
    session.accountId === input.accountId
    && session.environment === input.environment
    && session.exerciseIdentity.identityKey === input.exerciseIdentity.identityKey)
  const features = buildExerciseFeatureSet(scopedSessions, { now: input.now, staleAfterDays: 120, maxSessions: 4 })
  const orderedOutcomes = [...input.outcomes]
    .filter((outcome) => outcome.accountId === input.accountId
      && outcome.environment === input.environment
      && outcome.exerciseIdentityKey === input.exerciseIdentity.identityKey
      && Number.isFinite(Date.parse(outcome.occurredAt))
      && Date.parse(outcome.occurredAt) <= Date.parse(input.now))
    .sort((left, right) => left.occurredAt.localeCompare(right.occurredAt) || left.id.localeCompare(right.id))
    .slice(-12)
  const load = orderedOutcomes.filter((outcome) => outcome.candidateType === "increase_load")
  const repetitions = orderedOutcomes.filter((outcome) => outcome.candidateType === "hold_load_build_reps")
  const successful = orderedOutcomes.filter((outcome) => outcome.resolution === "accepted" && outcome.completed && outcome.targetAchieved && !outcome.reverted)
  const rejectedLoad = load.filter((outcome) => outcome.resolution === "rejected" || outcome.reverted).length
  const acceptedRepetitions = repetitions.filter((outcome) => outcome.resolution === "accepted" && outcome.completed && outcome.targetAchieved && !outcome.reverted).length
  const preferredProgressionMode = rejectedLoad >= 3 && acceptedRepetitions >= 1
    ? "repetitions"
    : acceptanceRate(load) !== null && (acceptanceRate(load) ?? 0) >= 0.67
      ? "load"
      : "unknown"
  const confidence: IntelligenceConfidence = features.comparableSessions.length >= 2 && orderedOutcomes.length >= 3 ? "medium" : "low"
  const latestSession = [...scopedSessions].sort((left, right) => left.occurredAt.localeCompare(right.occurredAt)).at(-1)
  const successfulLoadStepHistory = load
    .filter((outcome) => outcome.resolution === "accepted" && outcome.completed && outcome.targetAchieved && !outcome.reverted)
    .map(loadStepObservation)
  const failedLoadStepHistory = load
    .filter((outcome) => outcome.resolution === "rejected" || !outcome.targetAchieved || outcome.reverted)
    .map(loadStepObservation)
  return {
    id: `exercise-response:${stableHash(`${input.accountId}|${input.environment}|${input.exerciseIdentity.identityKey}`)}`,
    accountId: input.accountId,
    environment: input.environment,
    exerciseIdentity: { ...input.exerciseIdentity },
    comparableSessionCount: features.comparableSessions.length,
    validWorkingSetCount: features.validWorkingSetCount,
    observedSessionCount: features.comparableSessions.length,
    observedOutcomeCount: orderedOutcomes.length,
    currentLoadTrend: features.currentLoadTrend,
    repetitionTrend: features.repetitionTrend,
    completionTrend: features.completionTrend,
    rirCalibration: { value: null, confidence: "low", evidenceCount: features.validWorkingSetCount },
    successfulLoadStepHistory,
    failedLoadStepHistory,
    preferredProgressionMode,
    availableIncrement: latestSession?.availableIncrement ?? null,
    incrementUnit: latestSession?.incrementUnit ?? "bodyweight",
    recoverySensitivity: recoverySensitivity(features.comparableSessions),
    fatigueSensitivity: fatigueSensitivity(features.comparableSessions),
    loadAcceptanceRate: acceptanceRate(load),
    repetitionAcceptanceRate: acceptanceRate(repetitions),
    completionRate: orderedOutcomes.length ? round(successful.length / orderedOutcomes.length) : null,
    responseTrend: features.repetitionTrend === "improving" || features.currentLoadTrend === "improving"
      ? "positive"
      : features.repetitionTrend === "declining" || features.completionTrend === "declining"
        ? "negative"
        : features.comparableSessions.length > 1 ? "stable" : "unknown",
    evidenceSessionIds: features.comparableSessions.map((session) => session.id),
    evidenceOutcomeIds: orderedOutcomes.map((outcome) => outcome.id),
    rejectedOutcomeIds: orderedOutcomes.filter((outcome) => outcome.resolution === "rejected" || outcome.reverted).map((outcome) => outcome.id),
    confidence,
    evidenceWindowStart: features.evidenceWindowStart,
    evidenceWindowEnd: features.evidenceWindowEnd,
    updatedAt: input.now,
    expiresAt: addDays(input.now, 56),
    policyVersion: EXERCISE_RESPONSE_PROFILE_VERSION,
    safetyPolicyMutable: false,
  }
}

function loadStepObservation(outcome: ProgressionOutcomeObservation): LoadStepObservation {
  return {
    outcomeId: outcome.id,
    decisionId: outcome.decisionId,
    candidateType: outcome.candidateType,
    occurredAt: outcome.occurredAt,
    completed: outcome.completed,
    targetAchieved: outcome.targetAchieved,
    reverted: outcome.reverted,
  }
}

function recoverySensitivity(sessions: ReturnType<typeof buildExerciseFeatureSet>["comparableSessions"]): ConfidenceValue {
  const normal = sessions.filter((session) => session.recoveryState === "normal")
  const reduced = sessions.filter((session) => session.recoveryState === "reduced" || session.recoveryState === "recovery_focused")
  if (normal.length < 2 || reduced.length < 2) return { value: null, confidence: "low", evidenceCount: normal.length + reduced.length }
  const delta = mean(reduced.map((session) => session.completionRate)) - mean(normal.map((session) => session.completionRate))
  return { value: round(delta), confidence: "medium", evidenceCount: normal.length + reduced.length }
}

function fatigueSensitivity(sessions: ReturnType<typeof buildExerciseFeatureSet>["comparableSessions"]): ConfidenceValue {
  if (sessions.length < 4) return { value: null, confidence: "low", evidenceCount: sessions.length }
  const first = sessions.slice(0, 2)
  const last = sessions.slice(-2)
  return {
    value: round(mean(last.map((session) => session.completionRate)) - mean(first.map((session) => session.completionRate))),
    confidence: "medium",
    evidenceCount: sessions.length,
  }
}

function canProgressLoad(identity: ExerciseIdentity, sessions: ReturnType<typeof buildExerciseFeatureSet>["comparableSessions"]) {
  if (sessions.length < 3) return false
  const latest = sessions.at(-1)
  if (!latest || latest.painConstraint || latest.sorenessConstraint || !latest.controlledTechnique) return false
  return latest.upperRangeCompletion >= 1 && (latest.averageRir ?? 0) >= 1
}

function nextEquipmentLoad(current: number | null, increment: number | null, semantics: ExerciseIdentity["loadSemantics"]) {
  if (current === null || increment === null || !Number.isFinite(current) || !Number.isFinite(increment) || increment <= 0) return current
  if (semantics === "assistance") return round(Math.max(0, current - increment))
  if (semantics === "bodyweight" || semantics === "duration" || semantics === "distance" || semantics === "unknown") return current
  return round(current + increment)
}

function acceptanceRate(outcomes: ProgressionOutcomeObservation[]) {
  if (outcomes.length === 0) return null
  const accepted = outcomes.filter((outcome) => outcome.resolution === "accepted" && !outcome.reverted).length
  return round(accepted / outcomes.length)
}

function mean(values: number[]) {
  return values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : 0
}

function assertDecisionInput(input: GenerateProgressionDecisionInput) {
  if (!input.accountId.trim()) throw new Error("account_id_required")
  if (!input.nextSessionId.trim()) throw new Error("next_session_id_required")
  if (!Number.isFinite(Date.parse(input.now))) throw new Error("invalid_decision_time")
  const range = input.currentPrescription.repRange
  if (!Number.isInteger(range.minimum) || !Number.isInteger(range.maximum) || range.minimum < 1 || range.maximum < range.minimum) throw new Error("invalid_rep_range")
  if (input.currentPrescription.load !== null && (!Number.isFinite(input.currentPrescription.load) || input.currentPrescription.load < 0)) throw new Error("invalid_load")
  if (![input.currentPrescription.requiredSets, input.currentPrescription.optionalSets, input.currentPrescription.restSeconds].every(Number.isFinite)) throw new Error("invalid_prescription")
}

function clonePrescription(value: ExercisePrescription): ExercisePrescription {
  return { ...value, repRange: { ...value.repRange } }
}

function addDays(value: string, days: number) {
  return new Date(Date.parse(value) + days * 86_400_000).toISOString()
}

function stableHash(value: string) {
  let hash = 2166136261
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index)
    hash = Math.imul(hash, 16777619)
  }
  return (hash >>> 0).toString(16).padStart(8, "0")
}

function round(value: number) {
  return Math.round(value * 1000) / 1000
}
