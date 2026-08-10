import { beforeEach, describe, expect, it, vi } from "vitest"
import type { Session } from "@supabase/supabase-js"

const state = vi.hoisted(() => ({
  values: new Map<string, string>(),
  environment: "https://preview.kryvio.example",
  projectId: "preview-project",
}))

vi.mock("./platform", () => ({
  platformCapabilities: {
    storage: {
      get: async (key: string) => state.values.get(key) ?? null,
      set: async (key: string, value: string) => { state.values.set(key, value) },
      remove: async (key: string) => { state.values.delete(key) },
    },
  },
}))
vi.mock("./runtime", () => ({ apiBase: () => "https://preview.kryvio.example" }))
vi.mock("./accountScope", () => ({
  currentAccountStorageScope: (userId: string) => ({
    userId,
    environment: state.environment,
    projectId: state.projectId,
  }),
}))
vi.mock("./workoutOffline", () => ({ normalizeWorkoutOperationPayload: (value: unknown) => value }))

import { confirmMobileIntelligenceDecision } from "./intelligenceConfirmationApi"
import { flushOfflineOperations, pendingIntelligenceConfirmations } from "./offline"

const accountA = { access_token: "account-a-token", user: { id: "account-a" } } as Session
const accountB = { access_token: "account-b-token", user: { id: "account-b" } } as Session

function decision(id: string) {
  return {
    id,
    resultVersion: 4,
    recommendationId: "33333333-3333-4333-8333-333333333333",
    recommendationVersion: "recommendation-v2",
    policyVersion: "kryvio-progression-v1",
    modelVersion: null,
    expiresAt: "2099-08-09T08:00:00.000Z",
  }
}

describe("mobile Intelligence confirmation replay", () => {
  beforeEach(() => {
    state.values.clear()
    state.environment = "https://preview.kryvio.example"
    state.projectId = "preview-project"
    vi.restoreAllMocks()
  })

  it("persists after a network failure and replays exactly once in the original scope", async () => {
    const fetchMock = vi.fn()
      .mockRejectedValueOnce(new TypeError("Failed to fetch"))
      .mockResolvedValue(new Response(JSON.stringify({ result: { status: "applied", replayed: false } }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }))
    vi.stubGlobal("fetch", fetchMock)

    await expect(confirmMobileIntelligenceDecision(
      accountA,
      decision("22222222-2222-4222-8222-222222222222"),
      "11111111-1111-4111-8111-111111111111",
    )).resolves.toEqual({ queued: true, result: null })

    expect(await pendingIntelligenceConfirmations(accountA.user.id)).toHaveLength(1)
    expect(await pendingIntelligenceConfirmations(accountB.user.id)).toEqual([])

    state.environment = "https://production.kryvio.example"
    expect(await pendingIntelligenceConfirmations(accountA.user.id)).toEqual([])
    state.environment = "https://preview.kryvio.example"
    state.projectId = "other-project"
    expect(await pendingIntelligenceConfirmations(accountA.user.id)).toEqual([])
    state.projectId = "preview-project"

    const [first, second] = await Promise.all([
      flushOfflineOperations(accountA),
      flushOfflineOperations(accountA),
    ])

    expect(first.completed + second.completed).toBe(1)
    expect(fetchMock).toHaveBeenCalledTimes(2)
    expect(await pendingIntelligenceConfirmations(accountA.user.id)).toEqual([])
  })

  it.each([
    [409, "safety_blocked", "safety_blocked"],
    [422, "provider_validation_failed", "invalid_request"],
  ])("keeps a terminal %s rejection bounded", async (status, serverCode, expectedError) => {
    const fetchMock = vi.fn()
      .mockRejectedValueOnce(new TypeError("Failed to fetch"))
      .mockResolvedValue(new Response(JSON.stringify({ error: serverCode }), {
        status,
        headers: { "Content-Type": "application/json" },
      }))
    vi.stubGlobal("fetch", fetchMock)

    await confirmMobileIntelligenceDecision(
      accountA,
      decision("44444444-4444-4444-8444-444444444444"),
      "55555555-5555-4555-8555-555555555555",
    )
    await expect(flushOfflineOperations(accountA)).resolves.toMatchObject({ completed: 0, pending: 1, terminal: 1 })
    await expect(flushOfflineOperations(accountA)).resolves.toMatchObject({ completed: 0, pending: 1, terminal: 1 })

    expect(fetchMock).toHaveBeenCalledTimes(2)
    expect(await pendingIntelligenceConfirmations(accountA.user.id)).toEqual([
      expect.objectContaining({ state: "terminal", error: expectedError }),
    ])
  })
})
