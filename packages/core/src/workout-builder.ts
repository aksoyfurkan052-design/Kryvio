export interface WorkoutExerciseDraft {
  id: string
  name: string
  sets: number
  reps: number
  weightKg: number
  rpe: number
  muscle: string
  equipment: string
}

export interface WorkoutExerciseRecord {
  id: string
  name: string
  muscle: string
  equipment: string
  prKg: number
  sets: Array<{ id: string; weight: number; reps: number; rpe: number; done: boolean }>
}

function finite(value: unknown, fallback: number) {
  const number = Number(value)
  return Number.isFinite(number) ? number : fallback
}

function clamp(value: number, minimum: number, maximum: number) {
  return Math.min(maximum, Math.max(minimum, value))
}

function draftId() {
  const suffix = typeof globalThis.crypto?.randomUUID === "function"
    ? globalThis.crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
  return `exercise-${suffix}`
}

export function normalizeWorkoutExerciseDraft(input: Partial<WorkoutExerciseDraft> = {}): WorkoutExerciseDraft {
  return {
    id: String(input.id || draftId()),
    name: String(input.name || "").trim(),
    sets: Math.round(clamp(finite(input.sets, 3), 1, 10)),
    reps: Math.round(clamp(finite(input.reps, 8), 1, 100)),
    weightKg: Math.round(clamp(finite(input.weightKg, 0), 0, 1000) * 10) / 10,
    rpe: Math.round(clamp(finite(input.rpe, 7), 1, 10) * 2) / 2,
    muscle: String(input.muscle || "Mixed").trim() || "Mixed",
    equipment: String(input.equipment || "Gym").trim() || "Gym",
  }
}

export function workoutDraftsFromExercises(exercises: readonly WorkoutExerciseRecord[]): WorkoutExerciseDraft[] {
  return exercises.map((exercise) => normalizeWorkoutExerciseDraft({
    id: exercise.id,
    name: exercise.name,
    sets: Math.max(1, exercise.sets.length),
    reps: exercise.sets[0]?.reps ?? 8,
    weightKg: exercise.sets[0]?.weight ?? exercise.prKg ?? 0,
    rpe: exercise.sets[0]?.rpe ?? 7,
    muscle: exercise.muscle,
    equipment: exercise.equipment,
  }))
}

export function workoutExercisesFromDrafts(drafts: readonly WorkoutExerciseDraft[]): WorkoutExerciseRecord[] {
  return drafts.map((input) => {
    const draft = normalizeWorkoutExerciseDraft(input)
    return {
      id: draft.id,
      name: draft.name,
      muscle: draft.muscle,
      equipment: draft.equipment,
      prKg: draft.weightKg,
      sets: Array.from({ length: draft.sets }, (_, index) => ({
        id: `${draft.id}-set-${index + 1}`,
        weight: draft.weightKg,
        reps: draft.reps,
        rpe: draft.rpe,
        done: false,
      })),
    }
  })
}

export function moveWorkoutExerciseDraft(drafts: readonly WorkoutExerciseDraft[], from: number, to: number): WorkoutExerciseDraft[] {
  if (from < 0 || from >= drafts.length || to < 0 || to >= drafts.length || from === to) return [...drafts]
  const next = [...drafts]
  const [item] = next.splice(from, 1)
  next.splice(to, 0, item)
  return next
}

export function workoutExerciseDraftErrors(drafts: readonly WorkoutExerciseDraft[]) {
  if (!drafts.length) return ["workout_exercise_required"] as const
  if (drafts.some((draft) => !draft.name.trim())) return ["exercise_name_required"] as const
  return [] as const
}
