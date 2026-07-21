import { describe, expect, it } from "vitest"
import type { StoragePort } from "@kryvio/core"
import { HealthRetryStore, LEGACY_HEALTH_RETRY_KEY, LEGACY_WEIGHT_RETRY_KEY } from "./healthRetryStore"

function memoryStorage() {
  const values = new Map<string, string>()
  const storage: StoragePort = {
    get: async (key) => values.get(key) ?? null,
    set: async (key, value) => { values.set(key, value) },
    remove: async (key) => { values.delete(key) },
  }
  return { storage, values }
}

const accountA = { userId: "user-a", environment: "https://preview.kryvio.app", projectId: "project-a" }
const accountB = { userId: "user-b", environment: "https://preview.kryvio.app", projectId: "project-a" }
const productionA = { userId: "user-a", environment: "https://kryvio.app", projectId: "project-a" }

describe("HealthRetryStore", () => {
  it("restores only the current account after a process restart", async () => {
    const { storage } = memoryStorage()
    const firstProcess = new HealthRetryStore(storage, accountA)
    await firstProcess.writeHealth([{ dateKey: "2026-07-19", steps: 8_000 }])
    await firstProcess.writeWeights([{ measuredAt: "2026-07-19T08:00:00.000Z", weightKg: 80 }])

    const restarted = new HealthRetryStore(storage, accountA)
    expect(await restarted.readHealth()).toEqual([{ dateKey: "2026-07-19", steps: 8_000 }])
    expect(await restarted.readWeights()).toEqual([{ measuredAt: "2026-07-19T08:00:00.000Z", weightKg: 80 }])
    expect(await new HealthRetryStore(storage, accountB).readHealth()).toEqual([])
  })

  it("isolates preview and production for the same account", async () => {
    const { storage } = memoryStorage()
    await new HealthRetryStore(storage, accountA).writeHealth([{ dateKey: "2026-07-19" }])

    expect(await new HealthRetryStore(storage, productionA).readHealth()).toEqual([])
  })

  it("removes health and weight retries together on cleanup", async () => {
    const { storage } = memoryStorage()
    const store = new HealthRetryStore(storage, accountA)
    await store.writeHealth([{ dateKey: "2026-07-19" }])
    await store.writeWeights([{ measuredAt: "2026-07-19T08:00:00.000Z" }])

    await store.clear()

    expect(await store.readHealth()).toEqual([])
    expect(await store.readWeights()).toEqual([])
  })

  it("discards insecure ownerless legacy values without reading or migrating them", async () => {
    const { storage } = memoryStorage()
    const removed: string[] = []
    const legacy = { removeItem: (key: string) => { removed.push(key) } }

    await new HealthRetryStore(storage, accountA, { legacyStorage: legacy }).discardLegacy()

    expect(removed).toEqual([LEGACY_HEALTH_RETRY_KEY, LEGACY_WEIGHT_RETRY_KEY])
  })

  it("rejects an envelope whose embedded owner does not match", async () => {
    const { storage, values } = memoryStorage()
    const store = new HealthRetryStore(storage, accountA)
    await store.writeHealth([{ dateKey: "2026-07-19" }])
    const [key] = [...values.keys()]
    const envelope = JSON.parse(values.get(key) || "{}")
    values.set(key, JSON.stringify({ ...envelope, owner: accountB }))

    expect(await store.readHealth()).toEqual([])
    expect(values.has(key)).toBe(false)
  })

  it("fails closed when secure storage is unavailable", async () => {
    const storage: StoragePort = {
      get: async () => { throw new Error("keystore unavailable") },
      set: async () => { throw new Error("keystore unavailable") },
      remove: async () => { throw new Error("keystore unavailable") },
    }

    await expect(new HealthRetryStore(storage, accountA).readHealth()).rejects.toThrow("keystore unavailable")
  })
})
