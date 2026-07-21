import type { AppState, DailyTargets } from "@/lib/types"
import { aiRemaining, getPlan } from "@/lib/plans"
import { number } from "@/lib/utils"
import { coachSystemSummary } from "@/lib/insights"

export function buildCoachContext(state: AppState, stats: any, targets: DailyTargets) {
  const lastWorkouts = state.workouts.slice(0, 6).map((workout) => ({
    name: workout.name,
    type: workout.type,
    completed: workout.completed,
    createdAt: workout.createdAt,
    progress: workout.progress,
    exercises: workout.exercises.map((exercise) => ({
      name: exercise.name,
      muscle: exercise.muscle,
      bestKg: Math.max(exercise.prKg, ...exercise.sets.map((set) => set.weight)),
      sets: exercise.sets.map((set) => ({ weight: set.weight, reps: set.reps, rpe: set.rpe, done: set.done })),
    })),
  }))
  const recentFoods = state.foods.slice(0, 16).map((food) => ({ name: food.name, meal: food.meal, calories: food.calories, protein: food.protein, carbs: food.carbs, fat: food.fat, fiber: food.fiber, sugar: food.sugar, salt: food.salt }))
  const connectedDevices = state.providers.filter((provider) => provider.connected || provider.selected).map((provider) => ({
    name: provider.name,
    connected: provider.connected,
    selected: provider.selected,
    steps: provider.steps,
    sleepHours: provider.sleepHours,
    deep: provider.sleepDeepHours,
    rem: provider.sleepRemHours,
    sleepScore: provider.sleepScore,
    stress: provider.stress,
    bodyBattery: provider.bodyBattery,
    hrv: provider.hrv,
    activeCalories: provider.activeCalories,
  }))
  const intelligence = coachSystemSummary(state, stats, targets)
  return {
    profile: {
      name: state.user.name,
      age: state.user.age,
      sex: state.user.sex,
      heightCm: state.user.heightCm,
      weightKg: state.user.weightKg,
      targetWeightKg: state.user.targetWeightKg,
      goal: state.user.goal,
      goalDetail: state.user.goalDetail,
      trainingDaysPerWeek: state.user.trainingDaysPerWeek,
      trainingExperienceMonths: state.user.trainingExperienceMonths,
      preferredSplit: state.user.preferredSplit,
      equipmentAccess: state.user.equipmentAccess,
      injuries: state.user.injuries,
      dietPreference: state.user.dietPreference,
    },
    today: {
      calories: stats.calories,
      protein: stats.protein,
      carbs: stats.carbs,
      fat: stats.fat,
      fiber: stats.fiber,
      sugar: stats.sugar,
      salt: stats.salt,
      micros: stats.micros,
      steps: stats.steps,
      completedWorkouts: stats.completedWorkouts,
    },
    targets,
    plan: getPlan(state.user.plan),
    remaining: {
      calories: Math.max(0, Math.round(targets.caloriesTarget - stats.calories)),
      protein: Math.max(0, Math.round(targets.proteinTarget - stats.protein)),
      carbs: Math.max(0, Math.round(targets.carbsTarget - stats.carbs)),
      fat: Math.max(0, Math.round(targets.fatTarget - stats.fat)),
      ai: aiRemaining(state.user.plan, state.aiMessages),
    },
    level: { level: state.user.level, xp: state.user.xp, streak: state.user.streak, aura: state.user.aura },
    devices: connectedDevices,
    lastWorkouts,
    recentFoods,
    intelligence,
  }
}

export function smartLocalCoach(message: string, context: ReturnType<typeof buildCoachContext>) {
  const text = message.toLowerCase()
  const { profile, targets, remaining, devices, lastWorkouts, intelligence } = context
  const recovery = targets.recoveryScore === null ? null : Math.round(targets.recoveryScore)
  const bestSleep = [...devices].sort((a, b) => b.sleepScore - a.sleepScore)[0]
  const lastWorkout = lastWorkouts[0]
  const proteinMeal = profile.dietPreference === "halal" ? "250g Skyr, 180g Hähnchen mit Reis oder Thunfisch-Wrap" : "250g Skyr, 180g Chicken/Rice Bowl oder Tuna Wrap"
  const actions = intelligence.insight.actions.map((a, i) => `${i + 1}. ${a}`).join("\n")

  if (text.includes("analyse") || text.includes("heute") || text.includes("check")) {
    return `${intelligence.insight.summary}\n\n${actions}\n\nDatenbasis: ${intelligence.promptFacts.join(" · ")}`
  }
  if (text.includes("plan") || text.includes("woche") || text.includes("ziel")) {
    return `Plan heute: ${number(targets.caloriesTarget)} kcal, ${Math.round(targets.proteinTarget)}g Protein, ${Math.round(targets.carbsTarget)}g Carbs, ${Math.round(targets.fatTarget)}g Fett. Ziel: ${profile.goal}. Wochenstand: ${intelligence.weekly.completed.length} abgeschlossene Workouts, ${intelligence.weekly.sets} Sets, ${number(intelligence.weekly.volume)}kg Volumen. Wichtigster Hebel: ${remaining.protein}g Protein schließen und ${profile.trainingDaysPerWeek} Trainingstage/Woche halten.`
  }
  if (text.includes("essen") || text.includes("meal") || text.includes("protein") || text.includes("kalorien")) {
    const direction = remaining.calories > 700 ? "Du hast noch viel Budget. Nimm eine volle Mahlzeit." : remaining.calories > 250 ? "Nimm eine kontrollierte Mahlzeit." : "Bleib leicht und proteinfokussiert."
    return `Nutrition Check: ${remaining.calories} kcal offen, ${remaining.protein}g Protein offen. ${direction}\nOptionen: ${proteinMeal}.\nFood-Qualität heute: ${intelligence.insight.quality.score}/100. Micro Score: ${intelligence.insight.quality.micro}/100.`
  }
  if (text.includes("training") || text.includes("workout") || text.includes("push") || text.includes("pull") || text.includes("legs") || text.includes("bank")) {
    const last = lastWorkout ? `Letztes Training: ${lastWorkout.name}, ${lastWorkout.exercises.map((x) => `${x.name} ${x.bestKg}kg`).slice(0, 3).join(", ")}.` : "Noch kein letztes Training gespeichert."
    return `${last}\nHeute: ${intelligence.insight.workout.title}. ${intelligence.insight.workout.body}\nBest Lift: ${intelligence.lift}.`
  }
  if (text.includes("schlaf") || text.includes("stress") || text.includes("recovery") || text.includes("garmin")) {
    return `Recovery Check: ${recovery === null ? "noch nicht genug echte Signale" : `${recovery}/100`}. ${bestSleep ? `${bestSleep.name}: ${bestSleep.sleepHours}h Schlaf, ${bestSleep.deep}h Tiefschlaf, ${bestSleep.rem}h REM, Stress ${bestSleep.stress}, Body Battery ${bestSleep.bodyBattery}.` : "Noch kein Device aktiv."} Budget-Anpassung: ${targets.caloriesAdjustment >= 0 ? "+" : ""}${number(targets.caloriesAdjustment)} kcal. Empfehlung: ${intelligence.insight.recovery.body}`
  }
  if (text.includes("scan") || text.includes("barcode") || text.includes("foto")) {
    return `Scan-Regel: Barcode zuerst. Wenn OpenFoodFacts nichts findet, nichts Fake loggen. Nutze manuelle Anlage oder AI Estimate mit Produkt + Portion. Bei Schätzung immer Werte prüfen. Heute offen: ${remaining.calories} kcal und ${remaining.protein}g Protein.`
  }
  return `${intelligence.insight.summary}\n\n${actions}`
}
