import { describe, expect, it } from "vitest"
import { createBriefingReceipt } from "@kryvio/product-ui/daily-intelligence"
import type { StoragePort } from "@kryvio/core"
import { createAccountStorageScope } from "./accountScope"
import { clearMobileBriefingReceipt, mobileBriefingStorageKey, readMobileBriefingReceipt, writeMobileBriefingReceipt } from "./briefingStorage"

function memoryStorage(): StoragePort {
  const values = new Map<string, string>()
  return {
    get: async (key) => values.get(key) ?? null,
    set: async (key, value) => { values.set(key, value) },
    remove: async (key) => { values.delete(key) },
  }
}

describe("mobile morning briefing receipt", () => {
  const accountA = createAccountStorageScope("user-a", "https://preview.kryvio.app", "https://project.supabase.co")
  const accountB = createAccountStorageScope("user-b", "https://preview.kryvio.app", "https://project.supabase.co")

  it("uses an account-scoped secure storage key", () => {
    expect(mobileBriefingStorageKey(accountA)).not.toBe(mobileBriefingStorageKey(accountB))
    expect(mobileBriefingStorageKey(accountA)).not.toContain("user-a")
  })

  it("round-trips and clears the current receipt", async () => {
    const storage = memoryStorage()
    const receipt = createBriefingReceipt({ dayKey: "2026-07-20", recommendationVersion: "rec-1", action: "skipped", now: "2026-07-20T06:00:00.000Z" })
    await writeMobileBriefingReceipt(storage, accountA, receipt)
    expect(await readMobileBriefingReceipt(storage, accountA)).toEqual(receipt)
    expect(await readMobileBriefingReceipt(storage, accountB)).toBeNull()
    await clearMobileBriefingReceipt(storage, accountA)
    expect(await readMobileBriefingReceipt(storage, accountA)).toBeNull()
  })
})
