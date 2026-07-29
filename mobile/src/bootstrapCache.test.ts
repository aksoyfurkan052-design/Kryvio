import { describe, expect, it } from "vitest"
import type { StoragePort } from "@kryvio/core"
import type { MobileData } from "./api"
import { createMobileTodayCache, mobileTodayCacheKey, readMobileTodayCache, writeMobileTodayCache } from "./bootstrapCache"

function memoryStorage() {
  const values = new Map<string, string>()
  const storage: StoragePort = {
    get: async (key) => values.get(key) ?? null,
    set: async (key, value) => { values.set(key, value) },
    remove: async (key) => { values.delete(key) },
  }
  return { storage, values }
}

const scopeA = { userId: "user-a", environment: "https://preview.kryvio.app", projectId: "project-a" }
const scopeB = { ...scopeA, userId: "user-b" }

function data(userId = "user-a"): MobileData {
  return {
    betaAccess: { granted: true, status: "active", source: "tester" },
    legal: { accepted: true },
    profile: {
      onboardingDone: true,
      age: 30,
      heightCm: 180,
      weightKg: 80,
      caloriesTarget: 2_200,
      proteinTarget: 160,
      trainingDaysPerWeek: 4,
    },
    truth: {
      payloadVersion: 8,
      currentUser: { id: userId, displayName: "Test" },
      lastUpdatedAt: "2026-07-22T08:00:00.000Z",
    },
    dashboard: { recovery: null },
    templates: [{ id: "template-1", name: "Full Body", exercises: [{ id: "private-exercise" }] }],
    supplementToday: [{ log: null }, { log: { status: "taken" } }],
    intelligenceActivity: [{ id: "event-1", type: "recommendation_updated" }],
  } as unknown as MobileData
}

describe("mobile Today bootstrap cache", () => {
  it("persists only the compact account-bound presentation payload", async () => {
    const { storage, values } = memoryStorage()
    await writeMobileTodayCache(storage, scopeA, data(), "2026-07-22T08:01:00.000Z")

    const cached = await readMobileTodayCache(storage, scopeA)
    expect(cached?.userId).toBe("user-a")
    expect(cached?.payload.truth.currentUser.id).toBe("user-a")
    expect(cached?.payload.workoutTemplates).toEqual([expect.objectContaining({ id: "template-1", name: "Full Body" })])
    expect(JSON.stringify(cached)).not.toContain("private-exercise")
    expect(cached?.payload.supplements).toEqual({ completed: 1, total: 2 })
    expect(values.has(mobileTodayCacheKey(scopeA))).toBe(true)
  })

  it("never resolves one account cache through another account scope", async () => {
    const { storage, values } = memoryStorage()
    await writeMobileTodayCache(storage, scopeA, data())
    expect(await readMobileTodayCache(storage, scopeB)).toBeNull()

    values.set(mobileTodayCacheKey(scopeB), values.get(mobileTodayCacheKey(scopeA))!)
    expect(await readMobileTodayCache(storage, scopeB)).toBeNull()
    expect(values.has(mobileTodayCacheKey(scopeB))).toBe(false)
  })

  it("survives a process restart through storage and keeps an old timestamp explicit", async () => {
    const { storage } = memoryStorage()
    await writeMobileTodayCache(storage, scopeA, data(), "2026-06-01T06:00:00.000Z")

    const afterRestart = await readMobileTodayCache(storage, scopeA)
    expect(afterRestart?.storedAt).toBe("2026-06-01T06:00:00.000Z")
    expect(afterRestart?.payload.truth.lastUpdatedAt).toBe("2026-07-22T08:00:00.000Z")
  })

  it("does not cache blocked, pre-legal, incomplete, MFA-gated, or mismatched account data", () => {
    expect(createMobileTodayCache("user-a", { ...data(), betaAccess: { granted: false } } as MobileData)).toBeNull()
    expect(createMobileTodayCache("user-a", { ...data(), legal: { accepted: false } } as MobileData)).toBeNull()
    expect(createMobileTodayCache("user-a", { ...data(), profile: null } as MobileData)).toBeNull()
    expect(createMobileTodayCache("user-a", { ...data(), mfaRequired: true } as MobileData)).toBeNull()
    expect(createMobileTodayCache("user-b", data("user-a"))).toBeNull()
  })
})
