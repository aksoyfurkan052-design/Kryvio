import type { IntelligenceEnvironment } from "./intelligence-contracts"
import type { ExerciseIdentity, ExerciseSessionObservation } from "./exercise-intelligence"
import {
  buildExerciseResponseProfile,
  type ExerciseResponseProfile,
  type ProgressionCandidateType,
  type ProgressionOutcomeObservation,
} from "./progression-engine"

export const OUTCOME_LEARNING_POLICY_VERSION = "kryvio-outcome-learning-v1" as const
export const OUTCOME_EVENT_SCHEMA_VERSION = 1 as const

export interface IntelligenceOutcomeEvent extends ProgressionOutcomeObservation {
  requestId: string
  idempotencyKey: string
  payloadHash: string
  sourceEventCursor: string | null
  recommendationId: string | null
  recommendationVersion: string | null
  observedOutcomeQuality: "complete" | "partial" | "insufficient"
  createdAt: string
  schemaVersion: typeof OUTCOME_EVENT_SCHEMA_VERSION
  learningPolicyVersion: typeof OUTCOME_LEARNING_POLICY_VERSION
}

export type OutcomeAppendResult =
  | { status: "appended"; event: IntelligenceOutcomeEvent; history: IntelligenceOutcomeEvent[] }
  | { status: "replayed"; event: IntelligenceOutcomeEvent; history: IntelligenceOutcomeEvent[] }
  | { status: "conflict"; conflictCode: "request_payload_conflict" | "idempotency_payload_conflict"; history: IntelligenceOutcomeEvent[] }

const OUTCOME_KEYS = new Set([
  "id", "accountId", "environment", "exerciseIdentityKey", "decisionId", "candidateType", "resolution",
  "completed", "targetAchieved", "reverted", "occurredAt", "policyVersion", "resultVersion", "requestId",
  "idempotencyKey", "payloadHash", "sourceEventCursor", "recommendationId", "recommendationVersion",
  "observedOutcomeQuality", "createdAt", "schemaVersion", "learningPolicyVersion",
])

export function parseIntelligenceOutcomeEvent(value: unknown): IntelligenceOutcomeEvent {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("invalid_outcome_payload")
  const row = value as Record<string, unknown>
  if (Object.keys(row).some((key) => !OUTCOME_KEYS.has(key))) throw new Error("unknown_outcome_field")
  const candidateTypes: ProgressionCandidateType[] = [
    "increase_load", "increase_repetition_target", "hold_load_build_reps", "maintain", "repeat_session",
    "reduce_optional_volume", "reduce_load", "increase_rest_interval", "substitute_exercise", "review_technique",
    "review_recovery", "consider_deload", "insufficient_evidence",
  ]
  const stringFields = ["id", "accountId", "environment", "exerciseIdentityKey", "decisionId", "candidateType", "resolution", "occurredAt", "policyVersion", "requestId", "idempotencyKey", "payloadHash", "observedOutcomeQuality", "createdAt", "learningPolicyVersion"]
  if (stringFields.some((key) => typeof row[key] !== "string" || !(row[key] as string).trim())) throw new Error("invalid_outcome_field")
  if (!candidateTypes.includes(row.candidateType as ProgressionCandidateType)) throw new Error("invalid_outcome_candidate")
  if (!["production", "preview", "development", "test", "local"].includes(row.environment as string)) throw new Error("invalid_outcome_environment")
  if (!["accepted", "rejected", "expired"].includes(row.resolution as string)) throw new Error("invalid_outcome_resolution")
  if (!["complete", "partial", "insufficient"].includes(row.observedOutcomeQuality as string)) throw new Error("invalid_outcome_quality")
  if (!/^[a-f0-9]{64}$/.test(row.payloadHash as string)) throw new Error("invalid_outcome_hash")
  if (![row.completed, row.targetAchieved, row.reverted].every((item) => typeof item === "boolean")) throw new Error("invalid_outcome_boolean")
  if (!Number.isInteger(row.resultVersion) || (row.resultVersion as number) < 1) throw new Error("invalid_outcome_result_version")
  if (row.schemaVersion !== OUTCOME_EVENT_SCHEMA_VERSION || row.learningPolicyVersion !== OUTCOME_LEARNING_POLICY_VERSION) throw new Error("invalid_outcome_contract_version")
  if (![row.occurredAt, row.createdAt].every((item) => Number.isFinite(Date.parse(item as string)))) throw new Error("invalid_outcome_time")
  if (row.sourceEventCursor !== null && typeof row.sourceEventCursor !== "string") throw new Error("invalid_outcome_cursor")
  if (row.recommendationId !== null && typeof row.recommendationId !== "string") throw new Error("invalid_outcome_recommendation")
  if (row.recommendationVersion !== null && typeof row.recommendationVersion !== "string") throw new Error("invalid_outcome_recommendation")
  return cloneOutcome(row as unknown as IntelligenceOutcomeEvent)
}

export function appendIntelligenceOutcome(
  history: IntelligenceOutcomeEvent[],
  candidate: IntelligenceOutcomeEvent,
): OutcomeAppendResult {
  const event = parseIntelligenceOutcomeEvent(candidate)
  const scoped = history.filter((item) => item.accountId === event.accountId && item.environment === event.environment)
  const requestMatch = scoped.find((item) => item.requestId === event.requestId)
  if (requestMatch) {
    return requestMatch.payloadHash === event.payloadHash
      ? { status: "replayed", event: cloneOutcome(requestMatch), history: history.map(cloneOutcome) }
      : { status: "conflict", conflictCode: "request_payload_conflict", history: history.map(cloneOutcome) }
  }
  const idempotencyMatch = scoped.find((item) => item.idempotencyKey === event.idempotencyKey)
  if (idempotencyMatch) {
    return idempotencyMatch.payloadHash === event.payloadHash
      ? { status: "replayed", event: cloneOutcome(idempotencyMatch), history: history.map(cloneOutcome) }
      : { status: "conflict", conflictCode: "idempotency_payload_conflict", history: history.map(cloneOutcome) }
  }
  return { status: "appended", event, history: [...history.map(cloneOutcome), event] }
}

export function rebuildExerciseResponseFromEvents(input: {
  accountId: string
  environment: IntelligenceEnvironment
  exerciseIdentity: ExerciseIdentity
  sessions: ExerciseSessionObservation[]
  outcomes: IntelligenceOutcomeEvent[]
  now: string
}): ExerciseResponseProfile {
  return buildExerciseResponseProfile({
    accountId: input.accountId,
    environment: input.environment,
    exerciseIdentity: input.exerciseIdentity,
    sessions: input.sessions,
    outcomes: input.outcomes,
    now: input.now,
  })
}

export function outcomeAnalyticsEnvelope(event: IntelligenceOutcomeEvent) {
  return {
    event: "intelligence_outcome_recorded" as const,
    domain: "training" as const,
    candidateType: event.candidateType,
    resolution: event.resolution,
    outcomeQuality: event.observedOutcomeQuality,
    environmentClass: event.environment === "production" ? "production" as const : "non_production" as const,
  }
}

function cloneOutcome(event: IntelligenceOutcomeEvent): IntelligenceOutcomeEvent {
  return { ...event }
}
