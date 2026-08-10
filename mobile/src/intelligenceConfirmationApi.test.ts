import { beforeEach, describe, expect, it, vi } from "vitest"
import type { Session } from "@supabase/supabase-js"

vi.mock("./offline", () => ({ persistOrQueue: vi.fn() }))
vi.mock("./accountScope", () => ({
  currentAccountStorageScope: (userId: string) => ({
    userId,
    environment: "https://preview.kryvio.example",
    projectId: "preview-project",
  }),
}))

import { persistOrQueue } from "./offline"
import { confirmMobileIntelligenceDecision } from "./intelligenceConfirmationApi"

const session = { access_token: "preview-token", user: { id: "account-a" } } as Session
const requestId = "11111111-1111-4111-8111-111111111111"

describe("mobile Intelligence confirmation adapter", () => {
  beforeEach(() => {
    vi.mocked(persistOrQueue).mockReset()
  })

  it("builds one scoped, integrity-bound confirmation operation", async () => {
    vi.mocked(persistOrQueue).mockResolvedValue({ queued: true })

    await expect(confirmMobileIntelligenceDecision(session, {
      id: "22222222-2222-4222-8222-222222222222",
      resultVersion: 4,
      recommendationId: "33333333-3333-4333-8333-333333333333",
      recommendationVersion: "recommendation-v2",
      policyVersion: "kryvio-progression-v1",
      modelVersion: null,
      expiresAt: "2099-08-09T08:00:00.000Z",
    }, requestId)).resolves.toEqual({ queued: true, result: null })

    const operation = vi.mocked(persistOrQueue).mock.calls[0]?.[0]
    expect(operation).toMatchObject({
      id: "intelligence-confirmation:22222222-2222-4222-8222-222222222222",
      operationType: "intelligence_confirmation",
      idempotencyKey: requestId,
      payload: {
        expectedDecisionVersion: 4,
        idempotencyKey: requestId,
        payloadHash: expect.stringMatching(/^[a-f0-9]{64}$/),
        integrityHash: expect.stringMatching(/^[a-f0-9]{64}$/),
      },
    })
    expect(JSON.stringify(operation?.payload)).not.toContain(session.user.id)
  })

  it("rejects a successful transport response without the canonical result", async () => {
    vi.mocked(persistOrQueue).mockResolvedValue({ queued: false, value: {} })
    await expect(confirmMobileIntelligenceDecision(session, {
      id: "22222222-2222-4222-8222-222222222222",
      resultVersion: 4,
      policyVersion: "kryvio-progression-v1",
      expiresAt: "2099-08-09T08:00:00.000Z",
    }, requestId)).rejects.toMatchObject({ name: "KryvioApiError" })
  })
})
