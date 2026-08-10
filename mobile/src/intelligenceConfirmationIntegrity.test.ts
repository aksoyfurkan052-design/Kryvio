import { describe, expect, it } from "vitest"
import type { OfflineOperation } from "@kryvio/core"
import { assertQueuedIntelligenceConfirmationIntegrity, intelligenceConfirmationPayloadHash, intelligenceConfirmationQueueIntegrityHash } from "./intelligenceConfirmationIntegrity"

const requestId = "11111111-1111-4111-8111-111111111111"
const decisionId = "22222222-2222-4222-8222-222222222222"

async function operation(): Promise<OfflineOperation> {
  const body = {
    requestId,
    expectedDecisionVersion: 4,
    expectedRecommendationVersion: "recommendation-v2",
    mode: "confirm" as const,
    choiceId: "apply_progression" as const,
  }
  const payload = {
    decisionId,
    recommendationId: "33333333-3333-4333-8333-333333333333",
    recommendationVersion: "recommendation-v2",
    expectedDecisionVersion: 4,
    policyVersion: "kryvio-progression-v1",
    modelVersion: null,
    expiresAt: "2099-08-09T08:00:00.000Z",
    dayKey: "2026-08-08",
    timezone: "Europe/Vienna",
    payloadHash: await intelligenceConfirmationPayloadHash(body),
    idempotencyKey: requestId,
    body,
  }
  const scope = {
    userId: "account-a",
    environment: "https://preview.example",
    projectId: "preview-project",
  }
  const integrityHash = await intelligenceConfirmationQueueIntegrityHash({
    operationId: `intelligence-confirmation:${decisionId}`,
    operationType: "intelligence_confirmation",
    ...scope,
    idempotencyKey: requestId,
    payload,
  })
  return {
    id: `intelligence-confirmation:${decisionId}`,
    operationType: "intelligence_confirmation",
    ...scope,
    schemaVersion: 2,
    createdAt: "2026-08-08T08:00:00.000Z",
    updatedAt: "2026-08-08T08:00:00.000Z",
    idempotencyKey: requestId,
    payload: { ...payload, integrityHash },
    retryCount: 0,
    lastError: null,
    nextRetryAt: null,
  }
}

describe("queued Intelligence confirmation integrity", () => {
  it("accepts an intact account-scoped operation", async () => {
    await expect(assertQueuedIntelligenceConfirmationIntegrity(await operation())).resolves.toMatchObject({ decisionId, idempotencyKey: requestId })
  })

  it.each([
    ["changed decision", async (item: OfflineOperation) => { (item.payload as Record<string, unknown>).decisionId = "44444444-4444-4444-8444-444444444444" }],
    ["changed version", async (item: OfflineOperation) => { ((item.payload as Record<string, unknown>).body as Record<string, unknown>).expectedDecisionVersion = 5 }],
    ["changed request", async (item: OfflineOperation) => { ((item.payload as Record<string, unknown>).body as Record<string, unknown>).requestId = "44444444-4444-4444-8444-444444444444" }],
    ["changed account", async (item: OfflineOperation) => { item.userId = "account-b" }],
    ["changed environment", async (item: OfflineOperation) => { item.environment = "https://production.example" }],
    ["changed project", async (item: OfflineOperation) => { item.projectId = "production-project" }],
    ["changed recommendation", async (item: OfflineOperation) => { (item.payload as Record<string, unknown>).recommendationId = "44444444-4444-4444-8444-444444444444" }],
    ["changed policy", async (item: OfflineOperation) => { (item.payload as Record<string, unknown>).policyVersion = "forged-policy" }],
    ["changed model", async (item: OfflineOperation) => { (item.payload as Record<string, unknown>).modelVersion = "forged-model" }],
    ["changed expiry", async (item: OfflineOperation) => { (item.payload as Record<string, unknown>).expiresAt = "2099-08-10T08:00:00.000Z" }],
    ["changed day", async (item: OfflineOperation) => { (item.payload as Record<string, unknown>).dayKey = "2099-08-10" }],
    ["changed timezone", async (item: OfflineOperation) => { (item.payload as Record<string, unknown>).timezone = "UTC" }],
    ["unknown field", async (item: OfflineOperation) => { ((item.payload as Record<string, unknown>).body as Record<string, unknown>).load = 999 }],
  ])("blocks an edited queue payload: %s", async (_label, mutate) => {
    const item = await operation()
    await mutate(item)
    await expect(assertQueuedIntelligenceConfirmationIntegrity(item)).rejects.toMatchObject({ code: "invalid_request", retryable: false })
  })
})
