import { OfflineExecutionError, OfflineQueue, runtimeTimeZone, type KryvioRepository, type OfflineOperation, type OfflineOperationDraft } from "@kryvio/core"
import type { Session } from "@supabase/supabase-js"
import { platformCapabilities } from "./platform"
import { apiBase } from "./runtime"
import { currentAccountStorageScope } from "./accountScope"
import { normalizeWorkoutOperationPayload } from "./workoutOffline"
import { assertQueuedIntelligenceConfirmationIntegrity } from "./intelligenceConfirmationIntegrity"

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
    if (operation.operationType === "training_adaptation_resolve") {
      const payload = operation.payload as { body: Record<string, unknown>; idempotencyKey: string }
      const response = await fetch(`${apiBase()}/api/training/post-workout/resolve`, {
        method: "POST",
        headers: operationHeaders(accessToken, operation.idempotencyKey, payload.body),
        body: JSON.stringify(payload.body),
      })
      const value = await response.json().catch(() => null)
      if (!response.ok) throw new Error(value?.error || "training_adaptation_resolution_failed")
      return value
    }
    if (operation.operationType === "training_adaptation_revert") {
      const payload = operation.payload as { eventId: string; idempotencyKey: string }
      const response = await fetch(`${apiBase()}/api/training/adaptations/${encodeURIComponent(payload.eventId)}/revert`, {
        method: "POST",
        headers: operationHeaders(accessToken, operation.idempotencyKey, {}),
        body: "{}",
      })
      const value = await response.json().catch(() => null)
      if (!response.ok) throw new Error(value?.error || "training_adaptation_revert_failed")
      return value
    }
    if (operation.operationType === "intelligence_confirmation") {
      const payload = await assertQueuedIntelligenceConfirmationIntegrity(operation)
      const response = await fetch(`${apiBase()}/api/intelligence/v1/decisions/${encodeURIComponent(payload.decisionId)}/confirm`, {
        method: "POST",
        headers: operationHeaders(accessToken, operation.idempotencyKey, { timezone: payload.timezone }),
        body: JSON.stringify(payload.body),
      })
      const value = await response.json().catch(() => null) as { error?: string } | null
      if (!response.ok) throw offlineExecutionFailure(response.status, value?.error)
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

export async function pendingIntelligenceConfirmations(userId: string) {
  const operations = await queueFor(userId).list()
  return operations.flatMap((operation) => {
    if (operation.operationType !== "intelligence_confirmation") return []
    const payload = recordValue(operation.payload)
    const decisionId = typeof payload.decisionId === "string" ? payload.decisionId : ""
    if (!decisionId) return []
    return [{
      decisionId,
      state: operation.lastError && operation.nextRetryAt === null ? "terminal" as const : operation.lastError ? "retry_pending" as const : "pending" as const,
      error: operation.lastError,
    }]
  })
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
  if (error instanceof OfflineExecutionError) return error.retryable
  if (typeof navigator !== "undefined" && !navigator.onLine) return true
  const message = error instanceof Error ? error.message : String(error)
  return /fetch|network|timeout|offline|failed to send/i.test(message)
}

function offlineExecutionFailure(status: number, serverCode?: string) {
  if (status === 401 || (status === 403 && serverCode !== "safety_blocked")) return new OfflineExecutionError("unauthorized", false)
  if (serverCode === "expired") return new OfflineExecutionError("expired", false)
  if (serverCode === "stale" || serverCode === "already_applied") return new OfflineExecutionError("stale", false)
  if (serverCode === "safety_blocked") return new OfflineExecutionError("safety_blocked", false)
  if (serverCode === "invalid_request" || status === 400 || status === 404) return new OfflineExecutionError("invalid_request", false)
  if (status === 409) return new OfflineExecutionError("conflict", false)
  if (status === 408 || status === 425 || status === 429 || status >= 500) return new OfflineExecutionError("retry_failed", true)
  return new OfflineExecutionError("invalid_request", false)
}

function recordValue(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {}
}
