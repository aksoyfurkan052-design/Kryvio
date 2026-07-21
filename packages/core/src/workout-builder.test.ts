import { describe, expect, it } from "vitest"
import {
  moveWorkoutExerciseDraft,
  normalizeWorkoutExerciseDraft,
  workoutDraftsFromExercises,
  workoutExerciseDraftErrors,
  workoutExercisesFromDrafts,
} from "./workout-builder"

describe("structured workout builder", () => {
  it("normalizes numeric fields to safe training limits", () => {
    expect(normalizeWorkoutExerciseDraft({ id: "a", name: "  Bench Press  ", sets: 0, reps: 150, weightKg: -5, rpe: 12 })).toEqual({
      id: "a",
      name: "Bench Press",
      sets: 1,
      reps: 100,
      weightKg: 0,
      rpe: 10,
      muscle: "Mixed",
      equipment: "Gym",
    })
  })

  it("maps existing exercises into editable rows without losing order", () => {
    const drafts = workoutDraftsFromExercises([
      { id: "bench", name: "Bench Press", muscle: "Chest", equipment: "Barbell", prKg: 80, sets: [{ id: "s1", weight: 70, reps: 8, rpe: 8, done: false }, { id: "s2", weight: 70, reps: 8, rpe: 8, done: false }] },
      { id: "row", name: "Cable Row", muscle: "Back", equipment: "Cable", prKg: 55, sets: [{ id: "s3", weight: 50, reps: 10, rpe: 7, done: false }] },
    ])

    expect(drafts.map((draft) => draft.name)).toEqual(["Bench Press", "Cable Row"])
    expect(drafts[0]).toMatchObject({ sets: 2, reps: 8, weightKg: 70, rpe: 8 })
  })

  it("reorders exercises without mutating the original list", () => {
    const drafts = [
      normalizeWorkoutExerciseDraft({ id: "a", name: "A" }),
      normalizeWorkoutExerciseDraft({ id: "b", name: "B" }),
      normalizeWorkoutExerciseDraft({ id: "c", name: "C" }),
    ]

    expect(moveWorkoutExerciseDraft(drafts, 2, 0).map((draft) => draft.id)).toEqual(["c", "a", "b"])
    expect(drafts.map((draft) => draft.id)).toEqual(["a", "b", "c"])
  })

  it("requires named exercises and persists one set record per configured set", () => {
    const invalid = [normalizeWorkoutExerciseDraft({ id: "empty", name: " " })]
    expect(workoutExerciseDraftErrors(invalid)).toEqual(["exercise_name_required"])

    const records = workoutExercisesFromDrafts([
      normalizeWorkoutExerciseDraft({ id: "squat", name: "Squat", sets: 3, reps: 6, weightKg: 90, rpe: 8, muscle: "Legs", equipment: "Barbell" }),
    ])
    expect(records[0].sets).toHaveLength(3)
    expect(records[0].sets[2]).toEqual({ id: "squat-set-3", weight: 90, reps: 6, rpe: 8, done: false })
    expect(records[0].prKg).toBe(90)
  })
})
