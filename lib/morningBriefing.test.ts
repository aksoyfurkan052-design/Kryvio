import { describe, expect, it } from "vitest"
import { createBriefingReceipt } from "@kryvio/product-ui/daily-intelligence"
import { clearWebBriefingReceipt, readWebBriefingReceipt, webBriefingStorageKey, writeWebBriefingReceipt } from "./morningBriefing"

function memoryStorage() {
  const values = new Map<string, string>()
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => { values.set(key, value) },
    removeItem: (key: string) => { values.delete(key) },
    values,
  }
}

describe("web morning briefing receipt", () => {
  it("isolates receipts by account", () => {
    expect(webBriefingStorageKey("user-a")).not.toBe(webBriefingStorageKey("user-b"))
  })

  it("round-trips and clears the current receipt", () => {
    const storage = memoryStorage()
    const receipt = createBriefingReceipt({ dayKey: "2026-07-20", recommendationVersion: "rec-1", action: "viewed", now: "2026-07-20T06:00:00.000Z" })
    writeWebBriefingReceipt("user-a", receipt, storage)
    expect(readWebBriefingReceipt("user-a", storage)).toEqual(receipt)
    expect(readWebBriefingReceipt("user-b", storage)).toBeNull()
    clearWebBriefingReceipt("user-a", storage)
    expect(readWebBriefingReceipt("user-a", storage)).toBeNull()
  })
})
