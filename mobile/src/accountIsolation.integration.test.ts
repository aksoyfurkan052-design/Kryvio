import { describe, expect, it, vi } from "vitest"
import { OfflineQueue, type KryvioRepository, type StoragePort } from "@kryvio/core"
import { executeAtomicLogout } from "./logoutController"

function memoryStorage(): StoragePort {
  const values = new Map<string, string>()
  return { get: async (key) => values.get(key) ?? null, set: async (key, value) => { values.set(key, value) }, remove: async (key) => { values.delete(key) } }
}

const accountA = { userId: "user-a", environment: "https://preview.kryvio.app", projectId: "project-a" }
const accountB = { userId: "user-b", environment: "https://preview.kryvio.app", projectId: "project-a" }

describe("account switch isolation", () => {
  it("never sends account A work with account B credentials, even when logout cleanup fails", async () => {
    const storage = memoryStorage()
    const queueA = new OfflineQueue(storage, accountA)
    await queueA.enqueue({ id: "meal-a", operationType: "meal_upsert", idempotencyKey: "meal-a-request", payload: { private: "account-a" } })
    await executeAtomicLogout({
      invalidateMemory: () => undefined,
      stopAuthRefresh: () => undefined,
      clearOfflineQueue: async () => { throw new Error("simulated cleanup failure") },
      clearHealthRetries: async () => undefined,
      clearAccountPreferences: async () => undefined,
      cancelMorningBriefing: async () => undefined,
      cancelSupplementReminders: async () => undefined,
      clearTemporaryFiles: async () => undefined,
      signOutRemote: async () => undefined,
      signOutLocal: async () => undefined,
    })
    const execute = vi.fn(async () => undefined)

    const queueB = new OfflineQueue(storage, accountB)
    expect(await queueB.list()).toEqual([])
    expect(await queueB.flush({ execute } as unknown as KryvioRepository, "account-b-token", accountB)).toMatchObject({ completed: 0, pending: 0 })
    expect(execute).not.toHaveBeenCalled()
    expect(await queueA.list()).toHaveLength(1)
  })
})
