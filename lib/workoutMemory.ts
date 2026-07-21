import type { Exercise, WorkoutSession } from "@/lib/types"
import { estimateOneRepMax } from "@/lib/utils"

const exerciseAliases: Record<string, { name: string; muscle: string; equipment: string; type: WorkoutSession["type"] }> = {
  bench: { name: "Bench Press", muscle: "Chest", equipment: "Barbell", type: "Push" },
  bankdrücken: { name: "Bench Press", muscle: "Chest", equipment: "Barbell", type: "Push" },
  brustpresse: { name: "Chest Press", muscle: "Chest", equipment: "Machine", type: "Push" },
  squat: { name: "Squat", muscle: "Legs", equipment: "Barbell", type: "Legs" },
  kniebeuge: { name: "Squat", muscle: "Legs", equipment: "Barbell", type: "Legs" },
  deadlift: { name: "Deadlift", muscle: "Posterior", equipment: "Barbell", type: "Pull" },
  kreuzheben: { name: "Deadlift", muscle: "Posterior", equipment: "Barbell", type: "Pull" },
  row: { name: "Cable Row", muscle: "Back", equipment: "Cable", type: "Pull" },
  rudern: { name: "Cable Row", muscle: "Back", equipment: "Cable", type: "Pull" },
  pulldown: { name: "Lat Pulldown", muscle: "Back", equipment: "Cable", type: "Pull" },
  latziehen: { name: "Lat Pulldown", muscle: "Back", equipment: "Cable", type: "Pull" },
  shoulder: { name: "Shoulder Press", muscle: "Shoulders", equipment: "Dumbbell", type: "Push" },
  schulterdrücken: { name: "Shoulder Press", muscle: "Shoulders", equipment: "Dumbbell", type: "Push" },
  dips: { name: "Dips", muscle: "Triceps", equipment: "Bodyweight", type: "Push" },
  curl: { name: "Biceps Curl", muscle: "Biceps", equipment: "Dumbbell", type: "Pull" },
  beinpresse: { name: "Leg Press", muscle: "Legs", equipment: "Machine", type: "Legs" },
  leg: { name: "Leg Press", muscle: "Legs", equipment: "Machine", type: "Legs" },
}

function identifyExercise(line: string) {
  const lower = line.toLowerCase()
  const key = Object.keys(exerciseAliases).find((alias) => lower.includes(alias))
  return key ? exerciseAliases[key] : { name: line.split(/\d/)[0].trim() || "Custom Exercise", muscle: "Mixed", equipment: "Gym", type: "Full Body" as const }
}

function parseNumbers(line: string) {
  const weightMatch = line.match(/(\d+(?:[,.]\d+)?)\s*(?:kg|kilo)/i)
  const weight = weightMatch ? Number(weightMatch[1].replace(",", ".")) : 0
  const setsXReps = line.match(/(\d+)\s*x\s*(\d+)/i) || line.match(/(\d+)\s*sets?\s*(?:x|mit)?\s*(\d+)/i) || line.match(/(\d+)\s*×\s*(\d+)/i)
  const compact = line.match(/(\d+)\s*x\s*(\d+)/i)
  const German = line.match(/(\d+)\s*sätze?\s*(?:mit|x)?\s*(\d+)/i)
  const triple = line.match(/(\d+)\s*x\s*(\d+)\s*(?:@|rpe)?\s*(\d+)?/i)
  const sets = Number(setsXReps?.[1] ?? German?.[1] ?? compact?.[1] ?? 3)
  const reps = Number(setsXReps?.[2] ?? German?.[2] ?? compact?.[2] ?? 10)
  const rpeMatch = line.match(/rpe\s*(\d+(?:[,.]\d+)?)/i)
  const rpe = rpeMatch ? Number(rpeMatch[1].replace(",", ".")) : Number(triple?.[3] ?? 7)
  return { weight, sets: Math.max(1, Math.min(10, sets)), reps: Math.max(1, Math.min(50, reps)), rpe: Math.max(1, Math.min(10, rpe)) }
}

export function parseWorkoutText(input: string): Omit<WorkoutSession, "id" | "createdAt" | "completed"> | null {
  const lines = input.split(/\n|;/).map((line) => line.trim()).filter(Boolean)
  const exerciseLines = lines.filter((line) => /\d/.test(line))
  if (!exerciseLines.length) return null
  const exercises: Exercise[] = exerciseLines.map((line, index) => {
    const meta = identifyExercise(line)
    const parsed = parseNumbers(line)
    const setList = Array.from({ length: parsed.sets }, (_, setIndex) => ({ id: `set-${Date.now()}-${index}-${setIndex}`, weight: parsed.weight, reps: parsed.reps, rpe: parsed.rpe, done: true }))
    return { id: `ex-${Date.now()}-${index}`, name: meta.name, muscle: meta.muscle, equipment: meta.equipment, prKg: parsed.weight, sets: setList }
  })
  const typeCounts = exercises.reduce<Record<string, number>>((acc, ex) => {
    const original = exerciseLines[exercises.indexOf(ex)] ?? ""
    const type = identifyExercise(original).type
    acc[type] = (acc[type] ?? 0) + 1
    return acc
  }, {})
  const type = (Object.entries(typeCounts).sort((a, b) => b[1] - a[1])[0]?.[0] ?? "Full Body") as WorkoutSession["type"]
  return {
    name: `${type} Memory ${new Date().toLocaleDateString("de-DE")}`,
    type,
    durationMin: Math.max(35, exercises.length * 12),
    progress: 100,
    exercises,
  }
}

export function workoutSummary(workout: WorkoutSession) {
  const sets = workout.exercises.flatMap((exercise) => exercise.sets)
  const volume = sets.reduce((sum, set) => sum + set.weight * set.reps, 0)
  const best = workout.exercises
    .flatMap((exercise) => exercise.sets.map((set) => ({ exercise: exercise.name, weight: set.weight, reps: set.reps, oneRm: estimateOneRepMax(set.weight, set.reps) })))
    .sort((a, b) => b.oneRm - a.oneRm)[0]
  return { volume, sets: sets.length, best }
}

export function nextProgressionForExercise(workouts: WorkoutSession[], exerciseName: string) {
  const matches = workouts
    .flatMap((workout) => workout.exercises.flatMap((exercise) => exercise.name.toLowerCase() === exerciseName.toLowerCase() ? exercise.sets.map((set) => ({ workout, exercise, set })) : []))
    .filter((item) => item.set.done)
    .sort((a, b) => new Date(b.workout.createdAt).getTime() - new Date(a.workout.createdAt).getTime())
  const last = matches[0]
  if (!last) return `Noch kein ${exerciseName} gespeichert.`
  const nextReps = last.set.reps >= 10 ? 6 : last.set.reps + 1
  const nextWeight = last.set.reps >= 10 ? last.set.weight + 2.5 : last.set.weight
  return `Letztes Mal ${exerciseName}: ${last.set.weight}kg x ${last.set.reps}. Nächstes Ziel: ${nextWeight}kg x ${nextReps} bei RPE 7-8.`
}

export function nextTrainingReminder(workouts: WorkoutSession[]) {
  const completed = workouts.filter((w) => w.completed).sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
  const last = completed[0]
  if (!last) return "Starte mit Full Body oder speichere dein erstes Training als Text."
  const daysAgo = Math.floor((Date.now() - new Date(last.createdAt).getTime()) / 86400000)
  const next = last.type === "Push" ? "Pull" : last.type === "Pull" ? "Legs" : last.type === "Legs" ? "Push" : "Full Body"
  if (daysAgo >= 5) return `Du hast seit ${daysAgo} Tagen kein Workout abgeschlossen. Heute wäre ein leichtes ${next} sinnvoll.`
  return `Letztes Training war ${last.name}. Nächster sinnvoller Fokus: ${next}.`
}
