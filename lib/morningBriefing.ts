import { parseBriefingReceipt, type BriefingReceipt } from "@kryvio/product-ui/daily-intelligence"

const WEB_BRIEFING_PREFIX = "kryvio-morning-briefing:part5"

export function webBriefingStorageKey(userId: string) {
  const normalized = userId.trim()
  if (!normalized) throw new Error("briefing_user_required")
  return `${WEB_BRIEFING_PREFIX}:${normalized}`
}

export function readWebBriefingReceipt(userId: string, storage: Pick<Storage, "getItem"> = window.localStorage) {
  try {
    return parseBriefingReceipt(storage.getItem(webBriefingStorageKey(userId)))
  } catch {
    return null
  }
}

export function writeWebBriefingReceipt(userId: string, receipt: BriefingReceipt, storage: Pick<Storage, "setItem"> = window.localStorage) {
  storage.setItem(webBriefingStorageKey(userId), JSON.stringify(receipt))
}

export function clearWebBriefingReceipt(userId: string, storage: Pick<Storage, "removeItem"> = window.localStorage) {
  storage.removeItem(webBriefingStorageKey(userId))
}
