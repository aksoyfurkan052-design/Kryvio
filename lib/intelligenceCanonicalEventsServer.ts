import "server-only"

import type { SupabaseClient } from "@supabase/supabase-js"
import {
  buildExerciseIdentity,
  dayBoundsUtc,
  dayKeyAt,
  parseIntelligenceOutcomeEvent,
  type AdaptiveTrainingPlanSnapshot,
  type ExerciseIdentity,
  type ExerciseSessionObservation,
  type IntelligenceConfidence,
  type IntelligenceInputReference,
  type IntelligenceMaterializationEvent,
  type IntelligenceOutcomeEvent,
  type IntelligenceExercisePrescription,
  type TrainingAdaptationEvent,
} from "@kryvio/core"
import type { UsageEnvironment } from "@/lib/ai/usagePolicy"
import { adaptiveTrainingPlanSnapshotFromValue } from "@/lib/adaptiveTrainingPlanSnapshot"
import {
  createServerMaterializationEvent,
  IntelligenceMaterializationServerError,
  materializationHash,
  materializeIntelligenceV1Event,
  rebuildIntelligenceV1,
  type IntelligenceMaterializationPersistResult,
} from "@/lib/intelligenceMaterializationServer"

type CanonicalWorkoutRow = Record<string, unknown>

export async function materializeWorkoutFinishedV1(input: {
  admin: SupabaseClient
  userId: string
  environment: UsageEnvironment
  workout: CanonicalWorkoutRow
  requestId: string
  timeZone: string
}): Promise<IntelligenceMaterializationPersistResult> {
  const event = await workoutFinishedEvent({
    admin: input.admin,
    userId: input.userId,
    environment: input.environment,
    workout: input.workout,
  })
  return persistCanonicalIntelligenceEventV1({ ...input, event })
}

export async function materializeTrainingAdaptationV1(input: {
  admin: SupabaseClient
  userId: string
  environment: UsageEnvironment
  event: TrainingAdaptationEvent
  requestId: string
  timeZone: string
}) {
  const plans = await loadPlans(input.admin, input.userId, input.environment)
  const plan = plans.find((item) => item.plan.version === input.event.planVersion)?.plan ?? null
  const occurredAt = input.event.revertedAt ?? input.event.appliedAt ?? input.event.createdAt
  const event = trainingAdaptationMaterializationEventV1({
    userId: input.userId,
    environment: input.environment,
    eventId: input.event.id,
    canonicalEventType: input.event.eventType,
    canonicalStatus: input.event.status,
    snapshot: input.event.appliedAfterSnapshot ?? input.event.proposedAfterSnapshot ?? input.event.beforeSnapshot,
    occurredAt,
    plan,
  })
  return persistCanonicalIntelligenceEventV1({ ...input, event })
}

export function trainingAdaptationMaterializationEventV1(input: {
  userId: string
  environment: UsageEnvironment
  eventId: string
  canonicalEventType: string
  canonicalStatus: string
  snapshot: Record<string, unknown>
  occurredAt: string
  plan: AdaptiveTrainingPlanSnapshot | null
}) {
  const prescriptions = input.plan
    ? prescriptionsForAdaptation(input.plan, input.canonicalEventType, input.snapshot, input.occurredAt)
    : []
  const reverted = input.canonicalStatus === "reverted" || input.canonicalEventType === "adaptation_reverted"
  return createServerMaterializationEvent({
    id: `adaptation:${input.eventId}`,
    accountId: input.userId,
    environment: input.environment,
    eventType: reverted ? "training_adaptation_reverted" : "training_adaptation_applied",
    occurredAt: input.occurredAt,
    sourceEventCursor: `${input.occurredAt}|adaptation|${input.eventId}`,
    sessions: [],
    outcomes: [],
    prescriptions,
    affectedExerciseIdentityKeys: prescriptions.map((item) => item.exerciseIdentity.identityKey),
    nutritionContext: null,
    recoveryContext: null,
    nutritionPhase: input.plan?.nutritionPhase ?? null,
  })
}

export async function materializePlanVersionChangedV1(input: {
  admin: SupabaseClient
  userId: string
  environment: UsageEnvironment
  planRow: Record<string, unknown>
  requestId: string
  timeZone: string
}) {
  const plan = adaptiveTrainingPlanSnapshotFromValue(input.planRow.output_snapshot)
  const event = planVersionChangedEvent(input.userId, input.environment, input.planRow, plan)
  return persistCanonicalIntelligenceEventV1({ ...input, event })
}

export async function materializeBodyCompositionChangedV1(input: {
  admin: SupabaseClient
  userId: string
  environment: UsageEnvironment
  measurementId: string
  measuredAt: string
  requestId: string
  timeZone: string
}) {
  const event = bodyCompositionMaterializationEvent(input.userId, input.environment, input.measurementId, input.measuredAt)
  return persistCanonicalIntelligenceEventV1({ ...input, event })
}

export async function materializePersonalizationMutationV1(input: {
  admin: SupabaseClient
  userId: string
  environment: UsageEnvironment
  requestId: string
  eventType: "user_preference_corrected" | "personalization_reset"
  timeZone: string
}) {
  const audit = await input.admin.from("intelligence_audit_events")
    .select("id,created_at")
    .eq("user_id", input.userId).eq("environment_key", input.environment).eq("request_id", input.requestId)
    .order("created_at", { ascending: false }).limit(1).maybeSingle()
  if (audit.error || !audit.data) return null
  const row = audit.data as Record<string, unknown>
  const id = boundedString(row.id, 180)
  const occurredAt = dateString(row.created_at)
  if (!id || !occurredAt) return null
  const event = createServerMaterializationEvent({
    id: `memory-audit:${id}`,
    accountId: input.userId,
    environment: input.environment,
    eventType: input.eventType,
    occurredAt,
    sourceEventCursor: `${occurredAt}|memory|${id}`,
    sessions: [], outcomes: [], prescriptions: [], affectedExerciseIdentityKeys: [],
    nutritionContext: null, recoveryContext: null, nutritionPhase: null,
  })
  return persistCanonicalIntelligenceEventV1({ ...input, event })
}

type ProductTruthRefreshInput = {
  admin: SupabaseClient
  userId: string
  environment: UsageEnvironment
  dateKey: string
  requestId: string
  timeZone: string
  trigger: "bootstrap" | "meal" | "weight" | "workout" | "check_in" | "health_sync" | "supplement"
  sourceRows?: ProductTruthRefreshRows
}

export type ProductTruthRefreshRows = {
  profile: Record<string, unknown> | null
  meals: Record<string, unknown>[]
  recovery: Record<string, unknown> | null
  decision: Record<string, unknown> | null
  recommendation: Record<string, unknown> | null
  checkIn: Record<string, unknown> | null
}

export async function materializeProductTruthRefreshV1(input: ProductTruthRefreshInput) {
  const event = await productTruthRefreshEventV1(input)
  if (!event) return null
  const committed = await input.admin.from("intelligence_snapshots")
    .select("result_version")
    .eq("user_id", input.userId)
    .eq("environment_key", input.environment)
    .eq("source_event_cursor", event.sourceEventCursor)
    .limit(1)
    .maybeSingle()
  if (!committed.error && committed.data) return null
  return persistCanonicalIntelligenceEventV1({ ...input, event })
}

export async function productTruthRefreshEventV1(input: ProductTruthRefreshInput): Promise<IntelligenceMaterializationEvent | null> {
  if (input.sourceRows) return productTruthRefreshEventFromRowsV1(input, input.sourceRows)
  const bounds = dayBoundsUtc(input.dateKey, input.timeZone)
  const [profile, meals, recovery, decision, recommendation, checkIn] = await Promise.all([
    input.admin.from("profiles").select("calories_target,protein_target,updated_at").eq("id", input.userId).maybeSingle(),
    input.admin.from("meals").select("id,calories,protein,created_at").eq("user_id", input.userId).gte("created_at", bounds.start.toISOString()).lt("created_at", bounds.end.toISOString()),
    input.admin.from("recovery_daily_states").select("id,band,readiness,readiness_low,readiness_high,confidence_level,computed_at").eq("user_id", input.userId).eq("date_key", input.dateKey).maybeSingle(),
    input.admin.from("daily_decisions").select("id,action,route,reasons,generated_at").eq("user_id", input.userId).eq("date_key", input.dateKey).maybeSingle(),
    input.admin.from("recommendations").select("id,rule_version,model_version,confidence,generated_at,expires_at").eq("user_id", input.userId).eq("date_key", input.dateKey).eq("state", "active").order("rank", { ascending: true }).limit(1).maybeSingle(),
    input.admin.from("daily_checkins").select("id,safety_status,safety_reasons,created_at").eq("user_id", input.userId).eq("date_key", input.dateKey).order("created_at", { ascending: false }).limit(1).maybeSingle(),
  ])
  for (const result of [profile, meals, recovery, decision, recommendation, checkIn]) if (result.error) return null
  return productTruthRefreshEventFromRowsV1(input, {
    profile: recordValue(profile.data),
    meals: (meals.data ?? []).map(recordValue),
    recovery: recordValue(recovery.data),
    decision: recordValue(decision.data),
    recommendation: recordValue(recommendation.data),
    checkIn: recordValue(checkIn.data),
  })
}

export function productTruthRefreshEventFromRowsV1(
  input: Pick<ProductTruthRefreshInput, "userId" | "environment" | "dateKey" | "timeZone" | "trigger">,
  sourceRows: ProductTruthRefreshRows,
): IntelligenceMaterializationEvent {
  const bounds = dayBoundsUtc(input.dateKey, input.timeZone)
  const recommendationRow = recordValue(sourceRows.recommendation)
  const recoveryRow = recordValue(sourceRows.recovery)
  const decisionRow = recordValue(sourceRows.decision)
  const checkInRow = recordValue(sourceRows.checkIn)
  const profileRow = recordValue(sourceRows.profile)
  const mealRows = sourceRows.meals.map(recordValue)
  const occurredAt = latestDate([
    recommendationRow.generated_at,
    recoveryRow.computed_at,
    decisionRow.generated_at,
    checkInRow.created_at,
    profileRow.updated_at,
    ...mealRows.map((row) => row.created_at),
  ]) ?? new Date((bounds.start.getTime() + bounds.end.getTime()) / 2).toISOString()
  const recommendationExpiry = dateString(recommendationRow.expires_at)
  const expiresAt = recommendationExpiry && Date.parse(recommendationExpiry) > Date.parse(occurredAt)
    ? recommendationExpiry
    : new Date(Date.parse(occurredAt) + 24 * 60 * 60 * 1_000).toISOString()
  const recommendationId = boundedString(recommendationRow.id, 180)
  const recommendationVersion = boundedString(recommendationRow.rule_version, 120)
  const caloriesTarget = finiteNumber(profileRow.calories_target)
  const proteinTarget = finiteNumber(profileRow.protein_target)
  const caloriesConsumed = sum(mealRows.map((row) => finiteNumber(row.calories) ?? 0))
  const proteinConsumed = sum(mealRows.map((row) => finiteNumber(row.protein) ?? 0))
  const nutritionEvidence: IntelligenceInputReference[] = mealRows.slice(-20).map((row) => ({
    id: boundedString(row.id, 180) ?? "meal",
    kind: "nutrition_state",
    observedAt: dateString(row.created_at),
    freshness: "current",
  }))
  if (caloriesTarget !== null || proteinTarget !== null) nutritionEvidence.push({ id: "profile:daily-targets", kind: "profile", observedAt: null, freshness: "current" })
  const nutritionContext = {
    accountId: input.userId,
    environment: input.environment,
    generatedAt: occurredAt,
    expiresAt,
    recommendationId,
    recommendationVersion,
    proteinRemainingGrams: proteinTarget === null ? null : Math.max(0, proteinTarget - proteinConsumed),
    caloriesRemainingKcal: caloriesTarget === null ? null : Math.max(0, caloriesTarget - caloriesConsumed),
    freshness: caloriesTarget === null || proteinTarget === null ? "missing" as const : "current" as const,
    evidence: nutritionEvidence,
    missingEvidence: caloriesTarget === null || proteinTarget === null ? [{ code: "nutrition_targets_missing", domain: "nutrition" as const, required: true, detailKey: "intelligence.nutrition.targets_missing" }] : [],
  }
  const recoveryId = boundedString(recoveryRow.id, 180)
  const checkInId = boundedString(checkInRow.id, 180)
  const recoveryEvidence: IntelligenceInputReference[] = []
  if (recoveryId) recoveryEvidence.push({ id: recoveryId, kind: "recovery_state", observedAt: dateString(recoveryRow.computed_at), freshness: freshnessAt(recoveryRow.computed_at, occurredAt) })
  if (checkInId) recoveryEvidence.push({ id: checkInId, kind: "profile", observedAt: dateString(checkInRow.created_at), freshness: freshnessAt(checkInRow.created_at, occurredAt) })
  const recoveryMissing = recoveryId ? [] : [{ code: "recovery_state_missing", domain: "recovery" as const, required: true, detailKey: "intelligence.recovery.state_missing" }]
  const safetyConstraints = checkInRow.safety_status === "blocked" ? [{ code: "training_safety_block", domain: "safety" as const, severity: "blocking" as const, sourceId: checkInId, detailKey: "intelligence.safety.review_required", createsDiagnosis: false as const }] : []
  const confidence = confidenceValue(recoveryRow.confidence_level ?? recommendationRow.confidence)
  const band = boundedString(recoveryRow.band, 80) ?? "unknown"
  const recoveryContext = {
    accountId: input.userId,
    environment: input.environment,
    generatedAt: occurredAt,
    expiresAt,
    recommendationId,
    recommendationVersion,
    statusKey: recoveryStatusKey(band, Boolean(recoveryId)),
    nextActionKey: boundedString(decisionRow.route, 180) ?? "intelligence.recovery.open",
    confidence: recoveryId ? confidence : "low" as const,
    readinessScore: finiteNumber(recoveryRow.readiness),
    readinessRange: readinessRange(recoveryRow),
    evidence: recoveryEvidence,
    missingEvidence: recoveryMissing,
    safetyConstraints,
  }
  const eventType = input.trigger === "health_sync" || input.trigger === "check_in" ? "recovery_snapshot_changed" : input.trigger === "weight" ? "body_composition_changed" : "product_truth_refreshed"
  const stateKey = materializationHash({ eventType, occurredAt, nutritionContext, recoveryContext })
  const event = createServerMaterializationEvent({
    id: `product-truth:${stateKey.slice(0, 48)}`,
    accountId: input.userId,
    environment: input.environment,
    eventType,
    occurredAt,
    sourceEventCursor: `${occurredAt}|product_truth|${stateKey.slice(0, 48)}`,
    sessions: [], outcomes: [], prescriptions: [], affectedExerciseIdentityKeys: [],
    nutritionContext,
    recoveryContext,
    nutritionPhase: null,
  })
  return event
}

export function intelligenceOutcomeMaterializationEvent(input: {
  accountId: string
  environment: UsageEnvironment
  outcome: IntelligenceOutcomeEvent
}): IntelligenceMaterializationEvent {
  return createServerMaterializationEvent({
    id: `outcome:${input.outcome.id}`,
    accountId: input.accountId,
    environment: input.environment,
    eventType: "post_workout_outcome",
    occurredAt: input.outcome.occurredAt,
    sourceEventCursor: `${input.outcome.occurredAt}|outcome|${input.outcome.id}`,
    sessions: [],
    outcomes: [input.outcome],
    prescriptions: [],
    affectedExerciseIdentityKeys: [input.outcome.exerciseIdentityKey],
    nutritionContext: null,
    recoveryContext: null,
    nutritionPhase: null,
  })
}

export async function persistCanonicalIntelligenceEventV1(input: {
  admin: SupabaseClient
  userId: string
  environment: UsageEnvironment
  event: IntelligenceMaterializationEvent
  requestId: string
  timeZone: string
}): Promise<IntelligenceMaterializationPersistResult> {
  try {
    return await materializeIntelligenceV1Event(input)
  } catch (error) {
    if (!(error instanceof IntelligenceMaterializationServerError) || error.code !== "intelligence_materialization_rebuild_required") throw error
    const events = await loadCanonicalIntelligenceEventHistoryV1({
      admin: input.admin,
      userId: input.userId,
      environment: input.environment,
      timeZone: input.timeZone,
      additionalEvents: [input.event],
    })
    const generatedAt = events.at(-1)?.occurredAt ?? input.event.occurredAt
    return rebuildIntelligenceV1({
      admin: input.admin,
      userId: input.userId,
      environment: input.environment,
      events,
      generatedAt,
      requestId: input.requestId,
    })
  }
}

const CANONICAL_HISTORY_LIMIT = 512

export async function loadCanonicalIntelligenceEventHistoryV1(input: {
  admin: SupabaseClient
  userId: string
  environment: UsageEnvironment
  timeZone: string
  additionalEvents?: IntelligenceMaterializationEvent[]
}): Promise<IntelligenceMaterializationEvent[]> {
  const limit = CANONICAL_HISTORY_LIMIT + 1
  const [planRows, workoutRows, adaptationRows, bodyRows, outcomeRows, auditRows] = await Promise.all([
    input.admin.from("training_plan_versions")
      .select("id,plan_version,output_snapshot,created_at,status")
      .eq("user_id", input.userId).eq("environment_key", input.environment)
      .order("created_at", { ascending: true }).limit(limit),
    input.admin.from("workouts")
      .select("id,user_id,template_id,status,completed,created_at,ended_at,elapsed_seconds,metrics,exercises,recovery_snapshot")
      .eq("user_id", input.userId).eq("status", "completed").eq("completed", true)
      .contains("metrics", { _kryvioEnvironment: input.environment })
      .order("ended_at", { ascending: true }).limit(limit),
    input.admin.from("training_adaptation_events")
      .select("id,plan_version,canonical_event_type,canonical_status,before_snapshot,proposed_after_snapshot,applied_after_snapshot,created_at,applied_at,reverted_at")
      .eq("user_id", input.userId).eq("environment_key", input.environment)
      .in("canonical_status", ["applied", "reverted"])
      .order("created_at", { ascending: true }).limit(limit),
    input.admin.from("body_composition_measurements")
      .select("id,measured_at,created_at")
      .eq("user_id", input.userId).eq("environment_key", input.environment)
      .order("measured_at", { ascending: true }).limit(limit),
    input.admin.from("intelligence_outcomes")
      .select("outcome_key,decision_key,exercise_identity_key,candidate_type,resolution,completed,target_achieved,reverted,observed_outcome_quality,occurred_at,recommendation_id,recommendation_version,source_event_cursor,request_id,idempotency_key,payload_hash,decision_policy_version,learning_policy_version,schema_version,result_version,created_at")
      .eq("user_id", input.userId).eq("environment_key", input.environment)
      .order("occurred_at", { ascending: true }).limit(limit),
    input.admin.from("intelligence_audit_events")
      .select("id,object_type,object_id,event_type,request_id,created_at")
      .eq("user_id", input.userId).eq("environment_key", input.environment)
      .eq("object_type", "memory").in("event_type", ["updated", "forgotten"])
      .order("created_at", { ascending: true }).limit(limit),
  ])
  for (const result of [planRows, workoutRows, adaptationRows, bodyRows, outcomeRows, auditRows]) {
    if (result.error) throw new IntelligenceMaterializationServerError("intelligence_canonical_history_unavailable", 503)
    if ((result.data?.length ?? 0) > CANONICAL_HISTORY_LIMIT) throw new IntelligenceMaterializationServerError("intelligence_canonical_history_limit_exceeded", 409)
  }

  const plans = (planRows.data ?? []).map((row) => {
    try { return { row: row as Record<string, unknown>, plan: adaptiveTrainingPlanSnapshotFromValue((row as Record<string, unknown>).output_snapshot) } }
    catch { return null }
  }).filter((item): item is { row: Record<string, unknown>; plan: AdaptiveTrainingPlanSnapshot } => item !== null)
  const events: IntelligenceMaterializationEvent[] = []
  for (const item of plans) events.push(planVersionChangedEvent(input.userId, input.environment, item.row, item.plan))
  for (const raw of workoutRows.data ?? []) {
    const row = raw as Record<string, unknown>
    if (recordValue(row.metrics)._kryvioEnvironment !== input.environment) continue
    const plan = planForWorkout(plans, row)
    const event = workoutFinishedEventFromPlans(input.userId, input.environment, row, plan?.plan ?? null)
    if (event) events.push(event)
  }
  for (const raw of adaptationRows.data ?? []) {
    const event = adaptationMaterializationEventFromRow(input.userId, input.environment, raw as Record<string, unknown>, plans)
    if (event) events.push(event)
  }
  for (const raw of bodyRows.data ?? []) {
    const row = raw as Record<string, unknown>
    const id = boundedString(row.id, 180)
    const occurredAt = dateString(row.measured_at) ?? dateString(row.created_at)
    if (id && occurredAt) events.push(bodyCompositionMaterializationEvent(input.userId, input.environment, id, occurredAt))
  }
  for (const raw of outcomeRows.data ?? []) {
    const outcome = intelligenceOutcomeFromCanonicalRow(raw, input.userId, input.environment)
    if (outcome) events.push(intelligenceOutcomeMaterializationEvent({ accountId: input.userId, environment: input.environment, outcome }))
  }
  for (const raw of auditRows.data ?? []) {
    const event = personalizationMaterializationEventFromRow(input.userId, input.environment, raw as Record<string, unknown>)
    if (event) events.push(event)
  }

  const additional = input.additionalEvents ?? []
  if (!additional.some((event) => event.nutritionContext || event.recoveryContext)) {
    const latestAt = [...events, ...additional].map((event) => event.occurredAt).sort().at(-1) ?? new Date().toISOString()
    const dateKey = dayKeyAt(latestAt, input.timeZone)
    const truthEvent = await productTruthRefreshEventV1({
      admin: input.admin,
      userId: input.userId,
      environment: input.environment,
      dateKey,
      requestId: `rebuild-${dateKey}`,
      timeZone: input.timeZone,
      trigger: "bootstrap",
    })
    if (truthEvent) events.push(truthEvent)
  }
  events.push(...additional)
  const unique = new Map<string, IntelligenceMaterializationEvent>()
  for (const event of events) {
    const prior = unique.get(event.id)
    if (prior && prior.payloadHash !== event.payloadHash) throw new IntelligenceMaterializationServerError("intelligence_canonical_event_conflict", 409)
    unique.set(event.id, event)
  }
  return [...unique.values()].sort((left, right) => left.occurredAt.localeCompare(right.occurredAt) || left.sourceEventCursor.localeCompare(right.sourceEventCursor) || left.id.localeCompare(right.id))
}

function planVersionChangedEvent(userId: string, environment: UsageEnvironment, row: Record<string, unknown>, plan: AdaptiveTrainingPlanSnapshot) {
  const occurredAt = dateString(row.created_at) ?? plan.generatedAt
  const rowId = boundedString(row.id, 180) ?? plan.id
  const prescriptions = prescriptionsFromPlan(plan)
  return createServerMaterializationEvent({
    id: `plan:${rowId}:${plan.version}`,
    accountId: userId,
    environment,
    eventType: "plan_version_changed",
    occurredAt,
    sourceEventCursor: `${occurredAt}|plan|${rowId}|${plan.version}`,
    sessions: [],
    outcomes: [],
    prescriptions,
    affectedExerciseIdentityKeys: prescriptions.map((item) => item.exerciseIdentity.identityKey),
    nutritionContext: null,
    recoveryContext: null,
    nutritionPhase: plan.nutritionPhase,
  })
}

function workoutFinishedEventFromPlans(
  userId: string,
  environment: UsageEnvironment,
  workout: CanonicalWorkoutRow,
  plan: AdaptiveTrainingPlanSnapshot | null,
): IntelligenceMaterializationEvent | null {
  const workoutId = boundedString(workout.id, 180)
  const endedAt = dateString(workout.ended_at)
  if (!workoutId || !endedAt || workout.status !== "completed" || workout.completed !== true) return null
  if (recordValue(workout.metrics)._kryvioEnvironment !== environment) return null
  const mapped = sessionsFromWorkout(workout, userId, environment, plan)
  if (!mapped.sessions.length) return null
  return createServerMaterializationEvent({
    id: `workout:${workoutId}:finished`,
    accountId: userId,
    environment,
    eventType: "workout_finished",
    occurredAt: endedAt,
    sourceEventCursor: `${endedAt}|workout|${workoutId}`,
    sessions: mapped.sessions,
    outcomes: [],
    prescriptions: mapped.prescriptions,
    affectedExerciseIdentityKeys: mapped.sessions.map((item) => item.exerciseIdentity.identityKey),
    nutritionContext: null,
    recoveryContext: null,
    nutritionPhase: plan?.nutritionPhase ?? "unknown",
  })
}

function adaptationMaterializationEventFromRow(
  userId: string,
  environment: UsageEnvironment,
  row: Record<string, unknown>,
  plans: Array<{ row: Record<string, unknown>; plan: AdaptiveTrainingPlanSnapshot }>,
): IntelligenceMaterializationEvent | null {
  const id = boundedString(row.id, 180)
  const status = boundedString(row.canonical_status, 40)
  if (!id || (status !== "applied" && status !== "reverted")) return null
  const version = finiteIntegerValue(row.plan_version)
  const plan = version === null ? null : plans.find((item) => item.plan.version === version)?.plan ?? null
  const snapshot = recordValue(row.applied_after_snapshot ?? row.proposed_after_snapshot ?? row.before_snapshot)
  const occurredAt = dateString(row.reverted_at) ?? dateString(row.applied_at) ?? dateString(row.created_at)
  if (!occurredAt) return null
  const eventType = boundedString(row.canonical_event_type, 80) ?? ""
  return trainingAdaptationMaterializationEventV1({
    userId,
    environment,
    eventId: id,
    canonicalEventType: eventType,
    canonicalStatus: status,
    snapshot,
    occurredAt,
    plan,
  })
}

function bodyCompositionMaterializationEvent(userId: string, environment: UsageEnvironment, measurementId: string, measuredAt: string) {
  return createServerMaterializationEvent({
    id: `body-composition:${measurementId}`,
    accountId: userId,
    environment,
    eventType: "body_composition_changed",
    occurredAt: measuredAt,
    sourceEventCursor: `${measuredAt}|body_composition|${measurementId}`,
    sessions: [], outcomes: [], prescriptions: [], affectedExerciseIdentityKeys: [],
    nutritionContext: null, recoveryContext: null, nutritionPhase: null,
  })
}

function personalizationMaterializationEventFromRow(userId: string, environment: UsageEnvironment, row: Record<string, unknown>) {
  const id = boundedString(row.id, 180)
  const occurredAt = dateString(row.created_at)
  if (!id || !occurredAt) return null
  const reset = row.object_id === "personalization-reset"
  return createServerMaterializationEvent({
    id: `memory-audit:${id}`,
    accountId: userId,
    environment,
    eventType: reset ? "personalization_reset" : "user_preference_corrected",
    occurredAt,
    sourceEventCursor: `${occurredAt}|memory|${id}`,
    sessions: [], outcomes: [], prescriptions: [], affectedExerciseIdentityKeys: [],
    nutritionContext: null, recoveryContext: null, nutritionPhase: null,
  })
}

export function intelligenceOutcomeFromCanonicalRow(value: unknown, userId: string, environment: UsageEnvironment): IntelligenceOutcomeEvent | null {
  const row = recordValue(value)
  try {
    return parseIntelligenceOutcomeEvent({
      id: row.outcome_key,
      accountId: userId,
      environment,
      exerciseIdentityKey: row.exercise_identity_key,
      decisionId: row.decision_key,
      candidateType: row.candidate_type,
      resolution: row.resolution,
      completed: row.completed,
      targetAchieved: row.target_achieved,
      reverted: row.reverted,
      occurredAt: row.occurred_at,
      policyVersion: row.decision_policy_version,
      resultVersion: row.result_version,
      requestId: row.request_id,
      idempotencyKey: row.idempotency_key,
      payloadHash: row.payload_hash,
      sourceEventCursor: row.source_event_cursor ?? null,
      recommendationId: row.recommendation_id ?? null,
      recommendationVersion: row.recommendation_version ?? null,
      observedOutcomeQuality: row.observed_outcome_quality,
      createdAt: row.created_at,
      schemaVersion: row.schema_version,
      learningPolicyVersion: row.learning_policy_version,
    })
  } catch {
    return null
  }
}

export async function workoutFinishedEvent(input: {
  admin: SupabaseClient
  userId: string
  environment: UsageEnvironment
  workout: CanonicalWorkoutRow
}): Promise<IntelligenceMaterializationEvent> {
  const plans = await loadPlans(input.admin, input.userId, input.environment)
  const plan = planForWorkout(plans, input.workout)
  const event = workoutFinishedEventFromPlans(input.userId, input.environment, input.workout, plan?.plan ?? null)
  if (!event) throw new Error("canonical_workout_not_completed_or_wrong_environment")
  return event
}

export function sessionsFromWorkout(workout: CanonicalWorkoutRow, userId: string, environment: UsageEnvironment, plan: AdaptiveTrainingPlanSnapshot | null) {
  const workoutId = boundedString(workout.id, 180)
  const occurredAt = dateString(workout.ended_at) ?? dateString(workout.created_at)
  if (!workoutId || !occurredAt) return { sessions: [], prescriptions: [] }
  const exercises = arrayValue(workout.exercises).slice(0, 60)
  const planSession = plan ? findPlanSession(plan, workout) : null
  const recovery = recoveryFromSnapshot(recordValue(workout.recovery_snapshot), occurredAt)
  const metrics = recordValue(workout.metrics)
  const reportedTechnique = techniqueFeedback(metrics._kryvioTechniqueFeedback)
  const movementConcern = metrics._kryvioMovementConcern === true
  const durationSeconds = finiteNumber(workout.elapsed_seconds) ?? finiteNumber(recordValue(workout.metrics).durationSeconds) ?? 0
  const sessions: ExerciseSessionObservation[] = []
  const prescriptions: IntelligenceExercisePrescription[] = []
  exercises.forEach((value, index) => {
    const exercise = recordValue(value)
    const exerciseId = boundedString(exercise.id, 180) ?? `exercise-${index + 1}`
    const planExercise = planSession?.exercises.find((item) => exerciseId.endsWith(item.id)) ?? planSession?.exercises[index] ?? null
    const identity = identityForExercise(exercise, exerciseId, planExercise)
    const sets = arrayValue(exercise.sets).slice(0, 20).map((value, setIndex) => {
      const set = recordValue(value)
      const rpe = finiteNumber(set.rpe)
      return {
        id: boundedString(set.id, 180) ?? `${workoutId}:${exerciseId}:set-${setIndex + 1}`,
        classification: "working" as const,
        completed: set.done === true,
        load: finiteNumber(set.weight),
        reps: finiteNumber(set.reps),
        rir: rpe === null ? null : Math.max(0, Math.min(10, 10 - rpe)),
        technique: reportedTechnique,
      }
    })
    const completedSets = sets.filter((set) => set.completed)
    const minimum = planExercise?.repRange.minimum ?? 8
    const maximum = planExercise?.repRange.maximum ?? 12
    const currentLoad = completedSets.map((set) => set.load).filter((item): item is number => item !== null).at(-1) ?? null
    const prescription = {
      exerciseIdentity: identity,
      currentPrescription: {
        load: currentLoad,
        repRange: { minimum, maximum },
        requiredSets: Math.max(1, planExercise?.sets ?? (sets.length || 1)),
        optionalSets: planExercise?.optional ? 1 : 0,
        restSeconds: planExercise?.restSeconds ?? 120,
      },
      nextSessionId: planSession?.id ?? boundedString(workout.template_id, 180) ?? `${workoutId}:next`,
      recommendationId: null,
      recommendationVersion: null,
    }
    sessions.push({
      id: `${workoutId}:${exerciseId}`,
      accountId: userId,
      environment,
      exerciseIdentity: identity,
      occurredAt,
      planInstanceId: plan?.id ?? boundedString(workout.template_id, 180) ?? "manual-plan",
      planVersion: plan?.version ?? 1,
      sessionSlotKey: planSession?.id ?? boundedString(workout.template_id, 180) ?? "manual-session",
      repRange: { minimum, maximum },
      requiredSetCount: prescription.currentPrescription.requiredSets,
      optionalSetCount: prescription.currentPrescription.optionalSets,
      availableIncrement: loadIncrement(identity),
      incrementUnit: identity.loadSemantics === "assistance" ? "assistance" : identity.loadSemantics === "bodyweight" ? "bodyweight" : "kg",
      sets,
      recovery,
      nutritionPhase: plan?.nutritionPhase ?? "unknown",
      painConstraint: recordValue(workout.recovery_snapshot).safetyDisposition === "block" || movementConcern,
      sorenessConstraint: false,
      durationSeconds,
      comparableAcrossPlanVersions: false,
    })
    prescriptions.push(prescription)
  })
  return { sessions, prescriptions }
}

function prescriptionsFromPlan(plan: AdaptiveTrainingPlanSnapshot): IntelligenceExercisePrescription[] {
  return plan.sessions.flatMap((session) => session.exercises.map((exercise) => {
    const identity = buildExerciseIdentity({
      canonicalExerciseId: exercise.exerciseKey,
      userCreatedExerciseId: null,
      planExerciseInstanceId: exercise.id,
      variantId: exercise.exerciseKey,
      equipmentClass: exercise.equipment,
      implementId: exercise.equipment,
      loadSemantics: loadSemantics(exercise.exerciseKey, exercise.equipment),
      laterality: exercise.exerciseKey.includes("one_arm") ? "unilateral" : "bilateral",
      rangeOfMotion: "standard",
      movementPattern: exercise.movementPattern,
      substitutionGroup: exercise.movementPattern,
    })
    return {
      exerciseIdentity: identity,
      currentPrescription: { load: null, repRange: { ...exercise.repRange }, requiredSets: exercise.sets, optionalSets: exercise.optional ? 1 : 0, restSeconds: exercise.restSeconds },
      nextSessionId: session.id,
      recommendationId: null,
      recommendationVersion: null,
      progressionResetAt: null,
    }
  }))
}

function prescriptionsForAdaptation(
  plan: AdaptiveTrainingPlanSnapshot,
  eventType: string,
  snapshot: Record<string, unknown>,
  occurredAt: string,
): IntelligenceExercisePrescription[] {
  const exerciseId = boundedString(snapshot.exerciseId, 180)
  if (!exerciseId) return []
  const base = prescriptionsFromPlan(plan).find((item) => item.exerciseIdentity.planExerciseInstanceId === exerciseId)
  if (!base) return []
  const currentPrescription = {
    ...base.currentPrescription,
    repRange: { ...base.currentPrescription.repRange },
  }
  const value = finiteNumber(snapshot.value)
  if (snapshot.field === "load_kg" && value !== null && value >= 0.5 && value <= 1_000) {
    currentPrescription.load = value
    if (eventType === "load_progression_applied") {
      currentPrescription.repRange.maximum = Math.min(
        currentPrescription.repRange.maximum,
        currentPrescription.repRange.minimum + 2,
      )
    }
  } else if (snapshot.field === "working_sets" && value !== null && Number.isInteger(value) && value >= 1 && value <= 20) {
    currentPrescription.requiredSets = value
  } else if (snapshot.field === "rest_seconds" && value !== null && Number.isInteger(value) && value >= 0 && value <= 3_600) {
    currentPrescription.restSeconds = value
  }
  return [{ ...base, currentPrescription, progressionResetAt: occurredAt }]
}

async function loadPlans(admin: SupabaseClient, userId: string, environment: UsageEnvironment) {
  const result = await admin.from("training_plan_versions")
    .select("id,plan_version,output_snapshot,created_at,status")
    .eq("user_id", userId).eq("environment_key", environment)
    .order("plan_version", { ascending: false }).limit(30)
  if (result.error) return []
  return (result.data ?? []).map((row) => {
    try { return { row: row as Record<string, unknown>, plan: adaptiveTrainingPlanSnapshotFromValue((row as Record<string, unknown>).output_snapshot) } }
    catch { return null }
  }).filter((item): item is { row: Record<string, unknown>; plan: AdaptiveTrainingPlanSnapshot } => item !== null)
}

function planForWorkout(plans: Array<{ row: Record<string, unknown>; plan: AdaptiveTrainingPlanSnapshot }>, workout: CanonicalWorkoutRow) {
  const templateId = boundedString(workout.template_id, 500)
  const userId = boundedString(workout.user_id, 180)
  if (!templateId || !userId) return null
  const planVersion = adaptivePlanVersionFromWorkoutTemplate(templateId, userId)
  if (planVersion === null) return null
  return plans.find((item) => item.plan.version === planVersion
    && item.plan.sessions.some((session) => templateId === `adaptive-${userId}-${planVersion}-${session.id}`)) ?? null
}

export function adaptivePlanVersionFromWorkoutTemplate(templateId: string, userId: string): number | null {
  const prefix = `adaptive-${userId}-`
  if (!templateId.startsWith(prefix)) return null
  const versionToken = templateId.slice(prefix.length).split("-", 1)[0]
  if (!/^[1-9][0-9]*$/.test(versionToken)) return null
  const version = Number(versionToken)
  return Number.isSafeInteger(version) ? version : null
}

function findPlanSession(plan: AdaptiveTrainingPlanSnapshot, workout: CanonicalWorkoutRow) {
  const templateId = boundedString(workout.template_id, 500)
  return plan.sessions.find((session) => templateId?.endsWith(`-${session.id}`)) ?? null
}

function identityForExercise(exercise: Record<string, unknown>, exerciseId: string, planExercise: AdaptiveTrainingPlanSnapshot["sessions"][number]["exercises"][number] | null): ExerciseIdentity {
  const name = boundedString(exercise.name, 180) ?? exerciseId
  const equipment = boundedString(exercise.equipment, 80) ?? planExercise?.equipment ?? "unknown"
  const canonical = planExercise?.exerciseKey ?? name.replace(/^kryvio\.exercise\./, "")
  const movementPattern = planExercise?.movementPattern ?? "general"
  return buildExerciseIdentity({
    canonicalExerciseId: canonical,
    userCreatedExerciseId: planExercise ? null : exerciseId,
    planExerciseInstanceId: planExercise?.id ?? exerciseId,
    variantId: planExercise?.exerciseKey ?? "default",
    equipmentClass: equipment,
    implementId: equipment,
    loadSemantics: loadSemantics(canonical, equipment),
    laterality: canonical.includes("one_arm") ? "unilateral" : "bilateral",
    rangeOfMotion: "standard",
    movementPattern,
    substitutionGroup: movementPattern,
  })
}

function loadSemantics(exerciseKey: string, equipment: string): ExerciseIdentity["loadSemantics"] {
  if (exerciseKey.includes("assisted")) return "assistance"
  if (equipment === "bodyweight" || exerciseKey.includes("push_up")) return "bodyweight"
  if (equipment === "dumbbells" || exerciseKey.includes("dumbbell")) return "external_per_hand"
  return "external_total"
}

function loadIncrement(identity: ExerciseIdentity) {
  if (identity.loadSemantics === "bodyweight") return null
  if (identity.loadSemantics === "assistance") return 2.5
  return identity.equipmentClass.includes("dumbbell") ? 2 : 2.5
}

function recoveryFromSnapshot(snapshot: Record<string, unknown>, occurredAt: string): ExerciseSessionObservation["recovery"] {
  const band = boundedString(snapshot.band, 80) ?? "unknown"
  const computedAt = dateString(snapshot.computedAt)
  const ageHours = computedAt ? Math.max(0, (Date.parse(occurredAt) - Date.parse(computedAt)) / 3_600_000) : null
  const freshness = ageHours === null ? "missing" : ageHours <= 36 ? "current" : ageHours <= 72 ? "aging" : "stale"
  const state = band === "recovery" ? "recovery_focused" : band === "balanced" ? "reduced" : band === "ready" ? "normal" : "unknown"
  return { state, freshness }
}

function techniqueFeedback(value: unknown): ExerciseSessionObservation["sets"][number]["technique"] {
  return value === "controlled" || value === "uncertain" || value === "compromised" ? value : "unreported"
}

function recoveryStatusKey(band: string, available: boolean) {
  if (!available) return "intelligence.recovery.missing_data"
  if (band === "ready") return "intelligence.recovery.very_well_recovered"
  if (band === "recovery") return "intelligence.recovery.reduce_load"
  return "intelligence.recovery.solid_base"
}

function readinessRange(row: Record<string, unknown>) {
  const lower = finiteNumber(row.readiness_low)
  const upper = finiteNumber(row.readiness_high)
  return lower !== null && upper !== null && upper >= lower ? { lower, upper } : null
}

function freshnessAt(value: unknown, now: string): IntelligenceInputReference["freshness"] {
  const date = dateString(value)
  if (!date) return "stale"
  const ageHours = Math.max(0, (Date.parse(now) - Date.parse(date)) / 3_600_000)
  return ageHours <= 36 ? "current" : ageHours <= 72 ? "aging" : "stale"
}

function confidenceValue(value: unknown): IntelligenceConfidence {
  return value === "high" || value === "medium" ? value : "low"
}

function sum(values: number[]) {
  return values.reduce((total, value) => total + value, 0)
}

function recordValue(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {}
}

function arrayValue(value: unknown): unknown[] {
  return Array.isArray(value) ? value : []
}

function boundedString(value: unknown, maximum: number) {
  return typeof value === "string" && value.length > 0 && value.length <= maximum ? value : null
}

function dateString(value: unknown) {
  return typeof value === "string" && Number.isFinite(Date.parse(value)) ? value : null
}

function latestDate(values: unknown[]) {
  return values.map(dateString).filter((value): value is string => value !== null)
    .sort((left, right) => left.localeCompare(right)).at(-1) ?? null
}

function finiteNumber(value: unknown) {
  const number = Number(value)
  return Number.isFinite(number) && number >= 0 ? number : null
}

function finiteIntegerValue(value: unknown) {
  const number = Number(value)
  return Number.isInteger(number) && number >= 0 ? number : null
}
