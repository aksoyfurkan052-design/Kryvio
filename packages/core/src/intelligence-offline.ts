import type { IntelligenceEnvironment } from "./intelligence-contracts"

export const INTELLIGENCE_OFFLINE_SCHEMA_VERSION = 1 as const

export interface PendingIntelligenceConfirmation {
  id: string
  operationType: "intelligence_confirmation"
  accountId: string
  environment: IntelligenceEnvironment
  projectId: string
  dayKey: string
  decisionId: string
  recommendationId: string | null
  recommendationVersion: string | null
  requestId: string
  idempotencyKey: string
  payloadHash: string
  expectedResultVersion: number
  timeZone: string
  retryCount: number
  lastError: "unauthorized" | "conflict" | "expired" | "stale" | "safety_blocked" | "unavailable" | null
  policyVersion: string
  modelVersion: string | null
  createdAt: string
  expiresAt: string
  state: "pending" | "replayed" | "blocked"
  schemaVersion: typeof INTELLIGENCE_OFFLINE_SCHEMA_VERSION
}

export interface IntelligenceOfflineScope {
  accountId: string
  environment: IntelligenceEnvironment
  projectId: string
}

export function enqueueIntelligenceConfirmation(
  queue: PendingIntelligenceConfirmation[],
  candidate: PendingIntelligenceConfirmation,
): { status: "queued" | "replayed" | "conflict"; queue: PendingIntelligenceConfirmation[] } {
  validatePendingConfirmation(candidate)
  const existing = queue.find((item) => sameScope(item, candidate)
    && (item.requestId === candidate.requestId || item.idempotencyKey === candidate.idempotencyKey))
  if (existing) {
    return existing.payloadHash === candidate.payloadHash
      ? { status: "replayed", queue: queue.map(clonePending) }
      : { status: "conflict", queue: queue.map(clonePending) }
  }
  return { status: "queued", queue: [...queue.map(clonePending), clonePending(candidate)].slice(-50) }
}

export function pendingIntelligenceForScope(
  queue: PendingIntelligenceConfirmation[],
  scope: IntelligenceOfflineScope,
): PendingIntelligenceConfirmation[] {
  return queue.filter((item) => item.accountId === scope.accountId && item.environment === scope.environment && item.projectId === scope.projectId).map(clonePending)
}

export function prepareIntelligenceConfirmationReplay(input: {
  item: PendingIntelligenceConfirmation
  activeScope: IntelligenceOfflineScope
  now: string
  currentDecisionId: string
  currentResultVersion: number
}): { allowed: boolean; reason: "ready" | "owner_mismatch" | "expired" | "stale_decision" | "stale_result_version" | "already_terminal" } {
  if (!sameScope(input.item, input.activeScope)) return { allowed: false, reason: "owner_mismatch" }
  if (input.item.state !== "pending") return { allowed: false, reason: "already_terminal" }
  if (!Number.isFinite(Date.parse(input.now)) || Date.parse(input.item.expiresAt) <= Date.parse(input.now)) return { allowed: false, reason: "expired" }
  if (input.item.decisionId !== input.currentDecisionId) return { allowed: false, reason: "stale_decision" }
  if (input.item.expectedResultVersion !== input.currentResultVersion) return { allowed: false, reason: "stale_result_version" }
  return { allowed: true, reason: "ready" }
}

export function markIntelligenceConfirmationReplayed(
  queue: PendingIntelligenceConfirmation[],
  idempotencyKey: string,
): PendingIntelligenceConfirmation[] {
  return queue.map((item) => item.idempotencyKey === idempotencyKey && item.state === "pending" ? { ...item, state: "replayed" } : clonePending(item))
}

function validatePendingConfirmation(value: PendingIntelligenceConfirmation) {
  const ids = [value.id, value.accountId, value.projectId, value.decisionId, value.requestId, value.idempotencyKey, value.policyVersion, value.timeZone]
  if (ids.some((item) => !item.trim() || item.length > 180)) throw new Error("invalid_intelligence_confirmation_id")
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value.dayKey)) throw new Error("invalid_intelligence_confirmation_day")
  if (!/^[a-f0-9]{64}$/.test(value.payloadHash)) throw new Error("invalid_intelligence_confirmation_hash")
  if (!Number.isInteger(value.expectedResultVersion) || value.expectedResultVersion < 0) throw new Error("invalid_intelligence_result_version")
  if (!Number.isInteger(value.retryCount) || value.retryCount < 0 || value.retryCount > 100) throw new Error("invalid_intelligence_retry_count")
  if (value.operationType !== "intelligence_confirmation") throw new Error("invalid_intelligence_operation_type")
  if (value.recommendationId !== null && (!value.recommendationId.trim() || value.recommendationId.length > 180)) throw new Error("invalid_intelligence_recommendation")
  if (value.recommendationVersion !== null && (!value.recommendationVersion.trim() || value.recommendationVersion.length > 180)) throw new Error("invalid_intelligence_recommendation")
  if (![value.createdAt, value.expiresAt].every((item) => Number.isFinite(Date.parse(item)))) throw new Error("invalid_intelligence_confirmation_time")
  if (value.schemaVersion !== INTELLIGENCE_OFFLINE_SCHEMA_VERSION || value.state !== "pending") throw new Error("invalid_intelligence_confirmation_state")
}

function sameScope(left: PendingIntelligenceConfirmation | IntelligenceOfflineScope, right: PendingIntelligenceConfirmation | IntelligenceOfflineScope) {
  return left.accountId === right.accountId && left.environment === right.environment && left.projectId === right.projectId
}

function clonePending(item: PendingIntelligenceConfirmation): PendingIntelligenceConfirmation {
  return { ...item }
}
