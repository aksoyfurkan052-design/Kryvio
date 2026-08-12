import { describe, expect, it, vi } from "vitest"
import { adaptiveTrainingSessionToTemplate, applyStoredTrainingAdaptations, buildTemplate, classifyWorkoutMutation, sessionUpdateSchema, templatePayloadSchema, workoutSessionIdForRequest } from "@/lib/workoutApi"
import type { AdaptiveTrainingPlan } from "@kryvio/core"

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

  it("maps a confirmed adaptive session into the existing workout engine without inventing load", () => {
    const session: AdaptiveTrainingPlan["sessions"][number] = {
      id: "session-1-full_body_a", dayIndex: 1, preferredDay: null, nameKey: "full_body_a", focus: "foundation", estimatedDurationMin: 40,
      exercises: [{ id: "session-1-goblet_squat", exerciseKey: "goblet_squat", movementPattern: "squat", primaryMuscle: "quads", role: "primary_compound", equipment: "dumbbells", sets: 2, repRange: { minimum: 6, maximum: 12 }, rirTarget: 3, effortCue: "challenging", restSeconds: 120, optional: false }],
      cardio: null,
    }
    const plan = { id: "training-plan-account-request", version: 3, generatedAt: "2026-07-31T09:00:00.000Z" } as AdaptiveTrainingPlan
    const template = adaptiveTrainingSessionToTemplate({ userId: "account-a", plan, session })
    expect(template).toMatchObject({ name: "kryvio.adaptive.full_body_a", source: "kryvio", activityType: "strength", type: "Full Body" })
    expect(template.exercises[0]).toMatchObject({ name: "kryvio.exercise.goblet_squat", prKg: 0 })
    expect(template.exercises[0].sets).toEqual([
      expect.objectContaining({ weight: 0, reps: 6, rpe: 7, done: false }),
      expect.objectContaining({ weight: 0, reps: 6, rpe: 7, done: false }),
    ])
  })

  it("projects only the latest confirmed session adjustment onto a workout instance", () => {
    const session: AdaptiveTrainingPlan["sessions"][number] = {
      id: "session-1-full_body_a", dayIndex: 1, preferredDay: null, nameKey: "full_body_a", focus: "foundation", estimatedDurationMin: 40,
      exercises: [{ id: "session-1-goblet_squat", exerciseKey: "goblet_squat", movementPattern: "squat", primaryMuscle: "quads", role: "primary_compound", equipment: "dumbbells", sets: 3, repRange: { minimum: 6, maximum: 12 }, rirTarget: 3, effortCue: "challenging", restSeconds: 120, optional: true }],
      cardio: null,
    }
    const plan = { id: "training-plan-account-request", version: 3, generatedAt: "2026-07-31T09:00:00.000Z" } as AdaptiveTrainingPlan
    const template = adaptiveTrainingSessionToTemplate({ userId: "account-a", plan, session })
    const adjusted = applyStoredTrainingAdaptations(template, plan.version, [{
      id: "event-1", canonical_event_type: "session_volume_reduced", canonical_status: "applied", parent_event_id: null, created_at: "2026-08-01T10:00:00.000Z",
      applied_after_snapshot: { sessionId: session.id, exerciseId: session.exercises[0].id, field: "working_sets", value: 2, totalSessionSets: 2 },
    }])
    expect(adjusted.exercises[0].sets).toHaveLength(2)
    expect(template.exercises[0].sets).toHaveLength(3)
  })

  it("ignores a reverted adjustment and never derives a load from an invalid snapshot", () => {
    const session: AdaptiveTrainingPlan["sessions"][number] = {
      id: "session-1-full_body_a", dayIndex: 1, preferredDay: null, nameKey: "full_body_a", focus: "foundation", estimatedDurationMin: 40,
      exercises: [{ id: "session-1-row", exerciseKey: "row", movementPattern: "horizontal_pull", primaryMuscle: "back", role: "primary_compound", equipment: "dumbbells", sets: 2, repRange: { minimum: 6, maximum: 12 }, rirTarget: 3, effortCue: "challenging", restSeconds: 120, optional: false }],
      cardio: null,
    }
    const plan = { id: "training-plan-account-request", version: 4, generatedAt: "2026-07-31T09:00:00.000Z" } as AdaptiveTrainingPlan
    const template = adaptiveTrainingSessionToTemplate({ userId: "account-a", plan, session })
    const adjusted = applyStoredTrainingAdaptations(template, plan.version, [
      { id: "event-1", canonical_event_type: "load_progression_applied", canonical_status: "applied", parent_event_id: null, created_at: "2026-08-01T10:00:00.000Z", applied_after_snapshot: { sessionId: session.id, exerciseId: session.exercises[0].id, field: "load_kg", value: 42.5, totalSessionSets: 2 } },
      { id: "event-2", canonical_event_type: "adaptation_reverted", canonical_status: "reverted", parent_event_id: "event-1", created_at: "2026-08-01T11:00:00.000Z", applied_after_snapshot: { sessionId: session.id, exerciseId: session.exercises[0].id, field: "load_kg", value: 40, totalSessionSets: 2 } },
      { id: "event-3", canonical_event_type: "load_progression_applied", canonical_status: "applied", parent_event_id: null, created_at: "2026-08-01T12:00:00.000Z", applied_after_snapshot: { sessionId: session.id, exerciseId: session.exercises[0].id, field: "load_kg", value: 0, totalSessionSets: 2 } },
    ])
    expect(adjusted.exercises[0].sets.every((set) => set.weight === 0)).toBe(true)
  })
})
