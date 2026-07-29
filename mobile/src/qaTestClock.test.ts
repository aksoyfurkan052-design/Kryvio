import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import type { StoragePort } from "@kryvio/core"
import { createAccountStorageScope } from "./accountScope"
import { readQaTestClock as readProductionClock, setQaTestClock as setProductionClock } from "./qaTestClock"
import {
  clearQaTestClock,
  qaNowForUser,
  qaRequestHeadersForUser,
  qaTestClockHeaderForUser,
  qaTestClockKey,
  readQaTestClock,
  setQaTestClock,
} from "./qaTestClock.preview"

const previewScopeA = createAccountStorageScope("user-a", "http://127.0.0.1:3010", "https://preview-ref.supabase.co")
const previewScopeB = createAccountStorageScope("user-b", "http://127.0.0.1:3010", "https://preview-ref.supabase.co")

function memoryStorage(): StoragePort & { values: Map<string, string> } {
  const values = new Map<string, string>()
  return {
    values,
    get: async (key) => values.get(key) ?? null,
    set: async (key, value) => { values.set(key, value) },
    remove: async (key) => { values.delete(key) },
  }
}

beforeEach(() => {
  vi.stubGlobal("__KRYVIO_QA_INSTRUMENTATION__", true)
  vi.stubGlobal("__KRYVIO_RELEASE_MODE__", "preview")
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe("account-scoped Preview test clock", () => {
  it("persists across a process-style reread without changing Date globally", async () => {
    const storage = memoryStorage()
    const actualNow = new Date("2026-07-27T21:58:00.000Z")
    await setQaTestClock("user-a", "2026-07-28T00:02:00.000Z", { storage, scope: previewScopeA, actualNow })

    expect(await readQaTestClock("user-a", { storage, scope: previewScopeA, actualNow })).toEqual({
      active: true,
      instant: "2026-07-28T00:02:00.000Z",
    })
    expect((await qaNowForUser("user-a", { storage, scope: previewScopeA, actualNow })).toISOString()).toBe("2026-07-28T00:02:00.000Z")
    expect(await qaTestClockHeaderForUser("user-a", { storage, scope: previewScopeA, actualNow })).toBe("2026-07-28T00:02:00.000Z")
    expect(await qaRequestHeadersForUser("user-a", { storage, scope: previewScopeA, actualNow }))
      .toEqual({ "X-Kryvio-Test-Now": "2026-07-28T00:02:00.000Z" })
    expect(new Date().getTime()).not.toBe(new Date("2026-07-28T00:02:00.000Z").getTime())
  })

  it("isolates the clock by account and environment-derived storage key", async () => {
    const storage = memoryStorage()
    const actualNow = new Date("2026-07-27T21:58:00.000Z")
    await setQaTestClock("user-a", "2026-07-28T00:02:00.000Z", { storage, scope: previewScopeA, actualNow })
    expect(await readQaTestClock("user-b", { storage, scope: previewScopeB, actualNow })).toEqual({ active: false, instant: null })
    expect(qaTestClockKey(previewScopeA)).not.toBe(qaTestClockKey(previewScopeB))
  })

  it("clears explicitly and rejects an unbounded instant", async () => {
    const storage = memoryStorage()
    const actualNow = new Date("2026-07-27T21:58:00.000Z")
    await expect(setQaTestClock("user-a", "2026-08-05T00:00:00.000Z", { storage, scope: previewScopeA, actualNow })).rejects.toThrow("qa_test_clock_out_of_range")
    await setQaTestClock("user-a", "2026-07-28T00:02:00.000Z", { storage, scope: previewScopeA, actualNow })
    await clearQaTestClock("user-a", { storage, scope: previewScopeA })
    expect(await readQaTestClock("user-a", { storage, scope: previewScopeA, actualNow })).toEqual({ active: false, instant: null })
  })

  it("is unavailable when the build is not a QA Preview build", async () => {
    vi.stubGlobal("__KRYVIO_RELEASE_MODE__", "closed_beta")
    const storage = memoryStorage()
    await expect(setProductionClock("user-a", new Date(), { storage, scope: previewScopeA })).rejects.toThrow("qa_runtime_unavailable")
    expect(await readProductionClock("user-a", { storage, scope: previewScopeA })).toEqual({ active: false, instant: null })
  })
})
