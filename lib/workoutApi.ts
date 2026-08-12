import { z } from "zod"
import type { AuthenticatedRequest } from "@/lib/serverAuth"
import { runLiveReplan } from "@/lib/liveReplan"
import { getSupabaseAdmin } from "@/lib/supabaseAdmin"
import type { ActivityMetrics, ActivityType, Exercise, ExerciseSet, WorkoutSession, WorkoutSessionStatus, WorkoutTemplate } from "@/lib/types"
import { TRAINING_ADAPTATION_EVENT_SCHEMA_VERSION, assessRecoverySafety, dayKeyAt, filterExercisesForBodyConcerns } from "@kryvio/core"
import type { AdaptiveTrainingPlan, AdaptiveTrainingSession, TrainingAdaptationSnapshot, TrainingEnvironment } from "@kryvio/core"
import { safetyInputFromRow } from "@/lib/recoverySafety"
import { adaptiveTrainingPlanFromSnapshot } from "@/lib/adaptiveTrainingServer"

const activityTypeSchema = z.enum(["strength", "run", "ride", "mobility", "cardio"])
const workoutTypeSchema = z.enum(["Push", "Pull", "Legs", "Full Body", "Upper", "Lower", "Cardio", "Mobility"])
const statusSchema = z.enum(["planned", "active", "paused", "completed", "canceled"])

const exerciseSetSchema = z.object({
  id: z.string().optional(),
  weight: z.number().min(0).max(1000).default(0),
  reps: z.number().min(0).max(500).default(0),
  rpe: z.number().min(1).max(10).default(7),
  done: z.boolean().default(false),
})

const exerciseSchema = z.object({
  id: z.string().optional(),
  name: z.string().trim().min(1).max(120),
  muscle: z.string().trim().max(80).default("General"),
  equipment: z.string().trim().max(80).default("Mixed"),
  sets: z.array(exerciseSetSchema).max(20).default([]),
  prKg: z.number().min(0).max(1000).default(0),
})

export const templatePayloadSchema = z.object({
  id: z.string().trim().min(8).max(140).regex(/^[a-zA-Z0-9_-]+$/).optional(),
  name: z.string().trim().min(1).max(90),
  activityType: activityTypeSchema,
  type: workoutTypeSchema,
  durationMin: z.number().int().min(1).max(1440),
  exercises: z.array(exerciseSchema).max(40).default([]),
  favorite: z.boolean().default(false),
})

export const sessionStartSchema = z.object({
  templateId: z.string().trim().min(1).max(140),
  recoverySnapshot: z.record(z.string(), z.unknown()).default({}),
  adjusted: z.boolean().default(false),
})

export const adaptiveTrainingSessionStartSchema = z.object({
  planId: z.string().trim().min(8).max(180),
  sessionId: z.string().trim().min(4).max(140),
})

export const sessionUpdateSchema = z.object({
  status: statusSchema.optional(),
  progress: z.number().min(0).max(100).optional(),
  exercises: z.array(exerciseSchema).max(60).optional(),
  elapsedSeconds: z.number().int().min(0).max(86400).optional(),
  metrics: z.record(z.string(), z.unknown()).optional(),
  techniqueFeedback: z.enum(["controlled", "uncertain", "compromised"]).nullable().optional(),
  movementConcern: z.boolean().optional(),
  mutationCreatedAt: z.string().datetime().optional(),
  pausedAt: z.string().datetime().nullable().optional(),
  endedAt: z.string().datetime().nullable().optional(),
  completedDayKey: z.string().date().optional(),
  timezone: z.string().trim().min(1).max(100).optional(),
})

export function templateToRow(userId: string, template: WorkoutTemplate) {
  return {
    id: template.id,
    user_id: userId,
    name: template.name,
    activity_type: template.activityType,
    type: template.type,
    duration_min: template.durationMin,
    exercises: template.exercises,
    favorite: template.favorite,
    source: template.source,
    created_at: template.createdAt,
    updated_at: template.updatedAt,
  }
}

export function rowToTemplate(row: any): WorkoutTemplate {
  return {
    id: row.id,
    name: row.name,
    activityType: normalizeActivityType(row.activity_type),
    type: normalizeWorkoutType(row.type, row.activity_type),
    durationMin: Number(row.duration_min ?? 45),
    exercises: Array.isArray(row.exercises) ? row.exercises : [],
    favorite: Boolean(row.favorite),
    source: row.source === "onboarding" || row.source === "kryvio" ? row.source : "user",
    createdAt: row.created_at,
    updatedAt: row.updated_at ?? row.created_at,
  }
}

export function rowToWorkout(row: any): WorkoutSession {
  return {
    id: row.id,
    templateId: row.template_id ?? undefined,
    name: row.name,
    type: normalizeWorkoutType(row.type, row.activity_type),
    activityType: normalizeActivityType(row.activity_type),
    durationMin: Number(row.duration_min ?? 45),
    progress: Number(row.progress ?? 0),
    exercises: Array.isArray(row.exercises) ? row.exercises : [],
    completed: Boolean(row.completed),
    status: normalizeStatus(row.status, row.completed),
    startedAt: row.started_at ?? undefined,
    pausedAt: row.paused_at ?? undefined,
    endedAt: row.ended_at ?? undefined,
    elapsedSeconds: Number(row.elapsed_seconds ?? 0),
    metrics: row.metrics ?? { durationSeconds: Number(row.elapsed_seconds ?? 0) },
    recoverySnapshot: row.recovery_snapshot ?? {},
    source: row.source ?? "template",
    createdAt: row.created_at,
  }
}

export function workoutToRow(userId: string, workout: WorkoutSession) {
  const status = normalizeStatus(workout.status, workout.completed)
  return {
    id: workout.id,
    user_id: userId,
    template_id: workout.templateId ?? null,
    name: workout.name,
    type: workout.type,
    activity_type: workout.activityType ?? "strength",
    duration_min: workout.durationMin,
    progress: workout.progress,
    exercises: workout.exercises,
    completed: status === "completed",
    status,
    started_at: workout.startedAt ?? null,
    paused_at: workout.pausedAt ?? null,
    ended_at: workout.endedAt ?? null,
    elapsed_seconds: workout.elapsedSeconds ?? workout.metrics?.durationSeconds ?? 0,
    metrics: workout.metrics ?? { durationSeconds: workout.elapsedSeconds ?? 0 },
    recovery_snapshot: workout.recoverySnapshot ?? {},
    source: workout.source ?? "template",
    created_at: workout.createdAt,
    updated_at: new Date().toISOString(),
  }
}

export function buildTemplate(input: z.infer<typeof templatePayloadSchema>, id?: string): WorkoutTemplate {
  const now = new Date().toISOString()
  return {
    id: id ?? input.id ?? `template-${crypto.randomUUID()}`,
    name: input.name,
    activityType: input.activityType,
    type: input.type,
    durationMin: input.durationMin,
    exercises: normalizeExercises(input.exercises, "template"),
    favorite: input.favorite,
    source: "user",
    createdAt: now,
    updatedAt: now,
  }
}

export function workoutSessionIdForRequest(requestId: string) {
  return `workout-${requestId}`
}

export function classifyWorkoutMutation(
  current: { status?: unknown; metrics?: unknown },
  incoming: { status?: unknown; mutationCreatedAt?: string },
  requestId: string,
): "apply" | "replay" | "stale" {
  const metrics = recordValue(current.metrics)
  if (metrics._kryvioMutationId === requestId) return "replay"
  if (current.status === "completed") return incoming.status === "completed" ? "replay" : "stale"
  const previousTime = dateValue(metrics._kryvioMutationAt)
  const incomingTime = dateValue(incoming.mutationCreatedAt)
  if (previousTime !== null && incomingTime !== null && incomingTime <= previousTime) return "stale"
  return "apply"
}

export async function startSessionFromTemplate(context: AuthenticatedRequest, input: z.infer<typeof sessionStartSchema>, requestId: string) {
  const sessionId = workoutSessionIdForRequest(requestId)
  const existing = await context.supabase.from("workouts").select("*").eq("user_id", context.user.id).eq("id", sessionId).maybeSingle()
  if (existing.error) return { error: "workout_live_check_failed" as const, status: 500 }
  if (existing.data) return { workout: rowToWorkout(existing.data), replayed: true as const }

  const live = await context.supabase.from("workouts").select("*").eq("user_id", context.user.id).in("status", ["active", "paused"]).limit(1)
  if (live.error) return { error: "workout_live_check_failed" as const, status: 500 }
  if (live.data?.length) {
    const active = live.data[0]
    if (active.template_id === input.templateId) return { workout: rowToWorkout(active), replayed: true as const }
    return { error: "active_session_exists" as const, status: 409 }
  }

  const templateResult = await context.supabase.from("workout_templates").select("*").eq("user_id", context.user.id).eq("id", input.templateId).maybeSingle()
  if (templateResult.error) return { error: "template_read_failed" as const, status: 500 }
  if (!templateResult.data) return { error: "template_not_found" as const, status: 404 }

  const dateKey = dayKeyAt(new Date(), context.timeZone)
  const [checkInResult, recoveryResult] = await Promise.all([
    context.supabase.from("daily_checkins").select("body_concerns,urgent_signals,safety_status,safety_reasons,excluded_body_regions").eq("user_id", context.user.id).eq("date_key", dateKey).maybeSingle(),
    context.supabase.from("recovery_daily_states").select("band,readiness_low,readiness_high,confidence_level,computed_at").eq("user_id", context.user.id).eq("date_key", dateKey).maybeSingle(),
  ])
  if (checkInResult.error || recoveryResult.error) return { error: "workout_safety_check_failed" as const, status: 500 }
  const safety = assessRecoverySafety(checkInResult.data ? safetyInputFromRow(checkInResult.data) : { bodyConcerns: [], urgentSignals: [] })
  if (!safety.trainingAllowed) return { error: "training_blocked_safety" as const, status: 409, safety }

  const template = rowToTemplate(templateResult.data)
  const now = new Date().toISOString()
  const recoverySnapshot = {
    band: String(recoveryResult.data?.band || "unknown"),
    readinessLow: recoveryResult.data?.readiness_low == null ? null : Number(recoveryResult.data.readiness_low),
    readinessHigh: recoveryResult.data?.readiness_high == null ? null : Number(recoveryResult.data.readiness_high),
    confidenceLevel: String(recoveryResult.data?.confidence_level || "low"),
    computedAt: recoveryResult.data?.computed_at ? String(recoveryResult.data.computed_at) : null,
    safetyDisposition: safety.disposition,
    excludedBodyRegions: safety.excludedRegions,
  }
  const shouldAdjust = input.adjusted || safety.disposition === "modify"
  const exercises = shouldAdjust ? adjustExercisesForRecovery(template.exercises, recoverySnapshot) : normalizeExercises(template.exercises, "session")
  if (template.activityType === "strength" && template.exercises.length > 0 && exercises.length === 0) {
    return { error: "no_unaffected_exercises_available" as const, status: 409, safety }
  }
  const session: WorkoutSession = {
    id: sessionId,
    templateId: template.id,
    name: template.name,
    type: template.type,
    activityType: template.activityType,
    durationMin: shouldAdjust ? adjustedDuration(template.durationMin, recoverySnapshot) : template.durationMin,
    progress: 0,
    exercises,
    completed: false,
    status: "active",
    startedAt: now,
    elapsedSeconds: 0,
    metrics: { durationSeconds: 0 },
    recoverySnapshot,
    source: "template",
    createdAt: now,
  }
  const insert = await context.supabase.from("workouts").insert(workoutToRow(context.user.id, session)).select("*").single()
  if (insert.error?.code === "23505") {
    const replay = await context.supabase.from("workouts").select("*").eq("user_id", context.user.id).eq("id", sessionId).maybeSingle()
    if (replay.data) return { workout: rowToWorkout(replay.data), replayed: true as const }
    const activeAfterConflict = await context.supabase.from("workouts").select("*").eq("user_id", context.user.id).in("status", ["active", "paused"]).limit(1)
    if (activeAfterConflict.data?.[0]?.template_id === input.templateId) {
      return { workout: rowToWorkout(activeAfterConflict.data[0]), replayed: true as const }
    }
    return { error: "active_session_exists" as const, status: 409 }
  }
  if (insert.error) return { error: "session_start_failed" as const, status: 500 }
  return { workout: rowToWorkout(insert.data) }
}

export function adaptiveTrainingSessionToTemplate(input: {
  userId: string
  plan: AdaptiveTrainingPlan
  session: AdaptiveTrainingSession
}): WorkoutTemplate {
  const now = input.plan.generatedAt
  const cardio = input.session.cardio
  const activityType: ActivityType = cardio?.mode === "run" ? "run" : cardio?.mode === "ride" ? "ride" : cardio ? "cardio" : "strength"
  return {
    id: `adaptive-${input.userId}-${input.plan.version}-${input.session.id}`,
    name: `kryvio.adaptive.${input.session.nameKey}`,
    activityType,
    type: cardio ? "Cardio" : workoutTypeForAdaptiveSession(input.session),
    durationMin: input.session.estimatedDurationMin,
    exercises: input.session.exercises.map((exercise) => ({
      id: `adaptive-${input.plan.version}-${exercise.id}`,
      name: `kryvio.exercise.${exercise.exerciseKey}`,
      muscle: exercise.primaryMuscle,
      equipment: exercise.equipment,
      prKg: 0,
      sets: Array.from({ length: exercise.sets }, (_, setIndex) => ({
        id: `adaptive-${input.plan.version}-${exercise.id}-set-${setIndex + 1}`,
        weight: 0,
        reps: exercise.repRange.minimum,
        rpe: Math.max(6, Math.min(10, 10 - exercise.rirTarget)),
        done: false,
      })),
    })),
    favorite: false,
    source: "kryvio",
    createdAt: now,
    updatedAt: now,
  }
}

type StoredTrainingAdaptation = {
  id: string
  canonical_event_type: string
  canonical_status: string
  applied_after_snapshot: unknown
  parent_event_id: string | null
  created_at: string
}

export function applyStoredTrainingAdaptations(
  template: WorkoutTemplate,
  planVersion: number,
  rows: StoredTrainingAdaptation[],
): WorkoutTemplate {
  const revertedParents = new Set(rows
    .filter((row) => row.canonical_event_type === "adaptation_reverted" && row.canonical_status === "reverted" && row.parent_event_id)
    .map((row) => row.parent_event_id as string))
  const latestByTarget = new Map<string, TrainingAdaptationSnapshot>()
  for (const row of [...rows].sort((left, right) => left.created_at.localeCompare(right.created_at))) {
    if (row.canonical_status !== "applied" || revertedParents.has(row.id)) continue
    if (row.canonical_event_type !== "session_volume_reduced" && row.canonical_event_type !== "session_volume_restored" && row.canonical_event_type !== "load_progression_applied") continue
    const snapshot = trainingAdaptationSnapshot(row.applied_after_snapshot)
    if (!snapshot || !snapshot.exerciseId || snapshot.sessionId.length < 4) continue
    latestByTarget.set(`${snapshot.exerciseId}:${snapshot.field}`, snapshot)
  }
  if (!latestByTarget.size) return template

  return {
    ...template,
    exercises: template.exercises.map((exercise) => {
      const baseExerciseId = exercise.id.replace(`adaptive-${planVersion}-`, "")
      const setsSnapshot = latestByTarget.get(`${baseExerciseId}:working_sets`)
      const loadSnapshot = latestByTarget.get(`${baseExerciseId}:load_kg`)
      let sets = exercise.sets.map((set) => ({ ...set }))
      if (setsSnapshot && typeof setsSnapshot.value === "number" && Number.isInteger(setsSnapshot.value) && setsSnapshot.value >= 1 && setsSnapshot.value <= 20) {
        const target = setsSnapshot.value
        if (target < sets.length) sets = sets.slice(0, target)
        else if (target > sets.length && sets.length) {
          const seed = sets.at(-1)!
          sets = [...sets, ...Array.from({ length: target - sets.length }, (_, index) => ({ ...seed, id: `${exercise.id}-adapted-set-${sets.length + index + 1}`, done: false }))]
        }
      }
      if (loadSnapshot && typeof loadSnapshot.value === "number" && Number.isFinite(loadSnapshot.value) && loadSnapshot.value > 0 && loadSnapshot.value <= 1000) {
        sets = sets.map((set) => ({ ...set, weight: loadSnapshot.value as number }))
      }
      return { ...exercise, sets }
    }),
  }
}

export async function startSessionFromAdaptivePlan(
  context: AuthenticatedRequest,
  input: z.infer<typeof adaptiveTrainingSessionStartSchema>,
  requestId: string,
  environment: TrainingEnvironment,
) {
  const admin = getSupabaseAdmin()
  if (!admin) return { error: "service_unavailable" as const, status: 503 }
  const planResult = await admin
    .from("training_plan_versions")
    .select("id,output_snapshot")
    .eq("user_id", context.user.id)
    .eq("environment_key", environment)
    .eq("status", "active")
    .maybeSingle()
  if (planResult.error) return { error: "adaptive_training_unavailable" as const, status: 503 }
  if (!planResult.data) return { error: "adaptive_training_plan_not_found" as const, status: 404 }

  let plan: AdaptiveTrainingPlan
  try { plan = adaptiveTrainingPlanFromSnapshot(planResult.data.output_snapshot) }
  catch { return { error: "adaptive_training_contract_invalid" as const, status: 503 } }
  if (plan.id !== input.planId) return { error: "adaptive_training_plan_stale" as const, status: 409 }
  const session = plan.sessions.find((item) => item.id === input.sessionId)
  if (!session) return { error: "adaptive_training_session_not_found" as const, status: 404 }

  const baseTemplate = adaptiveTrainingSessionToTemplate({ userId: context.user.id, plan, session })
  const adaptationResult = await admin
    .from("training_adaptation_events")
    .select("id,canonical_event_type,canonical_status,applied_after_snapshot,parent_event_id,created_at")
    .eq("user_id", context.user.id)
    .eq("environment_key", environment)
    .eq("training_plan_id", planResult.data.id)
    .eq("plan_version", plan.version)
    .eq("session_id", session.id)
    .eq("schema_version", TRAINING_ADAPTATION_EVENT_SCHEMA_VERSION)
    .in("canonical_status", ["applied", "reverted"])
    .order("created_at", { ascending: true })
  if (adaptationResult.error && !isMissingTrainingAdaptationRuntime(adaptationResult.error)) {
    return { error: "adaptive_training_adaptation_failed" as const, status: 503 }
  }
  const template = applyStoredTrainingAdaptations(baseTemplate, plan.version, (adaptationResult.data ?? []) as StoredTrainingAdaptation[])
  const templateResult = await context.supabase
    .from("workout_templates")
    .upsert(templateToRow(context.user.id, template))
    .select("id")
    .single()
  if (templateResult.error) return { error: "adaptive_training_template_failed" as const, status: 500 }
  // Adaptive sessions always pass through the canonical server-side recovery and
  // safety snapshot. A ready or missing state is a no-op; reduced recovery only
  // changes this workout instance and never rewrites the stored plan.
  return startSessionFromTemplate(context, { templateId: template.id, recoverySnapshot: {}, adjusted: true }, requestId)
}

function trainingAdaptationSnapshot(value: unknown): TrainingAdaptationSnapshot | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null
  const snapshot = value as Partial<TrainingAdaptationSnapshot>
  if (typeof snapshot.sessionId !== "string" || (typeof snapshot.exerciseId !== "string" && snapshot.exerciseId !== null)) return null
  if (!["working_sets", "load_kg", "exercise", "rest_seconds", "duration_minutes", "review"].includes(String(snapshot.field))) return null
  if (typeof snapshot.value !== "number" && typeof snapshot.value !== "string" && snapshot.value !== null) return null
  if (typeof snapshot.totalSessionSets !== "number" && snapshot.totalSessionSets !== null) return null
  return snapshot as TrainingAdaptationSnapshot
}

function isMissingTrainingAdaptationRuntime(error: unknown) {
  const code = String((error as { code?: unknown } | null)?.code ?? "")
  const message = String((error as { message?: unknown } | null)?.message ?? "")
  return code === "42703" || code === "42P01" || /canonical_event_type|training_adaptation_events/i.test(message) && /does not exist|schema cache/i.test(message)
}

export async function updateWorkoutSession(context: AuthenticatedRequest, id: string, input: z.infer<typeof sessionUpdateSchema>, requestId?: string) {
  return updateWorkoutSessionAttempt(context, id, input, requestId, 0)
}

type WorkoutUpdateResult =
  | { error: string; status: number }
  | { workout: WorkoutSession; intelligence?: unknown; replanFailures?: unknown[]; replayed?: boolean; staleIgnored?: boolean }

async function updateWorkoutSessionAttempt(context: AuthenticatedRequest, id: string, input: z.infer<typeof sessionUpdateSchema>, requestId: string | undefined, attempt: number): Promise<WorkoutUpdateResult> {
  const currentResult = await context.supabase.from("workouts").select("*").eq("id", id).eq("user_id", context.user.id).maybeSingle()
  if (currentResult.error) return { error: "session_update_failed" as const, status: 500 }
  if (!currentResult.data) return { error: "session_not_found" as const, status: 404 }

  const mutationId = requestId ?? crypto.randomUUID()
  const disposition = classifyWorkoutMutation(currentResult.data, input, mutationId)
  if (disposition !== "apply") {
    return {
      workout: rowToWorkout(currentResult.data),
      replayed: disposition === "replay",
      staleIgnored: disposition === "stale",
    }
  }

  const now = new Date().toISOString()
  const values: Record<string, unknown> = { updated_at: now }
  if (input.status) {
    values.status = input.status
    values.completed = input.status === "completed"
    if (input.status === "paused") values.paused_at = input.pausedAt ?? now
    if (input.status === "active") values.paused_at = null
    if (input.status === "completed" || input.status === "canceled") values.ended_at = input.endedAt ?? now
  }
  if (input.progress !== undefined) values.progress = input.progress
  if (input.exercises) values.exercises = normalizeExercises(input.exercises, "session")
  if (input.elapsedSeconds !== undefined) values.elapsed_seconds = input.elapsedSeconds
  values.metrics = {
    ...recordValue(currentResult.data.metrics),
    ...(input.metrics ? normalizeMetrics(input.metrics, input.elapsedSeconds) : {}),
    ...(input.elapsedSeconds !== undefined ? { durationSeconds: input.elapsedSeconds } : {}),
    ...(input.techniqueFeedback !== undefined ? { _kryvioTechniqueFeedback: input.techniqueFeedback } : {}),
    ...(input.movementConcern !== undefined ? { _kryvioMovementConcern: input.movementConcern } : {}),
    _kryvioMutationId: mutationId,
    _kryvioMutationAt: input.mutationCreatedAt ?? now,
  }

  let updateQuery = context.supabase.from("workouts").update(values).eq("id", id).eq("user_id", context.user.id)
  if (currentResult.data.updated_at) updateQuery = updateQuery.eq("updated_at", currentResult.data.updated_at)
  const result = await updateQuery.select("*").maybeSingle()
  if (result.error) return { error: "session_update_failed" as const, status: 500 }
  if (!result.data && attempt < 1) return updateWorkoutSessionAttempt(context, id, input, requestId, attempt + 1)
  if (!result.data) return { error: "session_update_conflict" as const, status: 409 }
  if (input.status === "completed") {
    const operationContext = { ...context, timeZone: input.timezone ?? context.timeZone }
    const dateKey = input.completedDayKey ?? dayKeyAt(input.endedAt ?? now, operationContext.timeZone)
    await getSupabaseAdmin()?.from("daily_decisions").update({ completed_at: now }).eq("user_id", context.user.id).eq("date_key", dateKey).in("action", ["training", "recovery"])
    const replan = requestId ? await runLiveReplan(operationContext, "workout_finished", requestId, dateKey) : null
    await context.supabase.from("user_events").upsert({ id: `v36-${context.user.id}-${dateKey}-api-workout_completed`, user_id: context.user.id, event_type: "workout_completed", title: "workout_completed", payload: { platform: "api" } }, { onConflict: "id", ignoreDuplicates: true })
    return { workout: rowToWorkout(result.data), intelligence: replan?.intelligence ?? null, replanFailures: replan?.failures ?? [] }
  }
  return { workout: rowToWorkout(result.data) }
}

type ExerciseInput = z.infer<typeof exerciseSchema> | Exercise
type ExerciseSetInput = z.infer<typeof exerciseSetSchema> | ExerciseSet

function normalizeExercises(exercises: ExerciseInput[], prefix: string): Exercise[] {
  return exercises.map((exercise, exerciseIndex) => ({
    id: exercise.id || `${prefix}-exercise-${crypto.randomUUID()}`,
    name: exercise.name,
    muscle: exercise.muscle || "General",
    equipment: exercise.equipment || "Mixed",
    prKg: Number(exercise.prKg || 0),
    sets: exercise.sets.map((set, setIndex) => normalizeSet(set, `${prefix}-set-${exerciseIndex}-${setIndex}`)),
  }))
}

function normalizeSet(set: ExerciseSetInput, fallbackId: string): ExerciseSet {
  return {
    id: set.id || fallbackId,
    weight: Number(set.weight || 0),
    reps: Number(set.reps || 0),
    rpe: Number(set.rpe || 7),
    done: Boolean(set.done),
  }
}

function normalizeMetrics(metrics: Record<string, unknown>, elapsedSeconds?: number): ActivityMetrics {
  return {
    ...metrics,
    durationSeconds: Number(metrics.durationSeconds ?? elapsedSeconds ?? 0),
  } as ActivityMetrics
}

function recordValue(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {}
}

function dateValue(value: unknown) {
  if (typeof value !== "string") return null
  const parsed = Date.parse(value)
  return Number.isFinite(parsed) ? parsed : null
}

function adjustedDuration(durationMin: number, snapshot: Record<string, unknown>) {
  const band = String(snapshot.band || "")
  const safetyDisposition = String(snapshot.safetyDisposition || "clear")
  const factor = safetyDisposition === "modify" ? 0.8 : band === "recovery" ? 0.65 : band === "balanced" ? 0.85 : 1
  return Math.max(8, Math.round(durationMin * factor))
}

function adjustExercisesForRecovery(exercises: Exercise[], snapshot: Record<string, unknown>) {
  const band = String(snapshot.band || "")
  const factor = band === "recovery" ? 0.65 : band === "balanced" ? 0.85 : 1
  const normalized = normalizeExercises(exercises, "session")
  const excludedRegions = Array.isArray(snapshot.excludedBodyRegions) ? snapshot.excludedBodyRegions : []
  const filtered = filterExercisesForBodyConcerns(normalized, excludedRegions as Parameters<typeof filterExercisesForBodyConcerns>[1]).included
  return filtered.map((exercise) => ({
    ...exercise,
    sets: exercise.sets
      .slice(0, Math.max(1, Math.ceil(exercise.sets.length * factor)))
      .map((set) => ({ ...set, rpe: Math.min(set.rpe, band === "recovery" ? 7 : 8) })),
  }))
}

function normalizeActivityType(value: unknown): ActivityType {
  return value === "run" || value === "ride" || value === "mobility" || value === "cardio" ? value : "strength"
}

function normalizeWorkoutType(value: unknown, activityType?: unknown): WorkoutTemplate["type"] {
  if (value === "Push" || value === "Pull" || value === "Legs" || value === "Full Body" || value === "Upper" || value === "Lower" || value === "Cardio" || value === "Mobility") return value
  return activityType === "mobility" ? "Mobility" : activityType === "run" || activityType === "ride" || activityType === "cardio" ? "Cardio" : "Full Body"
}

function normalizeStatus(value: unknown, completed?: unknown): WorkoutSessionStatus {
  if (value === "planned" || value === "active" || value === "paused" || value === "completed" || value === "canceled") return value
  return completed ? "completed" : "planned"
}

function workoutTypeForAdaptiveSession(session: AdaptiveTrainingSession): WorkoutTemplate["type"] {
  if (session.nameKey === "push") return "Push"
  if (session.nameKey === "pull") return "Pull"
  if (session.nameKey === "legs" || session.nameKey.startsWith("lower")) return "Legs"
  if (session.nameKey.startsWith("upper")) return "Upper"
  return "Full Body"
}
