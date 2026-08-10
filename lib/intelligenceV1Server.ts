import "server-only"

import type { SupabaseClient } from "@supabase/supabase-js"
import type { UsageEnvironment } from "@/lib/environment/runtimeEnvironment"
import {
  KRYVIO_COACH_GROUNDING_VERSION,
  retrieveApprovedKnowledge,
  type CoachQuestionRoute,
  type ExerciseSessionObservation,
  type IntelligenceInputReference,
  type IntelligenceDomain,
  type KryvioIntelligenceResponse,
  type KryvioKnowledgeDomain,
  type KryvioKnowledgeEntry,
  type MissingEvidence,
  type SafetyConstraint,
  type ProgressionCandidateType,
} from "@kryvio/core"
import {
  intelligenceOutcomeFromCanonicalRow,
  intelligenceOutcomeMaterializationEvent,
  persistCanonicalIntelligenceEventV1,
  workoutFinishedEvent,
} from "@/lib/intelligenceCanonicalEventsServer"
import { canonicalHash } from "@/lib/intelligenceCanonicalHash"
import { resolveIntelligenceV1Runtime } from "@/lib/intelligenceRuntime"

export { canonicalHash } from "@/lib/intelligenceCanonicalHash"
export { INTELLIGENCE_V1_RUNTIME_FLAG, resolveIntelligenceV1Runtime } from "@/lib/intelligenceRuntime"

export type PersonalizationMemoryView = {
  id: string
  stableId: string
  memoryClass: string
  category: string
  key: string
  value: unknown
  sourceKind: string
  evidenceIds: string[]
  confidence: "low" | "medium" | "high"
  status: string
  updatedAt: string
  expiresAt: string | null
  reviewAt: string | null
  userEditable: boolean
  policyVersion: string
  resultVersion: number
}

export type ExerciseResponseProfileView = {
  id: string
  exerciseIdentityKey: string
  exerciseIdentity: Record<string, unknown>
  profile: Record<string, unknown>
  confidence: "low" | "medium" | "high"
  evidenceSessionIds: string[]
  evidenceOutcomeIds: string[]
  updatedAt: string
  expiresAt: string
  policyVersion: string
  resultVersion: number
}

export type PersonalizationOverview = {
  schemaVersion: 1
  environment: UsageEnvironment
  personalizationEnabled: boolean
  memory: PersonalizationMemoryView[]
  exerciseProfiles: ExerciseResponseProfileView[]
  currentDecisions: CoachIntelligenceDecisionV1[]
  progressionHistory: ProgressionHistoryView[]
  currentDecisionCount: number
  lastSnapshotAt: string | null
  canReset: boolean
  globalLearningEnabled: false
}

export type ProgressionHistoryView = {
  id: string
  eventType: string
  status: string
  before: Record<string, unknown> | null
  after: Record<string, unknown> | null
  reversible: boolean
  parentEventId: string | null
  createdAt: string
  appliedAt: string | null
  revertedAt: string | null
}

export type CoachIntelligenceDecisionV1 = {
  id: string
  decisionKey: string
  subjectKey: string | null
  domain: IntelligenceDomain
  candidateType: string
  titleKey: string | null
  nextActionKey: string | null
  before: Record<string, unknown> | null
  after: Record<string, unknown> | null
  confidence: "low" | "medium" | "high"
  usedInputs: IntelligenceInputReference[]
  evidence: Array<{ code: string; sourceIds: string[] }>
  missingEvidence: MissingEvidence[]
  safetyConstraints: SafetyConstraint[]
  userConfirmationRequired: boolean
  reversible: boolean
  recommendationId: string | null
  recommendationVersion: string | null
  policyVersion: string
  modelVersion: string | null
  resultVersion: number
  generatedAt: string
  expiresAt: string
}

export type CoachIntelligenceMemoryV1 = {
  stableId: string
  category: string
  key: string
  value: { kind: "boolean" | "number" | "enum" | "string_list"; value: boolean | number | string | string[]; unit?: string | null }
  confidence: "low" | "medium" | "high"
  evidenceCount: number
  updatedAt: string
  expiresAt: string | null
  policyVersion: string
  resultVersion: number
}

export type CoachIntelligenceV1Context = {
  schemaVersion: 1
  groundingVersion: typeof KRYVIO_COACH_GROUNDING_VERSION
  route: CoachQuestionRoute
  personalizationEnabled: boolean
  decision: CoachIntelligenceDecisionV1 | null
  memory: CoachIntelligenceMemoryV1[]
  knowledge: Array<{ id: string; title: string; claim: string; source: string; contentHash: string; version: number; confidence: "low" | "medium" | "high" }>
  globalLearningEnabled: false
  sensitiveRawHistoryExcluded: true
}

export type EditablePersonalMemoryValue =
  | { kind: "boolean"; value: boolean }
  | { kind: "number"; value: number; unit?: string | null }
  | { kind: "enum"; value: string }
  | { kind: "string_list"; value: string[] }

export class IntelligenceV1ServerError extends Error {
  constructor(public readonly code: string, public readonly status: number) {
    super(code)
  }
}

export async function loadPersonalizationOverview(input: {
  admin: SupabaseClient
  userId: string
  environment: UsageEnvironment
}): Promise<PersonalizationOverview> {
  const now = new Date().toISOString()
  const [memoryResult, profilesResult, decisionsResult, historyResult, snapshotResult] = await Promise.all([
    input.admin.from("intelligence_memory_entries")
      .select("id,stable_id,memory_class,category,memory_key,typed_value,source_kind,evidence_ids,confidence,status,updated_at,expires_at,review_at,user_editable,policy_version,result_version")
      .eq("user_id", input.userId).eq("environment_key", input.environment).eq("status", "active")
      .order("updated_at", { ascending: false }).limit(200),
    input.admin.from("exercise_response_profiles")
      .select("id,exercise_identity_key,exercise_identity,profile,confidence,evidence_session_ids,evidence_outcome_ids,updated_at,expires_at,policy_version,result_version")
      .eq("user_id", input.userId).eq("environment_key", input.environment).eq("status", "active")
      .order("updated_at", { ascending: false }).limit(100),
    input.admin.from("intelligence_decisions")
      .select("id,decision_key,domain,candidate_type,decision_payload,evidence,missing_evidence,safety_constraints,confidence,user_confirmation_required,reversible,recommendation_id,recommendation_version,policy_version,model_version,result_version,generated_at,expires_at", { count: "exact" })
      .eq("user_id", input.userId).eq("environment_key", input.environment).eq("status", "active")
      .eq("shadow", false).gt("expires_at", now).order("generated_at", { ascending: false }).limit(20),
    input.admin.from("training_adaptation_events")
      .select("id,canonical_event_type,canonical_status,before_snapshot,applied_after_snapshot,proposed_after_snapshot,reversible,parent_event_id,created_at,applied_at,reverted_at")
      .eq("user_id", input.userId).eq("environment_key", input.environment)
      .in("canonical_event_type", ["load_progression_applied", "adaptation_reverted"])
      .order("created_at", { ascending: false }).limit(20),
    input.admin.from("intelligence_snapshots")
      .select("generated_at")
      .eq("user_id", input.userId).eq("environment_key", input.environment)
      .order("result_version", { ascending: false }).limit(1).maybeSingle(),
  ])
  for (const result of [memoryResult, profilesResult, decisionsResult, historyResult, snapshotResult]) {
    if (result.error) throw new IntelligenceV1ServerError(result.error.code === "42P01" ? "intelligence_schema_unavailable" : "intelligence_read_failed", 503)
  }
  const memory = (memoryResult.data ?? []).map(mapMemoryRow).filter((item): item is PersonalizationMemoryView => item !== null)
  const personalizationEnabled = resolvePersonalizationEnabled(memory)
  return {
    schemaVersion: 1,
    environment: input.environment,
    personalizationEnabled,
    memory: memory.filter((item) => item.key !== "personalization_enabled"),
    exerciseProfiles: (profilesResult.data ?? []).map(mapProfileRow).filter((item): item is ExerciseResponseProfileView => item !== null),
    currentDecisions: (decisionsResult.data ?? []).map(mapCoachDecisionRow).filter((item): item is CoachIntelligenceDecisionV1 => item !== null),
    progressionHistory: (historyResult.data ?? []).map(mapProgressionHistoryRow).filter((item): item is ProgressionHistoryView => item !== null),
    currentDecisionCount: decisionsResult.count ?? 0,
    lastSnapshotAt: stringOrNull((snapshotResult.data as Record<string, unknown> | null)?.generated_at),
    canReset: true,
    globalLearningEnabled: false,
  }
}

export async function loadCoachIntelligenceV1Context(input: {
  admin: SupabaseClient
  userId: string
  environment: UsageEnvironment
  route: CoachQuestionRoute
  now: string
}): Promise<CoachIntelligenceV1Context> {
  if (!Number.isFinite(Date.parse(input.now))) throw new IntelligenceV1ServerError("invalid_intelligence_time", 400)
  const decisionDomain = decisionDomainForRoute(input.route)
  const knowledgeDomain = knowledgeDomainForRoute(input.route)
  const memoryCategories = memoryCategoriesForRoute(input.route)
  const memoryQuery = input.admin.from("intelligence_memory_entries")
    .select("stable_id,category,memory_key,typed_value,evidence_ids,confidence,updated_at,expires_at,policy_version,result_version,user_visible,status")
    .eq("user_id", input.userId).eq("environment_key", input.environment).eq("status", "active")
    .eq("user_visible", true).order("updated_at", { ascending: false }).limit(100)
  const knowledgeSelect = "id,domain,title,claim,source_label,source_type,publication_date,reviewed_at,reviewer_state,canonical_locale,applicable_population,limitations,confidence,expires_at,content_hash,status,visibility,user_id,environment_key,version"
  const publicKnowledgeQuery = input.admin.from("kryvio_knowledge_entries")
    .select(knowledgeSelect).eq("domain", knowledgeDomain).eq("status", "approved").eq("reviewer_state", "reviewed")
    .eq("visibility", "public").is("user_id", null).is("environment_key", null)
    .order("reviewed_at", { ascending: false }).limit(8)
  const [memoryResult, publicKnowledgeResult] = await Promise.all([memoryQuery, publicKnowledgeQuery])
  for (const result of [memoryResult, publicKnowledgeResult]) {
    if (result.error) throw new IntelligenceV1ServerError(result.error.code === "42P01" ? "intelligence_schema_unavailable" : "intelligence_read_failed", 503)
  }
  const mappedMemory = (memoryResult.data ?? [])
    .map(mapCoachMemoryRow)
    .filter((item): item is CoachIntelligenceMemoryV1 => item !== null)
  const personalizationEnabled = resolvePersonalizationEnabled(mappedMemory)
  let decisionData: unknown = null
  let privateKnowledgeData: unknown[] = []
  if (personalizationEnabled) {
    const decisionQuery = input.admin.from("intelligence_decisions")
      .select("id,decision_key,domain,candidate_type,decision_payload,evidence,missing_evidence,safety_constraints,confidence,user_confirmation_required,reversible,recommendation_id,recommendation_version,policy_version,model_version,result_version,generated_at,expires_at")
      .eq("user_id", input.userId).eq("environment_key", input.environment).eq("status", "active")
      .eq("shadow", false).eq("domain", decisionDomain).gt("expires_at", input.now)
      .order("generated_at", { ascending: false }).limit(1).maybeSingle()
    const privateKnowledgeQuery = input.admin.from("kryvio_knowledge_entries")
      .select(knowledgeSelect).eq("domain", knowledgeDomain).eq("status", "approved").eq("reviewer_state", "reviewed")
      .eq("visibility", "private").eq("user_id", input.userId).eq("environment_key", input.environment)
      .order("reviewed_at", { ascending: false }).limit(8)
    const [decisionResult, privateKnowledgeResult] = await Promise.all([decisionQuery, privateKnowledgeQuery])
    for (const result of [decisionResult, privateKnowledgeResult]) {
      if (result.error) throw new IntelligenceV1ServerError(result.error.code === "42P01" ? "intelligence_schema_unavailable" : "intelligence_read_failed", 503)
    }
    decisionData = decisionResult.data
    privateKnowledgeData = privateKnowledgeResult.data ?? []
  }
  const knowledgeRows = [...(publicKnowledgeResult.data ?? []), ...privateKnowledgeData]
    .map(mapKnowledgeRow)
    .filter((entry): entry is KryvioKnowledgeEntry => entry !== null)
  const knowledge = retrieveApprovedKnowledge(knowledgeRows, {
    domain: knowledgeDomain,
    accountId: input.userId,
    environment: input.environment,
    now: input.now,
  }).entries
  return {
    schemaVersion: 1,
    groundingVersion: KRYVIO_COACH_GROUNDING_VERSION,
    route: input.route,
    personalizationEnabled,
    decision: personalizationEnabled ? mapCoachDecisionRow(decisionData) : null,
    memory: personalizationEnabled ? mappedMemory
      .filter((item) => item.key !== "personalization_enabled")
      .filter((item) => memoryCategories.includes(item.category) && (!item.expiresAt || Date.parse(item.expiresAt) > Date.parse(input.now)))
      .slice(0, 20) : [],
    knowledge: knowledge.map((entry) => ({
      id: entry.id,
      title: entry.title,
      claim: entry.claim,
      source: entry.source,
      contentHash: entry.contentHash,
      version: entry.version,
      confidence: entry.confidence,
    })),
    globalLearningEnabled: false,
    sensitiveRawHistoryExcluded: true,
  }
}

export function buildCoachIntelligenceResponse(
  context: CoachIntelligenceV1Context,
  summary: string,
): KryvioIntelligenceResponse {
  const decision = context.decision
  const medicalBoundary = context.route === "medical_out_of_scope"
    || Boolean(decision?.safetyConstraints.some((constraint) => constraint.severity === "blocking"))
  return {
    answerType: medicalBoundary
      ? "safety_boundary"
      : decision ? "explanation" : "insufficient_evidence",
    summary: summary.trim().slice(0, 800),
    decisionId: decision?.id ?? null,
    recommendationId: decision?.recommendationId ?? null,
    recommendationVersion: decision?.recommendationVersion ?? null,
    usedInputs: decision?.usedInputs.map((item) => ({ ...item })) ?? [],
    missingEvidence: decision?.missingEvidence.map((item) => ({ ...item })) ?? [],
    knowledgeSources: context.knowledge.map((entry) => ({
      id: entry.id,
      title: entry.title,
      source: entry.source,
      contentHash: entry.contentHash,
      version: entry.version,
    })),
    confidence: decision?.confidence ?? "low",
    decision: decision ? {
      domain: decision.domain,
      candidateType: decision.candidateType,
      titleKey: decision.titleKey,
      nextActionKey: decision.nextActionKey,
      effect: decision.before || decision.after
        ? decision.domain === "training" ? "next_session" : "plan_change"
        : "informational",
      before: decision.before ? { ...decision.before } : null,
      after: decision.after ? { ...decision.after } : null,
      reversible: decision.reversible,
      expiresAt: decision.expiresAt,
    } : null,
    userConfirmationRequired: decision?.userConfirmationRequired ?? false,
    proposedAction: null,
    safety: {
      medicalBoundaryApplied: medicalBoundary,
      sensitiveDataExcluded: true,
      irreversibleActionBlocked: true,
    },
  }
}

type CanonicalOutcomeInput = {
  outcomeId: string
  exerciseIdentityKey: string
  candidateType: string
  resolution: "accepted" | "rejected" | "expired"
  completed: boolean
  targetAchieved: boolean
  reverted: boolean
  occurredAt: string
  decisionPolicyVersion: string
  recommendationId: string | null
  recommendationVersion: string | null
  observedOutcomeQuality: "complete" | "partial" | "insufficient"
  sourceEventCursor: string | null
}

export async function recordIntelligenceOutcome(input: {
  admin: SupabaseClient
  userId: string
  environment: UsageEnvironment
  requestId: string
  idempotencyKey?: string
  decisionKey: string
  outcome: CanonicalOutcomeInput
}) {
  validateOutcomeTime(input.outcome.occurredAt)
  const payload = {
    ...input.outcome,
    schemaVersion: 1,
    learningPolicyVersion: "kryvio-outcome-learning-v1",
  }
  const payloadHash = canonicalHash(payload)
  const result = await input.admin.rpc("v55_record_intelligence_outcome", {
    p_user_id: input.userId,
    p_environment_key: input.environment,
    p_decision_key: input.decisionKey,
    p_request_id: input.requestId,
    p_idempotency_key: input.idempotencyKey ?? input.requestId,
    p_payload_hash: payloadHash,
    p_outcome: payload,
  })
  if (result.error) throw mapRpcError(result.error.message)
  return result.data as { outcomeId: string; status: "recorded"; resultVersion: number; replayed: boolean }
}

async function recordConfirmedIntelligenceOutcome(input: {
  admin: SupabaseClient
  userId: string
  environment: UsageEnvironment
  requestId: string
  idempotencyKey: string
  decisionId: string
  decisionKey: string
  outcome: CanonicalOutcomeInput
}) {
  validateOutcomeTime(input.outcome.occurredAt)
  const payload = { ...input.outcome, schemaVersion: 1, learningPolicyVersion: "kryvio-outcome-learning-v1" }
  const payloadHash = canonicalHash(payload)
  const existing = await loadOutcomeReplayCandidate(input, input.outcome.outcomeId)
  if (existing) {
    const replay = canonicalOutcomeReplayResult(existing, payloadHash)
    await ensureConfirmedOutcomeAudit({
      ...input,
      requestId: stringValue(existing.request_id) ?? input.requestId,
      outcomeId: input.outcome.outcomeId,
      candidateType: input.outcome.candidateType,
      payloadHash,
      resultVersion: replay.resultVersion,
    })
    return replay
  }
  const write = await input.admin.from("intelligence_outcomes").insert({
    outcome_key: input.outcome.outcomeId,
    user_id: input.userId,
    environment_key: input.environment,
    decision_id: input.decisionId,
    decision_key: input.decisionKey,
    exercise_identity_key: input.outcome.exerciseIdentityKey,
    candidate_type: input.outcome.candidateType,
    resolution: input.outcome.resolution,
    completed: input.outcome.completed,
    target_achieved: input.outcome.targetAchieved,
    reverted: input.outcome.reverted,
    observed_outcome_quality: input.outcome.observedOutcomeQuality,
    occurred_at: input.outcome.occurredAt,
    recommendation_id: input.outcome.recommendationId,
    recommendation_version: input.outcome.recommendationVersion,
    source_event_cursor: input.outcome.sourceEventCursor,
    request_id: input.requestId,
    idempotency_key: input.idempotencyKey,
    payload_hash: payloadHash,
    decision_policy_version: input.outcome.decisionPolicyVersion,
    learning_policy_version: "kryvio-outcome-learning-v1",
    schema_version: 1,
    result_version: 1,
  }).select("outcome_key,result_version").maybeSingle()
  if (write.error || !write.data) {
    if (!isUniqueViolation(write.error)) throw new IntelligenceV1ServerError("intelligence_mutation_failed", 503)
    const raced = await loadOutcomeReplayCandidate(input, input.outcome.outcomeId)
    if (!raced) throw new IntelligenceV1ServerError("intelligence_mutation_failed", 503)
    return canonicalOutcomeReplayResult(raced, payloadHash)
  }
  await ensureConfirmedOutcomeAudit({
    ...input,
    outcomeId: input.outcome.outcomeId,
    candidateType: input.outcome.candidateType,
    payloadHash,
    resultVersion: 1,
  })
  return { outcomeId: input.outcome.outcomeId, status: "recorded" as const, resultVersion: 1, replayed: false }
}

async function loadOutcomeReplayCandidate(
  input: { admin: SupabaseClient; userId: string; environment: UsageEnvironment; requestId: string; idempotencyKey: string },
  outcomeKey: string,
) {
  const byRequest = await input.admin.from("intelligence_outcomes")
    .select("outcome_key,payload_hash,result_version,request_id")
    .eq("user_id", input.userId).eq("environment_key", input.environment).eq("request_id", input.requestId).maybeSingle()
  if (byRequest.error) throw new IntelligenceV1ServerError("intelligence_outcome_context_unavailable", 503)
  if (byRequest.data) return recordValue(byRequest.data)
  const byCanonicalKey = await input.admin.from("intelligence_outcomes")
    .select("outcome_key,payload_hash,result_version,request_id")
    .eq("user_id", input.userId).eq("environment_key", input.environment).eq("idempotency_key", input.idempotencyKey).maybeSingle()
  if (byCanonicalKey.error) throw new IntelligenceV1ServerError("intelligence_outcome_context_unavailable", 503)
  if (byCanonicalKey.data) return recordValue(byCanonicalKey.data)
  const byOutcome = await input.admin.from("intelligence_outcomes")
    .select("outcome_key,payload_hash,result_version,request_id")
    .eq("user_id", input.userId).eq("environment_key", input.environment).eq("outcome_key", outcomeKey).maybeSingle()
  if (byOutcome.error) throw new IntelligenceV1ServerError("intelligence_outcome_context_unavailable", 503)
  return byOutcome.data ? recordValue(byOutcome.data) : null
}

async function ensureConfirmedOutcomeAudit(input: {
  admin: SupabaseClient
  userId: string
  environment: UsageEnvironment
  requestId: string
  decisionKey: string
  outcomeId: string
  candidateType: string
  payloadHash: string
  resultVersion: number
}) {
  const existing = await input.admin.from("intelligence_audit_events")
    .select("id")
    .eq("user_id", input.userId).eq("environment_key", input.environment)
    .eq("request_id", input.requestId).eq("event_type", "created")
    .limit(1).maybeSingle()
  if (existing.error) throw new IntelligenceV1ServerError("intelligence_outcome_context_unavailable", 503)
  if (existing.data) return
  const audit = await input.admin.from("intelligence_audit_events").insert({
    user_id: input.userId,
    environment_key: input.environment,
    object_type: "outcome",
    object_id: input.outcomeId,
    event_type: "created",
    actor_type: "server",
    request_id: input.requestId,
    payload_hash: input.payloadHash,
    result_version: input.resultVersion,
    metadata: { decisionKey: input.decisionKey, candidateType: input.candidateType },
  })
  if (audit.error && !isUniqueViolation(audit.error)) throw new IntelligenceV1ServerError("intelligence_mutation_failed", 503)
}

function canonicalOutcomeReplayResult(existing: Record<string, unknown>, expectedPayloadHash: string) {
  if (stringValue(existing.payload_hash) !== expectedPayloadHash) throw new IntelligenceV1ServerError("outcome_payload_conflict", 409)
  const outcomeId = stringValue(existing.outcome_key)
  const resultVersion = integerValue(existing.result_version)
  if (!outcomeId || resultVersion === null) throw new IntelligenceV1ServerError("intelligence_outcome_context_invalid", 503)
  return { outcomeId, status: "recorded" as const, resultVersion, replayed: true }
}

const VERIFIED_OUTCOME_SELECT = "outcome_key,decision_key,exercise_identity_key,candidate_type,resolution,completed,target_achieved,reverted,observed_outcome_quality,occurred_at,recommendation_id,recommendation_version,source_event_cursor,request_id,idempotency_key,payload_hash,decision_policy_version,learning_policy_version,schema_version,result_version,created_at"

export async function recordVerifiedIntelligenceOutcome(input: {
  admin: SupabaseClient
  userId: string
  environment: UsageEnvironment
  requestId: string
  decisionKey: string
  resolution: "accepted" | "rejected"
  workoutId?: string | null
  timeZone: string
  now?: string
}) {
  const now = input.now ?? new Date().toISOString()
  validateOutcomeTime(now)
  const decisionResult = await input.admin.from("intelligence_decisions")
    .select("id,decision_key,domain,candidate_type,decision_payload,status,recommendation_id,recommendation_version,source_event_cursor,policy_version,result_version,generated_at,expires_at")
    .eq("user_id", input.userId).eq("environment_key", input.environment).eq("decision_key", input.decisionKey)
    .maybeSingle()
  if (decisionResult.error) throw new IntelligenceV1ServerError("intelligence_outcome_context_unavailable", 503)
  if (!decisionResult.data) throw new IntelligenceV1ServerError("intelligence_decision_not_found", 404)
  const decision = recordValue(decisionResult.data)
  if (decision.domain !== "training") throw new IntelligenceV1ServerError("intelligence_outcome_not_supported", 409)
  const decisionId = stringValue(decision.id)
  const candidateType = progressionCandidateValue(decision.candidate_type)
  const policyVersion = stringValue(decision.policy_version)
  const generatedAt = dateValue(decision.generated_at)
  const expiresAt = dateValue(decision.expires_at)
  const payload = recordValue(decision.decision_payload)
  const exerciseIdentity = recordValue(payload.exerciseIdentity)
  const exerciseIdentityKey = stringValue(exerciseIdentity.identityKey)
  const nextSessionId = stringValue(payload.nextSessionId)
  if (!decisionId || !candidateType || !policyVersion || !generatedAt || !expiresAt || !exerciseIdentityKey || !nextSessionId) {
    throw new IntelligenceV1ServerError("intelligence_outcome_context_invalid", 503)
  }
  if (!exerciseIdentityKey.startsWith("exercise-v1:")) throw new IntelligenceV1ServerError("intelligence_outcome_context_invalid", 503)
  const decisionStatus = stringValue(decision.status)
  if (input.resolution === "accepted" && !input.workoutId) throw new IntelligenceV1ServerError("canonical_outcome_source_required", 400)
  if (input.resolution === "rejected" && input.workoutId) throw new IntelligenceV1ServerError("canonical_outcome_source_not_allowed", 400)

  const outcomeKey = `outcome-${canonicalHash({ decisionId, resolution: input.resolution, workoutId: input.workoutId ?? null }).slice(0, 48)}`
  const existingResult = await input.admin.from("intelligence_outcomes")
    .select(VERIFIED_OUTCOME_SELECT)
    .eq("user_id", input.userId).eq("environment_key", input.environment).eq("outcome_key", outcomeKey)
    .maybeSingle()
  if (existingResult.error) throw new IntelligenceV1ServerError("intelligence_outcome_context_unavailable", 503)
  if (existingResult.data) {
    const existing = intelligenceOutcomeFromCanonicalRow(existingResult.data, input.userId, input.environment)
    if (!existing || existing.decisionId !== input.decisionKey || existing.resolution !== input.resolution) throw new IntelligenceV1ServerError("outcome_payload_conflict", 409)
    if (decisionStatus === "confirmed") {
      await ensureConfirmedOutcomeAudit({
        admin: input.admin,
        userId: input.userId,
        environment: input.environment,
        requestId: existing.requestId,
        decisionKey: input.decisionKey,
        outcomeId: existing.id,
        candidateType: existing.candidateType,
        payloadHash: existing.payloadHash,
        resultVersion: existing.resultVersion,
      })
    }
    const materialization = await persistCanonicalIntelligenceEventV1({
      admin: input.admin,
      userId: input.userId,
      environment: input.environment,
      requestId: input.requestId,
      timeZone: input.timeZone,
      event: intelligenceOutcomeMaterializationEvent({ accountId: input.userId, environment: input.environment, outcome: existing }),
    })
    return { outcomeId: existing.id, status: "recorded" as const, resultVersion: existing.resultVersion, replayed: true, materialization }
  }

  if (decisionStatus !== "active" && decisionStatus !== "confirmed") throw new IntelligenceV1ServerError("stale_intelligence_decision", 409)
  if (decisionStatus === "confirmed" && input.resolution !== "accepted") throw new IntelligenceV1ServerError("stale_intelligence_decision", 409)
  if (decisionStatus === "active" && Date.parse(expiresAt) <= Date.parse(now)) throw new IntelligenceV1ServerError("intelligence_decision_expired", 409)
  if (input.resolution === "rejected") {
    if (decisionStatus === "active") await assertLatestEligibleTrainingDecision({
      admin: input.admin,
      userId: input.userId,
      environment: input.environment,
      exerciseIdentityKey,
      decisionKey: input.decisionKey,
      cutoff: now,
      strictlyBeforeCutoff: false,
    })
  }

  let session: ExerciseSessionObservation | null = null
  let occurredAt = now
  let sourceEventCursor = stringOrNull(decision.source_event_cursor)
  if (input.resolution === "accepted") {
    const workoutResult = await input.admin.from("workouts")
      .select("id,user_id,template_id,status,completed,created_at,ended_at,elapsed_seconds,metrics,exercises,recovery_snapshot")
      .eq("id", input.workoutId as string).eq("user_id", input.userId).maybeSingle()
    if (workoutResult.error) throw new IntelligenceV1ServerError("intelligence_outcome_context_unavailable", 503)
    if (!workoutResult.data || recordValue(workoutResult.data.metrics)._kryvioEnvironment !== input.environment) {
      throw new IntelligenceV1ServerError("canonical_outcome_source_not_found", 404)
    }
    let workoutEvent
    try {
      workoutEvent = await workoutFinishedEvent({ admin: input.admin, userId: input.userId, environment: input.environment, workout: workoutResult.data as Record<string, unknown> })
    } catch {
      throw new IntelligenceV1ServerError("canonical_outcome_source_invalid", 409)
    }
    session = workoutEvent.sessions.find((item) => item.exerciseIdentity.identityKey === exerciseIdentityKey && item.sessionSlotKey === nextSessionId) ?? null
    if (!session) throw new IntelligenceV1ServerError("canonical_outcome_source_mismatch", 409)
    occurredAt = session.occurredAt
    sourceEventCursor = workoutEvent.sourceEventCursor
    if (Date.parse(occurredAt) <= Date.parse(generatedAt)) throw new IntelligenceV1ServerError("canonical_outcome_source_before_decision", 409)
    if (Date.parse(occurredAt) > Date.parse(expiresAt)) throw new IntelligenceV1ServerError("canonical_outcome_source_after_expiry", 409)
    if (decisionStatus === "active") await assertLatestEligibleTrainingDecision({
      admin: input.admin,
      userId: input.userId,
      environment: input.environment,
      exerciseIdentityKey,
      decisionKey: input.decisionKey,
      cutoff: occurredAt,
      strictlyBeforeCutoff: true,
    })
    const reuseResult = await input.admin.from("intelligence_outcomes")
      .select("outcome_key,decision_key")
      .eq("user_id", input.userId).eq("environment_key", input.environment)
      .eq("source_event_cursor", sourceEventCursor).eq("resolution", "accepted").limit(2)
    if (reuseResult.error) throw new IntelligenceV1ServerError("intelligence_outcome_context_unavailable", 503)
    if ((reuseResult.data ?? []).some((row) => stringValue((row as Record<string, unknown>).decision_key) !== input.decisionKey)) {
      throw new IntelligenceV1ServerError("canonical_outcome_source_already_used", 409)
    }
  }

  const summary = deriveVerifiedOutcomeSummary({
    resolution: input.resolution,
    candidateType,
    decisionPayload: payload,
    session,
  })
  const recommendationId = stringOrNull(decision.recommendation_id)
  const recommendationVersion = stringOrNull(decision.recommendation_version)
  if (input.resolution === "accepted" && decisionStatus === "confirmed" && session) {
    await assertConfirmedProgressionApplied({
      admin: input.admin,
      userId: input.userId,
      environment: input.environment,
      decisionKey: input.decisionKey,
      nextSessionId,
      occurredAt: session.occurredAt,
    })
  }
  const reverted = input.resolution === "accepted"
    ? await canonicalDecisionWasReverted(input.admin, input.userId, input.environment, input.decisionKey, recommendationId, recommendationVersion, nextSessionId)
    : false
  const outcome = {
    outcomeId: outcomeKey,
    exerciseIdentityKey,
    candidateType,
    resolution: input.resolution,
    completed: summary.completed,
    targetAchieved: summary.targetAchieved,
    reverted,
    occurredAt,
    decisionPolicyVersion: policyVersion,
    recommendationId,
    recommendationVersion,
    observedOutcomeQuality: summary.observedOutcomeQuality,
    sourceEventCursor,
  }
  const result = decisionStatus === "confirmed"
    ? await recordConfirmedIntelligenceOutcome({
      admin: input.admin,
      userId: input.userId,
      environment: input.environment,
      requestId: input.requestId,
      idempotencyKey: outcomeKey,
      decisionId,
      decisionKey: input.decisionKey,
      outcome,
    })
    : await recordIntelligenceOutcome({
      admin: input.admin,
      userId: input.userId,
      environment: input.environment,
      requestId: input.requestId,
      idempotencyKey: outcomeKey,
      decisionKey: input.decisionKey,
      outcome,
    })
  const canonicalResult = await input.admin.from("intelligence_outcomes")
    .select(VERIFIED_OUTCOME_SELECT)
    .eq("user_id", input.userId).eq("environment_key", input.environment).eq("outcome_key", outcomeKey)
    .maybeSingle()
  if (canonicalResult.error) throw new IntelligenceV1ServerError("intelligence_outcome_context_unavailable", 503)
  const canonicalOutcome = intelligenceOutcomeFromCanonicalRow(canonicalResult.data, input.userId, input.environment)
  if (!canonicalOutcome || canonicalOutcome.decisionId !== input.decisionKey || canonicalOutcome.resolution !== input.resolution) {
    throw new IntelligenceV1ServerError("intelligence_outcome_context_invalid", 503)
  }
  const materialization = await persistCanonicalIntelligenceEventV1({
    admin: input.admin,
    userId: input.userId,
    environment: input.environment,
    requestId: input.requestId,
    timeZone: input.timeZone,
    event: intelligenceOutcomeMaterializationEvent({ accountId: input.userId, environment: input.environment, outcome: canonicalOutcome }),
  })
  return { ...result, materialization }
}

export function deriveVerifiedOutcomeSummary(input: {
  resolution: "accepted" | "rejected"
  candidateType: ProgressionCandidateType
  decisionPayload: Record<string, unknown>
  session: ExerciseSessionObservation | null
}) {
  if (input.resolution === "rejected") return { completed: false, targetAchieved: false, observedOutcomeQuality: "insufficient" as const }
  if (!input.session) throw new IntelligenceV1ServerError("canonical_outcome_source_required", 400)
  const proposed = recordValue(input.decisionPayload.proposedPrescription)
  const requiredSets = boundedInteger(proposed.requiredSets, 1, 20) ?? 1
  const repRange = recordValue(proposed.repRange)
  const minimumReps = boundedInteger(repRange.minimum, 0, 500) ?? 0
  const maximumReps = boundedInteger(repRange.maximum, minimumReps, 500) ?? minimumReps
  const proposedLoad = finiteNonNegative(proposed.load)
  const workingSets = input.session.sets.filter((set) => set.classification === "working" && set.completed)
  const observedOutcomeQuality = workingSets.length >= requiredSets ? "complete" as const : workingSets.length > 0 ? "partial" as const : "insufficient" as const
  const comparable = workingSets.slice(0, requiredSets)
  const completionTarget = observedOutcomeQuality === "complete" && comparable.every((set) => (set.reps ?? -1) >= minimumReps)
  let targetAchieved = completionTarget
  if (input.candidateType === "increase_load" && proposedLoad !== null) {
    const assistance = input.session.exerciseIdentity.loadSemantics === "assistance"
    targetAchieved = completionTarget && comparable.every((set) => set.load !== null && (assistance ? set.load <= proposedLoad : set.load >= proposedLoad))
  } else if (input.candidateType === "increase_repetition_target" || input.candidateType === "hold_load_build_reps") {
    targetAchieved = observedOutcomeQuality === "complete" && comparable.every((set) => (set.reps ?? -1) >= maximumReps)
  } else if (["substitute_exercise", "review_technique", "review_recovery", "insufficient_evidence"].includes(input.candidateType)) {
    targetAchieved = false
  }
  return { completed: workingSets.length > 0, targetAchieved, observedOutcomeQuality }
}

export async function forgetPersonalMemory(input: {
  admin: SupabaseClient
  userId: string
  environment: UsageEnvironment
  stableId: string
  expectedResultVersion: number
  requestId: string
}) {
  const result = await input.admin.rpc("v55_forget_personal_memory", {
    p_user_id: input.userId,
    p_environment_key: input.environment,
    p_stable_id: input.stableId,
    p_expected_result_version: input.expectedResultVersion,
    p_request_id: input.requestId,
  })
  if (result.error) throw mapRpcError(result.error.message)
  return result.data as { memoryId: string; status: "forgotten"; resultVersion: number; replayed: boolean }
}

export async function resetPersonalization(input: {
  admin: SupabaseClient
  userId: string
  environment: UsageEnvironment
  requestId: string
}) {
  const result = await input.admin.rpc("v55_reset_personalization", {
    p_user_id: input.userId,
    p_environment_key: input.environment,
    p_request_id: input.requestId,
  })
  if (result.error) throw mapRpcError(result.error.message)
  return result.data as { status: "reset"; affected: number; replayed: boolean }
}

export async function correctPersonalMemory(input: {
  admin: SupabaseClient
  userId: string
  environment: UsageEnvironment
  stableId: string
  expectedResultVersion: number
  requestId: string
  value: EditablePersonalMemoryValue
}) {
  const payloadHash = canonicalHash({
    stableId: input.stableId,
    expectedResultVersion: input.expectedResultVersion,
    value: input.value,
  })
  const result = await input.admin.rpc("v55_correct_personal_memory", {
    p_user_id: input.userId,
    p_environment_key: input.environment,
    p_stable_id: input.stableId,
    p_expected_result_version: input.expectedResultVersion,
    p_request_id: input.requestId,
    p_payload_hash: payloadHash,
    p_typed_value: input.value,
  })
  if (result.error) throw mapRpcError(result.error.message)
  return result.data as { memoryId: string; status: "corrected"; resultVersion: number; replayed: boolean }
}

export async function setPersonalizationEnabled(input: {
  admin: SupabaseClient
  userId: string
  environment: UsageEnvironment
  enabled: boolean
  requestId: string
}) {
  const payloadHash = canonicalHash({ enabled: input.enabled })
  const result = await input.admin.rpc("v55_set_personalization_enabled", {
    p_user_id: input.userId,
    p_environment_key: input.environment,
    p_enabled: input.enabled,
    p_request_id: input.requestId,
    p_payload_hash: payloadHash,
  })
  if (result.error) throw mapRpcError(result.error.message)
  return result.data as { enabled: boolean; resultVersion: number; replayed: boolean }
}

function mapMemoryRow(value: unknown): PersonalizationMemoryView | null {
  const row = recordValue(value)
  const confidence = confidenceValue(row.confidence)
  const evidenceIds = stringArray(row.evidence_ids)
  const resultVersion = integerValue(row.result_version)
  const id = stringValue(row.id)
  const stableId = stringValue(row.stable_id)
  const updatedAt = dateValue(row.updated_at)
  if (!id || !stableId || !updatedAt || !confidence || resultVersion === null) return null
  return {
    id,
    stableId,
    memoryClass: stringValue(row.memory_class) ?? "unknown",
    category: stringValue(row.category) ?? "unknown",
    key: stringValue(row.memory_key) ?? "unknown",
    value: row.typed_value,
    sourceKind: stringValue(row.source_kind) ?? "unknown",
    evidenceIds,
    confidence,
    status: stringValue(row.status) ?? "unknown",
    updatedAt,
    expiresAt: dateValue(row.expires_at),
    reviewAt: dateValue(row.review_at),
    userEditable: row.user_editable === true,
    policyVersion: stringValue(row.policy_version) ?? "unknown",
    resultVersion,
  }
}

function mapProfileRow(value: unknown): ExerciseResponseProfileView | null {
  const row = recordValue(value)
  const id = stringValue(row.id)
  const identityKey = stringValue(row.exercise_identity_key)
  const confidence = confidenceValue(row.confidence)
  const updatedAt = dateValue(row.updated_at)
  const expiresAt = dateValue(row.expires_at)
  const resultVersion = integerValue(row.result_version)
  if (!id || !identityKey || !confidence || !updatedAt || !expiresAt || resultVersion === null) return null
  return {
    id,
    exerciseIdentityKey: identityKey,
    exerciseIdentity: recordValue(row.exercise_identity),
    profile: recordValue(row.profile),
    confidence,
    evidenceSessionIds: stringArray(row.evidence_session_ids),
    evidenceOutcomeIds: stringArray(row.evidence_outcome_ids),
    updatedAt,
    expiresAt,
    policyVersion: stringValue(row.policy_version) ?? "unknown",
    resultVersion,
  }
}

function mapProgressionHistoryRow(value: unknown): ProgressionHistoryView | null {
  const row = recordValue(value)
  const id = stringValue(row.id)
  const eventType = stringValue(row.canonical_event_type)
  const status = stringValue(row.canonical_status)
  const createdAt = dateValue(row.created_at)
  if (!id || !eventType || !status || !createdAt) return null
  const after = row.applied_after_snapshot ?? row.proposed_after_snapshot
  return {
    id,
    eventType,
    status,
    before: nullableRecord(row.before_snapshot),
    after: nullableRecord(after),
    reversible: row.reversible === true,
    parentEventId: stringOrNull(row.parent_event_id),
    createdAt,
    appliedAt: dateValue(row.applied_at),
    revertedAt: dateValue(row.reverted_at),
  }
}

function mapRpcError(message: string) {
  const safeCodes = [
    "outcome_payload_conflict", "intelligence_decision_not_found", "intelligence_decision_expired",
    "stale_intelligence_decision", "personal_memory_not_found", "personal_memory_not_editable",
    "stale_personal_memory_version",
    "personal_memory_not_correctable", "personal_memory_payload_conflict",
    "personalization_control_payload_conflict", "invalid_personal_memory_value",
  ]
  const code = safeCodes.find((candidate) => message.includes(candidate)) ?? "intelligence_mutation_failed"
  const status = code.includes("not_found") ? 404 : code.includes("expired") || code.includes("stale") || code.includes("conflict") ? 409 : code.includes("not_editable") ? 403 : 503
  return new IntelligenceV1ServerError(code, status)
}

function resolvePersonalizationEnabled(memory: Array<{ key: string; value: unknown }>) {
  const control = memory.find((item) => item.key === "personalization_enabled")
  const value = recordValue(control?.value)
  return value.kind === "boolean" && typeof value.value === "boolean" ? value.value : true
}

function validateOutcomeTime(value: string) {
  const timestamp = Date.parse(value)
  const now = Date.now()
  if (!Number.isFinite(timestamp) || timestamp > now + 5 * 60_000 || timestamp < now - 366 * 86_400_000) {
    throw new IntelligenceV1ServerError("invalid_outcome_time", 400)
  }
}

async function assertLatestEligibleTrainingDecision(input: {
  admin: SupabaseClient
  userId: string
  environment: UsageEnvironment
  exerciseIdentityKey: string
  decisionKey: string
  cutoff: string
  strictlyBeforeCutoff: boolean
}) {
  let query = input.admin.from("intelligence_decisions")
    .select("decision_key,decision_payload,generated_at")
    .eq("user_id", input.userId).eq("environment_key", input.environment)
    .eq("domain", "training").eq("status", "active")
  query = input.strictlyBeforeCutoff ? query.lt("generated_at", input.cutoff) : query.lte("generated_at", input.cutoff)
  const result = await query.order("generated_at", { ascending: false }).order("decision_key", { ascending: false }).limit(200)
  if (result.error) throw new IntelligenceV1ServerError("intelligence_outcome_context_unavailable", 503)
  const latest = (result.data ?? []).find((row) => {
    const payload = recordValue((row as Record<string, unknown>).decision_payload)
    return stringValue(recordValue(payload.exerciseIdentity).identityKey) === input.exerciseIdentityKey
  }) as Record<string, unknown> | undefined
  if (!latest || stringValue(latest.decision_key) !== input.decisionKey) {
    throw new IntelligenceV1ServerError("stale_intelligence_decision", 409)
  }
}

async function assertConfirmedProgressionApplied(input: {
  admin: SupabaseClient
  userId: string
  environment: UsageEnvironment
  decisionKey: string
  nextSessionId: string
  occurredAt: string
}) {
  const idempotencyKey = `intelligence-confirm:${canonicalHash({ decisionKey: input.decisionKey, mode: "apply_progression" }).slice(0, 48)}`
  const applied = await input.admin.from("training_adaptation_events")
    .select("id,session_id,canonical_status,applied_at")
    .eq("user_id", input.userId)
    .eq("environment_key", input.environment)
    .eq("idempotency_key", idempotencyKey)
    .maybeSingle()
  if (applied.error) throw new IntelligenceV1ServerError("intelligence_outcome_context_unavailable", 503)
  const row = recordValue(applied.data)
  const eventId = stringValue(row.id)
  const appliedAt = dateValue(row.applied_at)
  if (!eventId || row.canonical_status !== "applied" || row.session_id !== input.nextSessionId || !appliedAt) {
    throw new IntelligenceV1ServerError("stale_intelligence_decision", 409)
  }
  if (Date.parse(input.occurredAt) <= Date.parse(appliedAt)) throw new IntelligenceV1ServerError("canonical_outcome_source_before_decision", 409)
  const reverted = await input.admin.from("training_adaptation_events")
    .select("id")
    .eq("user_id", input.userId)
    .eq("environment_key", input.environment)
    .eq("parent_event_id", eventId)
    .eq("canonical_status", "reverted")
    .limit(1)
  if (reverted.error) throw new IntelligenceV1ServerError("intelligence_outcome_context_unavailable", 503)
  if (reverted.data?.length) throw new IntelligenceV1ServerError("stale_intelligence_decision", 409)
}

async function canonicalDecisionWasReverted(
  admin: SupabaseClient,
  userId: string,
  environment: UsageEnvironment,
  decisionKey: string,
  recommendationId: string | null,
  recommendationVersion: string | null,
  sessionId: string,
) {
  const idempotencyKey = `intelligence-confirm:${canonicalHash({ decisionKey, mode: "apply_progression" }).slice(0, 48)}`
  const parent = await admin.from("training_adaptation_events")
    .select("id")
    .eq("user_id", userId)
    .eq("environment_key", environment)
    .eq("session_id", sessionId)
    .eq("idempotency_key", idempotencyKey)
    .maybeSingle()
  if (parent.error) throw new IntelligenceV1ServerError("intelligence_outcome_context_unavailable", 503)
  const parentId = stringValue(recordValue(parent.data).id)
  if (!parentId && !recommendationId) return false
  let query = admin.from("training_adaptation_events")
    .select("id")
    .eq("user_id", userId)
    .eq("environment_key", environment)
    .eq("session_id", sessionId)
    .eq("canonical_status", "reverted")
  query = parentId ? query.eq("parent_event_id", parentId) : query.eq("recommendation_id", recommendationId as string)
  if (!parentId && recommendationVersion) query = query.eq("recommendation_version", recommendationVersion)
  const result = await query.limit(1)
  if (result.error) throw new IntelligenceV1ServerError("intelligence_outcome_context_unavailable", 503)
  return Boolean(result.data?.length)
}

function progressionCandidateValue(value: unknown): ProgressionCandidateType | null {
  const candidates: ProgressionCandidateType[] = [
    "increase_load", "increase_repetition_target", "hold_load_build_reps", "maintain", "repeat_session",
    "reduce_optional_volume", "reduce_load", "increase_rest_interval", "substitute_exercise", "review_technique",
    "review_recovery", "consider_deload", "insufficient_evidence",
  ]
  return candidates.includes(value as ProgressionCandidateType) ? value as ProgressionCandidateType : null
}

function boundedInteger(value: unknown, minimum: number, maximum: number) {
  const number = Number(value)
  return Number.isInteger(number) && number >= minimum && number <= maximum ? number : null
}

function finiteNonNegative(value: unknown) {
  if (value === null) return null
  const number = Number(value)
  return Number.isFinite(number) && number >= 0 && number <= 10_000 ? number : null
}

function recordValue(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {}
}

function nullableRecord(value: unknown) {
  return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : null
}

function stringValue(value: unknown) {
  return typeof value === "string" && value.length <= 1_024 ? value : null
}

function isUniqueViolation(error: unknown) {
  const row = recordValue(error)
  return row.code === "23505" || String(row.message ?? "").includes("duplicate key")
}

function stringOrNull(value: unknown) {
  return typeof value === "string" ? value : null
}

function stringArray(value: unknown) {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string").slice(0, 200) : []
}

function dateValue(value: unknown) {
  return typeof value === "string" && Number.isFinite(Date.parse(value)) ? value : null
}

function integerValue(value: unknown) {
  return Number.isInteger(value) && Number(value) >= 0 ? Number(value) : null
}

function confidenceValue(value: unknown): "low" | "medium" | "high" | null {
  return value === "low" || value === "medium" || value === "high" ? value : null
}

function mapCoachDecisionRow(value: unknown): CoachIntelligenceDecisionV1 | null {
  const row = recordValue(value)
  const payload = recordValue(row.decision_payload)
  const id = stringValue(row.id)
  const decisionKey = stringValue(row.decision_key)
  const domain = intelligenceDomainValue(row.domain)
  const candidateType = stringValue(row.candidate_type)
  const confidence = confidenceValue(row.confidence)
  const policyVersion = stringValue(row.policy_version)
  const generatedAt = dateValue(row.generated_at)
  const expiresAt = dateValue(row.expires_at)
  const resultVersion = integerValue(row.result_version)
  if (!id || !decisionKey || !domain || !candidateType || !confidence || !policyVersion || !generatedAt || !expiresAt || resultVersion === null) return null
  return {
    id,
    decisionKey,
    subjectKey: stringOrNull(recordValue(payload.exerciseIdentity).identityKey),
    domain,
    candidateType,
    titleKey: safeSemanticKey(payload.titleKey ?? payload.title_key),
    nextActionKey: safeSemanticKey(payload.nextActionKey ?? payload.next_action_key),
    before: safePrescription(payload.currentPrescription ?? payload.before),
    after: safePrescription(payload.proposedPrescription ?? payload.after),
    confidence,
    usedInputs: inputReferences(payload.usedInputs ?? payload.used_inputs),
    evidence: evidenceRows(row.evidence),
    missingEvidence: missingEvidenceRows(row.missing_evidence),
    safetyConstraints: safetyConstraintRows(row.safety_constraints),
    userConfirmationRequired: row.user_confirmation_required === true,
    reversible: row.reversible === true,
    recommendationId: stringOrNull(row.recommendation_id),
    recommendationVersion: stringOrNull(row.recommendation_version),
    policyVersion,
    modelVersion: stringOrNull(row.model_version),
    resultVersion,
    generatedAt,
    expiresAt,
  }
}

function intelligenceDomainValue(value: unknown): IntelligenceDomain | null {
  const domains = new Set<IntelligenceDomain>(["training", "nutrition", "recovery", "body_composition", "adherence", "daily_planning", "community", "product_help", "account", "privacy", "safety"])
  return domains.has(value as IntelligenceDomain) ? value as IntelligenceDomain : null
}

function mapCoachMemoryRow(value: unknown): CoachIntelligenceMemoryV1 | null {
  const row = recordValue(value)
  const stableId = stringValue(row.stable_id)
  const category = stringValue(row.category)
  const key = stringValue(row.memory_key)
  const typedValue = safeCoachMemoryValue(row.typed_value)
  const confidence = confidenceValue(row.confidence)
  const updatedAt = dateValue(row.updated_at)
  const resultVersion = integerValue(row.result_version)
  const policyVersion = stringValue(row.policy_version)
  if (!stableId || !category || !key || !typedValue || !confidence || !updatedAt || resultVersion === null || !policyVersion) return null
  return {
    stableId,
    category,
    key,
    value: typedValue,
    confidence,
    evidenceCount: stringArray(row.evidence_ids).length,
    updatedAt,
    expiresAt: dateValue(row.expires_at),
    policyVersion,
    resultVersion,
  }
}

function mapKnowledgeRow(value: unknown): KryvioKnowledgeEntry | null {
  const row = recordValue(value)
  const id = stringValue(row.id)
  const domain = knowledgeDomainValue(row.domain)
  const title = boundedText(row.title, 240)
  const claim = boundedText(row.claim, 4_000)
  const source = boundedText(row.source_label, 500)
  const confidence = confidenceValue(row.confidence)
  const version = integerValue(row.version)
  const publicationDate = boundedText(row.publication_date, 32)
  const reviewedAt = dateValue(row.reviewed_at)
  const contentHash = boundedText(row.content_hash, 64)
  if (!id || !domain || !title || !claim || !source || !confidence || version === null || !publicationDate || !reviewedAt || !contentHash) return null
  return {
    id,
    domain,
    title,
    claim,
    source,
    sourceType: sourceTypeValue(row.source_type),
    publicationDate,
    reviewedAt,
    reviewerState: reviewerStateValue(row.reviewer_state),
    canonicalLocale: localeValue(row.canonical_locale),
    applicablePopulation: stringArray(row.applicable_population),
    limitations: stringArray(row.limitations),
    confidence,
    expiresAt: dateValue(row.expires_at),
    contentHash,
    status: knowledgeStatusValue(row.status),
    visibility: row.visibility === "private" ? "private" : "public",
    accountId: stringOrNull(row.user_id),
    environment: intelligenceEnvironmentValue(row.environment_key),
    version,
  }
}

function safeCoachMemoryValue(value: unknown): CoachIntelligenceMemoryV1["value"] | null {
  const typed = recordValue(value)
  if (typed.kind === "boolean" && typeof typed.value === "boolean") return { kind: "boolean", value: typed.value }
  if (typed.kind === "number" && typeof typed.value === "number" && Number.isFinite(typed.value)) {
    return { kind: "number", value: typed.value, unit: safeSemanticKey(typed.unit) }
  }
  if (typed.kind === "enum" && typeof typed.value === "string" && safeSemanticKey(typed.value)) return { kind: "enum", value: typed.value }
  if (typed.kind === "string_list" && Array.isArray(typed.value)) {
    const items = typed.value.filter((item): item is string => typeof item === "string" && safeSemanticKey(item) !== null).slice(0, 20)
    if (items.length === typed.value.length) return { kind: "string_list", value: items }
  }
  return null
}

function safePrescription(value: unknown): Record<string, unknown> | null {
  const input = recordValue(value)
  const result: Record<string, unknown> = {}
  for (const key of ["load", "requiredSets", "optionalSets", "restSeconds", "durationMinutes"]) {
    const item = input[key]
    if (typeof item === "number" && Number.isFinite(item)) result[key] = item
  }
  const range = recordValue(input.repRange)
  if (typeof range.minimum === "number" && Number.isFinite(range.minimum) && typeof range.maximum === "number" && Number.isFinite(range.maximum)) {
    result.repRange = { minimum: range.minimum, maximum: range.maximum }
  }
  return Object.keys(result).length ? result : null
}

function inputReferences(value: unknown): IntelligenceInputReference[] {
  if (!Array.isArray(value)) return []
  const kinds = new Set<IntelligenceInputReference["kind"]>(["declared_fact", "memory", "workout_session", "workout_set", "nutrition_state", "health_signal", "profile", "recovery_state", "nutrition_phase", "recommendation", "knowledge", "outcome"])
  const freshness = new Set<IntelligenceInputReference["freshness"]>(["current", "aging", "stale", "not_applicable"])
  return value.map(recordValue).map((item) => {
    const id = stringValue(item.id)
    const kind = kinds.has(item.kind as IntelligenceInputReference["kind"]) ? item.kind as IntelligenceInputReference["kind"] : null
    const state = freshness.has(item.freshness as IntelligenceInputReference["freshness"]) ? item.freshness as IntelligenceInputReference["freshness"] : null
    if (!id || !kind || !state) return null
    return { id, kind, observedAt: dateValue(item.observedAt ?? item.observed_at), freshness: state }
  }).filter((item): item is IntelligenceInputReference => item !== null).slice(0, 40)
}

function evidenceRows(value: unknown) {
  if (!Array.isArray(value)) return []
  return value.map(recordValue).map((item) => {
    const code = safeSemanticKey(item.code)
    return code ? { code, sourceIds: stringArray(item.sourceIds ?? item.source_ids).slice(0, 40) } : null
  }).filter((item): item is { code: string; sourceIds: string[] } => item !== null).slice(0, 40)
}

function missingEvidenceRows(value: unknown): MissingEvidence[] {
  if (!Array.isArray(value)) return []
  const domains = new Set<MissingEvidence["domain"]>(["training", "nutrition", "recovery", "body_composition", "adherence", "daily_planning", "community", "product_help", "account", "privacy", "safety"])
  return value.map(recordValue).map((item) => {
    const code = safeSemanticKey(item.code)
    const detailKey = safeSemanticKey(item.detailKey ?? item.detail_key)
    const domain = domains.has(item.domain as MissingEvidence["domain"]) ? item.domain as MissingEvidence["domain"] : null
    return code && detailKey && domain ? { code, domain, required: item.required === true, detailKey } : null
  }).filter((item): item is MissingEvidence => item !== null).slice(0, 40)
}

function safetyConstraintRows(value: unknown): SafetyConstraint[] {
  if (!Array.isArray(value)) return []
  const domains = new Set<SafetyConstraint["domain"]>(["training", "nutrition", "recovery", "body_composition", "adherence", "daily_planning", "community", "product_help", "account", "privacy", "safety"])
  return value.map(recordValue).map((item) => {
    const code = safeSemanticKey(item.code)
    const detailKey = safeSemanticKey(item.detailKey ?? item.detail_key)
    const domain = domains.has(item.domain as SafetyConstraint["domain"]) ? item.domain as SafetyConstraint["domain"] : null
    const severity = item.severity === "blocking" ? "blocking" as const : item.severity === "informational" ? "informational" as const : null
    return code && detailKey && domain && severity ? { code, domain, severity, sourceId: stringOrNull(item.sourceId ?? item.source_id), detailKey, createsDiagnosis: false as const } : null
  }).filter((item): item is SafetyConstraint => item !== null).slice(0, 40)
}

function decisionDomainForRoute(route: CoachQuestionRoute) {
  if (route === "nutrition") return "nutrition"
  if (route === "recovery") return "recovery"
  if (route === "body_composition") return "body_composition"
  if (route === "adherence") return "adherence"
  if (route === "privacy") return "privacy"
  if (route === "account") return "account"
  if (route === "medical_out_of_scope") return "safety"
  if (route === "product_help" || route === "insufficient_context") return "product_help"
  return "training"
}

function knowledgeDomainForRoute(route: CoachQuestionRoute): KryvioKnowledgeDomain {
  if (route === "nutrition") return "nutrition"
  if (route === "recovery") return "recovery"
  if (route === "body_composition") return "body_composition"
  if (route === "privacy") return "privacy"
  if (route === "medical_out_of_scope") return "safety"
  if (route === "exercise_substitution") return "training_technique"
  if (route === "training_progression" || route === "training_plan") return "training_progression"
  return "product_help"
}

function memoryCategoriesForRoute(route: CoachQuestionRoute) {
  if (route === "nutrition") return ["nutrition"]
  if (route === "recovery") return ["recovery"]
  if (route === "body_composition") return ["body_composition"]
  if (route === "adherence") return ["adherence", "training"]
  if (route === "training_progression" || route === "training_plan" || route === "exercise_substitution") return ["training", "adherence"]
  if (route === "product_help" || route === "account" || route === "privacy") return ["product", "locale", "units"]
  return []
}

function safeSemanticKey(value: unknown) {
  return typeof value === "string" && /^[A-Za-z0-9][A-Za-z0-9:._-]{0,179}$/.test(value) ? value : null
}

function boundedText(value: unknown, maximum: number) {
  return typeof value === "string" && value.length > 0 && value.length <= maximum ? value : null
}

function knowledgeDomainValue(value: unknown): KryvioKnowledgeDomain | null {
  const domains = new Set<KryvioKnowledgeDomain>(["training_progression", "training_technique", "nutrition", "recovery", "body_composition", "product_help", "privacy", "safety"])
  return domains.has(value as KryvioKnowledgeDomain) ? value as KryvioKnowledgeDomain : null
}

function sourceTypeValue(value: unknown): KryvioKnowledgeEntry["sourceType"] {
  return value === "approved_reference" || value === "official_guidance" ? value : "product_contract"
}

function reviewerStateValue(value: unknown): KryvioKnowledgeEntry["reviewerState"] {
  return value === "pending" || value === "rejected" ? value : "reviewed"
}

function localeValue(value: unknown): KryvioKnowledgeEntry["canonicalLocale"] {
  return value === "de" || value === "tr" ? value : "en"
}

function knowledgeStatusValue(value: unknown): KryvioKnowledgeEntry["status"] {
  return value === "draft" || value === "outdated" || value === "rejected" ? value : "approved"
}

function intelligenceEnvironmentValue(value: unknown): KryvioKnowledgeEntry["environment"] {
  return value === "production" || value === "preview" || value === "development" || value === "test" || value === "local" ? value : null
}
