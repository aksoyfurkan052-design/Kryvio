import "server-only"

import { z } from "zod"
import type { SupabaseClient } from "@supabase/supabase-js"
import {
  TRAINING_ADAPTATION_EVENT_SCHEMA_VERSION,
  TRAINING_ADAPTATION_POLICY_VERSION,
  buildCanonicalPostWorkoutReview,
  dayKeyAt,
  trainingAdaptationLegacyType,
  type AdaptiveTrainingPlan,
  type PostWorkoutLoggedExercise,
  type PostWorkoutPriorSession,
  type PostWorkoutReview,
  type TrainingAdaptationSnapshot,
} from "@kryvio/core"
import { adaptiveTrainingPlanFromSnapshot } from "@/lib/adaptiveTrainingServer"
import type { UsageEnvironment } from "@/lib/ai/usagePolicy"
import { materializeTrainingAdaptationV1 } from "@/lib/intelligenceCanonicalEventsServer"
import { resolveIntelligenceV1Runtime } from "@/lib/intelligenceV1Server"
import {
  TrainingAdaptationServerError,
  trainingAdaptationEventFromRow,
  trainingAdaptationEventFromRpc,
  trainingAdaptationFailure,
  trainingAdaptationPayloadHash,
} from "@/lib/trainingAdaptationPersistence"

export {
  loadServerTrainingAdaptationByIdempotency,
  persistServerTrainingAdaptationEvent,
  TrainingAdaptationServerError,
  trainingAdaptationFailure,
  trainingAdaptationPayloadHash,
} from "@/lib/trainingAdaptationPersistence"

const safeId = z.string().trim().min(4).max(180).regex(/^[a-zA-Z0-9_-]+$/)
const feedbackSchema = z.object({
  difficulty: z.enum(["comfortable", "challenging", "too_hard"]).nullable(),
  technique: z.enum(["controlled", "uncertain", "compromised"]).nullable(),
  movementConcern: z.boolean(),
  energy: z.enum(["low", "normal", "high"]).nullable(),
}).strict()

export const postWorkoutReviewRequestSchema = z.object({
  workoutId: safeId,
  planId: safeId,
  planVersion: z.number().int().min(1).max(1_000_000),
  sessionId: safeId,
  feedback: feedbackSchema,
}).strict()

export const postWorkoutResolutionRequestSchema = postWorkoutReviewRequestSchema.extend({
  reviewVersion: z.string().regex(/^[0-9a-f]{64}$/),
  resolution: z.enum(["accepted", "rejected", "recorded"]),
}).strict()

export type PostWorkoutReviewRequest = z.infer<typeof postWorkoutReviewRequestSchema>
export type PostWorkoutResolutionRequest = z.infer<typeof postWorkoutResolutionRequestSchema>

type TrainingContext = {
  planRowId: string
  plan: AdaptiveTrainingPlan
  workout: Record<string, unknown>
  review: PostWorkoutReview
  reviewVersion: string
}

export async function buildServerPostWorkoutReview(input: {
  admin: SupabaseClient
  userId: string
  environment: UsageEnvironment
  timeZone: string
  request: PostWorkoutReviewRequest
  now?: Date
}) {
  return loadTrainingContext(input)
}

export async function resolveServerPostWorkoutReview(input: {
  admin: SupabaseClient
  userId: string
  environment: UsageEnvironment
  timeZone: string
  requestId: string
  request: PostWorkoutResolutionRequest
  now?: Date
}) {
  const context = await loadTrainingContext(input)
  if (context.reviewVersion !== input.request.reviewVersion) throw new TrainingAdaptationServerError("stale_post_workout_review", 409)
  const proposal = context.review.proposal
  if (input.request.resolution === "accepted" && !proposal) throw new TrainingAdaptationServerError("adaptation_proposal_missing", 409)
  if (input.request.resolution === "recorded" && proposal) throw new TrainingAdaptationServerError("adaptation_resolution_required", 409)

  const eventType = input.request.resolution === "accepted"
    ? proposal!.eventType
    : input.request.resolution === "rejected" && proposal?.eventType === "load_progression_applied"
      ? "load_progression_rejected"
      : "post_workout_review_recorded"
  const status = input.request.resolution === "accepted" ? "applied" : input.request.resolution === "rejected" ? "rejected" : "recorded"
  const reviewSnapshot: TrainingAdaptationSnapshot = {
    sessionId: context.review.sessionId,
    exerciseId: null,
    field: "review",
    value: "completed",
    totalSessionSets: context.review.summary.plannedSets,
  }
  const event = {
    planId: context.planRowId,
    planVersion: context.plan.version,
    workoutId: context.review.workoutId,
    sessionId: context.review.sessionId,
    dayKey: context.review.dayKey,
    eventType,
    trigger: input.request.resolution === "accepted" ? "user_confirmation" : input.request.resolution === "rejected" ? "user_rejection" : "post_workout_review",
    source: "user_feedback",
    inputSnapshot: context.review.inputSnapshot,
    beforeSnapshot: proposal?.beforeSnapshot ?? reviewSnapshot,
    proposedAfterSnapshot: proposal?.proposedAfterSnapshot ?? null,
    appliedAfterSnapshot: input.request.resolution === "accepted" ? proposal!.proposedAfterSnapshot : null,
    confidenceClass: context.review.confidenceClass,
    status,
    reasonCode: input.request.resolution === "rejected" ? "proposal_declined" : proposal?.reasonCode ?? context.review.reasonCode,
    recommendationId: null,
    recommendationVersion: null,
    parentEventId: null,
    reversible: input.request.resolution === "accepted" && Boolean(proposal?.reversible),
    actor: "user",
    policyVersion: TRAINING_ADAPTATION_POLICY_VERSION,
    schemaVersion: TRAINING_ADAPTATION_EVENT_SCHEMA_VERSION,
  } as const
  const payloadHash = trainingAdaptationPayloadHash(event)
  const result = await input.admin.rpc("v54_record_training_adaptation_event", {
    p_user_id: input.userId,
    p_environment_key: input.environment,
    p_request_id: input.requestId,
    p_idempotency_key: input.requestId,
    p_payload_hash: payloadHash,
    p_event: event,
  })
  if (result.error || !result.data) throw trainingAdaptationFailure(result.error)
  const persistedEvent = trainingAdaptationEventFromRpc(result.data, input.userId, input.environment)
  const runtime = resolveIntelligenceV1Runtime()
  const materialization = runtime === input.environment && (persistedEvent.status === "applied" || persistedEvent.status === "reverted")
    ? await materializeTrainingAdaptationV1({ admin: input.admin, userId: input.userId, environment: input.environment, event: persistedEvent, requestId: input.requestId, timeZone: input.timeZone })
    : null
  return {
    review: context.review,
    reviewVersion: context.reviewVersion,
    event: persistedEvent,
    materialization,
  }
}

export async function loadTrainingAdaptationHistory(input: {
  admin: SupabaseClient
  userId: string
  environment: UsageEnvironment
  planVersion?: number
  sessionId?: string
  limit?: number
}) {
  let query = input.admin.from("training_adaptation_events")
    .select("id,user_id,environment_key,training_plan_id,plan_version,workout_id,session_id,day_key,canonical_event_type,trigger_key,source_key,input_snapshot,before_snapshot,proposed_after_snapshot,applied_after_snapshot,confidence_class,reversible,canonical_status,reason_code,recommendation_id,recommendation_version,idempotency_key,payload_hash,parent_event_id,created_at,applied_at,reverted_at,superseded_at,actor,schema_version,result_version")
    .eq("user_id", input.userId)
    .eq("environment_key", input.environment)
    .eq("schema_version", TRAINING_ADAPTATION_EVENT_SCHEMA_VERSION)
  if (input.planVersion !== undefined) query = query.eq("plan_version", input.planVersion)
  if (input.sessionId) query = query.eq("session_id", input.sessionId)
  const result = await query.order("created_at", { ascending: false }).limit(Math.min(50, Math.max(1, input.limit ?? 20)))
  if (result.error) throw trainingAdaptationFailure(result.error)
  return (result.data ?? []).map((row) => trainingAdaptationEventFromRow(row, input.userId, input.environment))
}

export async function revertServerTrainingAdaptation(input: {
  admin: SupabaseClient
  userId: string
  environment: UsageEnvironment
  eventId: string
  requestId: string
  timeZone: string
}) {
  const parentResult = await input.admin.from("training_adaptation_events")
    .select("id,user_id,environment_key,training_plan_id,plan_version,workout_id,session_id,day_key,canonical_event_type,trigger_key,source_key,input_snapshot,before_snapshot,proposed_after_snapshot,applied_after_snapshot,confidence_class,reversible,canonical_status,reason_code,recommendation_id,recommendation_version,idempotency_key,payload_hash,parent_event_id,created_at,applied_at,reverted_at,superseded_at,actor,schema_version,result_version")
    .eq("id", input.eventId)
    .eq("user_id", input.userId)
    .eq("environment_key", input.environment)
    .eq("schema_version", TRAINING_ADAPTATION_EVENT_SCHEMA_VERSION)
    .maybeSingle()
  if (parentResult.error) throw trainingAdaptationFailure(parentResult.error)
  if (!parentResult.data) throw new TrainingAdaptationServerError("adaptation_not_found", 404)
  const parent = trainingAdaptationEventFromRow(parentResult.data, input.userId, input.environment)
  if (parent.status !== "applied" || !parent.reversible || !parent.appliedAfterSnapshot) throw new TrainingAdaptationServerError("adaptation_not_revertible", 409)
  const event = {
    planId: parent.planId,
    planVersion: parent.planVersion,
    workoutId: parent.workoutId,
    sessionId: parent.sessionId,
    dayKey: parent.dayKey,
    eventType: "adaptation_reverted",
    trigger: "user_revert",
    source: "stored_event",
    inputSnapshot: parent.inputSnapshot,
    beforeSnapshot: parent.appliedAfterSnapshot,
    proposedAfterSnapshot: parent.beforeSnapshot,
    appliedAfterSnapshot: parent.beforeSnapshot,
    confidenceClass: parent.confidenceClass,
    status: "reverted",
    reasonCode: "restored_by_user",
    recommendationId: parent.recommendationId,
    recommendationVersion: parent.recommendationVersion,
    parentEventId: parent.id,
    reversible: false,
    actor: "user",
    policyVersion: TRAINING_ADAPTATION_POLICY_VERSION,
    schemaVersion: TRAINING_ADAPTATION_EVENT_SCHEMA_VERSION,
  } as const
  const result = await input.admin.rpc("v54_record_training_adaptation_event", {
    p_user_id: input.userId,
    p_environment_key: input.environment,
    p_request_id: input.requestId,
    p_idempotency_key: input.requestId,
    p_payload_hash: trainingAdaptationPayloadHash(event),
    p_event: event,
  })
  if (result.error || !result.data) throw trainingAdaptationFailure(result.error)
  const persistedEvent = trainingAdaptationEventFromRpc(result.data, input.userId, input.environment)
  const runtime = resolveIntelligenceV1Runtime()
  if (runtime === input.environment) {
    await materializeTrainingAdaptationV1({ admin: input.admin, userId: input.userId, environment: input.environment, event: persistedEvent, requestId: input.requestId, timeZone: input.timeZone })
  }
  return persistedEvent
}

async function loadTrainingContext(input: {
  admin: SupabaseClient
  userId: string
  environment: UsageEnvironment
  timeZone: string
  request: PostWorkoutReviewRequest
  now?: Date
}): Promise<TrainingContext> {
  const planResult = await input.admin.from("training_plan_versions")
    .select("id,plan_version,status,output_snapshot")
    .eq("user_id", input.userId)
    .eq("environment_key", input.environment)
    .eq("plan_version", input.request.planVersion)
    .eq("status", "active")
    .maybeSingle()
  if (planResult.error) throw trainingAdaptationFailure(planResult.error)
  if (!planResult.data) throw new TrainingAdaptationServerError("training_plan_not_found", 404)
  let plan: AdaptiveTrainingPlan
  try { plan = adaptiveTrainingPlanFromSnapshot(planResult.data.output_snapshot) }
  catch { throw new TrainingAdaptationServerError("training_plan_invalid", 503) }
  if (plan.id !== input.request.planId || plan.version !== input.request.planVersion) throw new TrainingAdaptationServerError("stale_training_plan_version", 409)
  const session = plan.sessions.find((candidate) => candidate.id === input.request.sessionId)
  if (!session) throw new TrainingAdaptationServerError("training_session_not_found", 404)

  const expectedTemplate = `adaptive-${input.userId}-${plan.version}-${session.id}`
  const workoutResult = await input.admin.from("workouts")
    .select("id,user_id,template_id,status,completed,ended_at,elapsed_seconds,metrics,exercises,recovery_snapshot")
    .eq("id", input.request.workoutId)
    .eq("user_id", input.userId)
    .maybeSingle()
  if (workoutResult.error) throw trainingAdaptationFailure(workoutResult.error)
  if (!workoutResult.data) throw new TrainingAdaptationServerError("workout_not_found", 404)
  if (recordValue(workoutResult.data.metrics)._kryvioEnvironment !== input.environment) throw new TrainingAdaptationServerError("workout_not_found", 404)
  if (workoutResult.data.template_id !== expectedTemplate) throw new TrainingAdaptationServerError("workout_session_mismatch", 409)
  if (workoutResult.data.status !== "completed" || !workoutResult.data.completed || !workoutResult.data.ended_at) throw new TrainingAdaptationServerError("workout_not_completed", 409)

  const historyResult = await input.admin.from("workouts")
    .select("id,status,completed,exercises,metrics")
    .eq("user_id", input.userId)
    .eq("template_id", expectedTemplate)
    .eq("status", "completed")
    .neq("id", input.request.workoutId)
    .order("ended_at", { ascending: false })
    .limit(2)
  if (historyResult.error) throw trainingAdaptationFailure(historyResult.error)
  const exercises = postWorkoutExercises(session, workoutResult.data.exercises)
  const priorSessions: PostWorkoutPriorSession[] = (historyResult.data ?? []).filter((row) => recordValue(row.metrics)._kryvioEnvironment === input.environment).map((row) => ({
    completed: row.status === "completed" && Boolean(row.completed),
    exercises: postWorkoutExercises(session, row.exercises),
  }))
  const recoveryContext = recoveryContextFromSnapshot(workoutResult.data.recovery_snapshot, input.now ?? new Date())
  const elapsedSeconds = finiteNumber(workoutResult.data.elapsed_seconds) ?? finiteNumber(recordValue(workoutResult.data.metrics).durationSeconds) ?? 0
  const review = buildCanonicalPostWorkoutReview({
    workoutId: String(workoutResult.data.id),
    workoutStatus: "completed",
    dayKey: dayKeyAt(String(workoutResult.data.ended_at), input.timeZone),
    session,
    durationSeconds: elapsedSeconds,
    exercises,
    feedback: input.request.feedback,
    priorSessions,
    recoveryContext,
    nutritionPhase: plan.nutritionPhase,
  })
  return {
    planRowId: String(planResult.data.id),
    plan,
    workout: workoutResult.data,
    review,
    reviewVersion: trainingAdaptationPayloadHash({
      planId: planResult.data.id,
      planVersion: plan.version,
      workoutId: review.workoutId,
      sessionId: review.sessionId,
      feedback: input.request.feedback,
      inputSnapshot: review.inputSnapshot,
      proposal: review.proposal,
      policyVersion: review.policyVersion,
    }),
  }
}

function postWorkoutExercises(session: AdaptiveTrainingPlan["sessions"][number], value: unknown): PostWorkoutLoggedExercise[] {
  const rows = Array.isArray(value) ? value : []
  return session.exercises.map((prescription, index) => {
    const row = recordValue(rows[index])
    const sets = Array.isArray(row.sets) ? row.sets : []
    return {
      exerciseId: prescription.id,
      sets: sets.slice(0, 20).map((setValue) => {
        const set = recordValue(setValue)
        return {
          completed: set.done === true,
          weightKg: boundedNumber(set.weight, 0, 1_000),
          reps: boundedNumber(set.reps, 0, 500),
          rpe: boundedNumber(set.rpe, 1, 10),
        }
      }),
    }
  })
}

function recoveryContextFromSnapshot(value: unknown, now: Date) {
  const snapshot = recordValue(value)
  const computedAt = typeof snapshot.computedAt === "string" ? Date.parse(snapshot.computedAt) : Number.NaN
  const ageHours = Number.isFinite(computedAt) ? Math.max(0, (now.getTime() - computedAt) / 3_600_000) : null
  const freshness = ageHours === null ? "missing" : ageHours <= 36 ? "current" : ageHours <= 72 ? "aging" : "stale"
  const confidence = snapshot.confidenceLevel === "high" ? "high" : snapshot.confidenceLevel === "medium" ? "medium" : "low"
  return { available: ageHours !== null, freshness, confidenceClass: confidence } as const
}

function boundedNumber(value: unknown, minimum: number, maximum: number) {
  const number = finiteNumber(value)
  return number !== null && number >= minimum && number <= maximum ? number : null
}

function finiteNumber(value: unknown) {
  const number = Number(value)
  return Number.isFinite(number) ? number : null
}

function recordValue(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {}
}

export const trainingAdaptationLegacyCompatibility = trainingAdaptationLegacyType
