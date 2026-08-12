import { describe, expect, it } from "vitest"
import type { StoragePort } from "@kryvio/core"
import { accountLastSyncKey, clearMobileAccountPreferences } from "./accountCleanup"
import { mobileTodayCacheKey } from "./bootstrapCache"
import { mobileTrainingSetupDraftKey } from "./trainingSetupDraftStorage"

function stores() {
  const secure = new Map<string, string>()
  const browser = new Map<string, string>()
  const storage: StoragePort = { get: async (key) => secure.get(key) ?? null, set: async (key, value) => { secure.set(key, value) }, remove: async (key) => { secure.delete(key) } }
  const browserStorage = {
    get length() { return browser.size },
    key(index: number) { return [...browser.keys()][index] ?? null },
    removeItem(key: string) { browser.delete(key) },
  }
  return { secure, browser, storage, browserStorage }
}

const scope = { userId: "user-a", environment: "https://preview.kryvio.app", projectId: "project-a" }

describe("clearMobileAccountPreferences", () => {
  it("removes account data while intentionally preserving language and intro state", async () => {
    const { secure, browser, storage, browserStorage } = stores()
    secure.set(accountLastSyncKey(scope), "2026-07-19T08:00:00.000Z")
    secure.set(mobileTodayCacheKey(scope), "private cached product truth")
    secure.set(mobileTrainingSetupDraftKey(scope), "private training setup")
    secure.set("kryvio:onboarding:v40:user-a", "private draft")
    secure.set("kryvio-auth-transaction", "nonce")
    secure.set("kryvio-locale", "en")
    browser.set("kryvio-daily-active:user-a:2026-07-19", "1")
    browser.set("kryvio-daily-active:user-b:2026-07-19", "1")
    browser.set("kryvio-signature-intro:v45", "v45")

    await clearMobileAccountPreferences(storage, scope, browserStorage)

    expect(secure.has(accountLastSyncKey(scope))).toBe(false)
    expect(secure.has(mobileTodayCacheKey(scope))).toBe(false)
    expect(secure.has(mobileTrainingSetupDraftKey(scope))).toBe(false)
    expect(secure.has("kryvio:onboarding:v40:user-a")).toBe(false)
    expect(secure.has("kryvio-auth-transaction")).toBe(false)
    expect(secure.get("kryvio-locale")).toBe("en")
    expect(browser.has("kryvio-daily-active:user-a:2026-07-19")).toBe(false)
    expect(browser.get("kryvio-daily-active:user-b:2026-07-19")).toBe("1")
    expect(browser.get("kryvio-signature-intro:v45")).toBe("v45")
  })
})
