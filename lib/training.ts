import type { ActivityType, WorkoutSession, WorkoutTemplate } from "./types"
import { id } from "./utils"

let lastWorkoutMutationMs = 0

export function orderedWorkoutMutationTimestamp(now = Date.now()) {
  lastWorkoutMutationMs = Math.max(now, lastWorkoutMutationMs + 1)
  return new Date(lastWorkoutMutationMs).toISOString()
}

export function isLiveWorkout(workout: WorkoutSession) {
  return workout.status === "active" || workout.status === "paused"
}

export function canStartWorkout(workouts: WorkoutSession[]) {
  return !workouts.some(isLiveWorkout)
}

export function sessionStatus(workout: WorkoutSession): NonNullable<WorkoutSession["status"]> {
  if (workout.status) return workout.status
  return workout.completed ? "completed" : "planned"
}

export function shouldAutosaveWorkout(status: WorkoutSession["status"], elapsedSeconds: number, persistedSeconds: number, intervalSeconds = 10) {
  return status === "active"
    && Number.isFinite(elapsedSeconds)
    && Number.isFinite(persistedSeconds)
    && elapsedSeconds >= persistedSeconds + Math.max(1, intervalSeconds)
}

export function workoutAutosaveSnapshot(workout: WorkoutSession, elapsedSeconds: number): WorkoutSession {
  const safeElapsed = Math.max(0, Math.floor(elapsedSeconds))
  return {
    ...workout,
    elapsedSeconds: safeElapsed,
    metrics: { ...(workout.metrics || {}), durationSeconds: safeElapsed },
  }
}

export function activityTypeForWorkout(type: WorkoutSession["type"]): ActivityType {
  if (type === "Mobility") return "mobility"
  if (type === "Cardio") return "cardio"
  return "strength"
}

export function sessionFromTemplate(template: WorkoutTemplate, recoverySnapshot: Record<string, unknown> = {}): WorkoutSession {
  const now = new Date().toISOString()
  return {
    id: id("workout"), templateId: template.id, name: template.name, type: template.type,
    activityType: template.activityType, durationMin: template.durationMin, progress: 0,
    exercises: cloneExercises(template.exercises, "session"), completed: false, status: "active",
    startedAt: now, elapsedSeconds: 0, metrics: { durationSeconds: 0 }, recoverySnapshot,
    source: "template", createdAt: now,
  }
}

export function templateFromSession(workout: WorkoutSession, source: WorkoutTemplate["source"] = "user"): WorkoutTemplate {
  const now = new Date().toISOString()
  return {
    id: id("template"), name: workout.name,
    activityType: workout.activityType ?? activityTypeForWorkout(workout.type), type: workout.type,
    durationMin: workout.durationMin, exercises: cloneExercises(workout.exercises, "template"),
    favorite: false, source, createdAt: now, updatedAt: now,
  }
}

export function duplicateTemplate(template: WorkoutTemplate): WorkoutTemplate {
  const now = new Date().toISOString()
  return { ...template, id: id("template"), name: `${template.name} Copy`, favorite: false, source: "user", exercises: cloneExercises(template.exercises, "copy"), createdAt: now, updatedAt: now }
}

function cloneExercises(exercises: WorkoutSession["exercises"], prefix: string) {
  return exercises.map((exercise, exerciseIndex) => ({
    ...exercise,
    id: id(`${prefix}-exercise-${exerciseIndex}`),
    sets: exercise.sets.map((set, setIndex) => ({ ...set, id: id(`${prefix}-set-${exerciseIndex}-${setIndex}`), done: false })),
  }))
}
