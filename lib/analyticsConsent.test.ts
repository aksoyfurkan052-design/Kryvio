import { describe, expect, it } from "vitest"
import { analyticsConsentGranted, clearAnalyticsConsent, readAnalyticsConsent, writeAnalyticsConsent } from "./analyticsConsent"

function memoryStorage() {
  const values = new Map<string, string>()
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => { values.set(key, value) },
    removeItem: (key: string) => { values.delete(key) },
  }
}

describe("analytics consent", () => {
  it("defaults to unknown and never grants analytics implicitly", () => {
    const storage = memoryStorage()
    expect(readAnalyticsConsent(storage)).toBe("unknown")
    expect(analyticsConsentGranted(storage)).toBe(false)
  })

  it("persists explicit allow and withdrawal", () => {
    const storage = memoryStorage()
    writeAnalyticsConsent("accepted", storage)
    expect(analyticsConsentGranted(storage)).toBe(true)
    writeAnalyticsConsent("declined", storage)
    expect(readAnalyticsConsent(storage)).toBe("declined")
    expect(analyticsConsentGranted(storage)).toBe(false)
  })

  it("can clear a prior preference", () => {
    const storage = memoryStorage()
    writeAnalyticsConsent("accepted", storage)
    clearAnalyticsConsent(storage)
    expect(readAnalyticsConsent(storage)).toBe("unknown")
  })
})
