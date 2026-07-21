import { emptyMicros, foodDatabase, workoutTemplates } from "@/lib/demo"
import type { AppState, Challenge, FoodEntry, MealType, UserProfile, WorkoutSession, AiMessage, DailyTargets } from "@/lib/types"
import { id } from "@/lib/utils"
import { isLiveWorkout } from "@/lib/training"

export type CoreAction = { label: string; href: string; tone: "nutrition" | "training" | "coach" | "device" }
export type CoreLoopPlan = { recovery: number; headline: string; nextAction: CoreAction; trainingName: string; trainingMinutes: string; coachLines: string[]; dayGoal: string }

function safeNum(value: number, fallback: number) { return Number.isFinite(value) && value > 0 ? value : fallback }
export function userHasUsablePlan(user: UserProfile) { return Boolean(user.onboardingDone && user.age > 0 && user.heightCm > 0 && user.weightKg > 0 && user.caloriesTarget > 0 && user.proteinTarget > 0) }
function templateForProfile(user: UserProfile) { if (user.preferredSplit === "Push Pull Legs") return workoutTemplates.find((w) => w.name === "Push Power") ?? workoutTemplates[0]; return workoutTemplates[0] }

export function buildStarterWorkout(user: UserProfile): WorkoutSession {
  const template = templateForProfile(user)
  const experience = safeNum(user.trainingExperienceMonths, 0)
  const factor = experience >= 24 ? 1.25 : experience >= 12 ? 1.12 : experience >= 4 ? 1 : 0.85
  return {
    id: id("starter-workout"), name: template.name, type: template.type, durationMin: template.durationMin, progress: 0, completed: false, createdAt: new Date().toISOString(),
    exercises: template.exercises.map((exercise, exerciseIndex) => ({ id: id(`starter-ex-${exerciseIndex}`), name: exercise.name, muscle: exercise.muscle, equipment: exercise.equipment, prKg: Math.max(10, Math.round(exercise.prKg * factor * 2) / 2), sets: exercise.sets.map((set, setIndex) => ({ id: id(`starter-set-${exerciseIndex}-${setIndex}`), weight: Math.max(5, Math.round(Number(set[0]) * factor * 2) / 2), reps: Number(set[1]), rpe: Number(set[2]), done: false })) })),
  }
}

export function starterMealSuggestions(user: UserProfile): Array<Omit<FoodEntry, "id" | "createdAt">> {
  const halal = user.dietPreference === "halal"
  const foods = foodDatabase.map((food) => ({ ...food, micros: { ...emptyMicros, ...food.micros } }))
  const preferred = [foods.find((f) => halal && f.name.includes("Halal")), foods.find((f) => f.name === "Protein Skyr Bowl"), foods.find((f) => f.name === "Chicken Rice Box"), foods.find((f) => f.name === "Tuna Wrap"), foods.find((f) => f.name === "Whey Banana Shake")].filter(Boolean) as Array<(typeof foods)[number]>
  const unique = Array.from(new Map(preferred.map((food) => [food.name, food])).values())
  return unique.slice(0, 4).map((food) => ({ ...food, meal: food.meal as MealType, source: "quick_add" as const }))
}

export function starterChallenges(): Challenge[] {
  return [
    { id: id("challenge-food-day"), key: "first-meal", title: "Erste Mahlzeit", goal: "Logge deine erste Mahlzeit", type: "daily", target: 1, progress: 0, rewardXp: 35, rewardType: "xp", rewardAmount: 35, completed: false, claimed: false },
    { id: id("challenge-workouts-week"), key: "weekly-workouts", title: "3 Workouts diese Woche", goal: "Schließe 3 Workouts ab", type: "weekly", target: 3, progress: 0, rewardXp: 0, rewardType: "barcode_credits", rewardAmount: 2, completed: false, claimed: false },
    { id: id("challenge-protein"), key: "protein-3-days", title: "Protein 3 Tage treffen", goal: "Erreiche dein Protein-Ziel an 3 Tagen", type: "weekly", target: 3, progress: 0, rewardXp: 0, rewardType: "ai_scan_credits", rewardAmount: 1, completed: false, claimed: false },
    { id: id("challenge-device"), key: "first-device", title: "Gerät verbinden", goal: "Verbinde deine erste Quelle", type: "starter", target: 1, progress: 0, rewardXp: 0, rewardType: "ai_scan_credits", rewardAmount: 1, completed: false, claimed: false },
  ]
}

export function createStarterCoreLoop(user: UserProfile, state?: AppState) {
  const workout = buildStarterWorkout(user)
  const coach: AiMessage = { id: id("coach-start"), role: "assistant", content: `Heute: ${workout.name}.\nNächste Aktion: Frühstück loggen.\nZiel: ${Math.round(safeNum(user.proteinTarget, 160))}g Protein.` }
  return { workouts: state?.workouts?.length ? state.workouts : [workout], challenges: state?.challenges?.length ? state.challenges : starterChallenges(), aiMessages: state?.aiMessages?.length ? state.aiMessages : [coach] }
}

export function nextCoreAction(state: AppState, stats: { calories: number; protein: number; water: number; completedWorkouts: number }, targets: DailyTargets): CoreAction {
  const proteinOpen = Math.round(Math.max(0, targets.proteinTarget - stats.protein))
  if (stats.calories <= 0) return { label: "Frühstück loggen", href: "/nutrition", tone: "nutrition" }
  if (proteinOpen >= 35) return { label: `${proteinOpen}g Protein schließen`, href: "/nutrition", tone: "nutrition" }
  const active = state.workouts.find(isLiveWorkout)
  if (active) return { label: "Workout starten", href: "/workouts", tone: "training" }
  if (!state.providers.some((p) => p.connected)) return { label: "Gerät verbinden", href: "/connect", tone: "device" }
  return { label: "Tag analysieren", href: "/ai", tone: "coach" }
}

export function buildCoreLoopPlan(state: AppState, stats: { calories: number; protein: number; water: number; completedWorkouts: number }, targets: DailyTargets): CoreLoopPlan {
  const recovery = targets.recoveryScore === null ? 0 : Math.round(targets.recoveryScore)
  const active = state.workouts.find(isLiveWorkout) ?? buildStarterWorkout(state.user)
  const nextAction = nextCoreAction(state, stats, targets)
  const proteinOpen = Math.round(Math.max(0, targets.proteinTarget - stats.protein))
  const kcalOpen = Math.round(Math.max(0, targets.caloriesTarget - stats.calories))
  const train = targets.recoveryScore === null ? "Erst Signale sammeln" : recovery >= 82 ? "Schwer trainieren" : recovery >= 62 ? "Normal trainieren" : "Leicht trainieren"
  return { recovery, headline: `${active.type}. ${train}.`, nextAction, trainingName: active.name, trainingMinutes: `${active.durationMin - 10}–${active.durationMin} Min`, dayGoal: `${state.user.goal}, ${Math.max(0.2, Math.abs(state.user.weightKg - state.user.targetWeightKg) / Math.max(1, state.user.goalDeadlineWeeks)).toFixed(1)}kg/Woche`, coachLines: [proteinOpen > 0 ? `${proteinOpen}g Protein offen` : "Protein erreicht", kcalOpen > 0 ? `${kcalOpen.toLocaleString("de-DE")} kcal offen` : "Kalorien erreicht", active ? `${active.name}` : "Workout wählen"] }
}
