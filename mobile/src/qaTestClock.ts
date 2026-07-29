import type { StoragePort } from "@kryvio/core"
import { accountStorageKey, type AccountStorageScope } from "./accountScope"

const QA_CLOCK_PREFIX = "kryvio-preview-test-clock-v1"
const qaBuildEnabled = typeof __KRYVIO_QA_INSTRUMENTATION__ !== "undefined"
  && __KRYVIO_QA_INSTRUMENTATION__
  && typeof __KRYVIO_RELEASE_MODE__ !== "undefined"
  && __KRYVIO_RELEASE_MODE__ === "preview"
const loadQaModule = qaBuildEnabled
  ? () => import("./qaTestClock.preview")
  : null

type QaClockOptions = {
  storage?: StoragePort
  scope?: AccountStorageScope
  actualNow?: Date
}

export type QaTestClockSnapshot = {
  active: boolean
  instant: string | null
}

const inactive = Object.freeze({ active: false, instant: null }) satisfies QaTestClockSnapshot

export function qaTestClockEnabled() {
  return loadQaModule !== null
}

export function qaTestClockKey(scope: AccountStorageScope) {
  return accountStorageKey(QA_CLOCK_PREFIX, scope)
}

export async function readQaTestClock(userId: string, options: QaClockOptions = {}): Promise<QaTestClockSnapshot> {
  if (!qaTestClockEnabled()) return inactive
  const qaClockModule = await loadQaModule!()
  return qaClockModule.readQaTestClock(userId, options)
}

export async function setQaTestClock(userId: string, value: Date | string, options: QaClockOptions = {}) {
  if (!qaTestClockEnabled()) throw new Error("qa_runtime_unavailable")
  const qaClockModule = await loadQaModule!()
  return qaClockModule.setQaTestClock(userId, value, options)
}

export async function clearQaTestClock(userId: string, options: QaClockOptions = {}) {
  if (!qaTestClockEnabled()) return inactive
  const qaClockModule = await loadQaModule!()
  return qaClockModule.clearQaTestClock(userId, options)
}

export async function qaNowForUser(userId: string, options: QaClockOptions = {}) {
  if (!qaTestClockEnabled()) return options.actualNow ?? new Date()
  const qaClockModule = await loadQaModule!()
  return qaClockModule.qaNowForUser(userId, options)
}

export async function qaTestClockHeaderForUser(userId: string, options: QaClockOptions = {}) {
  if (!qaTestClockEnabled()) return null
  const qaClockModule = await loadQaModule!()
  return qaClockModule.qaTestClockHeaderForUser(userId, options)
}

export async function qaRequestHeadersForUser(
  userId: string,
  options: QaClockOptions = {},
): Promise<Record<string, string>> {
  if (!qaTestClockEnabled()) return {}
  const qaClockModule = await loadQaModule!()
  return qaClockModule.qaRequestHeadersForUser(userId, options)
}
