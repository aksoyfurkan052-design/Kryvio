import type { AppState, DailyTargets, FoodEntry, MicroNutrients, WorkoutSession } from "@/lib/types"
import { microGoals } from "@/lib/demo"
import { nextTrainingReminder, workoutSummary } from "@/lib/workoutMemory"
import { tierForLift } from "@/lib/gamification"
import { number } from "@/lib/utils"

type Stats = {
  calories: number
  protein: number
  carbs: number
  fat: number
  fiber: number
  sugar: number
  salt: number
  micros: Record<string, number>
  water: number
  steps: number
  workoutCount: number
  completedWorkouts: number
}

export function macroGap(stats: Stats, targets: DailyTargets) {
  return {
    calories: Math.round(targets.caloriesTarget - stats.calories),
    protein: Math.round(targets.proteinTarget - stats.protein),
    carbs: Math.round(targets.carbsTarget - stats.carbs),
    fat: Math.round(targets.fatTarget - stats.fat),
  }
}

export function microScore(micros: Record<string, number>) {
  const entries = Object.entries(microGoals) as Array<[keyof MicroNutrients, number]>
  const total = entries.reduce((sum, [key, target]) => {
    const value = Number(micros[key] ?? 0)
    return sum + Math.min(100, Math.round((value / Math.max(1, target)) * 100))
  }, 0)
  return Math.round(total / entries.length)
}

export function mealQuality(foods: FoodEntry[], stats: Stats, targets: DailyTargets) {
  const proteinPct = Math.min(100, Math.round((stats.protein / Math.max(1, targets.proteinTarget)) * 100))
  const fiberPct = Math.min(100, Math.round((stats.fiber / 30) * 100))
  const micro = microScore(stats.micros)
  const sugarWarning = stats.sugar > 75 ? -12 : 0
  const saltWarning = stats.salt > 6 ? -10 : 0
  const mealCount = Math.min(100, foods.length * 24)
  const score = Math.max(0, Math.min(100, Math.round(proteinPct * 0.36 + fiberPct * 0.18 + micro * 0.26 + mealCount * 0.2 + sugarWarning + saltWarning)))
  const label = score >= 85 ? "stark" : score >= 65 ? "solide" : score >= 40 ? "noch offen" : "zu wenig Daten"
  return { score, label, proteinPct, fiberPct, micro }
}

export function bestLift(workouts: WorkoutSession[]) {
  return workouts
    .flatMap((workout) => workout.exercises.flatMap((exercise) => exercise.sets.map((set) => ({ workout, exercise, set }))))
    .filter((x) => x.set.done)
    .sort((a, b) => b.set.weight * b.set.reps - a.set.weight * a.set.reps)[0]
}

export function weeklyWorkoutLoad(workouts: WorkoutSession[]) {
  const since = Date.now() - 7 * 86400000
  const recent = workouts.filter((w) => new Date(w.createdAt).getTime() >= since)
  const completed = recent.filter((w) => w.completed)
  const volume = recent.reduce((sum, workout) => sum + workoutSummary(workout).volume, 0)
  const sets = recent.reduce((sum, workout) => sum + workout.exercises.flatMap((e) => e.sets).filter((s) => s.done).length, 0)
  return { recent, completed, volume: Math.round(volume), sets }
}

export function recoveryVerdict(targets: DailyTargets) {
  if (targets.recoveryScore === null) return { title: "Kalibrierung", body: "Verbinde Health oder mache den kurzen Check-in. Bis dahin bleibt der Basisplan stabil.", tone: "gold" as const }
  if (targets.recoveryScore >= 82) return { title: "Attack Day", body: "Recovery ist stark. Heute Progression oder schwere Top-Sets möglich.", tone: "green" as const }
  if (targets.recoveryScore >= 62) return { title: "Normaler Trainingstag", body: "Recovery passt. Trainiere nach Plan, aber halte RPE kontrolliert.", tone: "cyan" as const }
  return { title: "Defensiver Tag", body: "Schlaf, Stress oder HRV drücken Recovery. Technik, Pump oder Zone-2 statt Ego-Lifts.", tone: "gold" as const }
}

export function nextWorkoutSuggestion(state: AppState, targets: DailyTargets) {
  const reminder = nextTrainingReminder(state.workouts)
  const lastCompleted = [...state.workouts].filter((w) => w.completed).sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())[0]
  const preferred = state.user.preferredSplit
  const recovery = recoveryVerdict(targets)
  const focus = lastCompleted?.type === "Push" ? "Pull" : lastCompleted?.type === "Pull" ? "Legs" : lastCompleted?.type === "Legs" ? "Push" : preferred
  return {
    focus,
    reminder,
    title: recovery.tone === "green" ? `${focus}: Progress versuchen` : recovery.tone === "cyan" ? `${focus}: sauber trainieren` : `${focus}: leicht halten`,
    body: `${reminder} ${recovery.body}`,
  }
}

export function dailyInsight(state: AppState, stats: Stats, targets: DailyTargets) {
  const gap = macroGap(stats, targets)
  const quality = mealQuality(state.foods, stats, targets)
  const recovery = recoveryVerdict(targets)
  const workout = nextWorkoutSuggestion(state, targets)
  const kcalText = gap.calories >= 250 ? `Dir fehlen noch ${number(gap.calories)} kcal.` : gap.calories < -150 ? `Du bist ${number(Math.abs(gap.calories))} kcal über Ziel.` : "Kalorien sind nah am Ziel."
  const proteinText = gap.protein > 20 ? `Protein offen: ${gap.protein}g.` : gap.protein < -10 ? "Proteinziel erreicht." : "Protein fast im Ziel."
  return {
    title: "Heute konkret",
    summary: `${kcalText} ${proteinText} ${recovery.title}.`,
    actions: [
      gap.protein > 20 ? `Iss jetzt 35-45g Protein, z.B. Skyr, Hähnchen, Thunfisch oder Whey.` : `Halte Protein stabil und fokussiere Mikros/Fiber.`,
      workout.title,
      quality.score < 65 ? `Food-Qualität: ${quality.score}/100. Ergänze Gemüse, Obst oder magnesiumreiche Lebensmittel.` : `Food-Qualität: ${quality.score}/100. Weiter so.`,
    ],
    recovery,
    workout,
    quality,
    gap,
  }
}

export function coachSystemSummary(state: AppState, stats: Stats, targets: DailyTargets) {
  const insight = dailyInsight(state, stats, targets)
  const lift = bestLift(state.workouts)
  const weekly = weeklyWorkoutLoad(state.workouts)
  const benchRank = lift ? tierForLift(lift.exercise.name, lift.set.weight, lift.set.reps, state.user.age) : null
  return {
    insight,
    weekly,
    lift: lift ? `${lift.exercise.name} ${lift.set.weight}kg x ${lift.set.reps}${benchRank ? ` · ${benchRank.tier}` : ""}` : "Noch kein Lift gespeichert",
    promptFacts: [
      `Ziel: ${state.user.goal}, ${state.user.weightKg}kg -> ${state.user.targetWeightKg}kg`,
      `Heute: ${stats.calories}/${targets.caloriesTarget} kcal, Protein ${Math.round(stats.protein)}/${Math.round(targets.proteinTarget)}g`,
      `Recovery: ${targets.recoveryScore === null ? "pending" : `${targets.recoveryScore}/100`}, Schritte ${targets.steps}`,
      `Training Woche: ${weekly.completed.length} abgeschlossen, ${weekly.sets} Sets, ${weekly.volume}kg Volumen`,
      `Plan: ${state.user.plan}`,
    ],
  }
}
