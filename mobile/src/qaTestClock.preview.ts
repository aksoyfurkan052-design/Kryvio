import type { StoragePort } from "@kryvio/core"
import { accountStorageKey, currentAccountStorageScope, type AccountStorageScope } from "./accountScope"
import { platformCapabilities } from "./platform"
import { qaTestClockEnabled } from "./qaTestClockGate"

const QA_CLOCK_VERSION = 1 as const
const QA_CLOCK_PREFIX = "kryvio-preview-test-clock-v1"
const MAX_QA_CLOCK_OFFSET_MS = 3 * 24 * 60 * 60 * 1000

type StoredQaClock = {
  version: typeof QA_CLOCK_VERSION
  instant: string
}

export type QaTestClockSnapshot = {
  active: boolean
  instant: string | null
}

type QaClockOptions = {
  storage?: StoragePort
  scope?: AccountStorageScope
  actualNow?: Date
}

export function qaTestClockKey(scope: AccountStorageScope) {
  return accountStorageKey(QA_CLOCK_PREFIX, scope)
}

export async function readQaTestClock(userId: string, options: QaClockOptions = {}): Promise<QaTestClockSnapshot> {
  if (!qaTestClockEnabled()) return updateMarker({ active: false, instant: null })
  const actualNow = options.actualNow ?? new Date()
  const storage = options.storage ?? platformCapabilities.storage
  const scope = options.scope ?? currentAccountStorageScope(userId)
  const key = qaTestClockKey(scope)
  try {
    const raw = await storage.get(key)
    const parsed = raw ? JSON.parse(raw) as StoredQaClock : null
    const instant = parsed?.version === QA_CLOCK_VERSION ? new Date(parsed.instant) : null
    if (!instant || Number.isNaN(instant.getTime()) || Math.abs(instant.getTime() - actualNow.getTime()) > MAX_QA_CLOCK_OFFSET_MS) {
      if (raw) await storage.remove(key)
      return updateMarker({ active: false, instant: null })
    }
    return updateMarker({ active: true, instant: instant.toISOString() })
  } catch {
    await storage.remove(key).catch(() => undefined)
    return updateMarker({ active: false, instant: null })
  }
}

export async function setQaTestClock(userId: string, value: Date | string, options: QaClockOptions = {}) {
  if (!qaTestClockEnabled()) throw new Error("qa_test_clock_unavailable")
  const actualNow = options.actualNow ?? new Date()
  const instant = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(instant.getTime()) || Math.abs(instant.getTime() - actualNow.getTime()) > MAX_QA_CLOCK_OFFSET_MS) {
    throw new Error("qa_test_clock_out_of_range")
  }
  const storage = options.storage ?? platformCapabilities.storage
  const scope = options.scope ?? currentAccountStorageScope(userId)
  const snapshot = { active: true, instant: instant.toISOString() } as const
  await storage.set(qaTestClockKey(scope), JSON.stringify({ version: QA_CLOCK_VERSION, instant: snapshot.instant }))
  return updateMarker(snapshot)
}

export async function clearQaTestClock(userId: string, options: QaClockOptions = {}) {
  if (qaTestClockEnabled()) {
    const storage = options.storage ?? platformCapabilities.storage
    const scope = options.scope ?? currentAccountStorageScope(userId)
    await storage.remove(qaTestClockKey(scope))
  }
  return updateMarker({ active: false, instant: null })
}

export async function qaNowForUser(userId: string, options: QaClockOptions = {}) {
  const snapshot = await readQaTestClock(userId, options)
  return snapshot.active && snapshot.instant ? new Date(snapshot.instant) : options.actualNow ?? new Date()
}

export async function qaTestClockHeaderForUser(userId: string, options: QaClockOptions = {}) {
  const snapshot = await readQaTestClock(userId, options)
  return snapshot.active ? snapshot.instant : null
}

export async function qaRequestHeadersForUser(
  userId: string,
  options: QaClockOptions = {},
): Promise<Record<string, string>> {
  const testNow = await qaTestClockHeaderForUser(userId, options)
  return testNow ? { "X-Kryvio-Test-Now": testNow } : {}
}

function updateMarker<T extends QaTestClockSnapshot>(snapshot: T) {
  if (typeof document !== "undefined") {
    document.documentElement.dataset.kryvioTestClock = snapshot.active ? "active" : "inactive"
  }
  return snapshot
}
