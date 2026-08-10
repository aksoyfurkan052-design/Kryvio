import "server-only"

import { createHash } from "node:crypto"
import type { SupabaseClient } from "@supabase/supabase-js"
import {
  TRAINING_ADAPTATION_EVENT_SCHEMA_VERSION,
  type TrainingAdaptationEvent,
} from "@kryvio/core"
import type { UsageEnvironment } from "@/lib/ai/usagePolicy"

export class TrainingAdaptationServerError extends Error {
  constructor(readonly code: string, readonly status: number) {
    super(code)
    this.name = "TrainingAdaptationServerError"
  }
}

const adaptationSelect = "id,user_id,environment_key,training_plan_id,plan_version,workout_id,session_id,day_key,canonical_event_type,trigger_key,source_key,input_snapshot,before_snapshot,proposed_after_snapshot,applied_after_snapshot,confidence_class,reversible,canonical_status,reason_code,recommendation_id,recommendation_version,idempotency_key,payload_hash,parent_event_id,created_at,applied_at,reverted_at,superseded_at,actor,schema_version,result_version"

export async function persistServerTrainingAdaptationEvent(input: {
  admin: SupabaseClient
  userId: string
  environment: UsageEnvironment
  requestId: string
  idempotencyKey: string
  event: Record<string, unknown>
}) {
  const result = await input.admin.rpc("v54_record_training_adaptation_event", {
    p_user_id: input.userId,
    p_environment_key: input.environment,
    p_request_id: input.requestId,
    p_idempotency_key: input.idempotencyKey,
    p_payload_hash: trainingAdaptationPayloadHash(input.event),
    p_event: input.event,
  })
  if (result.error || !result.data) throw trainingAdaptationFailure(result.error)
  return trainingAdaptationEventFromRpc(result.data, input.userId, input.environment)
}

export async function loadServerTrainingAdaptationByIdempotency(input: {
  admin: SupabaseClient
  userId: string
  environment: UsageEnvironment
  idempotencyKey: string
}) {
  const result = await input.admin.from("training_adaptation_events")
    .select(adaptationSelect)
    .eq("user_id", input.userId)
    .eq("environment_key", input.environment)
    .eq("idempotency_key", input.idempotencyKey)
    .eq("schema_version", TRAINING_ADAPTATION_EVENT_SCHEMA_VERSION)
    .maybeSingle()
  if (result.error) throw trainingAdaptationFailure(result.error)
  return result.data ? trainingAdaptationEventFromRow(result.data, input.userId, input.environment) : null
}

export async function loadTrainingAdaptationRecordIdentity(input: {
  admin: SupabaseClient
  userId: string
  environment: UsageEnvironment
  idempotencyKey: string
}) {
  const result = await input.admin.from("training_adaptation_events")
    .select("request_id,payload_hash")
    .eq("user_id", input.userId)
    .eq("environment_key", input.environment)
    .eq("idempotency_key", input.idempotencyKey)
    .eq("schema_version", TRAINING_ADAPTATION_EVENT_SCHEMA_VERSION)
    .maybeSingle()
  if (result.error) throw trainingAdaptationFailure(result.error)
  if (!result.data) return null
  const row = recordValue(result.data)
  const requestId = boundedString(row.request_id, 180)
  const payloadHash = boundedString(row.payload_hash, 128)
  if (!requestId || !payloadHash) throw new TrainingAdaptationServerError("training_adaptation_unavailable", 503)
  return { requestId, payloadHash }
}

export function trainingAdaptationPayloadHash(value: unknown) {
  return createHash("sha256").update(canonicalJson(value)).digest("hex")
}

export function trainingAdaptationFailure(error: unknown) {
  const message = error instanceof Error ? error.message : String((error as { message?: unknown } | null)?.message ?? "")
  if (/idempotency_key_reused_with_different_payload/.test(message)) return new TrainingAdaptationServerError("idempotency_conflict", 409)
  if (/stale_training_plan_version|adaptation_already_reverted|adaptation_revert_snapshot_conflict|adaptation_not_revertible|workout_not_completed|workout_session_mismatch/.test(message)) return new TrainingAdaptationServerError(publicDatabaseCode(message), 409)
  if (/training_plan_not_found|training_session_not_found|workout_not_found/.test(message)) return new TrainingAdaptationServerError(publicDatabaseCode(message), 404)
  if (/invalid_|unknown_training_adaptation_field|unsafe_training_adaptation_payload|unexpected_adaptation_parent|adaptation_parent_required/.test(message)) return new TrainingAdaptationServerError("invalid_training_adaptation", 400)
  if (/42P01|42703|PGRST202|PGRST204|v54_record_training_adaptation_event/.test(message)) return new TrainingAdaptationServerError("training_adaptation_contract_unavailable", 503)
  return new TrainingAdaptationServerError("training_adaptation_unavailable", 503)
}

export function trainingAdaptationEventFromRpc(value: unknown, userId: string, environment: string): TrainingAdaptationEvent {
  const row = recordValue(value)
  return {
    id: String(row.id), accountId: userId, environment,
    planId: String(row.planId), planVersion: Number(row.planVersion), workoutId: String(row.workoutId), sessionId: String(row.sessionId), dayKey: String(row.dayKey),
    eventType: row.eventType as TrainingAdaptationEvent["eventType"], trigger: row.trigger as TrainingAdaptationEvent["trigger"], source: row.source as TrainingAdaptationEvent["source"],
    inputSnapshot: row.inputSnapshot as TrainingAdaptationEvent["inputSnapshot"], beforeSnapshot: row.beforeSnapshot as TrainingAdaptationEvent["beforeSnapshot"],
    proposedAfterSnapshot: nullableRecord(row.proposedAfterSnapshot) as TrainingAdaptationEvent["proposedAfterSnapshot"], appliedAfterSnapshot: nullableRecord(row.appliedAfterSnapshot) as TrainingAdaptationEvent["appliedAfterSnapshot"],
    confidenceClass: row.confidenceClass as TrainingAdaptationEvent["confidenceClass"], reversible: Boolean(row.reversible), status: row.status as TrainingAdaptationEvent["status"], reasonCode: row.reasonCode as TrainingAdaptationEvent["reasonCode"],
    recommendationId: nullableString(row.recommendationId), recommendationVersion: nullableString(row.recommendationVersion), idempotencyKey: String(row.idempotencyKey), payloadHash: String(row.payloadHash), parentEventId: nullableString(row.parentEventId),
    createdAt: String(row.createdAt), appliedAt: nullableString(row.appliedAt), revertedAt: nullableString(row.revertedAt), supersededAt: nullableString(row.supersededAt), actor: row.actor as TrainingAdaptationEvent["actor"],
    schemaVersion: TRAINING_ADAPTATION_EVENT_SCHEMA_VERSION, resultVersion: Number(row.resultVersion), replayed: Boolean(row.replayed),
  }
}

export function trainingAdaptationEventFromRow(value: unknown, userId: string, environment: string): TrainingAdaptationEvent {
  const row = recordValue(value)
  return trainingAdaptationEventFromRpc({
    id: row.id, planId: row.training_plan_id, planVersion: row.plan_version, workoutId: row.workout_id, sessionId: row.session_id, dayKey: row.day_key,
    eventType: row.canonical_event_type, trigger: row.trigger_key, source: row.source_key, inputSnapshot: row.input_snapshot,
    beforeSnapshot: row.before_snapshot, proposedAfterSnapshot: row.proposed_after_snapshot, appliedAfterSnapshot: row.applied_after_snapshot,
    confidenceClass: row.confidence_class, reversible: row.reversible, status: row.canonical_status, reasonCode: row.reason_code,
    recommendationId: row.recommendation_id, recommendationVersion: row.recommendation_version, idempotencyKey: row.idempotency_key,
    payloadHash: row.payload_hash, parentEventId: row.parent_event_id, createdAt: row.created_at, appliedAt: row.applied_at,
    revertedAt: row.reverted_at, supersededAt: row.superseded_at, actor: row.actor, schemaVersion: row.schema_version,
    resultVersion: row.result_version, replayed: false,
  }, userId, environment)
}

function canonicalJson(value: unknown): string {
  if (value === null || typeof value !== "object") return JSON.stringify(value)
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(",")}]`
  const record = value as Record<string, unknown>
  return `{${Object.keys(record).sort().map((key) => `${JSON.stringify(key)}:${canonicalJson(record[key])}`).join(",")}}`
}

function publicDatabaseCode(message: string) {
  return ["stale_training_plan_version", "adaptation_already_reverted", "adaptation_revert_snapshot_conflict", "adaptation_not_revertible", "workout_not_completed", "workout_session_mismatch", "training_plan_not_found", "training_session_not_found", "workout_not_found"]
    .find((code) => message.includes(code)) ?? "training_adaptation_conflict"
}

function recordValue(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {}
}

function nullableRecord(value: unknown) {
  return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : null
}

function nullableString(value: unknown) {
  return typeof value === "string" && value ? value : null
}

function boundedString(value: unknown, maximum: number) {
  return typeof value === "string" && value.trim().length > 0 && value.length <= maximum ? value : null
}
