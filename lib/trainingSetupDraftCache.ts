import { parseTrainingSetupDraftSnapshot, type TrainingSetupDraftSnapshot } from "@kryvio/core"

const CACHE_VERSION = 1 as const
const CACHE_PREFIX = "kryvio-training-setup-draft-v1"

type BrowserStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">

export function webTrainingSetupDraftKey(userId: string) {
  return `${CACHE_PREFIX}:${userId}`
}

export function readWebTrainingSetupDraft(userId: string, origin: string, storage = browserStorage()) {
  if (!storage || !userId || !origin) return null
  const key = webTrainingSetupDraftKey(userId)
  try {
    const value = JSON.parse(storage.getItem(key) ?? "null") as Record<string, unknown> | null
    if (!value || value.schemaVersion !== CACHE_VERSION || value.userId !== userId || value.origin !== origin) throw new Error("training_setup_draft_scope_mismatch")
    const snapshot = parseTrainingSetupDraftSnapshot(value.snapshot)
    if (!snapshot) throw new Error("training_setup_draft_invalid")
    return snapshot
  } catch {
    storage.removeItem(key)
    return null
  }
}

export function writeWebTrainingSetupDraft(userId: string, origin: string, snapshot: TrainingSetupDraftSnapshot, storage = browserStorage()) {
  if (!storage || !userId || !origin) return
  const valid = parseTrainingSetupDraftSnapshot(snapshot)
  if (!valid) throw new Error("training_setup_draft_invalid")
  storage.setItem(webTrainingSetupDraftKey(userId), JSON.stringify({ schemaVersion: CACHE_VERSION, userId, origin, snapshot: valid }))
}

export function clearWebTrainingSetupDraft(userId: string, storage = browserStorage()) {
  storage?.removeItem(webTrainingSetupDraftKey(userId))
}

function browserStorage(): BrowserStorage | undefined {
  return typeof window === "undefined" ? undefined : window.localStorage
}
