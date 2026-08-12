import { parseTrainingSetupDraftSnapshot, type StoragePort, type TrainingSetupDraftSnapshot } from "@kryvio/core"
import { accountStorageKey, type AccountStorageScope } from "./accountScope"

const CACHE_VERSION = 1 as const
const CACHE_PREFIX = "kryvio-training-setup-draft-v1"

type TrainingSetupDraftEnvelope = {
  schemaVersion: typeof CACHE_VERSION
  userId: string
  environment: string
  projectId: string
  snapshot: TrainingSetupDraftSnapshot
}

export function mobileTrainingSetupDraftKey(scope: AccountStorageScope) {
  return accountStorageKey(CACHE_PREFIX, scope)
}

export async function readMobileTrainingSetupDraft(storage: StoragePort, scope: AccountStorageScope) {
  const key = mobileTrainingSetupDraftKey(scope)
  const raw = await storage.get(key)
  if (!raw) return null
  try {
    const value = JSON.parse(raw) as Partial<TrainingSetupDraftEnvelope>
    if (value.schemaVersion !== CACHE_VERSION
      || value.userId !== scope.userId
      || value.environment !== scope.environment
      || value.projectId !== scope.projectId) throw new Error("training_setup_draft_scope_mismatch")
    const snapshot = parseTrainingSetupDraftSnapshot(value.snapshot)
    if (!snapshot) throw new Error("training_setup_draft_invalid")
    return snapshot
  } catch {
    await storage.remove(key).catch(() => undefined)
    return null
  }
}

export async function writeMobileTrainingSetupDraft(storage: StoragePort, scope: AccountStorageScope, snapshot: TrainingSetupDraftSnapshot) {
  const valid = parseTrainingSetupDraftSnapshot(snapshot)
  if (!valid) throw new Error("training_setup_draft_invalid")
  const envelope: TrainingSetupDraftEnvelope = {
    schemaVersion: CACHE_VERSION,
    userId: scope.userId,
    environment: scope.environment,
    projectId: scope.projectId,
    snapshot: valid,
  }
  await storage.set(mobileTrainingSetupDraftKey(scope), JSON.stringify(envelope))
}

export async function clearMobileTrainingSetupDraft(storage: StoragePort, scope: AccountStorageScope) {
  await storage.remove(mobileTrainingSetupDraftKey(scope))
}
