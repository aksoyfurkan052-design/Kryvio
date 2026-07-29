import { describe, expect, it, vi } from "vitest"
import { buildTemplate, classifyWorkoutMutation, sessionUpdateSchema, templatePayloadSchema, workoutSessionIdForRequest } from "@/lib/workoutApi"

vi.mock("server-only", () => ({}))

describe("workout API contracts", () => {
  it("preserves a client id for an idempotent template write", () => {
    const payload = templatePayloadSchema.parse({
      id: "template-client-123",
      name: "Full body",
      activityType: "strength",
      type: "Full Body",
      durationMin: 45,
      exercises: [],
      favorite: false,
    })
    expect(buildTemplate(payload).id).toBe("template-client-123")
  })

  it("rejects unsafe template ids", () => {
    expect(() => templatePayloadSchema.parse({
      id: "../other-account",
      name: "Invalid",
      activityType: "strength",
      type: "Full Body",
      durationMin: 45,
      exercises: [],
      favorite: false,
    })).toThrow()
  })

  it("derives a stable session id from the idempotency request", () => {
    expect(workoutSessionIdForRequest("3acb7a22-bf46-4bd0-9ed2-537f20329780"))
      .toBe("workout-3acb7a22-bf46-4bd0-9ed2-537f20329780")
  })

  it("treats an identical mutation request as a replay", () => {
    expect(classifyWorkoutMutation({
      status: "active",
      metrics: {
        _kryvioMutationId: "3acb7a22-bf46-4bd0-9ed2-537f20329780",
        _kryvioMutationAt: "2026-07-27T08:00:00.000Z",
      },
    }, {
      status: "active",
      mutationCreatedAt: "2026-07-27T08:00:00.000Z",
    }, "3acb7a22-bf46-4bd0-9ed2-537f20329780")).toBe("replay")
  })

  it("ignores an older queued snapshot so the latest set state wins", () => {
    expect(classifyWorkoutMutation({
      status: "active",
      metrics: { _kryvioMutationAt: "2026-07-27T08:00:02.000Z" },
    }, {
      status: "active",
      mutationCreatedAt: "2026-07-27T08:00:01.000Z",
    }, "bc917791-ff13-4eed-bd9a-25c786a12af0")).toBe("stale")
  })

  it("makes finish terminal and idempotent", () => {
    const current = {
      status: "completed",
      metrics: { _kryvioMutationAt: "2026-07-27T08:00:02.000Z" },
    }
    expect(classifyWorkoutMutation(current, {
      status: "completed",
      mutationCreatedAt: "2026-07-27T08:00:03.000Z",
    }, "6974834f-42af-40bf-b5f0-f02832d76dad")).toBe("replay")
    expect(classifyWorkoutMutation(current, {
      status: "active",
      mutationCreatedAt: "2026-07-27T08:00:03.000Z",
    }, "9d944085-d91b-45d3-a9bb-09c2cc6bb801")).toBe("stale")
  })

  it("validates the durable mutation timestamp", () => {
    expect(sessionUpdateSchema.parse({
      status: "paused",
      mutationCreatedAt: "2026-07-27T08:00:00.000Z",
    }).mutationCreatedAt).toBe("2026-07-27T08:00:00.000Z")
    expect(() => sessionUpdateSchema.parse({
      status: "paused",
      mutationCreatedAt: "not-a-date",
    })).toThrow()
  })
})
