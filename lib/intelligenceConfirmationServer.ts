import "server-only"

import { z } from "zod"
import type { SupabaseClient } from "@supabase/supabase-js"
import {
  TRAINING_ADAPTATION_EVENT_SCHEMA_VERSION,
  TRAINING_ADAPTATION_POLICY_VERSION,
  dayKeyAt,
  type AdaptiveTrainingPlanSnapshot,
  type ExerciseSessionObservation,
  type TrainingAdaptationEvent,
} from "@kryvio/core"
import type { UsageEnvironment } from "@/lib/ai/usagePolicy"
import { adaptiveTrainingPlanSnapshotFromValue } from "@/lib/adaptiveTrainingPlanSnapshot"
import { materializeTrainingAdaptationV1, sessionsFromWorkout } from "@/lib/intelligenceCanonicalEventsServer"
import { canonicalHash } from "@/lib/intelligenceCanonicalHash"
import {
  loadServerTrainingAdaptationByIdempotency,
  loadTrainingAdaptationRecordIdentity,
  persistServerTrainingAdaptationEvent,
  TrainingAdaptationServerError,
} from "@/lib/trainingAdaptationPersistence"

const uuidSchema = z.string().uuid()
const recommendationVersionSchema = z.string().trim().min(1).max(120).regex(/^[A-Za-z0-9][A-Za-z0-9:._-]*$/).nullable()

export const intelligenceConfirmationRequestSchema = z.object({
  requestId: uuidSchema,
  expectedDecisionVersion: z.number().int().min(1).max(1_000_000),
  expectedRecommendationVersion: recommendationVersionSchema,
  mode: z.literal("confirm"),
  choiceId: z.literal("apply_progression").optional(),
}).strict()

export type IntelligenceConfirmationRequest = z.infer<typeof intelligenceConfirmationRequestSchema>

export type IntelligenceConfirmationErrorCode =
  | "not_found"
  | "forbidden"
  | "stale"
  | "expired"
  | "conflict"
  | "already_applied"
  | "unavailable"
  | "safety_blocked"
  | "rate_limited"
  | "invalid_request"

export class IntelligenceConfirmationServerError extends Error {
  constructor(public readonly code: IntelligenceConfirmationErrorCode, public readonly status: number) {
    super(code)
    this.name = "IntelligenceConfirmationServerError"
  }
}

type DecisionContext = {
  id: string
  decisionKey: string
  candidateType: string
  payload: Record<string, unknown>
  confidence: "low" | "medium" | "high"
  status: string
  shadow: boolean
  userConfirmationRequired: boolean
  reversible: boolean
  recommendationId: string | null
  recommendationVersion: string | null
  policyVersion: string
  resultVersion: number
  generatedAt: string
  expiresAt: string
  safetyConstraints: Array<Record<string, unknown>>
}

type CanonicalConfirmationContext = {
  decision: DecisionContext
  planRowId: string
  plan: AdaptiveTrainingPlanSnapshot
  event: Record<string, unknown>
}

export async function confirmIntelligenceDecision(input: {
  admin: SupabaseClient
  userId: string
  environment: UsageEnvironment
  decisionId: string
  requestId: string
  request: IntelligenceConfirmationRequest
  timeZone: string
  now?: string
}) {
  if (input.request.requestId !== input.requestId) throw new IntelligenceConfirmationServerError("invalid_request", 400)
  const now = input.now ?? new Date().toISOString()
  if (!Number.isFinite(Date.parse(now))) throw new IntelligenceConfirmationServerError("invalid_request", 400)
  const decision = await loadDecision(input.admin, input.userId, input.environment, input.decisionId)
  if (decision.shadow) throw new IntelligenceConfirmationServerError("forbidden", 403)
  if (["rejected", "reverted"].includes(decision.status)) throw new IntelligenceConfirmationServerError("already_applied", 409)
  if (decision.status === "expired") throw new IntelligenceConfirmationServerError("expired", 409)
  if (decision.status === "superseded") throw new IntelligenceConfirmationServerError("stale", 409)
  if (decision.status !== "active" && decision.status !== "confirmed") throw new IntelligenceConfirmationServerError("conflict", 409)
  if (!decision.userConfirmationRequired || decision.candidateType !== "increase_load") throw new IntelligenceConfirmationServerError("unavailable", 409)
  if (decision.safetyConstraints.some((constraint) => constraint.severity === "blocking")) throw new IntelligenceConfirmationServerError("safety_blocked", 409)

  const confirmationKey = intelligenceConfirmationIdempotencyKey(decision.decisionKey)
  if (decision.status === "confirmed") {
    return replayConfirmedDecision({ ...input, decision, confirmationKey })
  }
  assertExpectedVersions(decision, input.request, false)
  if (Date.parse(decision.expiresAt) <= Date.parse(now)) throw new IntelligenceConfirmationServerError("expired", 409)
  const context = await buildCanonicalConfirmationContext({ ...input, decision, now })
  let event: TrainingAdaptationEvent
  try {
    event = await persistServerTrainingAdaptationEvent({
      admin: input.admin,
      userId: input.userId,
      environment: input.environment,
      requestId: input.requestId,
      idempotencyKey: confirmationKey,
      event: context.event,
    })
  } catch (error) {
    throw mapAdaptationFailure(error)
  }
  const eventRecord = await loadConfirmationEventRecord(input.admin, input.userId, input.environment, confirmationKey)
  if (!eventRecord) throw new IntelligenceConfirmationServerError("unavailable", 503)
  if (eventRecord.requestId !== input.requestId) throw new IntelligenceConfirmationServerError("already_applied", 409)
  const canonicalDecision = await reserveDecisionConfirmation({ ...input, decision, now })

  const materialization = await materializeTrainingAdaptationV1({
    admin: input.admin,
    userId: input.userId,
    environment: input.environment,
    event,
    requestId: input.requestId,
    timeZone: input.timeZone,
  })
  await ensureConfirmationAudit({ ...input, decision: canonicalDecision, event })
  return {
    status: "applied" as const,
    decisionId: canonicalDecision.id,
    decisionKey: canonicalDecision.decisionKey,
    resultVersion: canonicalDecision.resultVersion,
    recommendationVersion: canonicalDecision.recommendationVersion,
    replayed: event.replayed,
    event,
    materialization,
  }
}

export function intelligenceConfirmationIdempotencyKey(decisionKey: string) {
  return `intelligence-confirm:${canonicalHash({ decisionKey, mode: "apply_progression" }).slice(0, 48)}`
}

export async function markIntelligenceDecisionRevertedForAdaptation(input: {
  admin: SupabaseClient
  userId: string
  environment: UsageEnvironment
  parentEventId: string
  revertEventId: string
  requestId: string
  now?: string
}) {
  const audit = await input.admin.from("intelligence_audit_events")
    .select("object_id")
    .eq("user_id", input.userId)
    .eq("environment_key", input.environment)
    .eq("object_type", "decision")
    .eq("event_type", "confirmed")
    .contains("metadata", { adaptationEventId: input.parentEventId })
    .limit(1)
    .maybeSingle()
  if (audit.error) throw new IntelligenceConfirmationServerError("unavailable", 503)
  const decisionKey = boundedString((audit.data as Record<string, unknown> | null)?.object_id, 180)
  if (!decisionKey) return null
  const current = await input.admin.from("intelligence_decisions")
    .select("id,decision_key,status,result_version,payload_hash")
    .eq("user_id", input.userId).eq("environment_key", input.environment).eq("decision_key", decisionKey)
    .maybeSingle()
  if (current.error) throw new IntelligenceConfirmationServerError("unavailable", 503)
  if (!current.data) return null
  const row = recordValue(current.data)
  const version = integerValue(row.result_version)
  if (row.status === "reverted") return { decisionKey, replayed: true, resultVersion: version }
  if (row.status !== "confirmed" || version === null) throw new IntelligenceConfirmationServerError("conflict", 409)
  const revertedAt = input.now ?? new Date().toISOString()
  const update = await input.admin.from("intelligence_decisions")
    .update({ status: "reverted", resolved_at: revertedAt, result_version: version + 1 })
    .eq("user_id", input.userId).eq("environment_key", input.environment).eq("decision_key", decisionKey)
    .eq("status", "confirmed").eq("result_version", version)
    .select("result_version").maybeSingle()
  if (update.error) throw new IntelligenceConfirmationServerError("unavailable", 503)
  if (!update.data) throw new IntelligenceConfirmationServerError("conflict", 409)
  const resultVersion = integerValue((update.data as Record<string, unknown>).result_version) ?? version + 1
  const auditWrite = await input.admin.from("intelligence_audit_events").insert({
    user_id: input.userId,
    environment_key: input.environment,
    object_type: "decision",
    object_id: decisionKey,
    event_type: "updated",
    actor_type: "user",
    request_id: input.requestId,
    previous_payload_hash: boundedString(row.payload_hash, 128),
    payload_hash: canonicalHash({ decisionKey, resolution: "reverted", revertEventId: input.revertEventId }),
    result_version: resultVersion,
    metadata: { resolution: "reverted", adaptationEventId: input.parentEventId, revertEventId: input.revertEventId },
  })
  if (auditWrite.error && !isUniqueViolation(auditWrite.error)) throw new IntelligenceConfirmationServerError("unavailable", 503)
  return { decisionKey, replayed: false, resultVersion }
}

async function loadDecision(admin: SupabaseClient, userId: string, environment: UsageEnvironment, decisionId: string): Promise<DecisionContext> {
  const result = await admin.from("intelligence_decisions")
    .select("id,decision_key,domain,candidate_type,decision_payload,evidence,missing_evidence,safety_constraints,confidence,status,shadow,user_confirmation_required,reversible,recommendation_id,recommendation_version,policy_version,result_version,generated_at,expires_at")
    .eq("id", decisionId).eq("user_id", userId).eq("environment_key", environment).maybeSingle()
  if (result.error) throw new IntelligenceConfirmationServerError("unavailable", 503)
  if (!result.data) throw new IntelligenceConfirmationServerError("not_found", 404)
  const row = recordValue(result.data)
  const id = uuidValue(row.id)
  const decisionKey = boundedString(row.decision_key, 180)
  const confidence = confidenceValue(row.confidence)
  const resultVersion = integerValue(row.result_version)
  const generatedAt = dateValue(row.generated_at)
  const expiresAt = dateValue(row.expires_at)
  if (!id || !decisionKey || row.domain !== "training" || !confidence || resultVersion === null || !generatedAt || !expiresAt) {
    throw new IntelligenceConfirmationServerError("unavailable", 503)
  }
  return {
    id,
    decisionKey,
    candidateType: boundedString(row.candidate_type, 80) ?? "",
    payload: recordValue(row.decision_payload),
    confidence,
    status: boundedString(row.status, 40) ?? "",
    shadow: row.shadow === true,
    userConfirmationRequired: row.user_confirmation_required === true,
    reversible: row.reversible === true,
    recommendationId: stringOrNull(row.recommendation_id),
    recommendationVersion: stringOrNull(row.recommendation_version),
    policyVersion: boundedString(row.policy_version, 120) ?? "",
    resultVersion,
    generatedAt,
    expiresAt,
    safetyConstraints: arrayRecords(row.safety_constraints),
  }
}

function assertExpectedVersions(decision: DecisionContext, request: IntelligenceConfirmationRequest, replay: boolean) {
  const expectedVersion = replay ? decision.resultVersion - 1 : decision.resultVersion
  if (request.expectedDecisionVersion !== expectedVersion) throw new IntelligenceConfirmationServerError(replay ? "conflict" : "stale", 409)
  if (request.expectedRecommendationVersion !== decision.recommendationVersion) throw new IntelligenceConfirmationServerError("stale", 409)
}

async function replayConfirmedDecision(input: {
  admin: SupabaseClient
  userId: string
  environment: UsageEnvironment
  requestId: string
  request: IntelligenceConfirmationRequest
  decision: DecisionContext
  confirmationKey: string
  timeZone: string
}) {
  assertExpectedVersions(input.decision, input.request, true)
  const record = await loadConfirmationEventRecord(input.admin, input.userId, input.environment, input.confirmationKey)
  if (!record) throw new IntelligenceConfirmationServerError("unavailable", 503)
  if (record.requestId !== input.requestId) throw new IntelligenceConfirmationServerError("already_applied", 409)
  const event = await loadServerTrainingAdaptationByIdempotency({
    admin: input.admin,
    userId: input.userId,
    environment: input.environment,
    idempotencyKey: input.confirmationKey,
  })
  if (!event) throw new IntelligenceConfirmationServerError("unavailable", 503)
  const materialization = await materializeTrainingAdaptationV1({
    admin: input.admin,
    userId: input.userId,
    environment: input.environment,
    event,
    requestId: input.requestId,
    timeZone: input.timeZone,
  })
  await ensureConfirmationAudit({ ...input, decision: input.decision, event })
  return {
    status: "applied" as const,
    decisionId: input.decision.id,
    decisionKey: input.decision.decisionKey,
    resultVersion: input.decision.resultVersion,
    recommendationVersion: input.decision.recommendationVersion,
    replayed: true,
    event: { ...event, replayed: true },
    materialization,
  }
}

async function loadConfirmationEventRecord(admin: SupabaseClient, userId: string, environment: UsageEnvironment, idempotencyKey: string) {
  let identity: Awaited<ReturnType<typeof loadTrainingAdaptationRecordIdentity>>
  try {
    identity = await loadTrainingAdaptationRecordIdentity({ admin, userId, environment, idempotencyKey })
  } catch (error) {
    throw mapAdaptationFailure(error)
  }
  if (!identity) return null
  const requestId = uuidValue(identity.requestId)
  const payloadHash = boundedString(identity.payloadHash, 128)
  if (!requestId || !payloadHash) throw new IntelligenceConfirmationServerError("unavailable", 503)
  return { requestId, payloadHash }
}

async function buildCanonicalConfirmationContext(input: {
  admin: SupabaseClient
  userId: string
  environment: UsageEnvironment
  decision: DecisionContext
  timeZone: string
  now: string
}): Promise<CanonicalConfirmationContext> {
  const identity = recordValue(input.decision.payload.exerciseIdentity)
  const identityKey = boundedString(identity.identityKey, 1_024)
  const exerciseId = boundedString(identity.planExerciseInstanceId, 180)
  const canonicalExerciseId = boundedString(identity.canonicalExerciseId, 180)
  const nextSessionId = boundedString(input.decision.payload.nextSessionId, 180)
  const current = prescriptionValue(input.decision.payload.currentPrescription)
  const proposed = prescriptionValue(input.decision.payload.proposedPrescription)
  const usedSessions = stringArray(input.decision.payload.usedSessions)
  if (!identityKey?.startsWith("exercise-v1:") || !exerciseId || !canonicalExerciseId || !nextSessionId || !current || !proposed || usedSessions.length < 2) {
    throw new IntelligenceConfirmationServerError("unavailable", 503)
  }
  if (current.load === null || proposed.load === null || proposed.load <= current.load) throw new IntelligenceConfirmationServerError("unavailable", 409)
  if (proposed.repRange.minimum !== current.repRange.minimum || proposed.repRange.maximum !== Math.min(current.repRange.maximum, current.repRange.minimum + 2)) {
    throw new IntelligenceConfirmationServerError("stale", 409)
  }

  const planResult = await input.admin.from("training_plan_versions")
    .select("id,plan_version,status,output_snapshot")
    .eq("user_id", input.userId).eq("environment_key", input.environment).eq("status", "active").maybeSingle()
  if (planResult.error) throw new IntelligenceConfirmationServerError("unavailable", 503)
  if (!planResult.data) throw new IntelligenceConfirmationServerError("stale", 409)
  let plan: AdaptiveTrainingPlanSnapshot
  try { plan = adaptiveTrainingPlanSnapshotFromValue(planResult.data.output_snapshot) }
  catch { throw new IntelligenceConfirmationServerError("unavailable", 503) }
  if (plan.version !== integerValue(planResult.data.plan_version)) throw new IntelligenceConfirmationServerError("stale", 409)
  const planSession = plan.sessions.find((session) => session.id === nextSessionId)
  const planExercise = planSession?.exercises.find((exercise) => exercise.id === exerciseId)
  if (!planSession || !planExercise || planExercise.exerciseKey !== canonicalExerciseId) throw new IntelligenceConfirmationServerError("stale", 409)
  if (planExercise.repRange.minimum !== current.repRange.minimum || planExercise.repRange.maximum !== current.repRange.maximum) throw new IntelligenceConfirmationServerError("stale", 409)

  const expectedTemplate = `adaptive-${input.userId}-${plan.version}-${planSession.id}`
  const workoutsResult = await input.admin.from("workouts")
    .select("id,user_id,template_id,status,completed,created_at,ended_at,elapsed_seconds,metrics,exercises,recovery_snapshot")
    .eq("user_id", input.userId).eq("template_id", expectedTemplate)
    .contains("metrics", { _kryvioEnvironment: input.environment })
    .in("status", ["active", "paused", "completed"])
    .order("created_at", { ascending: false }).limit(100)
  if (workoutsResult.error) throw new IntelligenceConfirmationServerError("unavailable", 503)
  const scopedRows = (workoutsResult.data ?? []).filter((value) => {
    const row = recordValue(value)
    return recordValue(row.metrics)._kryvioEnvironment === input.environment && row.template_id === expectedTemplate
  })
  if (scopedRows.some((value) => ["active", "paused"].includes(String(recordValue(value).status)))) throw new IntelligenceConfirmationServerError("conflict", 409)

  const observations = scopedRows.flatMap((value) => {
    const row = recordValue(value)
    if (row.status !== "completed" || row.completed !== true) return []
    return sessionsFromWorkout(row, input.userId, input.environment, plan).sessions.map((session) => ({ session, workout: row }))
  }).filter((item) => item.session.exerciseIdentity.identityKey === identityKey && item.session.sessionSlotKey === nextSessionId)
  const byId = new Map(observations.map((item) => [item.session.id, item]))
  const sourceItems = usedSessions.map((id) => byId.get(id)).filter((item): item is { session: ExerciseSessionObservation; workout: Record<string, unknown> } => Boolean(item))
  if (sourceItems.length !== usedSessions.length) throw new IntelligenceConfirmationServerError("stale", 409)
  const latest = [...observations].sort((left, right) => left.session.occurredAt.localeCompare(right.session.occurredAt)).at(-1)
  const source = [...sourceItems].sort((left, right) => left.session.occurredAt.localeCompare(right.session.occurredAt)).at(-1)
  if (!latest || !source || latest.session.id !== source.session.id || Date.parse(latest.session.occurredAt) > Date.parse(input.decision.generatedAt)) {
    throw new IntelligenceConfirmationServerError("stale", 409)
  }
  const mappedSource = sessionsFromWorkout(source.workout, input.userId, input.environment, plan).sessions
  const movementConcern = mappedSource.some((session) => session.painConstraint)
  if (movementConcern) throw new IntelligenceConfirmationServerError("safety_blocked", 409)
  const plannedSets = planSession.exercises.reduce((sum, exercise) => sum + exercise.sets, 0)
  const completedSets = mappedSource.reduce((sum, session) => sum + session.sets.filter((set) => set.completed).length, 0)
  const totalSessionSets = plannedSets
  const event = {
    planId: String(planResult.data.id),
    planVersion: plan.version,
    workoutId: String(source.workout.id),
    sessionId: nextSessionId,
    dayKey: dayKeyAt(source.session.occurredAt, input.timeZone),
    eventType: "load_progression_applied",
    trigger: "user_confirmation",
    source: "deterministic_rules",
    inputSnapshot: {
      plannedSets,
      completedSets,
      completion: plannedSets > 0 ? Math.min(1, completedSets / plannedSets) : 0,
      durationSeconds: boundedInteger(source.workout.elapsed_seconds, 0, 86_400) ?? 0,
      difficulty: null,
      technique: latestTechnique(source.session),
      movementConcern: false,
      energy: null,
      qualifyingPriorSessions: usedSessions.length,
      recoveryFreshness: source.session.recovery.freshness,
      nutritionPhase: plan.nutritionPhase,
    },
    beforeSnapshot: { sessionId: nextSessionId, exerciseId, field: "load_kg", value: current.load, totalSessionSets },
    proposedAfterSnapshot: { sessionId: nextSessionId, exerciseId, field: "load_kg", value: proposed.load, totalSessionSets },
    appliedAfterSnapshot: { sessionId: nextSessionId, exerciseId, field: "load_kg", value: proposed.load, totalSessionSets },
    confidenceClass: input.decision.confidence,
    status: "applied",
    reasonCode: "repeated_upper_range",
    recommendationId: uuidValue(input.decision.recommendationId),
    recommendationVersion: input.decision.recommendationVersion,
    parentEventId: null,
    reversible: input.decision.reversible,
    actor: "user",
    policyVersion: TRAINING_ADAPTATION_POLICY_VERSION,
    schemaVersion: TRAINING_ADAPTATION_EVENT_SCHEMA_VERSION,
  }
  return { decision: input.decision, planRowId: String(planResult.data.id), plan, event }
}

async function reserveDecisionConfirmation(input: {
  admin: SupabaseClient
  userId: string
  environment: UsageEnvironment
  requestId: string
  decision: DecisionContext
  now: string
}) {
  const update = await input.admin.from("intelligence_decisions")
    .update({ status: "confirmed", resolved_at: input.now, result_version: input.decision.resultVersion + 1 })
    .eq("id", input.decision.id).eq("user_id", input.userId).eq("environment_key", input.environment)
    .eq("status", "active").eq("result_version", input.decision.resultVersion)
    .select("id,decision_key,domain,candidate_type,decision_payload,evidence,missing_evidence,safety_constraints,confidence,status,shadow,user_confirmation_required,reversible,recommendation_id,recommendation_version,policy_version,result_version,generated_at,expires_at")
    .maybeSingle()
  if (update.error) throw new IntelligenceConfirmationServerError("unavailable", 503)
  if (update.data) return decisionFromKnownRow(update.data)
  const reloaded = await loadDecision(input.admin, input.userId, input.environment, input.decision.id)
  if (reloaded.status === "confirmed" && reloaded.resultVersion === input.decision.resultVersion + 1) {
    const existing = await loadConfirmationEventRecordEventually(
      input.admin,
      input.userId,
      input.environment,
      intelligenceConfirmationIdempotencyKey(input.decision.decisionKey),
    )
    if (existing?.requestId === input.requestId) return reloaded
    if (existing) throw new IntelligenceConfirmationServerError("already_applied", 409)
  }
  throw new IntelligenceConfirmationServerError("conflict", 409)
}

async function loadConfirmationEventRecordEventually(admin: SupabaseClient, userId: string, environment: UsageEnvironment, idempotencyKey: string) {
  for (let attempt = 0; attempt < 4; attempt += 1) {
    const existing = await loadConfirmationEventRecord(admin, userId, environment, idempotencyKey)
    if (existing || attempt === 3) return existing
    await new Promise((resolve) => setTimeout(resolve, 20 * (attempt + 1)))
  }
  return null
}

function decisionFromKnownRow(value: unknown): DecisionContext {
  const row = recordValue(value)
  const id = uuidValue(row.id)
  if (!id) throw new IntelligenceConfirmationServerError("unavailable", 503)
  return {
    id,
    decisionKey: boundedString(row.decision_key, 180) ?? "",
    candidateType: boundedString(row.candidate_type, 80) ?? "",
    payload: recordValue(row.decision_payload),
    confidence: confidenceValue(row.confidence) ?? "low",
    status: boundedString(row.status, 40) ?? "",
    shadow: row.shadow === true,
    userConfirmationRequired: row.user_confirmation_required === true,
    reversible: row.reversible === true,
    recommendationId: stringOrNull(row.recommendation_id),
    recommendationVersion: stringOrNull(row.recommendation_version),
    policyVersion: boundedString(row.policy_version, 120) ?? "",
    resultVersion: integerValue(row.result_version) ?? 0,
    generatedAt: dateValue(row.generated_at) ?? "",
    expiresAt: dateValue(row.expires_at) ?? "",
    safetyConstraints: arrayRecords(row.safety_constraints),
  }
}

async function ensureConfirmationAudit(input: {
  admin: SupabaseClient
  userId: string
  environment: UsageEnvironment
  requestId: string
  decision: DecisionContext
  event: TrainingAdaptationEvent
}) {
  const existing = await input.admin.from("intelligence_audit_events")
    .select("id")
    .eq("user_id", input.userId).eq("environment_key", input.environment)
    .eq("object_type", "decision").eq("object_id", input.decision.decisionKey).eq("event_type", "confirmed")
    .limit(1).maybeSingle()
  if (existing.error) throw new IntelligenceConfirmationServerError("unavailable", 503)
  if (existing.data) return
  const write = await input.admin.from("intelligence_audit_events").insert({
    user_id: input.userId,
    environment_key: input.environment,
    object_type: "decision",
    object_id: input.decision.decisionKey,
    event_type: "confirmed",
    actor_type: "user",
    request_id: input.requestId,
    payload_hash: canonicalHash({ decisionKey: input.decision.decisionKey, adaptationEventId: input.event.id, status: "confirmed" }),
    result_version: input.decision.resultVersion,
    metadata: { adaptationEventId: input.event.id, candidateType: input.decision.candidateType },
  })
  if (write.error && !isUniqueViolation(write.error)) throw new IntelligenceConfirmationServerError("unavailable", 503)
}

function prescriptionValue(value: unknown) {
  const row = recordValue(value)
  const repRange = recordValue(row.repRange)
  const load = row.load === null ? null : finiteNumber(row.load, 0, 10_000)
  const minimum = boundedInteger(repRange.minimum, 0, 500)
  const maximum = boundedInteger(repRange.maximum, minimum ?? 0, 500)
  const requiredSets = boundedInteger(row.requiredSets, 1, 20)
  const optionalSets = boundedInteger(row.optionalSets, 0, 20)
  const restSeconds = boundedInteger(row.restSeconds, 0, 3_600)
  if ((row.load !== null && load === null) || minimum === null || maximum === null || requiredSets === null || optionalSets === null || restSeconds === null) return null
  return { load, repRange: { minimum, maximum }, requiredSets, optionalSets, restSeconds }
}

function latestTechnique(session: ExerciseSessionObservation) {
  return [...session.sets].reverse().find((set) => set.technique)?.technique ?? null
}

function mapAdaptationFailure(error: unknown) {
  if (!(error instanceof TrainingAdaptationServerError)) return new IntelligenceConfirmationServerError("unavailable", 503)
  if (error.code === "idempotency_conflict") return new IntelligenceConfirmationServerError("conflict", 409)
  if (error.code.includes("not_found")) return new IntelligenceConfirmationServerError("not_found", 404)
  if (error.code.includes("stale") || error.code.includes("mismatch")) return new IntelligenceConfirmationServerError("stale", 409)
  if (error.status === 409) return new IntelligenceConfirmationServerError("conflict", 409)
  return new IntelligenceConfirmationServerError("unavailable", 503)
}

function isUniqueViolation(error: unknown) {
  const row = recordValue(error)
  return row.code === "23505" || String(row.message ?? "").includes("duplicate key")
}

function recordValue(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {}
}

function arrayRecords(value: unknown) {
  return Array.isArray(value) ? value.map(recordValue).slice(0, 100) : []
}

function stringArray(value: unknown) {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string" && item.length <= 500).slice(0, 20) : []
}

function boundedString(value: unknown, maximum: number) {
  return typeof value === "string" && value.trim().length > 0 && value.length <= maximum ? value : null
}

function stringOrNull(value: unknown) {
  return typeof value === "string" && value.length > 0 ? value : null
}

function integerValue(value: unknown) {
  return Number.isInteger(value) && Number(value) >= 0 ? Number(value) : null
}

function boundedInteger(value: unknown, minimum: number, maximum: number) {
  const number = Number(value)
  return Number.isInteger(number) && number >= minimum && number <= maximum ? number : null
}

function finiteNumber(value: unknown, minimum: number, maximum: number) {
  const number = Number(value)
  return Number.isFinite(number) && number >= minimum && number <= maximum ? number : null
}

function dateValue(value: unknown) {
  return typeof value === "string" && Number.isFinite(Date.parse(value)) ? value : null
}

function uuidValue(value: unknown) {
  return typeof value === "string" && uuidSchema.safeParse(value).success ? value : null
}

function confidenceValue(value: unknown): "low" | "medium" | "high" | null {
  return value === "low" || value === "medium" || value === "high" ? value : null
}
