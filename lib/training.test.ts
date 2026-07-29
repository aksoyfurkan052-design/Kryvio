import { describe, expect, it } from "vitest"
import { canStartWorkout, duplicateTemplate, isLiveWorkout, orderedWorkoutMutationTimestamp, sessionFromTemplate, shouldAutosaveWorkout, workoutAutosaveSnapshot } from "@/lib/training"
import type { WorkoutTemplate } from "@/lib/types"

const template: WorkoutTemplate = {
  id: "template-1",
  name: "Full Body",
  activityType: "strength",
  type: "Full Body",
  durationMin: 45,
  exercises: [{ id: "exercise-1", name: "Squat", muscle: "Legs", equipment: "Barbell", prKg: 80, sets: [{ id: "set-1", weight: 60, reps: 8, rpe: 7, done: true }] }],
  favorite: false,
  source: "user",
  createdAt: "2026-07-02T00:00:00.000Z",
  updatedAt: "2026-07-02T00:00:00.000Z",
}

describe("training session lifecycle", () => {
  it("creates a session only through an explicit template start", () => {
    const session = sessionFromTemplate(template, { readiness: 72 })
    expect(session.status).toBe("active")
    expect(session.templateId).toBe(template.id)
    expect(session.exercises[0].sets[0].done).toBe(false)
    expect(isLiveWorkout(session)).toBe(true)
  })

  it("blocks a second active or paused session", () => {
    const session = sessionFromTemplate(template)
    expect(canStartWorkout([session])).toBe(false)
    expect(canStartWorkout([{ ...session, status: "paused" }])).toBe(false)
    expect(canStartWorkout([{ ...session, status: "completed", completed: true }])).toBe(true)
  })

  it("duplicates templates without sharing exercise or set identifiers", () => {
    const copy = duplicateTemplate(template)
    expect(copy.id).not.toBe(template.id)
    expect(copy.exercises[0].id).not.toBe(template.exercises[0].id)
    expect(copy.exercises[0].sets[0].id).not.toBe(template.exercises[0].sets[0].id)
  })

  it("autosaves only active sessions after the persistence interval", () => {
    expect(shouldAutosaveWorkout("active", 10, 0)).toBe(true)
    expect(shouldAutosaveWorkout("active", 19, 10)).toBe(false)
    expect(shouldAutosaveWorkout("paused", 20, 0)).toBe(false)
    expect(shouldAutosaveWorkout("completed", 20, 0)).toBe(false)
  })

  it("stores elapsed time in both the session and activity metrics", () => {
    const session = sessionFromTemplate(template)
    const snapshot = workoutAutosaveSnapshot({ ...session, metrics: { durationSeconds: 0, distanceKm: 2.5 } }, 12.9)
    expect(snapshot.elapsedSeconds).toBe(12)
    expect(snapshot.metrics).toEqual({ durationSeconds: 12, distanceKm: 2.5 })
  })

  it("creates strictly ordered mutation timestamps when the wall clock does not advance", () => {
    const first = Date.parse(orderedWorkoutMutationTimestamp(1_000))
    const second = Date.parse(orderedWorkoutMutationTimestamp(1_000))
    const clockMovedBack = Date.parse(orderedWorkoutMutationTimestamp(999))

    expect(second).toBeGreaterThan(first)
    expect(clockMovedBack).toBeGreaterThan(second)
  })
})
