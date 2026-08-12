import type { KryvioRepository, OfflineOperation, OfflineOperationError, OfflineOperationType, StoragePort } from "./contracts"

export const OFFLINE_QUEUE_LEGACY_KEY = "kryvio-offline-operations-v1"
export const OFFLINE_QUEUE_MIGRATION_EVENTS_KEY = "kryvio-offline-migration-events-v1"
const OFFLINE_QUEUE_SCHEMA_VERSION = 2 as const
const MAX_QUEUE_ITEMS = 100
const MAX_MIGRATION_EVENTS = 20
const MAX_RETRY_ATTEMPTS = 5

export interface OfflineQueueScope {
  userId: string
  environment: string
  projectId: string
}

export interface OfflineOperationDraft<T = unknown> {
  id: string
  operationType: OfflineOperationType
  payload: T
  idempotencyKey: string
  createdAt?: string
}

export interface OfflineQueueOptions {
  now?: () => Date
}

export interface OfflineFlushResult {
  completed: number
  pending: number
  terminal?: number
  blocked?: "owner_mismatch"
}

export class OfflineExecutionError extends Error {
  constructor(public readonly code: OfflineOperationError, public readonly retryable: boolean) {
    super(code)
    this.name = "OfflineExecutionError"
  }
}

type MigrationEvent = {
  type: "legacy_queue_discarded"
  discardedCount: number
  recordedAt: string
}

const locks = new Map<string, Promise<void>>()

export class OfflineQueue {
  private readonly key: string
  private readonly now: () => Date

  constructor(
    private readonly storage: StoragePort,
    private readonly scope: OfflineQueueScope,
    options: OfflineQueueOptions = {},
  ) {
    assertScope(scope)
    this.key = queueKey(scope)
    this.now = options.now ?? (() => new Date())
  }

  async list(): Promise<OfflineOperation[]> {
    await this.discardOwnerlessLegacyQueue()
    return this.readCurrent()
  }

  async enqueue(operation: OfflineOperationDraft): Promise<number> {
    await this.discardOwnerlessLegacyQueue()
    return withLock(this.key, async () => {
      const current = await this.readCurrent()
      const timestamp = this.now().toISOString()
      const existing = current.find((item) => item.id === operation.id || item.idempotencyKey === operation.idempotencyKey)
      if (existing && staleWorkoutDraft(existing, operation)) return current.length
      const nextItem: OfflineOperation = {
        id: operation.id,
        userId: this.scope.userId,
        environment: this.scope.environment,
        projectId: this.scope.projectId,
        schemaVersion: OFFLINE_QUEUE_SCHEMA_VERSION,
        createdAt: existing?.createdAt ?? operation.createdAt ?? timestamp,
        updatedAt: timestamp,
        idempotencyKey: operation.idempotencyKey,
        operationType: operation.operationType,
        payload: operation.payload,
        retryCount: existing?.retryCount ?? 0,
        lastError: null,
        nextRetryAt: null,
      }
      const next = [...current.filter((item) => item.id !== operation.id && item.idempotencyKey !== operation.idempotencyKey), nextItem].slice(-MAX_QUEUE_ITEMS)
      await this.storage.set(this.key, JSON.stringify(next))
      return next.length
    })
  }

  async flush(repository: KryvioRepository, accessToken: string, activeScope: OfflineQueueScope): Promise<OfflineFlushResult> {
    if (!sameScope(this.scope, activeScope)) {
      return { completed: 0, pending: (await this.list()).length, blocked: "owner_mismatch" }
    }
    await this.discardOwnerlessLegacyQueue()
    return withLock(this.key, async () => {
      const current = await this.readCurrent()
      const pending: OfflineOperation[] = []
      let completed = 0
      let terminal = 0
      const now = this.now()
      for (const operation of current) {
        if (!belongsTo(operation, activeScope)) continue
        if (isTerminalError(operation.lastError) || operation.retryCount >= MAX_RETRY_ATTEMPTS) {
          pending.push(operation.retryCount >= MAX_RETRY_ATTEMPTS && operation.lastError === "retry_failed"
            ? { ...operation, lastError: "retry_exhausted", nextRetryAt: null }
            : operation)
          terminal += 1
          continue
        }
        if (operation.nextRetryAt && new Date(operation.nextRetryAt) > now) {
          pending.push(operation)
          continue
        }
        try {
          await repository.execute(operation, accessToken)
          completed += 1
        } catch (error) {
          const retryCount = operation.retryCount + 1
          const classified = error instanceof OfflineExecutionError ? error : new OfflineExecutionError("retry_failed", true)
          const exhausted = classified.retryable && retryCount >= MAX_RETRY_ATTEMPTS
          if (!classified.retryable || exhausted) {
            terminal += 1
            pending.push({
              ...operation,
              retryCount,
              lastError: exhausted ? "retry_exhausted" : classified.code,
              updatedAt: now.toISOString(),
              nextRetryAt: null,
            })
            continue
          }
          pending.push({
            ...operation,
            retryCount,
            lastError: classified.code,
            updatedAt: now.toISOString(),
            nextRetryAt: new Date(now.getTime() + retryDelayMs(retryCount)).toISOString(),
          })
        }
      }
      await this.storage.set(this.key, JSON.stringify(pending))
      return { completed, pending: pending.length, terminal }
    })
  }

  async clear(): Promise<void> {
    await this.discardOwnerlessLegacyQueue()
    await withLock(this.key, () => this.storage.remove(this.key))
  }

  private async readCurrent(): Promise<OfflineOperation[]> {
    const raw = await this.storage.get(this.key)
    if (!raw) return []
    try {
      const parsed: unknown = JSON.parse(raw)
      if (!Array.isArray(parsed)) return []
      return parsed.filter((item): item is OfflineOperation => validOperation(item) && belongsTo(item, this.scope))
    } catch {
      return []
    }
  }

  private async discardOwnerlessLegacyQueue(): Promise<void> {
    await withLock(OFFLINE_QUEUE_LEGACY_KEY, async () => {
      const raw = await this.storage.get(OFFLINE_QUEUE_LEGACY_KEY)
      if (!raw) return
      let discardedCount = 0
      try {
        const parsed: unknown = JSON.parse(raw)
        discardedCount = Array.isArray(parsed) ? parsed.length : 0
      } catch {
        discardedCount = 0
      }
      await this.storage.remove(OFFLINE_QUEUE_LEGACY_KEY)
      const events = await readMigrationEvents(this.storage)
      const event: MigrationEvent = { type: "legacy_queue_discarded", discardedCount, recordedAt: this.now().toISOString() }
      await this.storage.set(OFFLINE_QUEUE_MIGRATION_EVENTS_KEY, JSON.stringify([...events, event].slice(-MAX_MIGRATION_EVENTS)))
    })
  }
}

function validOperation(value: unknown): value is OfflineOperation {
  if (!value || typeof value !== "object") return false
  const item = value as Partial<OfflineOperation>
  return item.schemaVersion === OFFLINE_QUEUE_SCHEMA_VERSION
    && typeof item.id === "string"
    && typeof item.userId === "string"
    && typeof item.environment === "string"
    && typeof item.projectId === "string"
    && typeof item.createdAt === "string"
    && typeof item.updatedAt === "string"
    && typeof item.idempotencyKey === "string"
    && ["meal_upsert", "workout_update", "health_summary_upsert", "supplement_log", "check_in_upsert", "training_adaptation_resolve", "training_adaptation_revert", "intelligence_confirmation"].includes(String(item.operationType))
    && typeof item.retryCount === "number"
    && (item.lastError === null || ["retry_failed", "retry_exhausted", "unauthorized", "conflict", "expired", "stale", "safety_blocked", "invalid_request"].includes(String(item.lastError)))
    && (item.nextRetryAt === null || typeof item.nextRetryAt === "string")
}

function belongsTo(operation: OfflineOperation, scope: OfflineQueueScope) {
  return operation.userId === scope.userId && operation.environment === scope.environment && operation.projectId === scope.projectId
}

function staleWorkoutDraft(existing: OfflineOperation, incoming: OfflineOperationDraft) {
  if (existing.operationType !== "workout_update" || incoming.operationType !== "workout_update" || existing.id !== incoming.id) return false
  const existingBody = recordValue(recordValue(existing.payload).body)
  const incomingBody = recordValue(recordValue(incoming.payload).body)
  const existingStatus = String(existingBody.status || "")
  const incomingStatus = String(incomingBody.status || "")
  if (existingStatus === "completed" && incomingStatus !== "completed") return true
  const existingAt = Date.parse(String(existingBody.mutationCreatedAt || existing.createdAt))
  const incomingAt = Date.parse(String(incomingBody.mutationCreatedAt || incoming.createdAt || ""))
  return Number.isFinite(existingAt) && Number.isFinite(incomingAt) && incomingAt < existingAt
}

function recordValue(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {}
}

function sameScope(left: OfflineQueueScope, right: OfflineQueueScope) {
  return left.userId === right.userId && left.environment === right.environment && left.projectId === right.projectId
}

function assertScope(scope: OfflineQueueScope) {
  if (!scope.userId.trim() || !scope.environment.trim() || !scope.projectId.trim()) throw new Error("offline_queue_scope_required")
}

function queueKey(scope: OfflineQueueScope) {
  return `kryvio-offline-operations-v2:${namespaceHash(scope.environment)}:${namespaceHash(scope.projectId)}:${namespaceHash(scope.userId)}`
}

function namespaceHash(value: string) {
  let left = 2166136261
  let right = 2246822507
  for (let index = 0; index < value.length; index += 1) {
    const code = value.charCodeAt(index)
    left = Math.imul(left ^ code, 16777619)
    right = Math.imul(right ^ code, 3266489909)
  }
  return `${(left >>> 0).toString(16).padStart(8, "0")}${(right >>> 0).toString(16).padStart(8, "0")}`
}

function retryDelayMs(retryCount: number) {
  return Math.min(60 * 60 * 1000, 30_000 * (2 ** Math.max(0, retryCount - 1)))
}

function isTerminalError(value: OfflineOperationError | null) {
  return value !== null && value !== "retry_failed"
}

async function readMigrationEvents(storage: StoragePort): Promise<MigrationEvent[]> {
  try {
    const raw = await storage.get(OFFLINE_QUEUE_MIGRATION_EVENTS_KEY)
    const parsed: unknown = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed.filter((event): event is MigrationEvent => Boolean(event && typeof event === "object" && (event as MigrationEvent).type === "legacy_queue_discarded")) : []
  } catch {
    return []
  }
}

async function withLock<T>(key: string, work: () => Promise<T>): Promise<T> {
  const previous = locks.get(key) ?? Promise.resolve()
  let release = () => {}
  const current = new Promise<void>((resolve) => { release = resolve })
  const chain = previous.then(() => current)
  locks.set(key, chain)
  await previous
  try {
    return await work()
  } finally {
    release()
    if (locks.get(key) === chain) locks.delete(key)
  }
}
