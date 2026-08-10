import { describe, expect, it } from "vitest"
import {
  enqueueIntelligenceConfirmation,
  markIntelligenceConfirmationReplayed,
  pendingIntelligenceForScope,
  prepareIntelligenceConfirmationReplay,
  type PendingIntelligenceConfirmation,
} from "./intelligence-offline"

const pending: PendingIntelligenceConfirmation = {
  id: "pending-1",
  operationType: "intelligence_confirmation",
  accountId: "account-a",
  environment: "preview",
  projectId: "preview-project",
  dayKey: "2026-08-04",
  decisionId: "decision-1",
  recommendationId: "recommendation-1",
  recommendationVersion: "recommendation-v1",
  requestId: "request-1",
  idempotencyKey: "confirmation-1",
  payloadHash: "a".repeat(64),
  expectedResultVersion: 2,
  timeZone: "Europe/Vienna",
  retryCount: 0,
  lastError: null,
  policyVersion: "kryvio-progression-v1",
  modelVersion: null,
  createdAt: "2026-08-04T08:00:00.000Z",
  expiresAt: "2026-08-05T00:00:00.000Z",
  state: "pending",
  schemaVersion: 1,
}

describe("offline intelligence confirmations", () => {
  it("queues one scoped confirmation and deduplicates a replay", () => {
    const first = enqueueIntelligenceConfirmation([], pending)
    expect(first.status).toBe("queued")
    const replay = enqueueIntelligenceConfirmation(first.queue, pending)
    expect(replay.status).toBe("replayed")
    expect(replay.queue).toHaveLength(1)
  })

  it("isolates account and environment", () => {
    const queue = enqueueIntelligenceConfirmation([], pending).queue
    expect(pendingIntelligenceForScope(queue, { accountId: "account-b", environment: "preview", projectId: "preview-project" })).toEqual([])
    expect(pendingIntelligenceForScope(queue, { accountId: "account-a", environment: "production", projectId: "preview-project" })).toEqual([])
  })

  it("blocks stale, expired, and foreign replay", () => {
    const base = { item: pending, activeScope: { accountId: "account-a", environment: "preview" as const, projectId: "preview-project" }, now: "2026-08-04T09:00:00.000Z", currentDecisionId: "decision-1", currentResultVersion: 2 }
    expect(prepareIntelligenceConfirmationReplay(base)).toEqual({ allowed: true, reason: "ready" })
    expect(prepareIntelligenceConfirmationReplay({ ...base, currentDecisionId: "decision-2" }).reason).toBe("stale_decision")
    expect(prepareIntelligenceConfirmationReplay({ ...base, currentResultVersion: 3 }).reason).toBe("stale_result_version")
    expect(prepareIntelligenceConfirmationReplay({ ...base, now: "2026-08-05T00:00:00.000Z" }).reason).toBe("expired")
    expect(prepareIntelligenceConfirmationReplay({ ...base, activeScope: { ...base.activeScope, accountId: "account-b" } }).reason).toBe("owner_mismatch")
  })

  it("marks a successful replay terminal so it cannot run twice", () => {
    const queue = markIntelligenceConfirmationReplayed([pending], pending.idempotencyKey)
    expect(queue[0]?.state).toBe("replayed")
    expect(prepareIntelligenceConfirmationReplay({ item: queue[0]!, activeScope: { accountId: "account-a", environment: "preview", projectId: "preview-project" }, now: "2026-08-04T09:00:00.000Z", currentDecisionId: "decision-1", currentResultVersion: 2 }).reason).toBe("already_terminal")
  })
})
