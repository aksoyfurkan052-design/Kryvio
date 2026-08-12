import type { StoragePort } from "@kryvio/core"
import { accountStorageKey, type AccountStorageScope } from "./accountScope"
import { mobileBriefingStorageKey } from "./briefingStorage"
import { mobileTodayCacheKey } from "./bootstrapCache"
import { mobileTrainingSetupDraftKey } from "./trainingSetupDraftStorage"

type BrowserStorage = Pick<Storage, "length" | "key" | "removeItem">

export function accountLastSyncKey(scope: AccountStorageScope) {
  return accountStorageKey("kryvio-last-health-sync-v2", scope)
}

export async function clearMobileAccountPreferences(storage: StoragePort, scope: AccountStorageScope, browserStorage?: BrowserStorage) {
  const secureKeys = [
    accountLastSyncKey(scope),
    accountStorageKey("kryvio-onboarding-v41", scope),
    mobileBriefingStorageKey(scope),
    mobileTodayCacheKey(scope),
    mobileTrainingSetupDraftKey(scope),
    `kryvio:onboarding:v40:${scope.userId}`,
    "kryvio-auth-transaction",
  ]
  const results = await Promise.allSettled(secureKeys.map((key) => storage.remove(key)))
  removeAccountBrowserKeys(scope.userId, browserStorage)
  if (results.some((result) => result.status === "rejected")) throw new Error("account_preferences_cleanup_failed")
}

function removeAccountBrowserKeys(userId: string, storage = browserStorage()): void {
  if (!storage) return
  const prefixes = [`kryvio-daily-active:${userId}:`]
  const keys = Array.from({ length: storage.length }, (_, index) => storage.key(index)).filter((key): key is string => Boolean(key))
  for (const key of keys) {
    if (prefixes.some((prefix) => key.startsWith(prefix)) || key === "kryvio-last-health-sync") storage.removeItem(key)
  }
}

function browserStorage(): BrowserStorage | undefined {
  return typeof localStorage === "undefined" ? undefined : localStorage
}
