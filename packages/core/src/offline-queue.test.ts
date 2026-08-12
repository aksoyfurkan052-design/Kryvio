import { describe, expect, it, vi } from "vitest"
import { OfflineExecutionError, OfflineQueue, OFFLINE_QUEUE_LEGACY_KEY, OFFLINE_QUEUE_MIGRATION_EVENTS_KEY, type OfflineQueueScope } from "./offline-queue"
import type { KryvioRepository, StoragePort } from "./contracts"

type MemoryStorage = StoragePort & { values: Map<string, string> }

function memoryStorage(initial: Record<string, string> = {}): MemoryStorage {
  const values = new Map(Object.entries(initial))
  return {
    values,
    get: async (key) => values.get(key) ?? null,
    set: async (key, value) => { values.set(key, value) },
    remove: async (key) => { values.delete(key) },
  }
}

const ownerA: OfflineQueueScope = { userId: "user-a", environment: "https://preview.kryvio.app", projectId: "project-a" }
const ownerB: OfflineQueueScope = { userId: "user-b", environment: "https://preview.kryvio.app", projectId: "project-a" }
const productionA: OfflineQueueScope = { userId: "user-a", environment: "https://kryvio.app", projectId: "project-a" }

function mealDraft(calories = 200) {
  return {
    id: "meal-1",
    operationType: "meal_upsert" as const,
    payload: { calories },
    idempotencyKey: "meal-1-confirm",
    createdAt: "2026-07-19T08:00:00.000Z",
  }
}

describe("OfflineQueue account isolation", () => {
  it("keeps account A operations invisible to account B", async () => {
    const storage = memoryStorage()
    await new OfflineQueue(storage, ownerA).enqueue(mealDraft())

    expect(await new OfflineQueue(storage, ownerB).list()).toEqual([])
    expect(await new OfflineQueue(storage, ownerA).list()).toHaveLength(1)
  })

  it("does not execute an operation when the explicit flush owner differs", async () => {
    const storage = memoryStorage()
    const queue = new OfflineQueue(storage, ownerA)
    await queue.enqueue(mealDraft())
    const execute = vi.fn(async () => undefined)

    const result = await queue.flush({ execute } as unknown as KryvioRepository, "account-b-token", ownerB)

    expect(result).toMatchObject({ completed: 0, pending: 1, blocked: "owner_mismatch" })
    expect(execute).not.toHaveBeenCalled()
  })

  it("isolates the same account between preview and production", async () => {
    const storage = memoryStorage()
    await new OfflineQueue(storage, ownerA).enqueue(mealDraft())

    expect(await new OfflineQueue(storage, productionA).list()).toEqual([])
  })

  it("discards an ownerless legacy queue and records only a safe migration event", async () => {
    const storage = memoryStorage({
      [OFFLINE_QUEUE_LEGACY_KEY]: JSON.stringify([{ id: "legacy", kind: "meal_upsert", payload: { private: "must-not-migrate" } }]),
    })

    expect(await new OfflineQueue(storage, ownerA).list()).toEqual([])
    expect(storage.values.has(OFFLINE_QUEUE_LEGACY_KEY)).toBe(false)
    const events = JSON.parse(storage.values.get(OFFLINE_QUEUE_MIGRATION_EVENTS_KEY) || "[]")
    expect(events).toEqual([expect.objectContaining({ type: "legacy_queue_discarded", discardedCount: 1 })])
    expect(JSON.stringify(events)).not.toContain("must-not-migrate")
  })
})

describe("OfflineQueue reliability", () => {
  it("deduplicates concurrent writes by idempotency key and survives process restart", async () => {
    const storage = memoryStorage()
    const queue = new OfflineQueue(storage, ownerA)

    await Promise.all([queue.enqueue(mealDraft(200)), queue.enqueue(mealDraft(250))])

    const restarted = new OfflineQueue(storage, ownerA)
    const items = await restarted.list()
    expect(items).toHaveLength(1)
    expect(items[0]).toMatchObject({ userId: ownerA.userId, environment: ownerA.environment, projectId: ownerA.projectId, schemaVersion: 2, idempotencyKey: "meal-1-confirm", operationType: "meal_upsert" })
    expect([200, 250]).toContain((items[0].payload as { calories: number }).calories)
  })

  it("retains a failed operation without persisting a sensitive exception message", async () => {
    const storage = memoryStorage()
    const queue = new OfflineQueue(storage, ownerA, { now: () => new Date("2026-07-19T09:00:00.000Z") })
    await queue.enqueue(mealDraft())
    const repository = { execute: async () => { throw new Error("private meal payload leaked") } } as unknown as KryvioRepository

    expect((await queue.flush(repository, "token", ownerA)).pending).toBe(1)
    expect((await queue.list())[0]).toMatchObject({ retryCount: 1, lastError: "retry_failed" })
    expect(JSON.stringify([...storage.values.values()])).not.toContain("private meal payload leaked")
  })

  it("keeps one idempotent supplement status per routine and day", async () => {
    const queue = new OfflineQueue(memoryStorage(), ownerA)
    const base = { id: "supplement:routine-1:2026-07-19", operationType: "supplement_log" as const, createdAt: "2026-07-19T08:00:00.000Z" }
    await queue.enqueue({ ...base, idempotencyKey: "first-request", payload: { status: "taken" } })
    await queue.enqueue({ ...base, idempotencyKey: "changed-status-request", payload: { status: "skipped" } })

    const items = await queue.list()
    expect(items).toHaveLength(1)
    expect(items[0].payload).toEqual({ status: "skipped" })
    expect(items[0].idempotencyKey).toBe("changed-status-request")
  })

  it("keeps only the latest check-in snapshot for the same account and local day", async () => {
    const queue = new OfflineQueue(memoryStorage(), ownerA)
    const base = { id: "checkin:2026-07-19", operationType: "check_in_upsert" as const, createdAt: "2026-07-19T08:00:00.000Z" }
    await queue.enqueue({ ...base, idempotencyKey: "morning-request", payload: { body: { dateKey: "2026-07-19", energy: 2 } } })
    await queue.enqueue({ ...base, idempotencyKey: "updated-request", payload: { body: { dateKey: "2026-07-19", energy: 4 } } })

    const items = await queue.list()
    expect(items).toHaveLength(1)
    expect(items[0]).toMatchObject({
      operationType: "check_in_upsert",
      userId: ownerA.userId,
      idempotencyKey: "updated-request",
      payload: { body: { dateKey: "2026-07-19", energy: 4 } },
    })
  })

  it("keeps the original check-in day across restart and replays concurrent reconnects exactly once", async () => {
    const storage = memoryStorage()
    const dayN = new OfflineQueue(storage, ownerA, { now: () => new Date("2026-07-27T21:58:00.000Z") })
    await dayN.enqueue({
      id: "checkin:2026-07-27",
      operationType: "check_in_upsert",
      idempotencyKey: "day-n-request",
      createdAt: "2026-07-27T21:58:00.000Z",
      payload: { body: { dateKey: "2026-07-27", energy: 3 }, idempotencyKey: "day-n-request", timezone: "Europe/Vienna" },
    })

    const afterRollover = new OfflineQueue(storage, ownerA, { now: () => new Date("2026-07-28T00:02:00.000Z") })
    expect((await afterRollover.list())[0]).toMatchObject({
      id: "checkin:2026-07-27",
      payload: { body: { dateKey: "2026-07-27" } },
    })
    const execute = vi.fn(async () => ({ ok: true }))
    const repository = { execute } as unknown as KryvioRepository
    const [first, second] = await Promise.all([
      afterRollover.flush(repository, "token", ownerA),
      afterRollover.flush(repository, "token", ownerA),
    ])

    expect(first.completed + second.completed).toBe(1)
    expect(execute).toHaveBeenCalledTimes(1)
    expect(await afterRollover.list()).toEqual([])
  })

  it("does not let an older workout draft replace a queued completion", async () => {
    const queue = new OfflineQueue(memoryStorage(), ownerA)
    const base = { id: "workout:session-1", operationType: "workout_update" as const }
    await queue.enqueue({
      ...base,
      idempotencyKey: "finish-request",
      createdAt: "2026-07-19T08:00:02.000Z",
      payload: {
        id: "session-1",
        idempotencyKey: "finish-request",
        body: { status: "completed", mutationCreatedAt: "2026-07-19T08:00:02.000Z" },
      },
    })
    await queue.enqueue({
      ...base,
      idempotencyKey: "late-autosave-request",
      createdAt: "2026-07-19T08:00:01.000Z",
      payload: {
        id: "session-1",
        idempotencyKey: "late-autosave-request",
        body: { status: "active", mutationCreatedAt: "2026-07-19T08:00:01.000Z" },
      },
    })

    const items = await queue.list()
    expect(items).toHaveLength(1)
    expect(items[0]).toMatchObject({
      idempotencyKey: "finish-request",
      payload: { body: { status: "completed", mutationCreatedAt: "2026-07-19T08:00:02.000Z" } },
    })
  })

  it("persists one versioned adaptation resolution and isolates it by account", async () => {
    const storage = memoryStorage()
    const queue = new OfflineQueue(storage, ownerA)
    await queue.enqueue({
      id: "training-adaptation:workout-1:review-v1",
      operationType: "training_adaptation_resolve",
      idempotencyKey: "adaptation-request-1",
      payload: {
        body: { workoutId: "workout-1", reviewVersion: "a".repeat(64), resolution: "accepted" },
        idempotencyKey: "adaptation-request-1",
      },
    })

    expect(await new OfflineQueue(storage, ownerA).list()).toEqual([
      expect.objectContaining({ operationType: "training_adaptation_resolve", idempotencyKey: "adaptation-request-1" }),
    ])
    expect(await new OfflineQueue(storage, ownerB).list()).toEqual([])
  })

  it("replays an adaptation resolution exactly once across concurrent reconnects", async () => {
    const storage = memoryStorage()
    const queue = new OfflineQueue(storage, ownerA)
    await queue.enqueue({
      id: "training-adaptation:workout-1:review-v1",
      operationType: "training_adaptation_resolve",
      idempotencyKey: "adaptation-request-1",
      payload: { body: { workoutId: "workout-1", reviewVersion: "b".repeat(64), resolution: "recorded" } },
    })
    const execute = vi.fn(async () => ({ event: { id: "event-1" } }))
    const repository = { execute } as unknown as KryvioRepository
    const [first, second] = await Promise.all([
      queue.flush(repository, "token", ownerA),
      queue.flush(repository, "token", ownerA),
    ])

    expect(first.completed + second.completed).toBe(1)
    expect(execute).toHaveBeenCalledTimes(1)
    expect(await queue.list()).toEqual([])
  })

  it("persists an intelligence confirmation and replays it exactly once after restart", async () => {
    const storage = memoryStorage()
    const draft = {
      id: "intelligence-confirmation:decision-1",
      operationType: "intelligence_confirmation" as const,
      idempotencyKey: "confirmation-request-1",
      createdAt: "2026-08-08T08:00:00.000Z",
      payload: { decisionId: "decision-1", body: { requestId: "confirmation-request-1", expectedDecisionVersion: 2, mode: "confirm" } },
    }
    await new OfflineQueue(storage, ownerA).enqueue(draft)
    const restarted = new OfflineQueue(storage, ownerA)
    const execute = vi.fn(async () => ({ result: { status: "applied", replayed: false } }))
    const repository = { execute } as unknown as KryvioRepository

    const [first, second] = await Promise.all([
      restarted.flush(repository, "token", ownerA),
      restarted.flush(repository, "token", ownerA),
    ])

    expect(first.completed + second.completed).toBe(1)
    expect(execute).toHaveBeenCalledTimes(1)
    expect(await restarted.list()).toEqual([])
    expect(await new OfflineQueue(storage, ownerB).list()).toEqual([])
  })

  it("keeps terminal confirmation failures bounded and does not retry them", async () => {
    const queue = new OfflineQueue(memoryStorage(), ownerA)
    await queue.enqueue({
      id: "intelligence-confirmation:decision-1",
      operationType: "intelligence_confirmation",
      idempotencyKey: "confirmation-request-1",
      payload: { decisionId: "decision-1" },
    })
    const execute = vi.fn(async () => { throw new OfflineExecutionError("safety_blocked", false) })
    const repository = { execute } as unknown as KryvioRepository

    expect(await queue.flush(repository, "token", ownerA)).toMatchObject({ completed: 0, pending: 1, terminal: 1 })
    expect(await queue.flush(repository, "token", ownerA)).toMatchObject({ completed: 0, pending: 1, terminal: 1 })
    expect(execute).toHaveBeenCalledTimes(1)
    expect((await queue.list())[0]).toMatchObject({ lastError: "safety_blocked", nextRetryAt: null })
  })

  it("stops retryable confirmation delivery after five attempts", async () => {
    let now = new Date("2026-08-08T08:00:00.000Z")
    const queue = new OfflineQueue(memoryStorage(), ownerA, { now: () => now })
    await queue.enqueue({
      id: "intelligence-confirmation:decision-1",
      operationType: "intelligence_confirmation",
      idempotencyKey: "confirmation-request-1",
      payload: { decisionId: "decision-1" },
    })
    const execute = vi.fn(async () => { throw new OfflineExecutionError("retry_failed", true) })
    const repository = { execute } as unknown as KryvioRepository
    for (let attempt = 0; attempt < 5; attempt += 1) {
      await queue.flush(repository, "token", ownerA)
      now = new Date(now.getTime() + 2 * 60 * 60 * 1000)
    }

    expect(execute).toHaveBeenCalledTimes(5)
    expect((await queue.list())[0]).toMatchObject({ retryCount: 5, lastError: "retry_exhausted", nextRetryAt: null })
    await queue.flush(repository, "token", ownerA)
    expect(execute).toHaveBeenCalledTimes(5)
  })
})
