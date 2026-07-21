import type { AppState, DailyCheckIn, DailyDecision, DailyTargets, RecoveryState } from "@/lib/types"
import { id, todayKey } from "@/lib/utils"
import { isLiveWorkout } from "@/lib/training"
import { assessRecoverySafety } from "@kryvio/core"

type DailyStats = {
  calories: number
  protein: number
  completedWorkouts: number
}

export type DailyDecisionTrigger = DailyDecision["sourceEvent"]

export type DailyDecisionInput = {
  dateKey: string
  recovery: RecoveryState
  checkIn: DailyCheckIn | null
  caloriesConsumed: number
  proteinConsumed: number
  caloriesTarget: number
  proteinTarget: number
  workoutName: string
  nowHour?: number
  sourceEvent?: DailyDecisionTrigger
  id?: string
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value))
}

export function latestTodayCheckIn(state: AppState) {
  const key = todayKey()
  return state.dailyCheckIns.find((checkIn) => checkIn.dateKey === key) ?? null
}

export function latestTodayDecision(state: AppState) {
  const key = todayKey()
  return state.dailyDecisions.find((decision) => decision.dateKey === key) ?? null
}

export function readinessFromCheckIn(checkIn: DailyCheckIn | null, fallback: number) {
  if (!checkIn) return clamp(Math.round(fallback), 25, 96)
  const sleepScore = clamp(70 + (checkIn.sleepHours - 7.5) * 9, 35, 94)
  const energyScore = checkIn.energy * 20
  const stressScore = 110 - checkIn.stress * 18
  const sorenessScore = 110 - checkIn.soreness * 18
  return clamp(Math.round(sleepScore * 0.36 + energyScore * 0.3 + stressScore * 0.18 + sorenessScore * 0.16), 25, 96)
}

export function buildDailyDecision(state: AppState, stats: DailyStats, targets: DailyTargets, checkIn = latestTodayCheckIn(state)): DailyDecision {
  const recovery = targets.adaptiveEnergyPlan.recovery
  const activeWorkout = state.workouts.find(isLiveWorkout)
  const workoutName = activeWorkout?.name ?? state.user.preferredSplit
  return buildDailyDecisionFromInput({
    dateKey: todayKey(),
    recovery,
    checkIn,
    caloriesConsumed: stats.calories,
    proteinConsumed: stats.protein,
    caloriesTarget: targets.caloriesTarget,
    proteinTarget: targets.proteinTarget,
    workoutName,
  })
}

export function buildDailyDecisionFromInput(input: DailyDecisionInput): DailyDecision {
  const { recovery, checkIn } = input
  const safety = checkIn?.safetyAssessment ?? assessRecoverySafety({ bodyConcerns: checkIn?.bodyConcerns ?? [], urgentSignals: checkIn?.urgentSignals ?? [] })
  const readiness = recovery.readiness
  const calories = Math.max(0, Math.round(input.caloriesTarget - input.caloriesConsumed))
  const protein = Math.max(0, Math.round(input.proteinTarget - input.proteinConsumed))
  const reasons: string[] = []

  if (checkIn) {
    reasons.push(checkIn.sleepHours >= 7 ? "reasonSleepSupport" : "reasonSleepLow")
    reasons.push(checkIn.stress >= 4 ? "reasonStressHigh" : "reasonStressStable")
    if (checkIn.soreness >= 4) reasons.push("reasonSorenessHigh")
  } else {
    reasons.push(...recovery.reasons)
  }

  let action: DailyDecision["action"] = "training"
  let actionLabelKey = "decisionTrain"
  let route = "/workouts"
  let intensity: DailyDecision["workoutSuggestion"]["intensity"] = readiness !== null && readiness >= 78 && recovery.confidenceLevel === "high" ? "progress" : "controlled"
  let durationMin = intensity === "progress" ? 60 : 45

  if (safety.disposition === "stop") {
    action = "recovery"
    actionLabelKey = "decisionPauseTraining"
    route = "/dashboard?checkin=1"
    intensity = "recovery"
    durationMin = 0
    reasons.unshift(...safety.reasons)
  } else if (recovery.insufficientData && !checkIn) {
    action = "recovery"
    actionLabelKey = "decisionCheckIn"
    route = "/dashboard?checkin=1"
    intensity = "recovery"
    durationMin = 10
    reasons.unshift("reasonCheckInMissing")
  } else if (recovery.insufficientData) {
    action = "recovery"
    actionLabelKey = "decisionConnectHealth"
    route = "/connect"
    intensity = "recovery"
    durationMin = 10
    reasons.unshift("recoverySleepMissing")
  } else if (readiness !== null && readiness < 55) {
    action = "recovery"
    actionLabelKey = "decisionRecover"
    route = "/workouts?mode=mobility"
    intensity = "recovery"
    durationMin = 25
    reasons.push("reasonRecoveryPriority")
  } else if (protein > 35 || (input.caloriesConsumed === 0 && (input.nowHour ?? new Date().getHours()) >= 10)) {
    action = "nutrition"
    actionLabelKey = "decisionFuel"
    route = "/nutrition"
    reasons.push("reasonNutritionGap")
  } else {
    reasons.push(readiness !== null && readiness >= 78 ? "reasonReadyProgress" : "reasonControlledTraining")
  }

  if (safety.disposition === "modify") {
    intensity = intensity === "progress" ? "controlled" : intensity
    durationMin = Math.max(10, Math.round(durationMin * 0.8))
    reasons.unshift("safetyAffectedAreasExcluded")
  }

  const alternatives = (safety.disposition === "stop" ? [] : ["/nutrition", "/workouts", recovery.missingSignals.length ? "/connect" : "/workouts?mode=mobility"])
    .filter((candidate, index, items) => candidate !== route && items.indexOf(candidate) === index)

  return {
    id: input.id ?? id("decision"),
    dateKey: input.dateKey,
    action,
    actionLabelKey,
    primaryAction: actionLabelKey,
    route,
    reasons: [...new Set([...reasons, ...recovery.reasons])].slice(0, 5),
    alternatives,
    readiness,
    foodGap: { calories, protein },
    workoutSuggestion: { name: input.workoutName, intensity, durationMin, excludedBodyRegions: safety.excludedRegions, safetyDisposition: safety.disposition },
    confidence: recovery.confidence,
    confidenceLevel: recovery.confidenceLevel,
    sourceEvent: input.sourceEvent ?? "bootstrap",
    generatedAt: new Date().toISOString(),
  }
}

export function weeklyReview(state: AppState) {
  const since = Date.now() - 7 * 24 * 60 * 60 * 1000
  const meals = state.mealHistory.filter((meal) => new Date(meal.createdAt).getTime() >= since)
  const workouts = state.workouts.filter((workout) => workout.completed && new Date(workout.createdAt).getTime() >= since)
  const checkIns = state.dailyCheckIns.filter((checkIn) => new Date(checkIn.createdAt).getTime() >= since)
  const loggedDays = new Set(meals.map((meal) => meal.createdAt.slice(0, 10))).size
  const consistency = Math.round(((loggedDays + workouts.length + checkIns.length) / 17) * 100)
  return {
    meals: meals.length,
    workouts: workouts.length,
    checkIns: checkIns.length,
    consistency: clamp(consistency, 0, 100),
    focusKey: checkIns.length < 4 ? "weeklyFocusCheckIn" : workouts.length < Math.min(3, state.user.trainingDaysPerWeek) ? "weeklyFocusTraining" : "weeklyFocusConsistency",
  }
}
