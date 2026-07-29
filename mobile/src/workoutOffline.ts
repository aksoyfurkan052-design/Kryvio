import { dayKeyAt, runtimeTimeZone } from "@kryvio/core"
import type { WorkoutSession } from "../../lib/types"

type RecordValue = Record<string, unknown>

export type NormalizedWorkoutOperation = {
  id: string
  body: RecordValue
  idempotencyKey: string
}

export function workoutsWithQueuedCompletion(workouts: WorkoutSession[], queuedCompletion: WorkoutSession | null) {
  const serverCompleted = workouts.filter((workout) => workout.status === "completed")
  if (!queuedCompletion || serverCompleted.some((workout) => workout.id === queuedCompletion.id)) return serverCompleted
  return [queuedCompletion, ...serverCompleted]
}

export function activeWorkoutWithQueuedCompletion(workouts: WorkoutSession[], queuedCompletion: WorkoutSession | null) {
  return workouts.find((workout) => (workout.status === "active" || workout.status === "paused") && workout.id !== queuedCompletion?.id)
}

export function normalizeWorkoutOperationPayload(
  payloadValue: unknown,
  fallback: { id: string; idempotencyKey: string; createdAt: string },
): NormalizedWorkoutOperation {
  const payload = recordValue(payloadValue)
  const id = stringValue(payload.id) || fallback.id.replace(/^workout:/, "")
  const idempotencyKey = stringValue(payload.idempotencyKey) || fallback.idempotencyKey
  if (!id || !idempotencyKey) throw new Error("invalid_workout_operation")

  const currentBody = recordValue(payload.body)
  const legacyValues = recordValue(payload.values)
  const source = Object.keys(currentBody).length ? currentBody : legacyValues
  const timezone = stringValue(source.timezone) || stringValue(payload.timezone) || runtimeTimeZone()
  const endedAt = nullableString(source.endedAt ?? source.ended_at)
  const status = stringValue(source.status) || (source.completed === true ? "completed" : "")
  const completedDayKey = stringValue(source.completedDayKey ?? source.completed_day_key)
    || (status === "completed" ? dayKeyAt(endedAt || fallback.createdAt, timezone) : "")

  return {
    id,
    idempotencyKey,
    body: compactRecord({
      status: status || undefined,
      progress: source.progress,
      exercises: source.exercises,
      elapsedSeconds: source.elapsedSeconds ?? source.elapsed_seconds,
      metrics: source.metrics,
      mutationCreatedAt: stringValue(source.mutationCreatedAt ?? source.mutation_created_at) || fallback.createdAt,
      pausedAt: nullableString(source.pausedAt ?? source.paused_at),
      endedAt,
      completedDayKey: completedDayKey || undefined,
      timezone,
    }),
  }
}

function recordValue(value: unknown): RecordValue {
  return value && typeof value === "object" && !Array.isArray(value) ? value as RecordValue : {}
}

function stringValue(value: unknown) {
  return typeof value === "string" && value.trim() ? value.trim() : ""
}

function nullableString(value: unknown) {
  return value === null ? null : stringValue(value) || undefined
}

function compactRecord(value: RecordValue) {
  return Object.fromEntries(Object.entries(value).filter(([, item]) => item !== undefined))
}
