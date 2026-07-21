import { describe, expect, it, vi } from "vitest"
import { OfflineQueue, OFFLINE_QUEUE_LEGACY_KEY, OFFLINE_QUEUE_MIGRATION_EVENTS_KEY, type OfflineQueueScope } from "./offline-queue"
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
})
