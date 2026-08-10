import type { NutritionPhase } from "./nutrition-phase"
import {
  buildNutritionIntelligenceDecision,
  buildRecoveryIntelligenceDecision,
  orchestrateCrossDomainDecisions,
  progressionDecisionAsIntelligenceDecision,
  type CanonicalNutritionDecisionContext,
  type CanonicalRecoveryDecisionContext,
} from "./decision-engine"
import type {
  ExerciseIdentity,
  ExerciseSessionObservation,
} from "./exercise-intelligence"
import {
  buildKryvioIntelligenceSnapshot,
  type IntelligenceDecision,
  type KryvioIntelligenceSnapshot,
} from "./intelligence-v1"
import {
  parseIntelligenceOutcomeEvent,
  type IntelligenceOutcomeEvent,
} from "./outcome-learning"
import type { PersonalMemoryEntry } from "./personal-memory"
import {
  buildExerciseResponseProfile,
  generateProgressionDecision,
  type ExercisePrescription,
  type ExerciseResponseProfile,
} from "./progression-engine"
import type {
  IntelligenceEnvironment,
  MissingEvidence,
  SafetyConstraint,
} from "./intelligence-contracts"

export const INTELLIGENCE_MATERIALIZATION_SCHEMA_VERSION = 1 as const
export const INTELLIGENCE_MATERIALIZATION_POLICY_VERSION = "kryvio-intelligence-materialization-v1" as const

export const INTELLIGENCE_MATERIALIZATION_EVENT_TYPES = [
  "workout_finished",
  "training_adaptation_applied",
  "training_adaptation_reverted",
  "post_workout_outcome",
  "plan_version_changed",
  "body_composition_changed",
  "nutrition_phase_changed",
  "recovery_snapshot_changed",
  "user_preference_corrected",
  "personalization_reset",
  "product_truth_refreshed",
] as const

export type IntelligenceMaterializationEventType = typeof INTELLIGENCE_MATERIALIZATION_EVENT_TYPES[number]

export interface IntelligenceExercisePrescription {
  exerciseIdentity: ExerciseIdentity
  currentPrescription: ExercisePrescription
  nextSessionId: string
  recommendationId: string | null
  recommendationVersion: string | null
  progressionResetAt?: string | null
}

export interface IntelligenceMaterializationEvent {
  schemaVersion: typeof INTELLIGENCE_MATERIALIZATION_SCHEMA_VERSION
  id: string
  accountId: string
  environment: IntelligenceEnvironment
  eventType: IntelligenceMaterializationEventType
  occurredAt: string
  sourceEventCursor: string
  payloadHash: string
  sessions: ExerciseSessionObservation[]
  outcomes: IntelligenceOutcomeEvent[]
  prescriptions: IntelligenceExercisePrescription[]
  affectedExerciseIdentityKeys: string[]
  nutritionContext: CanonicalNutritionDecisionContext | null
  recoveryContext: CanonicalRecoveryDecisionContext | null
  nutritionPhase: NutritionPhase | null
}

export interface IntelligenceMaterializationReceipt {
  id: string
  sourceEventCursor: string
  payloadHash: string
  eventType: IntelligenceMaterializationEventType
  occurredAt: string
}

export interface IntelligenceSessionWindow {
  exerciseIdentityKey: string
  sessions: ExerciseSessionObservation[]
}

export interface IntelligenceOutcomeWindow {
  exerciseIdentityKey: string
  outcomes: IntelligenceOutcomeEvent[]
}

export interface IntelligenceMaterializationState {
  schemaVersion: typeof INTELLIGENCE_MATERIALIZATION_SCHEMA_VERSION
  policyVersion: typeof INTELLIGENCE_MATERIALIZATION_POLICY_VERSION
  accountId: string
  environment: IntelligenceEnvironment
  resultVersion: number
  generatedAt: string
  sourceEventCursor: string | null
  processedEvents: IntelligenceMaterializationReceipt[]
  sessionWindows: IntelligenceSessionWindow[]
  outcomeWindows: IntelligenceOutcomeWindow[]
  prescriptions: IntelligenceExercisePrescription[]
  nutritionContext: CanonicalNutritionDecisionContext | null
  recoveryContext: CanonicalRecoveryDecisionContext | null
  nutritionPhase: NutritionPhase | null
  exerciseProfiles: ExerciseResponseProfile[]
  currentDecisions: IntelligenceDecision[]
  missingEvidence: MissingEvidence[]
  safetyConstraints: SafetyConstraint[]
}

export type IntelligenceMaterializationResult =
  | { status: "materialized"; state: IntelligenceMaterializationState; affectedExerciseIdentityKeys: string[] }
  | { status: "replayed"; state: IntelligenceMaterializationState; affectedExerciseIdentityKeys: string[] }
  | { status: "conflict"; code: "event_payload_conflict" | "event_cursor_conflict"; state: IntelligenceMaterializationState; affectedExerciseIdentityKeys: string[] }
  | { status: "requires_rebuild"; code: "out_of_order_event"; state: IntelligenceMaterializationState; affectedExerciseIdentityKeys: string[] }

const EVENT_KEYS = new Set([
  "schemaVersion", "id", "accountId", "environment", "eventType", "occurredAt",
  "sourceEventCursor", "payloadHash", "sessions", "outcomes", "prescriptions",
  "affectedExerciseIdentityKeys", "nutritionContext", "recoveryContext", "nutritionPhase",
])

const STATE_KEYS = new Set([
  "schemaVersion", "policyVersion", "accountId", "environment", "resultVersion", "generatedAt",
  "sourceEventCursor", "processedEvents", "sessionWindows", "outcomeWindows", "prescriptions",
  "nutritionContext", "recoveryContext", "nutritionPhase", "exerciseProfiles", "currentDecisions",
  "missingEvidence", "safetyConstraints",
])

const MAX_RECEIPTS = 512
const MAX_EXERCISES = 60
const MAX_SESSIONS_PER_EXERCISE = 4
const MAX_OUTCOMES_PER_EXERCISE = 12
const MAX_SESSIONS_PER_EVENT = 60
const MAX_OUTCOMES_PER_EVENT = 60

export function createEmptyIntelligenceMaterializationState(input: {
  accountId: string
  environment: IntelligenceEnvironment
  generatedAt: string
}): IntelligenceMaterializationState {
  assertScope(input.accountId, input.environment)
  assertDate(input.generatedAt, "invalid_materialization_time")
  return {
    schemaVersion: INTELLIGENCE_MATERIALIZATION_SCHEMA_VERSION,
    policyVersion: INTELLIGENCE_MATERIALIZATION_POLICY_VERSION,
    accountId: input.accountId,
    environment: input.environment,
    resultVersion: 0,
    generatedAt: input.generatedAt,
    sourceEventCursor: null,
    processedEvents: [],
    sessionWindows: [],
    outcomeWindows: [],
    prescriptions: [],
    nutritionContext: null,
    recoveryContext: null,
    nutritionPhase: null,
    exerciseProfiles: [],
    currentDecisions: [],
    missingEvidence: [],
    safetyConstraints: [],
  }
}

export function parseIntelligenceMaterializationState(value: unknown): IntelligenceMaterializationState {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("invalid_materialization_state")
  const row = value as Record<string, unknown>
  if (Object.keys(row).some((key) => !STATE_KEYS.has(key))) throw new Error("unknown_materialization_state_field")
  const accountId = boundedIdentifier(row.accountId, 180)
  const environment = intelligenceEnvironment(row.environment)
  const generatedAt = typeof row.generatedAt === "string" ? row.generatedAt : ""
  const resultVersion = Number(row.resultVersion)
  if (!accountId || !environment || !Number.isInteger(resultVersion) || resultVersion < 0) throw new Error("invalid_materialization_state")
  if (row.schemaVersion !== INTELLIGENCE_MATERIALIZATION_SCHEMA_VERSION || row.policyVersion !== INTELLIGENCE_MATERIALIZATION_POLICY_VERSION) throw new Error("invalid_materialization_state_version")
  assertDate(generatedAt, "invalid_materialization_state_time")
  const sourceEventCursor = row.sourceEventCursor === null
    ? null
    : typeof row.sourceEventCursor === "string" && row.sourceEventCursor.length <= 500 ? row.sourceEventCursor : (() => { throw new Error("invalid_materialization_state_cursor") })()
  const processedEvents = arrayValue(row.processedEvents, MAX_RECEIPTS, "invalid_materialization_receipts").map(parseReceipt)
  const sessionWindows = arrayValue(row.sessionWindows, MAX_EXERCISES, "invalid_materialization_session_windows").map((item) => {
    if (!item || typeof item !== "object" || Array.isArray(item)) throw new Error("invalid_materialization_session_window")
    const window = item as Record<string, unknown>
    const exerciseIdentityKey = boundedIdentityKey(window.exerciseIdentityKey)
    if (!exerciseIdentityKey) throw new Error("invalid_materialization_exercise_key")
    const sessions = arrayValue(window.sessions, MAX_SESSIONS_PER_EXERCISE, "invalid_materialization_sessions").map((session) => cloneSession(session as ExerciseSessionObservation))
    for (const session of sessions) assertSessionScope(session, accountId, environment)
    return { exerciseIdentityKey, sessions }
  })
  const outcomeWindows = arrayValue(row.outcomeWindows, MAX_EXERCISES, "invalid_materialization_outcome_windows").map((item) => {
    if (!item || typeof item !== "object" || Array.isArray(item)) throw new Error("invalid_materialization_outcome_window")
    const window = item as Record<string, unknown>
    const exerciseIdentityKey = boundedIdentityKey(window.exerciseIdentityKey)
    if (!exerciseIdentityKey) throw new Error("invalid_materialization_exercise_key")
    const outcomes = arrayValue(window.outcomes, MAX_OUTCOMES_PER_EXERCISE, "invalid_materialization_outcomes").map(parseIntelligenceOutcomeEvent)
    for (const outcome of outcomes) assertOutcomeScope(outcome, accountId, environment)
    return { exerciseIdentityKey, outcomes }
  })
  const prescriptions = arrayValue(row.prescriptions, MAX_EXERCISES, "invalid_materialization_prescriptions").map(parsePrescription)
  const nutritionContext = row.nutritionContext === null ? null : cloneNutritionContext(row.nutritionContext as CanonicalNutritionDecisionContext)
  const recoveryContext = row.recoveryContext === null ? null : cloneRecoveryContext(row.recoveryContext as CanonicalRecoveryDecisionContext)
  if (nutritionContext && (nutritionContext.accountId !== accountId || nutritionContext.environment !== environment)) throw new Error("materialization_scope_mismatch")
  if (recoveryContext && (recoveryContext.accountId !== accountId || recoveryContext.environment !== environment)) throw new Error("materialization_scope_mismatch")
  const state: IntelligenceMaterializationState = {
    schemaVersion: INTELLIGENCE_MATERIALIZATION_SCHEMA_VERSION,
    policyVersion: INTELLIGENCE_MATERIALIZATION_POLICY_VERSION,
    accountId,
    environment,
    resultVersion,
    generatedAt,
    sourceEventCursor,
    processedEvents,
    sessionWindows,
    outcomeWindows,
    prescriptions,
    nutritionContext,
    recoveryContext,
    nutritionPhase: row.nutritionPhase === null ? null : parseNutritionPhase(row.nutritionPhase),
    exerciseProfiles: [],
    currentDecisions: [],
    missingEvidence: [],
    safetyConstraints: [],
  }
  recomputeMaterializedOutputs(state)
  return state
}

export function parseIntelligenceMaterializationEvent(value: unknown): IntelligenceMaterializationEvent {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("invalid_materialization_event")
  const row = value as Record<string, unknown>
  if (Object.keys(row).some((key) => !EVENT_KEYS.has(key))) throw new Error("unknown_materialization_event_field")
  if (row.schemaVersion !== INTELLIGENCE_MATERIALIZATION_SCHEMA_VERSION) throw new Error("invalid_materialization_schema_version")
  const id = boundedIdentifier(row.id, 180)
  const accountId = boundedIdentifier(row.accountId, 180)
  const environment = intelligenceEnvironment(row.environment)
  const eventType = INTELLIGENCE_MATERIALIZATION_EVENT_TYPES.includes(row.eventType as IntelligenceMaterializationEventType)
    ? row.eventType as IntelligenceMaterializationEventType
    : null
  const occurredAt = typeof row.occurredAt === "string" ? row.occurredAt : ""
  const sourceEventCursor = typeof row.sourceEventCursor === "string" && row.sourceEventCursor.length >= 3 && row.sourceEventCursor.length <= 500
    ? row.sourceEventCursor
    : null
  const payloadHash = typeof row.payloadHash === "string" && /^[0-9a-f]{64}$/.test(row.payloadHash) ? row.payloadHash : null
  if (!id || !accountId || !environment || !eventType || !sourceEventCursor || !payloadHash) throw new Error("invalid_materialization_event_field")
  assertDate(occurredAt, "invalid_materialization_event_time")

  const sessions = arrayValue(row.sessions, MAX_SESSIONS_PER_EVENT, "invalid_materialization_sessions")
    .map((item) => cloneSession(item as ExerciseSessionObservation))
  const outcomes = arrayValue(row.outcomes, MAX_OUTCOMES_PER_EVENT, "invalid_materialization_outcomes")
    .map(parseIntelligenceOutcomeEvent)
  const prescriptions = arrayValue(row.prescriptions, MAX_EXERCISES, "invalid_materialization_prescriptions")
    .map((item) => parsePrescription(item))
  const affectedExerciseIdentityKeys = arrayValue(row.affectedExerciseIdentityKeys, MAX_EXERCISES, "invalid_materialization_exercise_keys")
    .map((item) => boundedIdentityKey(item))
  if (affectedExerciseIdentityKeys.some((item) => !item)) throw new Error("invalid_materialization_exercise_key")

  const nutritionContext = row.nutritionContext === null ? null : cloneNutritionContext(row.nutritionContext as CanonicalNutritionDecisionContext)
  const recoveryContext = row.recoveryContext === null ? null : cloneRecoveryContext(row.recoveryContext as CanonicalRecoveryDecisionContext)
  const nutritionPhase = row.nutritionPhase === null ? null : parseNutritionPhase(row.nutritionPhase)

  assertEventPayload(eventType, { sessions, outcomes, prescriptions, nutritionContext, recoveryContext })
  for (const session of sessions) assertSessionScope(session, accountId, environment)
  for (const outcome of outcomes) assertOutcomeScope(outcome, accountId, environment)
  for (const prescription of prescriptions) assertIdentity(prescription.exerciseIdentity)
  if (nutritionContext && (nutritionContext.accountId !== accountId || nutritionContext.environment !== environment)) throw new Error("materialization_scope_mismatch")
  if (recoveryContext && (recoveryContext.accountId !== accountId || recoveryContext.environment !== environment)) throw new Error("materialization_scope_mismatch")

  return {
    schemaVersion: INTELLIGENCE_MATERIALIZATION_SCHEMA_VERSION,
    id,
    accountId,
    environment,
    eventType,
    occurredAt,
    sourceEventCursor,
    payloadHash,
    sessions,
    outcomes,
    prescriptions,
    affectedExerciseIdentityKeys: affectedExerciseIdentityKeys as string[],
    nutritionContext,
    recoveryContext,
    nutritionPhase,
  }
}

export function materializeIntelligenceIncrementally(
  previous: IntelligenceMaterializationState,
  candidate: IntelligenceMaterializationEvent,
): IntelligenceMaterializationResult {
  const event = parseIntelligenceMaterializationEvent(candidate)
  assertState(previous)
  if (event.accountId !== previous.accountId || event.environment !== previous.environment) throw new Error("materialization_scope_mismatch")

  const existing = previous.processedEvents.find((item) => item.id === event.id)
  if (existing) {
    return existing.payloadHash === event.payloadHash && existing.sourceEventCursor === event.sourceEventCursor
      ? { status: "replayed", state: cloneState(previous), affectedExerciseIdentityKeys: [] }
      : { status: "conflict", code: "event_payload_conflict", state: cloneState(previous), affectedExerciseIdentityKeys: [] }
  }
  const cursorMatch = previous.processedEvents.find((item) => item.sourceEventCursor === event.sourceEventCursor)
  if (cursorMatch) {
    return cursorMatch.payloadHash === event.payloadHash
      ? { status: "replayed", state: cloneState(previous), affectedExerciseIdentityKeys: [] }
      : { status: "conflict", code: "event_cursor_conflict", state: cloneState(previous), affectedExerciseIdentityKeys: [] }
  }
  if (previous.resultVersion > 0 && compareEventOrder(event, {
    id: "last",
    occurredAt: previous.generatedAt,
    sourceEventCursor: previous.sourceEventCursor ?? "",
  }) < 0) {
    return { status: "requires_rebuild", code: "out_of_order_event", state: cloneState(previous), affectedExerciseIdentityKeys: [] }
  }

  const state = cloneState(previous)
  const affected = new Set(event.affectedExerciseIdentityKeys)
  if (event.eventType === "personalization_reset") {
    state.sessionWindows = []
    state.outcomeWindows = []
    state.prescriptions = []
    state.exerciseProfiles = []
    for (const decision of state.currentDecisions) if (decision.domain === "training") affected.add(decision.id)
  }
  for (const session of event.sessions) {
    affected.add(session.exerciseIdentity.identityKey)
    state.sessionWindows = mergeSession(state.sessionWindows, session)
  }
  for (const outcome of event.outcomes) {
    affected.add(outcome.exerciseIdentityKey)
    state.outcomeWindows = mergeOutcome(state.outcomeWindows, outcome)
  }
  for (const prescription of event.prescriptions) {
    affected.add(prescription.exerciseIdentity.identityKey)
    state.prescriptions = upsertPrescription(state.prescriptions, prescription)
  }
  if (event.nutritionContext) state.nutritionContext = cloneNutritionContext(event.nutritionContext)
  if (event.recoveryContext) state.recoveryContext = cloneRecoveryContext(event.recoveryContext)
  if (event.nutritionPhase) state.nutritionPhase = event.nutritionPhase

  state.processedEvents = [...state.processedEvents, receipt(event)].slice(-MAX_RECEIPTS)
  state.resultVersion += 1
  state.generatedAt = event.occurredAt
  state.sourceEventCursor = event.sourceEventCursor
  recomputeMaterializedOutputs(state)
  return { status: "materialized", state, affectedExerciseIdentityKeys: [...affected].sort() }
}

export function rebuildIntelligenceFromEvents(input: {
  accountId: string
  environment: IntelligenceEnvironment
  events: IntelligenceMaterializationEvent[]
  generatedAt: string
}): IntelligenceMaterializationState {
  const events = input.events.map(parseIntelligenceMaterializationEvent)
    .sort(compareEventOrder)
  let state = createEmptyIntelligenceMaterializationState({
    accountId: input.accountId,
    environment: input.environment,
    generatedAt: input.generatedAt,
  })
  for (const event of events) {
    const result = materializeIntelligenceIncrementally(state, event)
    if (result.status === "conflict") throw new Error(result.code)
    if (result.status === "requires_rebuild") throw new Error("materialization_rebuild_order_failed")
    state = result.state
  }
  return state
}

export function buildSnapshotFromMaterialization(
  state: IntelligenceMaterializationState,
  memory: PersonalMemoryEntry[],
): KryvioIntelligenceSnapshot {
  assertState(state)
  return buildKryvioIntelligenceSnapshot({
    accountId: state.accountId,
    environment: state.environment,
    generatedAt: state.generatedAt,
    sourceEventCursor: state.sourceEventCursor,
    memory,
    exerciseProfiles: state.exerciseProfiles,
    currentDecisions: state.currentDecisions,
    missingEvidence: state.missingEvidence,
    safetyConstraints: state.safetyConstraints,
  })
}

export function canonicalMaterializationProjection(state: IntelligenceMaterializationState) {
  const clone = cloneState(state)
  return {
    schemaVersion: clone.schemaVersion,
    policyVersion: clone.policyVersion,
    accountId: clone.accountId,
    environment: clone.environment,
    resultVersion: clone.resultVersion,
    sourceEventCursor: clone.sourceEventCursor,
    processedEvents: clone.processedEvents,
    sessionWindows: clone.sessionWindows,
    outcomeWindows: clone.outcomeWindows,
    prescriptions: clone.prescriptions,
    nutritionContext: clone.nutritionContext,
    recoveryContext: clone.recoveryContext,
    nutritionPhase: clone.nutritionPhase,
    exerciseProfiles: clone.exerciseProfiles,
    currentDecisions: clone.currentDecisions,
    missingEvidence: clone.missingEvidence,
    safetyConstraints: clone.safetyConstraints,
  }
}

export function canonicalMaterializationJson(value: unknown): string {
  if (value === null || typeof value !== "object") return JSON.stringify(value)
  if (Array.isArray(value)) return `[${value.map(canonicalMaterializationJson).join(",")}]`
  const row = value as Record<string, unknown>
  return `{${Object.keys(row).sort().map((key) => `${JSON.stringify(key)}:${canonicalMaterializationJson(row[key])}`).join(",")}}`
}

function recomputeMaterializedOutputs(state: IntelligenceMaterializationState) {
  const profiles: ExerciseResponseProfile[] = []
  const decisions: IntelligenceDecision[] = []
  for (const window of state.sessionWindows) {
    const sessions = window.sessions
    const identity = sessions.at(-1)?.exerciseIdentity
      ?? state.prescriptions.find((item) => item.exerciseIdentity.identityKey === window.exerciseIdentityKey)?.exerciseIdentity
    if (!identity) continue
    const outcomes = state.outcomeWindows.find((item) => item.exerciseIdentityKey === window.exerciseIdentityKey)?.outcomes ?? []
    const profile = buildExerciseResponseProfile({
      accountId: state.accountId,
      environment: state.environment,
      exerciseIdentity: identity,
      sessions,
      outcomes,
      now: state.generatedAt,
    })
    profiles.push(profile)
    const prescription = state.prescriptions.find((item) => item.exerciseIdentity.identityKey === window.exerciseIdentityKey)
    if (prescription) {
      const progressionSessions = prescription.progressionResetAt
        ? sessions.filter((session) => Date.parse(session.occurredAt) > Date.parse(prescription.progressionResetAt as string))
        : sessions
      decisions.push(progressionDecisionAsIntelligenceDecision(generateProgressionDecision({
        accountId: state.accountId,
        environment: state.environment,
        exerciseIdentity: identity,
        sessions: progressionSessions,
        currentPrescription: cloneExercisePrescription(prescription.currentPrescription),
        nextSessionId: prescription.nextSessionId,
        recommendationId: prescription.recommendationId,
        recommendationVersion: prescription.recommendationVersion,
        now: state.generatedAt,
      })))
    }
  }
  if (state.nutritionContext) decisions.push(buildNutritionIntelligenceDecision(state.nutritionContext))
  if (state.recoveryContext) decisions.push(buildRecoveryIntelligenceDecision(state.recoveryContext))
  const orchestrated = orchestrateCrossDomainDecisions({
    accountId: state.accountId,
    environment: state.environment,
    generatedAt: state.generatedAt,
    decisions,
  })
  state.exerciseProfiles = profiles.sort((left, right) => left.exerciseIdentity.identityKey.localeCompare(right.exerciseIdentity.identityKey))
  state.currentDecisions = orchestrated.decisions
  state.missingEvidence = dedupeMissing(orchestrated.decisions.flatMap((item) => item.missingEvidence))
  state.safetyConstraints = dedupeSafety(orchestrated.decisions.flatMap((item) => item.safetyConstraints))
}

function mergeSession(windows: IntelligenceSessionWindow[], session: ExerciseSessionObservation) {
  const key = session.exerciseIdentity.identityKey
  const other = windows.filter((item) => item.exerciseIdentityKey !== key).map(cloneSessionWindow)
  const existing = windows.find((item) => item.exerciseIdentityKey === key)?.sessions ?? []
  const byId = new Map(existing.map((item) => [item.id, cloneSession(item)]))
  byId.set(session.id, cloneSession(session))
  const sessions = [...byId.values()]
    .sort((left, right) => left.occurredAt.localeCompare(right.occurredAt) || left.id.localeCompare(right.id))
    .slice(-MAX_SESSIONS_PER_EXERCISE)
  return [...other, { exerciseIdentityKey: key, sessions }]
    .sort((left, right) => left.exerciseIdentityKey.localeCompare(right.exerciseIdentityKey))
    .slice(-MAX_EXERCISES)
}

function mergeOutcome(windows: IntelligenceOutcomeWindow[], outcome: IntelligenceOutcomeEvent) {
  const key = outcome.exerciseIdentityKey
  const other = windows.filter((item) => item.exerciseIdentityKey !== key).map(cloneOutcomeWindow)
  const existing = windows.find((item) => item.exerciseIdentityKey === key)?.outcomes ?? []
  const byId = new Map(existing.map((item) => [item.id, { ...item }]))
  byId.set(outcome.id, { ...outcome })
  const outcomes = [...byId.values()]
    .sort((left, right) => left.occurredAt.localeCompare(right.occurredAt) || left.id.localeCompare(right.id))
    .slice(-MAX_OUTCOMES_PER_EXERCISE)
  return [...other, { exerciseIdentityKey: key, outcomes }]
    .sort((left, right) => left.exerciseIdentityKey.localeCompare(right.exerciseIdentityKey))
    .slice(-MAX_EXERCISES)
}

function upsertPrescription(items: IntelligenceExercisePrescription[], candidate: IntelligenceExercisePrescription) {
  const prior = items.find((item) => item.exerciseIdentity.identityKey === candidate.exerciseIdentity.identityKey)
  const merged = Object.prototype.hasOwnProperty.call(candidate, "progressionResetAt")
    ? candidate
    : prior?.progressionResetAt
      ? {
          ...candidate,
          currentPrescription: cloneExercisePrescription(prior.currentPrescription),
          nextSessionId: prior.nextSessionId,
          recommendationId: prior.recommendationId,
          recommendationVersion: prior.recommendationVersion,
          progressionResetAt: prior.progressionResetAt,
        }
      : candidate
  return [...items.filter((item) => item.exerciseIdentity.identityKey !== candidate.exerciseIdentity.identityKey), clonePrescription(merged)]
    .sort((left, right) => left.exerciseIdentity.identityKey.localeCompare(right.exerciseIdentity.identityKey))
    .slice(-MAX_EXERCISES)
}

function compareEventOrder(left: Pick<IntelligenceMaterializationEvent, "occurredAt" | "sourceEventCursor" | "id">, right: Pick<IntelligenceMaterializationEvent, "occurredAt" | "sourceEventCursor" | "id">) {
  return left.occurredAt.localeCompare(right.occurredAt)
    || left.sourceEventCursor.localeCompare(right.sourceEventCursor)
    || left.id.localeCompare(right.id)
}

function receipt(event: IntelligenceMaterializationEvent): IntelligenceMaterializationReceipt {
  return {
    id: event.id,
    sourceEventCursor: event.sourceEventCursor,
    payloadHash: event.payloadHash,
    eventType: event.eventType,
    occurredAt: event.occurredAt,
  }
}

function parseReceipt(value: unknown): IntelligenceMaterializationReceipt {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("invalid_materialization_receipt")
  const row = value as Record<string, unknown>
  const id = boundedIdentifier(row.id, 180)
  const sourceEventCursor = typeof row.sourceEventCursor === "string" && row.sourceEventCursor.length <= 500 ? row.sourceEventCursor : null
  const payloadHash = typeof row.payloadHash === "string" && /^[0-9a-f]{64}$/.test(row.payloadHash) ? row.payloadHash : null
  const eventType = INTELLIGENCE_MATERIALIZATION_EVENT_TYPES.includes(row.eventType as IntelligenceMaterializationEventType) ? row.eventType as IntelligenceMaterializationEventType : null
  const occurredAt = typeof row.occurredAt === "string" ? row.occurredAt : ""
  if (!id || !sourceEventCursor || !payloadHash || !eventType) throw new Error("invalid_materialization_receipt")
  assertDate(occurredAt, "invalid_materialization_receipt_time")
  return { id, sourceEventCursor, payloadHash, eventType, occurredAt }
}

function assertEventPayload(eventType: IntelligenceMaterializationEventType, value: {
  sessions: ExerciseSessionObservation[]
  outcomes: IntelligenceOutcomeEvent[]
  prescriptions: IntelligenceExercisePrescription[]
  nutritionContext: CanonicalNutritionDecisionContext | null
  recoveryContext: CanonicalRecoveryDecisionContext | null
}) {
  if (eventType === "workout_finished" && value.sessions.length === 0) throw new Error("workout_materialization_sessions_required")
  if (eventType === "post_workout_outcome" && value.outcomes.length === 0) throw new Error("outcome_materialization_outcome_required")
  if (eventType === "plan_version_changed" && value.prescriptions.length === 0) throw new Error("plan_materialization_prescriptions_required")
  if (eventType === "recovery_snapshot_changed" && !value.recoveryContext) throw new Error("recovery_materialization_context_required")
  if (eventType === "nutrition_phase_changed" && !value.nutritionContext && value.prescriptions.length === 0) throw new Error("nutrition_materialization_context_required")
  if (eventType === "product_truth_refreshed" && !value.nutritionContext && !value.recoveryContext) throw new Error("product_truth_materialization_context_required")
}

function assertState(state: IntelligenceMaterializationState) {
  assertScope(state.accountId, state.environment)
  assertDate(state.generatedAt, "invalid_materialization_state_time")
  if (state.schemaVersion !== INTELLIGENCE_MATERIALIZATION_SCHEMA_VERSION || state.policyVersion !== INTELLIGENCE_MATERIALIZATION_POLICY_VERSION) throw new Error("invalid_materialization_state_version")
  if (!Number.isInteger(state.resultVersion) || state.resultVersion < 0) throw new Error("invalid_materialization_result_version")
}

function assertScope(accountId: string, environment: IntelligenceEnvironment) {
  if (!accountId.trim() || !intelligenceEnvironment(environment)) throw new Error("invalid_materialization_scope")
}

function assertSessionScope(session: ExerciseSessionObservation, accountId: string, environment: IntelligenceEnvironment) {
  if (session.accountId !== accountId || session.environment !== environment) throw new Error("materialization_scope_mismatch")
  assertDate(session.occurredAt, "invalid_materialization_session_time")
  assertIdentity(session.exerciseIdentity)
  if (!Array.isArray(session.sets) || session.sets.length > 20) throw new Error("invalid_materialization_session_sets")
}

function assertOutcomeScope(outcome: IntelligenceOutcomeEvent, accountId: string, environment: IntelligenceEnvironment) {
  if (outcome.accountId !== accountId || outcome.environment !== environment) throw new Error("materialization_scope_mismatch")
}

function assertIdentity(identity: ExerciseIdentity) {
  if (!identity || typeof identity !== "object" || !boundedIdentityKey(identity.identityKey)) throw new Error("invalid_materialization_exercise_identity")
}

function parsePrescription(value: unknown): IntelligenceExercisePrescription {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("invalid_materialization_prescription")
  const row = value as Record<string, unknown>
  const allowed = new Set(["exerciseIdentity", "currentPrescription", "nextSessionId", "recommendationId", "recommendationVersion", "progressionResetAt"])
  if (Object.keys(row).some((key) => !allowed.has(key))) throw new Error("unknown_materialization_prescription_field")
  const exerciseIdentity = cloneIdentity(row.exerciseIdentity as ExerciseIdentity)
  assertIdentity(exerciseIdentity)
  const currentPrescription = cloneExercisePrescription(row.currentPrescription as ExercisePrescription)
  const nextSessionId = boundedIdentifier(row.nextSessionId, 180)
  const recommendationId = nullableBoundedString(row.recommendationId, 180)
  const recommendationVersion = nullableBoundedString(row.recommendationVersion, 120)
  const progressionResetAt = Object.prototype.hasOwnProperty.call(row, "progressionResetAt")
    ? row.progressionResetAt === null ? null : boundedDate(row.progressionResetAt)
    : undefined
  if (!nextSessionId) throw new Error("invalid_materialization_prescription")
  if (Object.prototype.hasOwnProperty.call(row, "progressionResetAt") && row.progressionResetAt !== null && !progressionResetAt) throw new Error("invalid_materialization_prescription")
  return { exerciseIdentity, currentPrescription, nextSessionId, recommendationId, recommendationVersion, ...(progressionResetAt !== undefined ? { progressionResetAt } : {}) }
}

function cloneExercisePrescription(value: ExercisePrescription): ExercisePrescription {
  if (!value || typeof value !== "object") throw new Error("invalid_materialization_prescription")
  const load = value.load === null ? null : finiteNumber(value.load, 0, 10_000)
  const minimum = finiteInteger(value.repRange?.minimum, 0, 500)
  const maximum = finiteInteger(value.repRange?.maximum, minimum, 500)
  return {
    load,
    repRange: { minimum, maximum },
    requiredSets: finiteInteger(value.requiredSets, 1, 20),
    optionalSets: finiteInteger(value.optionalSets, 0, 20),
    restSeconds: finiteInteger(value.restSeconds, 0, 3_600),
  }
}

function cloneNutritionContext(value: CanonicalNutritionDecisionContext): CanonicalNutritionDecisionContext {
  if (!value || typeof value !== "object") throw new Error("invalid_materialization_nutrition_context")
  assertDate(value.generatedAt, "invalid_materialization_context_time")
  assertDate(value.expiresAt, "invalid_materialization_context_time")
  return {
    ...value,
    evidence: value.evidence.map((item) => ({ ...item })),
    missingEvidence: value.missingEvidence.map((item) => ({ ...item })),
  }
}

function cloneRecoveryContext(value: CanonicalRecoveryDecisionContext): CanonicalRecoveryDecisionContext {
  if (!value || typeof value !== "object") throw new Error("invalid_materialization_recovery_context")
  assertDate(value.generatedAt, "invalid_materialization_context_time")
  assertDate(value.expiresAt, "invalid_materialization_context_time")
  return {
    ...value,
    readinessRange: value.readinessRange ? { ...value.readinessRange } : null,
    evidence: value.evidence.map((item) => ({ ...item })),
    missingEvidence: value.missingEvidence.map((item) => ({ ...item })),
    safetyConstraints: value.safetyConstraints.map((item) => ({ ...item })),
  }
}

function cloneState(state: IntelligenceMaterializationState): IntelligenceMaterializationState {
  return {
    ...state,
    processedEvents: state.processedEvents.map((item) => ({ ...item })),
    sessionWindows: state.sessionWindows.map(cloneSessionWindow),
    outcomeWindows: state.outcomeWindows.map(cloneOutcomeWindow),
    prescriptions: state.prescriptions.map(clonePrescription),
    nutritionContext: state.nutritionContext ? cloneNutritionContext(state.nutritionContext) : null,
    recoveryContext: state.recoveryContext ? cloneRecoveryContext(state.recoveryContext) : null,
    exerciseProfiles: state.exerciseProfiles.map(cloneProfile),
    currentDecisions: state.currentDecisions.map(cloneDecision),
    missingEvidence: state.missingEvidence.map((item) => ({ ...item })),
    safetyConstraints: state.safetyConstraints.map((item) => ({ ...item })),
  }
}

function cloneSessionWindow(value: IntelligenceSessionWindow): IntelligenceSessionWindow {
  return { exerciseIdentityKey: value.exerciseIdentityKey, sessions: value.sessions.map(cloneSession) }
}

function cloneOutcomeWindow(value: IntelligenceOutcomeWindow): IntelligenceOutcomeWindow {
  return { exerciseIdentityKey: value.exerciseIdentityKey, outcomes: value.outcomes.map((item) => ({ ...item })) }
}

function cloneSession(value: ExerciseSessionObservation): ExerciseSessionObservation {
  if (!value || typeof value !== "object") throw new Error("invalid_materialization_session")
  return {
    ...value,
    exerciseIdentity: cloneIdentity(value.exerciseIdentity),
    repRange: { ...value.repRange },
    sets: value.sets.map((item) => ({ ...item })),
    recovery: { ...value.recovery },
  }
}

function cloneIdentity(value: ExerciseIdentity): ExerciseIdentity {
  return { ...value }
}

function clonePrescription(value: IntelligenceExercisePrescription): IntelligenceExercisePrescription {
  return {
    exerciseIdentity: cloneIdentity(value.exerciseIdentity),
    currentPrescription: cloneExercisePrescription(value.currentPrescription),
    nextSessionId: value.nextSessionId,
    recommendationId: value.recommendationId,
    recommendationVersion: value.recommendationVersion,
    ...(Object.prototype.hasOwnProperty.call(value, "progressionResetAt") ? { progressionResetAt: value.progressionResetAt ?? null } : {}),
  }
}

function cloneProfile(value: ExerciseResponseProfile): ExerciseResponseProfile {
  return {
    ...value,
    exerciseIdentity: cloneIdentity(value.exerciseIdentity),
    rirCalibration: { ...value.rirCalibration },
    successfulLoadStepHistory: value.successfulLoadStepHistory.map((item) => ({ ...item })),
    failedLoadStepHistory: value.failedLoadStepHistory.map((item) => ({ ...item })),
    recoverySensitivity: { ...value.recoverySensitivity },
    fatigueSensitivity: { ...value.fatigueSensitivity },
    evidenceSessionIds: [...value.evidenceSessionIds],
    evidenceOutcomeIds: [...value.evidenceOutcomeIds],
    rejectedOutcomeIds: [...value.rejectedOutcomeIds],
  }
}

function cloneDecision(value: IntelligenceDecision): IntelligenceDecision {
  return {
    ...value,
    usedInputs: value.usedInputs.map((item) => ({ ...item })),
    missingEvidence: value.missingEvidence.map((item) => ({ ...item })),
    safetyConstraints: value.safetyConstraints.map((item) => ({ ...item })),
  }
}

function dedupeMissing(items: MissingEvidence[]) {
  const result = new Map<string, MissingEvidence>()
  for (const item of items) result.set(`${item.domain}:${item.code}:${item.detailKey}`, { ...item })
  return [...result.values()].sort((left, right) => left.code.localeCompare(right.code))
}

function dedupeSafety(items: SafetyConstraint[]) {
  const result = new Map<string, SafetyConstraint>()
  for (const item of items) result.set(`${item.domain}:${item.code}:${item.sourceId ?? "none"}`, { ...item })
  return [...result.values()].sort((left, right) => left.code.localeCompare(right.code))
}

function parseNutritionPhase(value: unknown): NutritionPhase {
  return ["surplus", "deficit", "recomposition", "maintenance", "performance", "unknown"].includes(String(value))
    ? value as NutritionPhase
    : (() => { throw new Error("invalid_materialization_nutrition_phase") })()
}

function intelligenceEnvironment(value: unknown): IntelligenceEnvironment | null {
  return ["production", "preview", "development", "test", "local"].includes(String(value))
    ? value as IntelligenceEnvironment
    : null
}

function arrayValue(value: unknown, maximum: number, code: string): unknown[] {
  if (!Array.isArray(value) || value.length > maximum) throw new Error(code)
  return value
}

function boundedIdentifier(value: unknown, maximum: number) {
  return typeof value === "string" && value.trim().length >= 1 && value.length <= maximum ? value : null
}

function boundedIdentityKey(value: unknown) {
  return typeof value === "string" && value.startsWith("exercise-v1:") && value.length >= 20 && value.length <= 1_024 ? value : null
}

function nullableBoundedString(value: unknown, maximum: number): string | null {
  if (value === null) return null
  if (typeof value !== "string" || value.length > maximum) throw new Error("invalid_materialization_string")
  return value
}

function boundedDate(value: unknown) {
  return typeof value === "string" && Number.isFinite(Date.parse(value)) ? value : null
}

function assertDate(value: string, code: string) {
  if (!Number.isFinite(Date.parse(value))) throw new Error(code)
}

function finiteNumber(value: unknown, minimum: number, maximum: number) {
  const number = Number(value)
  if (!Number.isFinite(number) || number < minimum || number > maximum) throw new Error("invalid_materialization_number")
  return number
}

function finiteInteger(value: unknown, minimum: number, maximum: number) {
  const number = Number(value)
  if (!Number.isInteger(number) || number < minimum || number > maximum) throw new Error("invalid_materialization_integer")
  return number
}
