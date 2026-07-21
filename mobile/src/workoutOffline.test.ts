import { describe, expect, it } from "vitest"
import { normalizeWorkoutOperationPayload } from "./workoutOffline"

const fallback = {
  id: "workout:session-1",
  idempotencyKey: "request-1",
  createdAt: "2026-07-20T08:00:00.000Z",
}

describe("offline workout compatibility", () => {
  it("keeps the canonical payload and its original local completion day", () => {
    const payload = normalizeWorkoutOperationPayload({
      id: "session-1",
      idempotencyKey: "request-1",
      body: {
        status: "completed",
        elapsedSeconds: 2_400,
        endedAt: "2026-07-19T21:30:00.000Z",
        completedDayKey: "2026-07-19",
        timezone: "Europe/Vienna",
      },
    }, fallback)

    expect(payload).toEqual({
      id: "session-1",
      idempotencyKey: "request-1",
      body: {
        status: "completed",
        elapsedSeconds: 2_400,
        endedAt: "2026-07-19T21:30:00.000Z",
        completedDayKey: "2026-07-19",
        timezone: "Europe/Vienna",
      },
    })
  })

  it("normalizes a queued legacy row without moving it to the replay day", () => {
    const payload = normalizeWorkoutOperationPayload({
      id: "session-1",
      values: {
        status: "completed",
        elapsed_seconds: 2_400,
        ended_at: "2026-07-19T21:30:00.000Z",
        metrics: { sessionRpe: 8 },
      },
      timezone: "Europe/Vienna",
    }, fallback)

    expect(payload.body).toMatchObject({
      status: "completed",
      elapsedSeconds: 2_400,
      endedAt: "2026-07-19T21:30:00.000Z",
      completedDayKey: "2026-07-19",
      timezone: "Europe/Vienna",
      metrics: { sessionRpe: 8 },
    })
  })
})
