import { parseBriefingReceipt, type BriefingReceipt } from "@kryvio/product-ui/daily-intelligence"
import type { StoragePort } from "@kryvio/core"
import { accountStorageKey, type AccountStorageScope } from "./accountScope"

const MOBILE_BRIEFING_PREFIX = "kryvio-morning-briefing-part5"

export function mobileBriefingStorageKey(scope: AccountStorageScope) {
  return accountStorageKey(MOBILE_BRIEFING_PREFIX, scope)
}

export async function readMobileBriefingReceipt(storage: StoragePort, scope: AccountStorageScope) {
  try {
    return parseBriefingReceipt(await storage.get(mobileBriefingStorageKey(scope)))
  } catch {
    return null
  }
}

export async function writeMobileBriefingReceipt(storage: StoragePort, scope: AccountStorageScope, receipt: BriefingReceipt) {
  await storage.set(mobileBriefingStorageKey(scope), JSON.stringify(receipt))
}

export async function clearMobileBriefingReceipt(storage: StoragePort, scope: AccountStorageScope) {
  await storage.remove(mobileBriefingStorageKey(scope))
}
