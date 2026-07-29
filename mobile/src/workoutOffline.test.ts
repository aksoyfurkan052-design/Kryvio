import { describe, expect, it } from "vitest"
import type { WorkoutSession } from "../../lib/types"
import { activeWorkoutWithQueuedCompletion, normalizeWorkoutOperationPayload, workoutsWithQueuedCompletion } from "./workoutOffline"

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
        mutationCreatedAt: "2026-07-19T21:30:00.000Z",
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
        mutationCreatedAt: "2026-07-19T21:30:00.000Z",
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
      mutationCreatedAt: fallback.createdAt,
      endedAt: "2026-07-19T21:30:00.000Z",
      completedDayKey: "2026-07-19",
      timezone: "Europe/Vienna",
      metrics: { sessionRpe: 8 },
    })
  })

  it("keeps an offline completion visible without reviving the stale active row", () => {
    const active = workout({ id: "session-1", status: "active", completed: false, progress: 40 })
    const queued = workout({ id: "session-1", status: "completed", completed: true, progress: 100 })
    const serverHistory = workout({ id: "session-0", status: "completed", completed: true, progress: 100 })

    expect(activeWorkoutWithQueuedCompletion([active, serverHistory], queued)).toBeUndefined()
    expect(workoutsWithQueuedCompletion([active, serverHistory], queued).map((item) => item.id)).toEqual(["session-1", "session-0"])
  })

  it("replaces the optimistic completion once the server confirms it", () => {
    const queued = workout({ id: "session-1", status: "completed", completed: true, progress: 100 })
    const confirmed = workout({ id: "session-1", status: "completed", completed: true, progress: 100, elapsedSeconds: 900 })

    expect(workoutsWithQueuedCompletion([confirmed], queued)).toEqual([confirmed])
  })
})

function workout(patch: Partial<WorkoutSession>): WorkoutSession {
  return {
    id: "session",
    name: "QA Session",
    type: "Full Body",
    activityType: "strength",
    durationMin: 30,
    exercises: [],
    status: "active",
    completed: false,
    progress: 0,
    createdAt: "2026-07-19T08:00:00.000Z",
    ...patch,
  }
}
