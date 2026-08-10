import "server-only"

import { createHash } from "node:crypto"
import type { SupabaseClient } from "@supabase/supabase-js"
import {
  buildSnapshotFromMaterialization,
  canonicalMaterializationJson,
  canonicalMaterializationProjection,
  createEmptyIntelligenceMaterializationState,
  createPersonalMemoryEntry,
  generateProgressionDecision,
  materializeIntelligenceIncrementally,
  parseIntelligenceMaterializationEvent,
  parseIntelligenceMaterializationState,
  rebuildIntelligenceFromEvents,
  type IntelligenceDecision,
  type IntelligenceMaterializationEvent,
  type IntelligenceMaterializationState,
  type PersonalMemoryCategory,
  type PersonalMemoryClass,
  type PersonalMemoryEntry,
  type PersonalMemorySource,
  type PersonalMemoryValue,
} from "@kryvio/core"
import type { UsageEnvironment } from "@/lib/ai/usagePolicy"

export const INTELLIGENCE_MATERIALIZATION_STORAGE_VERSION = "kryvio-intelligence-materialization-storage-v1" as const

export type IntelligenceMaterializationPersistResult = {
  status: "materialized" | "replayed" | "rebuilt"
  resultVersion: number
  sourceEventCursor: string
  profileCount: number
  decisionCount: number
  snapshotHash: string
  monitoring: IntelligenceMaterializationMonitoringEnvelope
}

export type IntelligenceMaterializationMonitoringEnvelope = {
  event: "intelligence_materialization"
  mode: "incremental" | "rebuild"
  result: "success" | "replay" | "conflict" | "failure"
  eventType: IntelligenceMaterializationEvent["eventType"]
  durationBucket: "lt_50ms" | "lt_150ms" | "lt_500ms" | "gte_500ms"
  profileCountBucket: "0" | "1_5" | "6_20" | "gt_20"
  decisionCountBucket: "0" | "1_5" | "gt_5"
  environmentClass: "non_production"
}

export class IntelligenceMaterializationServerError extends Error {
  constructor(public readonly code: string, public readonly status: number) {
    super(code)
  }
}

export function createServerMaterializationEvent(
  input: Omit<IntelligenceMaterializationEvent, "schemaVersion" | "payloadHash">,
): IntelligenceMaterializationEvent {
  const unsigned = { ...input, schemaVersion: 1 as const }
  return parseIntelligenceMaterializationEvent({
    ...unsigned,
    payloadHash: materializationHash(unsigned),
  })
}

export async function materializeIntelligenceV1Event(input: {
  admin: SupabaseClient
  userId: string
  environment: UsageEnvironment
  event: IntelligenceMaterializationEvent
  requestId?: string | null
  now?: string
}): Promise<IntelligenceMaterializationPersistResult> {
  if (input.environment === "production") throw new IntelligenceMaterializationServerError("intelligence_materialization_production_disabled", 503)
  return materializeAttempt(input, 0)
}

type IntelligenceRebuildInput = {
  admin: SupabaseClient
  userId: string
  environment: UsageEnvironment
  events: IntelligenceMaterializationEvent[]
  generatedAt: string
  requestId?: string | null
}

export async function rebuildIntelligenceV1(input: IntelligenceRebuildInput): Promise<IntelligenceMaterializationPersistResult> {
  if (input.environment === "production") throw new IntelligenceMaterializationServerError("intelligence_materialization_production_disabled", 503)
  return rebuildAttempt(input, 0)
}

async function rebuildAttempt(input: IntelligenceRebuildInput, attempt: number): Promise<IntelligenceMaterializationPersistResult> {
  const started = performance.now()
  const events = input.events.map(parseIntelligenceMaterializationEvent)
  for (const event of events) assertEventScope(event, input.userId, input.environment)
  const rebuilt = rebuildIntelligenceFromEvents({
    accountId: input.userId,
    environment: input.environment,
    events,
    generatedAt: input.generatedAt,
  })
  const latest = await loadLatestStoredState(input.admin, input.userId, input.environment, input.generatedAt)
  const canonicalBefore = canonicalMaterializationJson(storageComparisonProjection(latest.state))
  const canonicalAfter = canonicalMaterializationJson(storageComparisonProjection(rebuilt))
  if (canonicalBefore === canonicalAfter && rebuilt.sourceEventCursor) {
    return resultEnvelope("replayed", rebuilt, materializationHash({ materializationState: rebuilt }), "rebuild", events.at(-1)?.eventType ?? "personalization_reset", performance.now() - started)
  }
  rebuilt.resultVersion = Math.max(rebuilt.resultVersion, latest.databaseResultVersion + 1)
  try {
    const snapshotHash = await persistMaterializedState({
      admin: input.admin,
      userId: input.userId,
      environment: input.environment,
      state: rebuilt,
      requestId: input.requestId ?? null,
      mode: "rebuild",
    })
    return resultEnvelope("rebuilt", rebuilt, snapshotHash, "rebuild", events.at(-1)?.eventType ?? "personalization_reset", performance.now() - started)
  } catch (error) {
    const failure = error instanceof IntelligenceMaterializationServerError ? error : storageError(error)
    if (failure.code === "intelligence_materialization_version_race" && attempt < 2) return rebuildAttempt(input, attempt + 1)
    throw failure
  }
}

export async function loadStoredIntelligenceV1Snapshot(input: {
  admin: SupabaseClient
  userId: string
  environment: UsageEnvironment
}) {
  const result = await input.admin.from("intelligence_snapshots")
    .select("snapshot,source_event_cursor,payload_hash,result_version,generated_at,expires_at")
    .eq("user_id", input.userId)
    .eq("environment_key", input.environment)
    .order("result_version", { ascending: false })
    .limit(1)
    .maybeSingle()
  if (result.error) throw storageError(result.error)
  if (!result.data) return null
  const row = result.data as Record<string, unknown>
  const payload = recordValue(row.snapshot)
  const materializationState = parseIntelligenceMaterializationState(payload.materializationState)
  if (materializationState.accountId !== input.userId || materializationState.environment !== input.environment) throw new IntelligenceMaterializationServerError("intelligence_snapshot_scope_invalid", 503)
  return {
    materializationState,
    intelligence: payload.intelligence,
    sourceEventCursor: stringValue(row.source_event_cursor),
    payloadHash: stringValue(row.payload_hash),
    resultVersion: integerValue(row.result_version),
    generatedAt: stringValue(row.generated_at),
    expiresAt: stringValue(row.expires_at),
  }
}

export function materializationHash(value: unknown) {
  return createHash("sha256").update(canonicalMaterializationJson(value)).digest("hex")
}

export function materializationMonitoringEnvelope(input: {
  mode: "incremental" | "rebuild"
  result: "success" | "replay" | "conflict" | "failure"
  eventType: IntelligenceMaterializationEvent["eventType"]
  durationMs: number
  profileCount: number
  decisionCount: number
}): IntelligenceMaterializationMonitoringEnvelope {
  return {
    event: "intelligence_materialization",
    mode: input.mode,
    result: input.result,
    eventType: input.eventType,
    durationBucket: input.durationMs < 50 ? "lt_50ms" : input.durationMs < 150 ? "lt_150ms" : input.durationMs < 500 ? "lt_500ms" : "gte_500ms",
    profileCountBucket: input.profileCount === 0 ? "0" : input.profileCount <= 5 ? "1_5" : input.profileCount <= 20 ? "6_20" : "gt_20",
    decisionCountBucket: input.decisionCount === 0 ? "0" : input.decisionCount <= 5 ? "1_5" : "gt_5",
    environmentClass: "non_production",
  }
}

async function materializeAttempt(input: {
  admin: SupabaseClient
  userId: string
  environment: UsageEnvironment
  event: IntelligenceMaterializationEvent
  requestId?: string | null
  now?: string
}, attempt: number): Promise<IntelligenceMaterializationPersistResult> {
  const started = performance.now()
  const event = parseIntelligenceMaterializationEvent(input.event)
  assertEventScope(event, input.userId, input.environment)
  const latest = await loadLatestStoredState(input.admin, input.userId, input.environment, input.now ?? event.occurredAt)
  const materialized = materializeIntelligenceIncrementally(latest.state, event)
  if (materialized.status === "replayed") {
    return resultEnvelope("replayed", materialized.state, latest.snapshotHash ?? materializationHash({ materializationState: materialized.state }), "incremental", event.eventType, performance.now() - started)
  }
  if (materialized.status === "conflict") throw new IntelligenceMaterializationServerError(materialized.code, 409)
  if (materialized.status === "requires_rebuild") throw new IntelligenceMaterializationServerError("intelligence_materialization_rebuild_required", 409)
  materialized.state.resultVersion = Math.max(materialized.state.resultVersion, latest.databaseResultVersion + 1)
  try {
    const snapshotHash = await persistMaterializedState({
      admin: input.admin,
      userId: input.userId,
      environment: input.environment,
      state: materialized.state,
      requestId: input.requestId ?? null,
      mode: "incremental",
    })
    return resultEnvelope("materialized", materialized.state, snapshotHash, "incremental", event.eventType, performance.now() - started)
  } catch (error) {
    const failure = error instanceof IntelligenceMaterializationServerError ? error : storageError(error)
    if (failure.code === "intelligence_materialization_version_race" && attempt < 2) return materializeAttempt(input, attempt + 1)
    throw failure
  }
}

async function persistMaterializedState(input: {
  admin: SupabaseClient
  userId: string
  environment: UsageEnvironment
  state: IntelligenceMaterializationState
  requestId: string | null
  mode: "incremental" | "rebuild"
}) {
  const memory = await loadPersonalMemory(input.admin, input.userId, input.environment)
  const intelligence = buildSnapshotFromMaterialization(input.state, memory)
  const persistedAt = new Date().toISOString()
  const [existingProfiles, existingDecisions, existingOutcomes] = await Promise.all([
    input.admin.from("exercise_response_profiles")
      .select("id,exercise_identity_key,payload_hash,result_version,status,created_at")
      .eq("user_id", input.userId).eq("environment_key", input.environment),
    input.admin.from("intelligence_decisions")
      .select("id,decision_key,domain,payload_hash,result_version,status,expires_at")
      .eq("user_id", input.userId).eq("environment_key", input.environment),
    input.admin.from("intelligence_outcomes")
      .select("decision_key")
      .eq("user_id", input.userId).eq("environment_key", input.environment),
  ])
  if (existingProfiles.error || existingDecisions.error || existingOutcomes.error) {
    throw storageError(existingProfiles.error ?? existingDecisions.error ?? existingOutcomes.error)
  }
  const profileRows = buildProfileRows(input.state, input.userId, input.environment, persistedAt, existingProfiles.data ?? [])
  const decisionRows = buildDecisionRows(input.state, input.userId, input.environment, existingDecisions.data ?? [])
  const activeProfileKeys = new Set(profileRows.map((row) => row.exercise_identity_key))
  const activeDecisionKeys = new Set(decisionRows.map((row) => row.decision_key))
  const resolvedDecisionKeys = new Set((existingOutcomes.data ?? []).map((row) => stringValue((row as Record<string, unknown>).decision_key)).filter(Boolean))
  const personalizationReset = input.state.processedEvents.at(-1)?.eventType === "personalization_reset"

  for (const row of existingProfiles.data ?? []) {
    const existing = row as Record<string, unknown>
    const key = stringValue(existing.exercise_identity_key)
    if (key && existing.status === "active" && !activeProfileKeys.has(key)) {
      const update = await input.admin.from("exercise_response_profiles")
        .update({ status: "superseded", updated_at: persistedAt, expires_at: new Date(Date.now() + 1_000).toISOString(), result_version: Math.max(1, integerValue(existing.result_version) + 1) })
        .eq("user_id", input.userId).eq("environment_key", input.environment).eq("exercise_identity_key", key).eq("result_version", integerValue(existing.result_version))
      if (update.error) throw storageError(update.error)
    }
  }
  for (const row of existingDecisions.data ?? []) {
    const existing = row as Record<string, unknown>
    const key = stringValue(existing.decision_key)
    const expiresAt = stringValue(existing.expires_at)
    const preserveForOutcome = !personalizationReset
      && existing.domain === "training"
      && key !== null
      && !resolvedDecisionKeys.has(key)
      && expiresAt !== null
      && Date.parse(expiresAt) > Date.parse(persistedAt)
    if (key && existing.status === "active" && !activeDecisionKeys.has(key) && !preserveForOutcome) {
      const update = await input.admin.from("intelligence_decisions")
        .update({ status: "superseded", resolved_at: persistedAt })
        .eq("user_id", input.userId).eq("environment_key", input.environment).eq("decision_key", key).eq("result_version", integerValue(existing.result_version))
      if (update.error) throw storageError(update.error)
    }
  }
  if (profileRows.length) {
    const write = await input.admin.from("exercise_response_profiles").upsert(profileRows, { onConflict: "user_id,environment_key,exercise_identity_key" })
    if (write.error) throw storageError(write.error)
  }
  if (decisionRows.length) {
    const write = await input.admin.from("intelligence_decisions").upsert(decisionRows, { onConflict: "user_id,environment_key,decision_key" })
    if (write.error) throw storageError(write.error)
  }

  const snapshot = {
    storageVersion: INTELLIGENCE_MATERIALIZATION_STORAGE_VERSION,
    materializationState: input.state,
    intelligence,
  }
  const snapshotBytes = Buffer.byteLength(JSON.stringify(snapshot), "utf8")
  if (snapshotBytes > 250_000) throw new IntelligenceMaterializationServerError("intelligence_snapshot_size_exceeded", 409)
  const snapshotHash = materializationHash(snapshot)
  const expiresAt = new Date(Math.max(Date.now(), Date.parse(input.state.generatedAt)) + 24 * 60 * 60 * 1_000).toISOString()
  const audit = await input.admin.from("intelligence_audit_events").insert({
    user_id: input.userId,
    environment_key: input.environment,
    object_type: "snapshot",
    object_id: input.state.sourceEventCursor ?? `snapshot-${input.state.resultVersion}`,
    event_type: input.mode === "rebuild" ? "rebuilt" : input.state.resultVersion === 1 ? "created" : "updated",
    actor_type: "server",
    request_id: uuidOrNull(input.requestId),
    payload_hash: snapshotHash,
    result_version: input.state.resultVersion,
    metadata: {
      mode: input.mode,
      eventType: input.state.processedEvents.at(-1)?.eventType ?? "unknown",
      profileCount: input.state.exerciseProfiles.length,
      decisionCount: input.state.currentDecisions.length,
    },
  })
  if (audit.error && !isUniqueViolation(audit.error)) throw storageError(audit.error)

  // The immutable snapshot is the commit marker. Earlier writes are convergent
  // projections and are repaired by the same idempotent event on retry.
  const snapshotWrite = await input.admin.from("intelligence_snapshots").insert({
    user_id: input.userId,
    environment_key: input.environment,
    snapshot,
    source_event_cursor: input.state.sourceEventCursor,
    confidence: intelligence.confidence.level,
    payload_hash: snapshotHash,
    policy_version: "kryvio-intelligence-v1",
    schema_version: 1,
    result_version: input.state.resultVersion,
    generated_at: input.state.generatedAt,
    expires_at: expiresAt,
  })
  if (snapshotWrite.error) {
    if (isUniqueViolation(snapshotWrite.error)) throw new IntelligenceMaterializationServerError("intelligence_materialization_version_race", 409)
    throw storageError(snapshotWrite.error)
  }
  return snapshotHash
}

async function loadLatestStoredState(admin: SupabaseClient, userId: string, environment: UsageEnvironment, generatedAt: string) {
  const stored = await loadStoredIntelligenceV1Snapshot({ admin, userId, environment })
  if (!stored) {
    return {
      state: createEmptyIntelligenceMaterializationState({ accountId: userId, environment, generatedAt }),
      databaseResultVersion: 0,
      snapshotHash: null as string | null,
    }
  }
  return {
    state: stored.materializationState,
    databaseResultVersion: stored.resultVersion,
    snapshotHash: stored.payloadHash,
  }
}

async function loadPersonalMemory(admin: SupabaseClient, userId: string, environment: UsageEnvironment): Promise<PersonalMemoryEntry[]> {
  const result = await admin.from("intelligence_memory_entries")
    .select("id,memory_class,category,memory_key,typed_value,source_kind,source_reference_id,evidence_ids,confidence,status,created_at,updated_at,expires_at,review_at,user_editable,user_visible,sensitivity,policy_version,schema_version")
    .eq("user_id", userId).eq("environment_key", environment).eq("status", "active")
    .order("updated_at", { ascending: true }).limit(200)
  if (result.error) throw storageError(result.error)
  return (result.data ?? []).map((row) => memoryFromRow(row, userId, environment)).filter((item): item is PersonalMemoryEntry => item !== null)
}

function buildProfileRows(state: IntelligenceMaterializationState, userId: string, environment: UsageEnvironment, persistedAt: string, existingRows: unknown[]) {
  const existing = new Map(existingRows.map((value) => {
    const row = recordValue(value)
    return [stringValue(row.exercise_identity_key), row]
  }).filter((item): item is [string, Record<string, unknown>] => Boolean(item[0])))
  return state.exerciseProfiles.map((profile) => {
    const payloadHash = materializationHash(profile)
    const prior = existing.get(profile.exerciseIdentity.identityKey)
    const priorVersion = integerValue(prior?.result_version)
    const unchanged = prior?.payload_hash === payloadHash && prior?.status === "active"
    return {
      user_id: userId,
      environment_key: environment,
      exercise_identity_key: profile.exerciseIdentity.identityKey,
      exercise_identity: profile.exerciseIdentity,
      profile,
      evidence_session_ids: profile.evidenceSessionIds,
      evidence_outcome_ids: profile.evidenceOutcomeIds,
      evidence_window_start: profile.evidenceWindowStart,
      evidence_window_end: profile.evidenceWindowEnd,
      confidence: profile.confidence,
      status: "active",
      source_event_cursor: state.sourceEventCursor,
      payload_hash: payloadHash,
      policy_version: profile.policyVersion,
      schema_version: 1,
      result_version: unchanged ? Math.max(1, priorVersion) : Math.max(1, priorVersion + 1),
      created_at: stringValue(prior?.created_at) ?? persistedAt,
      updated_at: persistedAt,
      expires_at: new Date(Math.max(Date.now(), Date.parse(profile.expiresAt)) + 1_000).toISOString(),
    }
  })
}

function buildDecisionRows(state: IntelligenceMaterializationState, userId: string, environment: UsageEnvironment, existingRows: unknown[]) {
  const existing = new Map(existingRows.map((value) => {
    const row = recordValue(value)
    return [stringValue(row.decision_key), row]
  }).filter((item): item is [string, Record<string, unknown>] => Boolean(item[0])))
  return state.currentDecisions.map((decision) => {
    const details = persistedDecisionDetails(state, decision)
    const payloadHash = materializationHash(details)
    const prior = existing.get(decision.id)
    const priorVersion = integerValue(prior?.result_version)
    const unchanged = prior?.payload_hash === payloadHash && prior?.status === "active"
    return {
      user_id: userId,
      environment_key: environment,
      decision_key: decision.id,
      domain: decision.domain,
      candidate_type: decision.candidateType,
      decision_payload: details.payload,
      evidence: details.evidence,
      missing_evidence: decision.missingEvidence,
      safety_constraints: decision.safetyConstraints,
      confidence: decision.confidence,
      status: "active",
      shadow: decision.shadow,
      user_confirmation_required: decision.userConfirmationRequired,
      reversible: decision.reversible,
      recommendation_id: details.recommendationId,
      recommendation_version: details.recommendationVersion,
      source_event_cursor: state.sourceEventCursor,
      idempotency_key: decision.id,
      payload_hash: payloadHash,
      policy_version: decision.policyVersion,
      model_version: decision.modelVersion,
      schema_version: 1,
      result_version: unchanged ? Math.max(1, priorVersion) : Math.max(1, priorVersion + 1),
      generated_at: decision.generatedAt,
      expires_at: decision.expiresAt,
      resolved_at: null,
    }
  })
}

function persistedDecisionDetails(state: IntelligenceMaterializationState, decision: IntelligenceDecision) {
  if (decision.domain === "training") {
    for (const prescription of state.prescriptions) {
      const sessions = state.sessionWindows.find((item) => item.exerciseIdentityKey === prescription.exerciseIdentity.identityKey)?.sessions ?? []
      if (!sessions.length) continue
      const progression = generateProgressionDecision({
        accountId: state.accountId,
        environment: state.environment,
        exerciseIdentity: prescription.exerciseIdentity,
        sessions,
        currentPrescription: prescription.currentPrescription,
        nextSessionId: prescription.nextSessionId,
        recommendationId: prescription.recommendationId,
        recommendationVersion: prescription.recommendationVersion,
        now: state.generatedAt,
      })
      if (progression.id === decision.id) {
        return {
           payload: {
             titleKey: decision.titleKey,
             nextActionKey: decision.nextActionKey,
             exerciseIdentity: progression.exerciseIdentity,
             nextSessionId: progression.nextSessionId,
             currentPrescription: progression.currentPrescription,
             proposedPrescription: progression.proposedPrescription,
             usedSessions: progression.usedSessions,
             usedInputs: decision.usedInputs,
           },
          evidence: progression.evidence,
          recommendationId: progression.recommendationId,
          recommendationVersion: progression.recommendationVersion,
        }
      }
    }
  }
  const context = decision.domain === "nutrition" ? state.nutritionContext : decision.domain === "recovery" ? state.recoveryContext : null
  return {
    payload: { titleKey: decision.titleKey, nextActionKey: decision.nextActionKey, usedInputs: decision.usedInputs },
    evidence: decision.usedInputs.map((item) => ({ code: item.kind, sourceIds: [item.id] })),
    recommendationId: context?.recommendationId ?? null,
    recommendationVersion: context?.recommendationVersion ?? null,
  }
}

function memoryFromRow(value: unknown, userId: string, environment: UsageEnvironment): PersonalMemoryEntry | null {
  const row = recordValue(value)
  const id = stringValue(row.id)
  const memoryClass = memoryClassValue(row.memory_class)
  const category = memoryCategoryValue(row.category)
  const key = stringValue(row.memory_key)
  const typedValue = memoryValue(row.typed_value)
  const sourceKind = memorySourceValue(row.source_kind)
  const createdAt = stringValue(row.created_at)
  const updatedAt = stringValue(row.updated_at)
  if (!id || !memoryClass || !category || !key || !typedValue || !sourceKind || !createdAt || !updatedAt) return null
  try {
    return createPersonalMemoryEntry({
      id,
      accountId: userId,
      environment,
      memoryClass,
      category,
      key,
      value: typedValue,
      source: { kind: sourceKind, referenceId: stringValue(row.source_reference_id) },
      evidenceIds: stringArray(row.evidence_ids),
      confidence: confidenceValue(row.confidence),
      status: statusValue(row.status),
      createdAt,
      updatedAt,
      expiresAt: stringValue(row.expires_at),
      reviewAt: stringValue(row.review_at),
      userEditable: row.user_editable === true,
      userVisible: row.user_visible === true,
      sensitivity: row.sensitivity === "sensitive" ? "sensitive" : "private",
    })
  } catch {
    return null
  }
}

function resultEnvelope(status: IntelligenceMaterializationPersistResult["status"], state: IntelligenceMaterializationState, snapshotHash: string, mode: "incremental" | "rebuild", eventType: IntelligenceMaterializationEvent["eventType"], durationMs: number): IntelligenceMaterializationPersistResult {
  return {
    status,
    resultVersion: state.resultVersion,
    sourceEventCursor: state.sourceEventCursor ?? "none",
    profileCount: state.exerciseProfiles.length,
    decisionCount: state.currentDecisions.length,
    snapshotHash,
    monitoring: materializationMonitoringEnvelope({
      mode,
      result: status === "replayed" ? "replay" : "success",
      eventType,
      durationMs,
      profileCount: state.exerciseProfiles.length,
      decisionCount: state.currentDecisions.length,
    }),
  }
}

function storageComparisonProjection(state: IntelligenceMaterializationState) {
  return {
    ...canonicalMaterializationProjection(state),
    // Storage revisions are concurrency metadata, not part of domain parity.
    resultVersion: 0,
  }
}

function assertEventScope(event: IntelligenceMaterializationEvent, userId: string, environment: UsageEnvironment) {
  if (event.accountId !== userId || event.environment !== environment || environment === "production") throw new IntelligenceMaterializationServerError("intelligence_materialization_scope_mismatch", 403)
}

function storageError(error: unknown) {
  const row = recordValue(error)
  const code = stringValue(row.code)
  if (code === "42P01" || code === "PGRST205") return new IntelligenceMaterializationServerError("intelligence_schema_unavailable", 503)
  return new IntelligenceMaterializationServerError("intelligence_materialization_storage_failed", 503)
}

function isUniqueViolation(error: unknown) {
  return stringValue(recordValue(error).code) === "23505"
}

function uuidOrNull(value: string | null) {
  return value && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value) ? value : null
}

function recordValue(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {}
}

function stringValue(value: unknown) {
  return typeof value === "string" && value.length <= 2_048 ? value : null
}

function integerValue(value: unknown) {
  return Number.isInteger(Number(value)) && Number(value) >= 0 ? Number(value) : 0
}

function stringArray(value: unknown) {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string").slice(0, 200) : []
}

function memoryClassValue(value: unknown): PersonalMemoryClass | null {
  return ["declared", "observed", "inferred", "preference", "constraint", "temporary", "historical", "rejected_inference"].includes(String(value)) ? value as PersonalMemoryClass : null
}

function memoryCategoryValue(value: unknown): PersonalMemoryCategory | null {
  return ["training", "nutrition", "recovery", "body_composition", "adherence", "product", "locale", "units"].includes(String(value)) ? value as PersonalMemoryCategory : null
}

function memorySourceValue(value: unknown): PersonalMemorySource["kind"] | null {
  return ["explicit_user", "authoritative_profile", "canonical_events", "confirmed_outcome", "user_correction"].includes(String(value)) ? value as PersonalMemorySource["kind"] : null
}

function memoryValue(value: unknown): PersonalMemoryValue | null {
  const row = recordValue(value)
  if (row.kind === "boolean" && typeof row.value === "boolean") return { kind: "boolean", value: row.value }
  if (row.kind === "number" && typeof row.value === "number" && Number.isFinite(row.value)) return { kind: "number", value: row.value, unit: typeof row.unit === "string" ? row.unit : null }
  if (row.kind === "string" && typeof row.value === "string" && row.value.length <= 500) return { kind: "string", value: row.value }
  if (row.kind === "enum" && typeof row.value === "string" && row.value.length <= 120) return { kind: "enum", value: row.value }
  if (row.kind === "string_list" && Array.isArray(row.value) && row.value.length <= 20 && row.value.every((item) => typeof item === "string" && item.length <= 120)) return { kind: "string_list", value: row.value as string[] }
  return null
}

function confidenceValue(value: unknown): "low" | "medium" | "high" {
  return value === "high" || value === "medium" ? value : "low"
}

function statusValue(value: unknown): PersonalMemoryEntry["status"] {
  return ["active", "rejected", "expired", "forgotten", "superseded"].includes(String(value)) ? value as PersonalMemoryEntry["status"] : "active"
}
