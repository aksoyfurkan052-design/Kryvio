import { OfflineQueue, runtimeTimeZone, type KryvioRepository, type OfflineOperation, type OfflineOperationDraft } from "@kryvio/core"
import type { Session } from "@supabase/supabase-js"
import { platformCapabilities } from "./platform"
import { apiBase } from "./runtime"
import { currentAccountStorageScope } from "./accountScope"
import { normalizeWorkoutOperationPayload } from "./workoutOffline"

const repository: KryvioRepository = {
  async bootstrap() { throw new Error("not_supported") },
  async execute(operation, accessToken) {
    if (operation.operationType === "meal_upsert") {
      const payload = operation.payload as { body: Record<string, unknown>; idempotencyKey: string }
      const response = await fetch(`${apiBase()}/api/meals/confirm`, { method: "POST", headers: operationHeaders(accessToken, operation.idempotencyKey, payload.body), body: JSON.stringify(payload.body) })
      const value = await response.json().catch(() => null)
      if (!response.ok) throw new Error(value?.error || "meal_save_failed")
      return value
    }
    if (operation.operationType === "workout_update") {
      const payload = normalizeWorkoutOperationPayload(operation.payload, {
        id: operation.id,
        idempotencyKey: operation.idempotencyKey,
        createdAt: operation.createdAt,
      })
      const response = await fetch(`${apiBase()}/api/workouts/sessions/${encodeURIComponent(payload.id)}`, { method: "PATCH", headers: operationHeaders(accessToken, operation.idempotencyKey, payload.body), body: JSON.stringify(payload.body) })
      const value = await response.json().catch(() => null)
      if (!response.ok) throw new Error(value?.error || "session_update_failed")
      return value
    }
    if (operation.operationType === "supplement_log") {
      const payload = operation.payload as { routineId: string; body: Record<string, unknown>; idempotencyKey: string }
      const response = await fetch(`${apiBase()}/api/supplements/${encodeURIComponent(payload.routineId)}/log`, { method: "POST", headers: operationHeaders(accessToken, operation.idempotencyKey, payload.body), body: JSON.stringify(payload.body) })
      const value = await response.json().catch(() => null)
      if (!response.ok) throw new Error(value?.error || "supplement_log_failed")
      return value
    }
    if (operation.operationType === "check_in_upsert") {
      const payload = operation.payload as { body: Record<string, unknown>; idempotencyKey: string; timezone: string }
      const response = await fetch(`${apiBase()}/api/daily-loop/check-in`, {
        method: "POST",
        headers: operationHeaders(accessToken, operation.idempotencyKey, { timezone: payload.timezone }),
        body: JSON.stringify(payload.body),
      })
      const value = await response.json().catch(() => null)
      if (!response.ok) throw new Error(value?.error || "check_in_failed")
      return value
    }
    throw new Error("unsupported_operation")
  },
}

function operationHeaders(accessToken: string, idempotencyKey: string, body: Record<string, unknown>) {
  const timeZone = typeof body.timezone === "string" && body.timezone ? body.timezone : runtimeTimeZone()
  return { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json", "Idempotency-Key": idempotencyKey, "X-Kryvio-Timezone": timeZone }
}

type ActiveSession = Pick<Session, "access_token" | "user">

function queueFor(userId: string) {
  return new OfflineQueue(platformCapabilities.storage, currentAccountStorageScope(userId))
}

export async function persistOrQueue(operation: OfflineOperationDraft, session: ActiveSession) {
  const scope = currentAccountStorageScope(session.user.id)
  const queue = new OfflineQueue(platformCapabilities.storage, scope)
  const executable: OfflineOperation = {
    ...operation,
    userId: scope.userId,
    environment: scope.environment,
    projectId: scope.projectId,
    schemaVersion: 2,
    createdAt: operation.createdAt ?? new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    retryCount: 0,
    lastError: null,
    nextRetryAt: null,
  }
  try {
    const value = await repository.execute(executable, session.access_token)
    return { queued: false, value }
  } catch (error) {
    if (!isRetryable(error)) throw error
    await queue.enqueue(operation)
    return { queued: true }
  }
}

export async function flushOfflineOperations(session: ActiveSession) {
  const scope = currentAccountStorageScope(session.user.id)
  return new OfflineQueue(platformCapabilities.storage, scope).flush(repository, session.access_token, scope)
}

export async function pendingOfflineOperations(userId: string) {
  return (await queueFor(userId).list()).length
}

export async function offlineOperationDiagnostics(userId: string) {
  const scope = currentAccountStorageScope(userId)
  const operations = await queueFor(userId).list()
  return {
    count: operations.length,
    operations: operations.map((operation) => {
      const payload = recordValue(operation.payload)
      const body = recordValue(payload.body)
      const dayKey = typeof body.dateKey === "string"
        ? body.dateKey
        : typeof body.completedDayKey === "string"
          ? body.completedDayKey
          : null
      return {
        operationType: operation.operationType,
        ownerScopeMatches: operation.userId === scope.userId,
        environmentScopeMatches: operation.environment === scope.environment,
        projectScopeMatches: operation.projectId === scope.projectId,
        idempotencyKeyPresent: Boolean(operation.idempotencyKey),
        dayKey,
        retryCount: operation.retryCount,
        terminal: operation.lastError === null && operation.nextRetryAt === null ? "pending" as const : "retry_pending" as const,
      }
    }),
  }
}

export async function clearOfflineOperations(userId: string) {
  await queueFor(userId).clear()
}

function isRetryable(error: unknown) {
  if (typeof navigator !== "undefined" && !navigator.onLine) return true
  const message = error instanceof Error ? error.message : String(error)
  return /fetch|network|timeout|offline|failed to send/i.test(message)
}

function recordValue(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {}
}
