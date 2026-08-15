"use client"

import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type Dispatch, type ReactNode } from "react"
import type { Session, SupabaseClient } from "@supabase/supabase-js"
import { calculateDailyTargets } from "@/lib/adaptiveNutrition"
import { emptyMicros, initialState } from "@/lib/demo"
import { createStarterCoreLoop } from "@/lib/coreLoop"
import { calculateMacros, preciseGoalCalories } from "@/lib/body"
import { createRewardTitle, levelFromXp, xpRewards } from "@/lib/gamification"
import { getSupabaseClient, getSupabaseEnv } from "@/lib/supabaseClient"
import { normalizeLocale } from "@/lib/i18n"
import { persistLocale, readStoredLocale } from "@/lib/localePreference"
import type { ActivityMetrics, AppState, Exercise, FoodEntry, Friend, Challenge, HealthDailySummary, HealthProvider, MealType, PlanTier, ProviderId, Settings, ToastEvent, UserProfile, WorkoutSession, WorkoutSessionStatus, WorkoutTemplate, AiMessage, RewardWallet, DailyCheckIn, DailyDecision, CoachActionProposal } from "@/lib/types"
import { id, timeZoneHeaders, todayKey } from "@/lib/utils"
import { identifyProductUser, resetProductUser } from "@/lib/analytics"
import { canStartWorkout, orderedWorkoutMutationTimestamp, sessionStatus, templateFromSession } from "@/lib/training"
import { normalizeStoredNutrientProfile } from "@/lib/nutritionProfile"
import { applyStateCommand, assessRecoverySafety, resolveLocalePreference, runtimeTimeZone } from "@kryvio/core"
import { safetyInputFromRow } from "@/lib/recoverySafety"
import { webTrainingSetupDraftKey } from "@/lib/trainingSetupDraftCache"

type Action =
  | { type: "addFood"; payload: Omit<FoodEntry, "id" | "createdAt"> }
  | { type: "deleteFood"; id: string }
  | { type: "toggleFoodFavorite"; id: string }
  | { type: "addWorkout"; payload: Omit<WorkoutSession, "id" | "createdAt" | "completed"> }
  | { type: "addCompletedWorkout"; payload: Omit<WorkoutSession, "id" | "createdAt" | "completed"> }
  | { type: "deleteWorkout"; id: string }
  | { type: "completeWorkout"; id: string }
  | { type: "addExerciseToWorkout"; workoutId: string; exercise: Omit<Exercise, "id"> }
  | { type: "addSetToExercise"; workoutId: string; exerciseId: string }
  | { type: "updateWorkoutSet"; workoutId: string; exerciseId: string; setId: string; weight: number; reps: number; rpe: number; done: boolean }
  | { type: "createWorkoutTemplate"; template: WorkoutTemplate }
  | { type: "updateWorkoutTemplate"; template: WorkoutTemplate }
  | { type: "deleteWorkoutTemplate"; id: string }
  | { type: "duplicateWorkoutTemplate"; template: WorkoutTemplate }
  | { type: "toggleWorkoutTemplateFavorite"; id: string }
  | { type: "startWorkout"; workout: WorkoutSession }
  | { type: "setWorkoutStatus"; id: string; status: WorkoutSessionStatus; elapsedSeconds?: number }
  | { type: "updateWorkoutMetrics"; id: string; metrics: ActivityMetrics }
  | { type: "addFriend"; name: string }
  | { type: "addChallenge"; title: string; goal: string }
  | { type: "toggleProvider"; id: ProviderId }
  | { type: "selectProvider"; id: ProviderId }
  | { type: "syncProvider"; id: ProviderId }
  | { type: "updateSettings"; settings: Partial<Settings> }
  | { type: "updateProfile"; profile: Partial<UserProfile> }
  | { type: "finishOnboarding"; profile: Partial<UserProfile> }
  | { type: "claimChallenge"; id: string }
  | { type: "useScanCredit"; scan: "barcode" | "ai_food" }
  | { type: "addAiMessage"; content: string }
  | { type: "addAiReply"; content: string }
  | { type: "submitDailyCheckIn"; checkIn: DailyCheckIn; decision: DailyDecision }
  | { type: "refreshDailyDecision"; decision: DailyDecision }
  | { type: "addCoachProposal"; proposal: CoachActionProposal }
  | { type: "resolveCoachProposal"; id: string; status: CoachActionProposal["status"]; resolvedAt?: string; appliedAt?: string; undoneAt?: string; resultVersion?: number }
  | { type: "dismissEvent"; id: string }
  | { type: "hydrate"; state: AppState }
  | { type: "reset" }

type AuthStatus = "setup" | "loading" | "signed_out" | "signed_in"
type PlanStatus = "unknown" | "cached" | "loaded"

type ContextValue = {
  state: AppState
  targets: ReturnType<typeof calculateDailyTargets>
  stats: {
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
  dispatch: Dispatch<Action>
  dispatchAndWait: (action: Action) => Promise<void>
  ready: boolean
  authStatus: AuthStatus
  liveMode: boolean
  session: Session | null
  authError: string
  planStatus: PlanStatus
  sync: { status: "idle" | "saving" | "saved" | "error"; message: string; lastSyncedAt: string }
  signOut: () => Promise<void>
  reloadLiveData: () => Promise<void>
}

const PROFILE_CACHE_PREFIX = "kryvio-profile-cache-v19-2"
const PLAN_STATUS_CACHE_PREFIX = "kryvio-plan-status-v23"

type ProfileCache = { updatedAt: string; user: Partial<UserProfile> }
type PlanStatusCache = { updatedAt: string; hasCompletedOnboarding: boolean; hasActivePlan: boolean }

function profileCacheKey(userId: string) {
  return `${PROFILE_CACHE_PREFIX}:${userId}`
}

function readProfileCache(userId?: string | null): ProfileCache | null {
  if (typeof window === "undefined" || !userId) return null
  try {
    const raw = window.localStorage.getItem(profileCacheKey(userId))
    if (!raw) return null
    const parsed = JSON.parse(raw) as ProfileCache
    return parsed?.user ? parsed : null
  } catch {
    return null
  }
}

function writeProfileCache(userId: string | null | undefined, user: Partial<UserProfile>) {
  if (typeof window === "undefined" || !userId) return
  const safeUser = { ...user }
  try {
    window.localStorage.setItem(profileCacheKey(userId), JSON.stringify({ updatedAt: new Date().toISOString(), user: safeUser }))
  } catch {}
}

function planStatusCacheKey(userId: string) {
  return `${PLAN_STATUS_CACHE_PREFIX}:${userId}`
}

function readPlanStatusCache(userId?: string | null): PlanStatusCache | null {
  if (typeof window === "undefined" || !userId) return null
  try {
    const raw = window.localStorage.getItem(planStatusCacheKey(userId))
    if (!raw) return null
    const parsed = JSON.parse(raw) as PlanStatusCache
    if (typeof parsed?.hasCompletedOnboarding !== "boolean") return null
    return parsed
  } catch {
    return null
  }
}

function writePlanStatusCache(userId: string | null | undefined, status: Omit<PlanStatusCache, "updatedAt">) {
  if (typeof window === "undefined" || !userId) return
  try {
    window.localStorage.setItem(planStatusCacheKey(userId), JSON.stringify({ ...status, updatedAt: new Date().toISOString() }))
  } catch {}
}

function clearWebUserData(userId: string) {
  if (typeof window === "undefined") return
  const exact = [profileCacheKey(userId), planStatusCacheKey(userId), `kryvio:onboarding:v40:${userId}`, `kryvio-morning-briefing:part5:${userId}`, webTrainingSetupDraftKey(userId)]
  exact.forEach((key) => window.localStorage.removeItem(key))
  const dailyPrefix = `kryvio-daily-active:${userId}:`
  Object.keys(window.localStorage).filter((key) => key.startsWith(dailyPrefix)).forEach((key) => window.localStorage.removeItem(key))
}

function newerThan(a?: string | null, b?: string | null) {
  if (!a) return false
  if (!b) return true
  return new Date(a).getTime() > new Date(b).getTime()
}

function readPreferredLocale() {
  return readStoredLocale()
}

function localizedInitialState(locale: Settings["locale"] = readPreferredLocale()): AppState {
  const preview = typeof window !== "undefined" && new URLSearchParams(window.location.search).get("preview") === "app"
  return {
    ...initialState,
    user: preview ? {
      ...initialState.user,
      name: "Alex Morgan",
      age: 28,
      heightCm: 181,
      weightKg: 82,
      targetWeightKg: 79,
      trainingDaysPerWeek: 4,
      caloriesTarget: 2430,
      proteinTarget: 180,
      carbsTarget: 275,
      fatTarget: 70,
      stepsTarget: 10000,
      onboardingDone: true,
      locale,
    } : { ...initialState.user, locale },
    settings: { ...initialState.settings, locale },
  }
}

function walletToRow(userId: string, wallet: RewardWallet) {
  return {
    user_id: userId,
    barcode_scan_credits: wallet.barcodeScanCredits,
    ai_scan_credits: wallet.aiScanCredits,
    premium_trial_days: wallet.premiumTrialDays,
    xp: wallet.xp,
    level: wallet.level,
    streak_days: wallet.streakDays,
    updated_at: new Date().toISOString(),
  }
}

function rowToWallet(row: any): RewardWallet {
  return {
    ...initialState.rewardWallet,
    barcodeScanCredits: Number(row?.barcode_scan_credits ?? initialState.rewardWallet.barcodeScanCredits),
    aiScanCredits: Number(row?.ai_scan_credits ?? initialState.rewardWallet.aiScanCredits),
    premiumTrialDays: Number(row?.premium_trial_days ?? initialState.rewardWallet.premiumTrialDays),
    xp: Number(row?.xp ?? initialState.rewardWallet.xp),
    level: Number(row?.level ?? initialState.rewardWallet.level),
    streakDays: Number(row?.streak_days ?? initialState.rewardWallet.streakDays),
    updatedAt: row?.updated_at ?? new Date().toISOString(),
  }
}

function updateChallengeProgress(challenges: Challenge[], event: "meal_logged" | "three_meals" | "workout_completed" | "protein_reached" | "device_connected") {
  return challenges.map((challenge) => {
    const key = challenge.key ?? challenge.id
    const matches =
      (event === "meal_logged" && (key.includes("meal") || key.includes("food"))) ||
      (event === "three_meals" && key.includes("three-meals")) ||
      (event === "workout_completed" && key.includes("workout")) ||
      (event === "protein_reached" && key.includes("protein")) ||
      (event === "device_connected" && key.includes("device"))
    if (!matches || challenge.completed) return challenge
    const target = challenge.target ?? 1
    const progress = Math.min(target, (challenge.progress ?? 0) + 1)
    return { ...challenge, progress, completed: progress >= target }
  })
}

const Ctx = createContext<ContextValue | null>(null)

function withTimeout<T>(promise: PromiseLike<T>, label: string, ms = 4500): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error(`${label} hat zu lange gedauert. Prüfe Supabase SQL, RLS und Auth-Status.`)), ms)
  })
  return Promise.race([Promise.resolve(promise), timeout]).finally(() => {
    if (timer) clearTimeout(timer)
  })
}

function throwDbError(table: string, result: { error?: { message?: string } | null }) {
  if (result.error) throw new Error(`${table}: ${result.error.message ?? "Supabase Fehler"}`)
}

function pushEvent(state: AppState, event: Omit<ToastEvent, "id">): AppState {
  const events = [{ ...event, id: id("event") }, ...state.events].slice(0, 5)
  return { ...state, events }
}

function reward(state: AppState, amount: number, kind: ToastEvent["kind"], title?: string, body?: string): AppState {
  const before = levelFromXp(state.user.xp)
  const xp = Math.max(0, state.user.xp + amount)
  const after = levelFromXp(xp)
  const aura = state.user.aura + Math.round(amount * 0.9) + (after > before ? 250 : 0)
  let next: AppState = { ...state, user: { ...state.user, xp, level: after, aura } }
  next = pushEvent(next, { kind, title: title ?? createRewardTitle(kind), body: body ?? `+${amount} XP`, xp: amount })
  if (after > before) next = pushEvent(next, { kind: "level", title: `Level ${after} erreicht`, body: "Neue Aura-Energie freigeschaltet.", xp: 0 })
  return next
}

function withPreciseTargets(profile: Partial<UserProfile>, current: UserProfile) {
  const merged = { ...current, ...profile }
  const calories = preciseGoalCalories(merged)
  const macros = calculateMacros(merged, calories)
  return { ...profile, caloriesTarget: calories, proteinTarget: macros.protein, carbsTarget: macros.carbs, fatTarget: macros.fat }
}

function workoutProgress(workout: WorkoutSession) {
  const sets = workout.exercises.flatMap((ex) => ex.sets)
  if (!sets.length) return 0
  return Math.round((sets.filter((set) => set.done).length / sets.length) * 100)
}

function reducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case "hydrate":
      return {
        ...initialState,
        ...action.state,
        user: { ...initialState.user, ...action.state.user },
        settings: { ...initialState.settings, ...action.state.settings },
        rewardWallet: { ...initialState.rewardWallet, ...action.state.rewardWallet },
        providers: action.state.providers?.length ? action.state.providers : initialState.providers,
        workouts: action.state.workouts?.length ? action.state.workouts : initialState.workouts,
        workoutTemplates: action.state.workoutTemplates ?? [],
        mealHistory: action.state.mealHistory ?? [],
        dailyCheckIns: action.state.dailyCheckIns ?? [],
        dailyDecisions: action.state.dailyDecisions ?? [],
        coachActionProposals: action.state.coachActionProposals ?? [],
      }
    case "addFood": {
      const date = todayKey()
      const firstMealToday = state.user.lastMealLogDate !== date
      const streak = firstMealToday ? state.user.streak + 1 : state.user.streak
      const streakMealsToday = firstMealToday ? 1 : state.user.streakMealsToday + 1
      let next: AppState = {
        ...state,
        user: { ...state.user, streak, streakMealsToday, lastMealLogDate: date },
        rewardWallet: { ...state.rewardWallet, streakDays: streak, updatedAt: new Date().toISOString() },
        foods: [{ ...action.payload, id: id("food"), createdAt: new Date().toISOString() }, ...state.foods],
        dailyDecisions: state.dailyDecisions.filter((decision) => decision.dateKey !== todayKey()),
        challenges: updateChallengeProgress(state.challenges, "meal_logged"),
      }
      next = { ...next, mealHistory: [next.foods[0], ...state.mealHistory] }
      if (firstMealToday) next = reward(next, xpRewards.firstMealStreak, "meal", "Erste Mahlzeit", "+35 XP")
      if (streakMealsToday >= 3) next = { ...next, challenges: updateChallengeProgress(next.challenges, "three_meals") }
      return next
    }
    case "deleteFood":
      return { ...state, foods: state.foods.filter((food) => food.id !== action.id), mealHistory: state.mealHistory.filter((food) => food.id !== action.id), dailyDecisions: state.dailyDecisions.filter((decision) => decision.dateKey !== todayKey()) }
    case "toggleFoodFavorite":
      return {
        ...state,
        foods: state.foods.map((food) => food.id === action.id ? { ...food, favorite: !food.favorite } : food),
        mealHistory: state.mealHistory.map((food) => food.id === action.id ? { ...food, favorite: !food.favorite } : food),
      }
    case "addWorkout":
      if (!canStartWorkout(state.workouts)) return state
      return { ...state, workouts: [{ ...action.payload, id: id("workout"), completed: false, status: "active", activityType: action.payload.activityType ?? "strength", startedAt: new Date().toISOString(), createdAt: new Date().toISOString() }, ...state.workouts] }
    case "addCompletedWorkout": {
      const now = new Date().toISOString()
      const workout = { ...action.payload, id: id("workout"), completed: true, status: "completed" as const, progress: 100, startedAt: action.payload.startedAt ?? now, endedAt: now, createdAt: now }
      const updated = { ...state, workouts: [workout, ...state.workouts], challenges: updateChallengeProgress(state.challenges, "workout_completed"), dailyDecisions: state.dailyDecisions.filter((decision) => decision.dateKey !== todayKey()) }
      return reward(updated, xpRewards.workout, "workout", "Workout abgeschlossen", "+120 XP")
    }
    case "deleteWorkout":
      return { ...state, workouts: state.workouts.filter((workout) => workout.id !== action.id) }
    case "completeWorkout": {
      const updated = { ...state, workouts: state.workouts.map((w) => w.id === action.id ? { ...w, completed: true, status: "completed" as const, progress: 100, endedAt: new Date().toISOString() } : w), challenges: updateChallengeProgress(state.challenges, "workout_completed"), dailyDecisions: state.dailyDecisions.filter((decision) => decision.dateKey !== todayKey()) }
      return reward(updated, xpRewards.workout, "workout", "Workout abgeschlossen", "+120 XP")
    }
    case "createWorkoutTemplate":
      return { ...state, workoutTemplates: [action.template, ...state.workoutTemplates.filter((template) => template.id !== action.template.id)] }
    case "updateWorkoutTemplate":
      return { ...state, workoutTemplates: state.workoutTemplates.map((template) => template.id === action.template.id ? action.template : template) }
    case "deleteWorkoutTemplate":
      return { ...state, workoutTemplates: state.workoutTemplates.filter((template) => template.id !== action.id) }
    case "duplicateWorkoutTemplate":
      return { ...state, workoutTemplates: [action.template, ...state.workoutTemplates] }
    case "toggleWorkoutTemplateFavorite":
      return { ...state, workoutTemplates: state.workoutTemplates.map((template) => template.id === action.id ? { ...template, favorite: !template.favorite, updatedAt: new Date().toISOString() } : template) }
    case "startWorkout":
      if (!canStartWorkout(state.workouts)) return state
      return { ...state, workouts: [action.workout, ...state.workouts] }
    case "setWorkoutStatus":
      return { ...state, workouts: state.workouts.map((workout) => workout.id !== action.id ? workout : {
        ...workout,
        status: action.status,
        completed: action.status === "completed",
        pausedAt: action.status === "paused" ? new Date().toISOString() : action.status === "active" ? undefined : workout.pausedAt,
        endedAt: action.status === "completed" || action.status === "canceled" ? new Date().toISOString() : workout.endedAt,
        elapsedSeconds: action.elapsedSeconds ?? workout.elapsedSeconds,
      }) }
    case "updateWorkoutMetrics":
      return { ...state, workouts: state.workouts.map((workout) => workout.id === action.id ? { ...workout, metrics: action.metrics, elapsedSeconds: action.metrics.durationSeconds } : workout) }
    case "addExerciseToWorkout":
      return { ...state, workouts: state.workouts.map((w) => w.id === action.workoutId ? { ...w, exercises: [{ ...action.exercise, id: id("exercise") }, ...w.exercises] } : w) }
    case "addSetToExercise":
      return { ...state, workouts: state.workouts.map((w) => w.id !== action.workoutId ? w : { ...w, exercises: w.exercises.map((ex) => ex.id !== action.exerciseId ? ex : { ...ex, sets: [...ex.sets, { id: id("set"), weight: ex.sets.at(-1)?.weight ?? 20, reps: ex.sets.at(-1)?.reps ?? 10, rpe: 7, done: false }] }) }) }
    case "updateWorkoutSet": {
      const workouts = state.workouts.map((w) => {
        if (w.id !== action.workoutId) return w
        const updated = {
          ...w,
          exercises: w.exercises.map((ex) => ex.id !== action.exerciseId ? ex : {
            ...ex,
            prKg: Math.max(ex.prKg, action.weight),
            sets: ex.sets.map((s) => s.id === action.setId ? { ...s, weight: action.weight, reps: action.reps, rpe: action.rpe, done: action.done } : s),
          }),
        }
        return { ...updated, progress: workoutProgress(updated) }
      })
      return { ...state, workouts }
    }
    case "addFriend":
      return reward({ ...state, friends: [{ id: id("friend"), name: action.name, level: 0, streak: 0, steps: 0, aura: "New Aura" }, ...state.friends] }, xpRewards.friend, "friend", "Freund hinzugefügt", "Community wächst.")
    case "addChallenge":
      return reward({ ...state, challenges: [{ id: id("challenge"), title: action.title, goal: action.goal, progress: 0, rewardXp: 450 }, ...state.challenges] }, xpRewards.challenge, "friend", "Challenge erstellt", "Neuer Gruppen-Fokus")
    case "toggleProvider":
      return state
    case "selectProvider":
      return state
    case "syncProvider":
      return state
    case "updateSettings":
      return {
        ...state,
        settings: { ...state.settings, ...action.settings },
        user: action.settings.locale ? { ...state.user, locale: normalizeLocale(action.settings.locale) } : state.user,
      }
    case "updateProfile": {
      const updatedUser = { ...state.user, ...withPreciseTargets(action.profile, state.user) }
      return pushEvent({ ...state, user: updatedUser }, { kind: "level", title: "Profil gespeichert", body: `${updatedUser.weightKg}kg, Ziel ${updatedUser.targetWeightKg}kg und Kalorien neu berechnet.`, xp: 0 })
    }
    case "finishOnboarding": {
      const nextUser = { ...state.user, ...withPreciseTargets(action.profile, state.user), onboardingDone: true, level: 0, xp: 0, streak: 0, streakMealsToday: 0, aura: 0 }
      const starter = createStarterCoreLoop(nextUser, state)
      const starterTemplate = templateFromSession(starter.workouts[0], "onboarding")
      return reward({ ...state, user: nextUser, workouts: state.workouts.filter((workout) => workout.completed), workoutTemplates: [starterTemplate, ...state.workoutTemplates], challenges: starter.challenges, aiMessages: starter.aiMessages }, xpRewards.onboarding, "level", "Plan erstellt", "Erster Tag ist bereit.")
    }
    case "addAiMessage": {
      const userMessage = { id: id("ai-user"), role: "user" as const, content: action.content }
      return { ...state, aiMessages: [...state.aiMessages, userMessage] }
    }
    case "addAiReply":
      return { ...state, aiMessages: [...state.aiMessages, { id: id("ai-live"), role: "assistant" as const, content: action.content }] }
    case "submitDailyCheckIn":
      return {
        ...state,
        dailyCheckIns: [action.checkIn, ...state.dailyCheckIns.filter((item) => item.dateKey !== action.checkIn.dateKey)],
        dailyDecisions: [action.decision, ...state.dailyDecisions.filter((item) => item.dateKey !== action.decision.dateKey)],
      }
    case "refreshDailyDecision":
      return { ...state, dailyDecisions: [action.decision, ...state.dailyDecisions.filter((item) => item.dateKey !== action.decision.dateKey)] }
    case "addCoachProposal":
      return { ...state, coachActionProposals: [action.proposal, ...state.coachActionProposals.filter((item) => item.id !== action.proposal.id)] }
    case "resolveCoachProposal":
      return {
        ...state,
        coachActionProposals: state.coachActionProposals.map((item) => item.id === action.id ? {
          ...item,
          status: action.status,
          resolvedAt: action.resolvedAt ?? item.resolvedAt,
          appliedAt: action.appliedAt ?? item.appliedAt,
          undoneAt: action.undoneAt ?? item.undoneAt,
          resultVersion: action.resultVersion ?? item.resultVersion,
        } : item),
      }
    case "dismissEvent":
      return { ...state, events: state.events.filter((e) => e.id !== action.id) }
    case "reset":
      return { ...initialState, user: { ...initialState.user, email: state.user.email, creatorEmail: state.user.creatorEmail } }
    default:
      return state
  }
}

function profileToRow(userId: string, user: UserProfile) {
  return {
    id: userId,
    name: user.name,
    email: user.email,
    creator_email: user.creatorEmail,
    age: user.age,
    sex: user.sex,
    height_cm: user.heightCm,
    weight_kg: user.weightKg,
    target_weight_kg: user.targetWeightKg,
    activity_level: user.activityLevel,
    training_experience_months: user.trainingExperienceMonths,
    training_days_per_week: user.trainingDaysPerWeek,
    preferred_split: user.preferredSplit,
    equipment_access: user.equipmentAccess,
    injuries: user.injuries,
    sleep_goal_hours: user.sleepGoalHours,
    diet_preference: user.dietPreference,
    food_dislikes: user.foodDislikes,
    food_allergies: user.foodAllergies,
    goal: user.goal,
    goal_detail: user.goalDetail,
    goal_deadline_weeks: user.goalDeadlineWeeks,
    calories_target: user.caloriesTarget,
    protein_target: user.proteinTarget,
    carbs_target: user.carbsTarget,
    fat_target: user.fatTarget,
    water_target: user.waterTarget,
    steps_target: user.stepsTarget,
    level: user.level,
    xp: user.xp,
    streak: user.streak,
    streak_meals_today: user.streakMealsToday,
    last_meal_log_date: user.lastMealLogDate,
    aura: user.aura,
    locale: user.locale,
    onboarding_done: user.onboardingDone,
    developer_access: user.developerAccess,
    updated_at: new Date().toISOString(),
  }
}

function rowToProfile(row: any, email = ""): UserProfile {
  return {
    ...initialState.user,
    name: row?.name ?? initialState.user.name,
    email: row?.email ?? email,
    creatorEmail: row?.creator_email ?? initialState.user.creatorEmail,
    age: Number(row?.age ?? initialState.user.age),
    sex: row?.sex ?? initialState.user.sex,
    heightCm: Number(row?.height_cm ?? initialState.user.heightCm),
    weightKg: Number(row?.weight_kg ?? initialState.user.weightKg),
    targetWeightKg: Number(row?.target_weight_kg ?? initialState.user.targetWeightKg),
    activityLevel: row?.activity_level ?? initialState.user.activityLevel,
    trainingExperienceMonths: Number(row?.training_experience_months ?? initialState.user.trainingExperienceMonths),
    trainingDaysPerWeek: Number(row?.training_days_per_week ?? initialState.user.trainingDaysPerWeek),
    preferredSplit: row?.preferred_split ?? initialState.user.preferredSplit,
    equipmentAccess: row?.equipment_access ?? initialState.user.equipmentAccess,
    injuries: row?.injuries ?? initialState.user.injuries,
    sleepGoalHours: Number(row?.sleep_goal_hours ?? initialState.user.sleepGoalHours),
    dietPreference: row?.diet_preference ?? initialState.user.dietPreference,
    foodDislikes: row?.food_dislikes ?? initialState.user.foodDislikes,
    foodAllergies: Array.isArray(row?.food_allergies) ? row.food_allergies.filter((item: unknown): item is string => typeof item === "string") : initialState.user.foodAllergies,
    goal: row?.goal ?? initialState.user.goal,
    goalDetail: row?.goal_detail ?? initialState.user.goalDetail,
    goalDeadlineWeeks: Number(row?.goal_deadline_weeks ?? initialState.user.goalDeadlineWeeks),
    caloriesTarget: Number(row?.calories_target ?? initialState.user.caloriesTarget),
    proteinTarget: Number(row?.protein_target ?? initialState.user.proteinTarget),
    carbsTarget: Number(row?.carbs_target ?? initialState.user.carbsTarget),
    fatTarget: Number(row?.fat_target ?? initialState.user.fatTarget),
    waterTarget: Number(row?.water_target ?? initialState.user.waterTarget),
    stepsTarget: Number(row?.steps_target ?? initialState.user.stepsTarget),
    plan: row?.plan ?? initialState.user.plan,
    level: Number(row?.level ?? 0),
    xp: Number(row?.xp ?? 0),
    streak: Number(row?.streak ?? 0),
    streakMealsToday: Number(row?.streak_meals_today ?? 0),
    lastMealLogDate: row?.last_meal_log_date ?? "",
    aura: Number(row?.aura ?? 0),
    locale: normalizeLocale(row?.locale),
    onboardingDone: Boolean(row?.onboarding_done ?? false),
    developerAccess: row?.developer_access ?? "locked",
  }
}

function settingsToRow(userId: string, settings: Settings) {
  return {
    user_id: userId,
    locale: settings.locale,
    theme: settings.theme,
    adaptive_nutrition: settings.adaptiveNutrition,
    wearable_sync: settings.wearableSync,
    macro_auto_adjust: settings.macroAutoAdjust,
    micro_tracking: settings.microTracking,
    vibration: settings.vibration,
    sound: settings.sound,
    dopamine_mode: settings.dopamineMode,
    community_visible: settings.communityVisible,
    allow_friend_requests: settings.allowFriendRequests,
    compact_mobile_mode: settings.compactMobileMode,
    developer_mode_button: settings.developerModeButton,
    show_scan_credits: settings.showScanCredits,
    reward_animations: settings.rewardAnimations,
    calorie_unit: settings.calorieUnit,
    weight_unit: settings.weightUnit,
    halal: settings.halal,
    no_pork: settings.noPork,
    allergies: settings.allergies,
    rest_timer_seconds: settings.restTimerSeconds,
    auto_progression: settings.autoProgression,
    rpe_tracking: settings.rpeTracking,
    sync_source: settings.syncSource,
    demo_health_data: settings.demoHealthData,
    morning_briefing_enabled: settings.morningBriefingEnabled,
    morning_briefing_time: settings.morningBriefingTime,
    updated_at: new Date().toISOString(),
  }
}

function rowToSettings(row: any): Settings {
  return {
    ...initialState.settings,
    locale: normalizeLocale(row?.locale),
    theme: row?.theme ?? initialState.settings.theme,
    adaptiveNutrition: Boolean(row?.adaptive_nutrition ?? initialState.settings.adaptiveNutrition),
    wearableSync: Boolean(row?.wearable_sync ?? initialState.settings.wearableSync),
    macroAutoAdjust: Boolean(row?.macro_auto_adjust ?? initialState.settings.macroAutoAdjust),
    microTracking: Boolean(row?.micro_tracking ?? initialState.settings.microTracking),
    vibration: Boolean(row?.vibration ?? initialState.settings.vibration),
    sound: Boolean(row?.sound ?? initialState.settings.sound),
    dopamineMode: (row?.dopamine_mode ?? initialState.settings.dopamineMode) as Settings["dopamineMode"],
    communityVisible: Boolean(row?.community_visible ?? initialState.settings.communityVisible),
    allowFriendRequests: Boolean(row?.allow_friend_requests ?? initialState.settings.allowFriendRequests),
    compactMobileMode: Boolean(row?.compact_mobile_mode ?? initialState.settings.compactMobileMode),
    developerModeButton: Boolean(row?.developer_mode_button ?? initialState.settings.developerModeButton),
    showScanCredits: Boolean(row?.show_scan_credits ?? initialState.settings.showScanCredits),
    rewardAnimations: Boolean(row?.reward_animations ?? initialState.settings.rewardAnimations),
    calorieUnit: row?.calorie_unit ?? initialState.settings.calorieUnit,
    weightUnit: row?.weight_unit ?? initialState.settings.weightUnit,
    halal: Boolean(row?.halal ?? initialState.settings.halal),
    noPork: Boolean(row?.no_pork ?? initialState.settings.noPork),
    allergies: row?.allergies ?? initialState.settings.allergies,
    restTimerSeconds: Number(row?.rest_timer_seconds ?? initialState.settings.restTimerSeconds),
    autoProgression: Boolean(row?.auto_progression ?? initialState.settings.autoProgression),
    rpeTracking: Boolean(row?.rpe_tracking ?? initialState.settings.rpeTracking),
    syncSource: row?.sync_source ?? initialState.settings.syncSource,
    demoHealthData: Boolean(row?.demo_health_data ?? initialState.settings.demoHealthData),
    morningBriefingEnabled: Boolean(row?.morning_briefing_enabled ?? initialState.settings.morningBriefingEnabled),
    morningBriefingTime: String(row?.morning_briefing_time ?? initialState.settings.morningBriefingTime).slice(0, 5),
  }
}

function rowToFood(row: any): FoodEntry {
  return {
    id: row.id,
    meal: row.meal as MealType,
    name: row.name,
    brand: row.brand ?? undefined,
    barcode: row.barcode ?? undefined,
    grams: Number(row.grams ?? 0),
    source: row.source ?? "manual",
    calories: Number(row.calories ?? 0),
    protein: Number(row.protein ?? 0),
    carbs: Number(row.carbs ?? 0),
    fat: Number(row.fat ?? 0),
    fiber: Number(row.fiber ?? 0),
    sugar: Number(row.sugar ?? 0),
    salt: Number(row.salt ?? 0),
    micros: { ...emptyMicros, ...(row.micros ?? {}) },
    favorite: Boolean(row.favorite),
    createdAt: row.created_at,
    nutrientProfile: normalizeStoredNutrientProfile(row.nutrition_reference) ?? undefined,
  }
}
function rowToCheckIn(row: any): DailyCheckIn {
  const legacyOutcome = String(row.notes || "").match(/\[evening:(followed|adjusted|missed)\]/)?.[1]
  const eveningOutcome = row.evening_outcome || legacyOutcome
  const safetyInput = safetyInputFromRow(row)
  return { id: row.id, dateKey: row.date_key, sleepHours: Number(row.sleep_hours), sleepQuality: row.sleep_quality == null ? undefined : Number(row.sleep_quality), sleepRegularity: row.sleep_regularity == null ? undefined : Number(row.sleep_regularity), energy: Number(row.energy), stress: Number(row.stress), soreness: Number(row.soreness), bodyConcerns: safetyInput.bodyConcerns, urgentSignals: safetyInput.urgentSignals, safetyAssessment: assessRecoverySafety(safetyInput), notes: row.notes ?? "", source: "manual", createdAt: row.created_at, eveningOutcome: eveningOutcome === "followed" || eveningOutcome === "adjusted" || eveningOutcome === "missed" ? eveningOutcome : undefined, eveningRecordedAt: row.evening_recorded_at ?? undefined }
}
function rowToHealthSummary(row: any): HealthDailySummary {
  return {
    id: row.id,
    dateKey: row.date_key,
    source: row.source,
    timezone: row.timezone ?? "UTC",
    steps: Number(row.steps ?? 0),
    activeEnergyKcal: Number(row.active_energy_kcal ?? 0),
    sleepMinutes: Number(row.sleep_minutes ?? 0),
    deepSleepMinutes: Number(row.deep_sleep_minutes ?? 0),
    remSleepMinutes: Number(row.rem_sleep_minutes ?? 0),
    hrvMs: row.hrv_ms === null ? null : Number(row.hrv_ms),
    hrvMethod: row.hrv_method ?? "unknown",
    restingHeartRate: row.resting_heart_rate === null ? null : Number(row.resting_heart_rate),
    workoutLoad: Number(row.workout_load ?? 0),
    coverage: Number(row.coverage ?? 0),
    sourceUpdatedAt: row.source_updated_at,
    createdAt: row.created_at,
  }
}
function rowToDecision(row: any): DailyDecision {
  const confidence = Number(row.confidence ?? 0)
  return { id: row.id, dateKey: row.date_key, action: row.action, actionLabelKey: row.action_label_key, primaryAction: row.action_label_key, route: row.route, reasons: row.reasons ?? [], alternatives: row.alternatives ?? [], readiness: row.readiness === null || row.readiness === undefined ? null : Number(row.readiness), foodGap: row.food_gap ?? { calories: 0, protein: 0 }, workoutSuggestion: row.workout_suggestion ?? { name: "Full Body", intensity: "controlled", durationMin: 45 }, confidence, confidenceLevel: row.confidence_level ?? (confidence >= 0.75 ? "high" : confidence >= 0.55 ? "medium" : "low"), sourceEvent: row.source_event ?? "bootstrap", generatedAt: row.generated_at, actedAt: row.acted_at ?? undefined, completedAt: row.completed_at ?? undefined, outcome: row.outcome ?? undefined }
}
function rowToProposal(row: any): CoachActionProposal {
  return {
    id: row.id,
    title: row.title,
    summary: row.summary,
    actionType: row.action_type,
    route: row.route,
    payload: row.payload ?? {},
    status: row.status,
    createdAt: row.created_at,
    resolvedAt: row.resolved_at ?? undefined,
    appliedAt: row.applied_at ?? undefined,
    undoneAt: row.undone_at ?? undefined,
    resultVersion: row.result_version === null || row.result_version === undefined ? undefined : Number(row.result_version),
  }
}
function workoutToRow(userId: string, workout: WorkoutSession) {
  return { id: workout.id, user_id: userId, template_id: workout.templateId ?? null, name: workout.name, type: workout.type, activity_type: workout.activityType ?? "strength", duration_min: workout.durationMin, progress: workout.progress, exercises: workout.exercises, completed: workout.completed, status: sessionStatus(workout), started_at: workout.startedAt ?? null, paused_at: workout.pausedAt ?? null, ended_at: workout.endedAt ?? null, elapsed_seconds: workout.elapsedSeconds ?? workout.metrics?.durationSeconds ?? 0, metrics: workout.metrics ?? { durationSeconds: 0 }, recovery_snapshot: workout.recoverySnapshot ?? {}, source: workout.source ?? "manual", created_at: workout.createdAt, updated_at: new Date().toISOString() }
}
function rowToWorkout(row: any): WorkoutSession {
  return { id: row.id, templateId: row.template_id ?? undefined, name: row.name, type: row.type, activityType: row.activity_type ?? "strength", durationMin: Number(row.duration_min ?? 60), progress: Number(row.progress ?? 0), exercises: row.exercises ?? [], completed: Boolean(row.completed), status: row.status ?? (row.completed ? "completed" : "planned"), startedAt: row.started_at ?? undefined, pausedAt: row.paused_at ?? undefined, endedAt: row.ended_at ?? undefined, elapsedSeconds: Number(row.elapsed_seconds ?? 0), metrics: row.metrics ?? { durationSeconds: Number(row.elapsed_seconds ?? 0) }, recoverySnapshot: row.recovery_snapshot ?? {}, source: row.source ?? "manual", createdAt: row.created_at }
}
function templateToRow(userId: string, template: WorkoutTemplate) {
  return { id: template.id, user_id: userId, name: template.name, activity_type: template.activityType, type: template.type, duration_min: template.durationMin, exercises: template.exercises, favorite: template.favorite, source: template.source, created_at: template.createdAt, updated_at: template.updatedAt }
}
function rowToTemplate(row: any): WorkoutTemplate {
  return { id: row.id, name: row.name, activityType: row.activity_type ?? "strength", type: row.type, durationMin: Number(row.duration_min ?? 45), exercises: row.exercises ?? [], favorite: Boolean(row.favorite), source: row.source ?? "user", createdAt: row.created_at, updatedAt: row.updated_at ?? row.created_at }
}
function providerToRow(userId: string, p: HealthProvider) {
  return {
    user_id: userId,
    provider_id: p.id,
    name: p.name,
    short: p.short,
    connected: p.connected,
    selected: p.selected,
    status: p.status,
    steps: p.steps,
    sleep_hours: p.sleepHours,
    sleep_deep_hours: p.sleepDeepHours,
    sleep_rem_hours: p.sleepRemHours,
    sleep_score: p.sleepScore,
    stress: p.stress,
    body_battery: p.bodyBattery,
    active_calories: p.activeCalories,
    hrv: p.hrv,
    resting_heart_rate: p.restingHeartRate,
    last_sync: p.lastSync,
    updated_at: new Date().toISOString(),
  }
}
function rowToProvider(row: any): HealthProvider {
  const fallback = initialState.providers.find((p) => p.id === row.provider_id)
  return {
    id: row.provider_id as ProviderId,
    name: row.name,
    short: row.short,
    connected: Boolean(row.connected),
    selected: Boolean(row.selected),
    status: row.status as HealthProvider["status"],
    steps: Number(row.steps ?? fallback?.steps ?? 0),
    sleepHours: Number(row.sleep_hours ?? fallback?.sleepHours ?? 0),
    sleepDeepHours: Number(row.sleep_deep_hours ?? fallback?.sleepDeepHours ?? 0),
    sleepRemHours: Number(row.sleep_rem_hours ?? fallback?.sleepRemHours ?? 0),
    sleepScore: Number(row.sleep_score ?? fallback?.sleepScore ?? 0),
    stress: Number(row.stress ?? fallback?.stress ?? 0),
    bodyBattery: Number(row.body_battery ?? fallback?.bodyBattery ?? 0),
    activeCalories: Number(row.active_calories ?? fallback?.activeCalories ?? 0),
    hrv: Number(row.hrv ?? fallback?.hrv ?? 0),
    restingHeartRate: Number(row.resting_heart_rate ?? fallback?.restingHeartRate ?? 0),
    lastSync: row.last_sync ?? "Bereit",
  }
}
function friendToRow(userId: string, friend: Friend) {
  return { id: friend.id, user_id: userId, name: friend.name, level: friend.level, streak: friend.streak, steps: friend.steps, aura: friend.aura }
}
function challengeToRow(userId: string, c: Challenge) {
  return { id: c.id, user_id: userId, title: c.title, goal: c.goal, progress: c.progress, reward_xp: c.rewardXp, key: c.key ?? c.id, type: c.type ?? "weekly", target: c.target ?? 1, reward_type: c.rewardType ?? "xp", reward_amount: c.rewardAmount ?? c.rewardXp, completed: Boolean(c.completed), claimed: Boolean(c.claimed) }
}
function aiToRow(userId: string, message: AiMessage) {
  return { id: message.id, user_id: userId, role: message.role, content: message.content }
}

function rowToFriend(row: any): Friend {
  return { id: row.id, name: row.name, level: Number(row.level ?? 0), streak: Number(row.streak ?? 0), steps: Number(row.steps ?? 0), aura: row.aura ?? "New Aura" }
}
function rowToChallenge(row: any): Challenge {
  return { id: row.id, key: row.key ?? row.id, title: row.title, goal: row.goal, type: row.type ?? "weekly", target: Number(row.target ?? 1), progress: Number(row.progress ?? 0), rewardXp: Number(row.reward_xp ?? row.reward_amount ?? 0), rewardType: row.reward_type ?? "xp", rewardAmount: Number(row.reward_amount ?? row.reward_xp ?? 0), completed: Boolean(row.completed ?? false), claimed: Boolean(row.claimed ?? false) }
}
function rowToAi(row: any): AiMessage {
  return { id: row.id, role: row.role === "user" ? "user" : "assistant", content: row.content }
}

async function ensureEssentialRows(supabase: SupabaseClient, session: Session) {
  const userId = session.user.id
  const email = session.user.email ?? ""
  const name = String(session.user.user_metadata?.name ?? email.split("@")[0] ?? "Athlete")
  const cached = readProfileCache(userId)?.user ?? {}
  const preferredLocale = readPreferredLocale()
  const defaultUser = {
    ...initialState.user,
    ...cached,
    email,
    name: cached.name ?? name,
    plan: "free" as PlanTier,
    level: Number(cached.level ?? 0),
    xp: Number(cached.xp ?? 0),
    streak: Number(cached.streak ?? 0),
    aura: Number(cached.aura ?? 0),
    onboardingDone: Boolean(cached.onboardingDone ?? false),
    locale: preferredLocale,
  }

  const [profileCheck, settingsCheck, subscriptionCheck, walletCheck] = await Promise.all([
    withTimeout(supabase.from("profiles").select("id").eq("id", userId).maybeSingle(), "profiles quick select", 4200),
    withTimeout(supabase.from("settings").select("user_id").eq("user_id", userId).maybeSingle(), "settings quick select", 4200),
    withTimeout(supabase.from("subscriptions").select("user_id").eq("user_id", userId).maybeSingle(), "subscription quick select", 4200),
    withTimeout(supabase.from("reward_wallets").select("user_id").eq("user_id", userId).maybeSingle(), "wallet quick select", 4200).catch(() => ({ data: null, error: null })),
  ])
  throwDbError("profiles select", profileCheck)
  throwDbError("settings select", settingsCheck)
  throwDbError("subscriptions select", subscriptionCheck)
  throwDbError("reward wallet select", walletCheck as any)

  const inserts: PromiseLike<unknown>[] = []
  if (!profileCheck.data) inserts.push(supabase.from("profiles").insert(profileToRow(userId, defaultUser)))
  if (!settingsCheck.data) inserts.push(supabase.from("settings").insert(settingsToRow(userId, { ...initialState.settings, locale: preferredLocale })))
  if (!(walletCheck as any).data) inserts.push(supabase.from("reward_wallets").insert(walletToRow(userId, initialState.rewardWallet)))
  if (inserts.length) {
    const results = await Promise.all(inserts.map((q, i) => withTimeout(q, `Basisdaten schreiben ${i + 1}`, 4200)))
    results.forEach((result, i) => throwDbError(`Basisdaten ${i + 1}`, result as { error?: { message?: string } | null }))
  }
}

function optimisticStateFromSession(session: Session): AppState {
  const email = session.user.email ?? ""
  const name = String(session.user.user_metadata?.name ?? email.split("@")[0] ?? "Athlete")
  const cached = readProfileCache(session.user.id)?.user ?? {}
  const cachedPlan = readPlanStatusCache(session.user.id)
  const onboardingDone = Boolean(cached.onboardingDone ?? cachedPlan?.hasCompletedOnboarding ?? false)
  const locale = readPreferredLocale()
  return {
    ...initialState,
    user: {
      ...initialState.user,
      ...cached,
      email,
      name: cached.name ?? name,
      plan: initialState.user.plan,
      level: Number(cached.level ?? 0),
      xp: Number(cached.xp ?? 0),
      streak: Number(cached.streak ?? 0),
      aura: Number(cached.aura ?? 0),
      onboardingDone,
      locale,
    },
    settings: { ...initialState.settings, locale },
  }
}

async function loadLiveState(supabase: SupabaseClient, session: Session) {
  const betaResponse = await withTimeout(fetch("/api/beta/access", { headers: { Authorization: `Bearer ${session.access_token}` } }), "Beta-Zugang prüfen", 4500)
  if (!betaResponse.ok) throw new Error("Beta-Zugang konnte nicht geprüft werden")
  const betaAccess = await betaResponse.json() as AppState["betaAccess"]
  if (!betaAccess.granted || betaAccess.mfaRequired) {
    return { ...optimisticStateFromSession(session), betaAccess } satisfies AppState
  }

  await ensureEssentialRows(supabase, session)
  const userId = session.user.id
  const email = session.user.email ?? ""

  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const todayIso = today.toISOString()
  const historyStart = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString()

  const [profileRes, settingsRes, mealsRes, workoutsRes, workoutTemplatesRes, providersRes, healthSummariesRes, subscriptionRes, walletRes, friendsRes, challengesRes, aiRes, checkInsRes, decisionsRes, proposalsRes] = await Promise.all([
    withTimeout(supabase.from("profiles").select("*").eq("id", userId).single(), "profiles laden", 4500),
    withTimeout(supabase.from("settings").select("*").eq("user_id", userId).single(), "settings laden", 4500),
    withTimeout(supabase.from("meals").select("*").eq("user_id", userId).gte("created_at", historyStart).order("created_at", { ascending: false }).limit(100), "Meal-Verlauf laden", 4500),
    withTimeout(supabase.from("workouts").select("*").eq("user_id", userId).order("created_at", { ascending: false }).limit(30), "Workouts laden", 4500),
    withTimeout(supabase.from("workout_templates").select("*").eq("user_id", userId).order("favorite", { ascending: false }).order("updated_at", { ascending: false }).limit(50), "Workout-Vorlagen laden", 4500),
    withTimeout(supabase.from("health_providers").select("*").eq("user_id", userId), "Devices laden", 4500),
    withTimeout(supabase.from("health_daily_summaries").select("*").eq("user_id", userId).gte("date_key", historyStart.slice(0, 10)).order("date_key", { ascending: false }), "Health-Summaries laden", 4500),
    withTimeout(supabase.from("subscriptions").select("*").eq("user_id", userId).maybeSingle(), "Subscription laden", 4500),
    withTimeout(supabase.from("reward_wallets").select("*").eq("user_id", userId).maybeSingle(), "Wallet laden", 4500).catch(() => ({ data: null, error: null })),
    withTimeout(supabase.from("friends").select("*").eq("user_id", userId).order("created_at", { ascending: false }).limit(30), "Freunde laden", 4500),
    withTimeout(supabase.from("challenges").select("*").eq("user_id", userId).order("created_at", { ascending: false }).limit(20), "Challenges laden", 4500),
    withTimeout(supabase.from("ai_messages").select("*").eq("user_id", userId).order("created_at", { ascending: true }).limit(50), "AI Verlauf laden", 4500),
    withTimeout(supabase.from("daily_checkins").select("*").eq("user_id", userId).order("created_at", { ascending: false }).limit(14), "Check-ins laden", 4500),
    withTimeout(supabase.from("daily_decisions").select("*").eq("user_id", userId).order("generated_at", { ascending: false }).limit(14), "Entscheidungen laden", 4500),
    withTimeout(supabase.from("coach_action_proposals").select("*").eq("user_id", userId).order("created_at", { ascending: false }).limit(30), "Coach-Aktionen laden", 4500),
  ])
  ;[
    ["profiles", profileRes],
    ["settings", settingsRes],
    ["meals", mealsRes],
    ["workouts", workoutsRes],
    ["workout_templates", workoutTemplatesRes],
    ["health_providers", providersRes],
    ["health_daily_summaries", healthSummariesRes],
    ["subscriptions", subscriptionRes],
    ["reward_wallets", walletRes],
    ["friends", friendsRes],
    ["challenges", challengesRes],
    ["ai_messages", aiRes],
    ["daily_checkins", checkInsRes],
    ["daily_decisions", decisionsRes],
    ["coach_action_proposals", proposalsRes],
  ].forEach(([table, result]) => throwDbError(String(table), result as { error?: { message?: string } | null }))

  const serverProfile = rowToProfile(profileRes.data, email)
  const cachedProfile = readProfileCache(userId)
  const unresolvedProfile = cachedProfile && newerThan(cachedProfile.updatedAt, profileRes.data?.updated_at)
    ? { ...serverProfile, ...cachedProfile.user, email: serverProfile.email || email }
    : serverProfile
  const resolvedLocale = resolveLocalePreference({ profile: profileRes.data?.locale, stored: readPreferredLocale() }).locale
  const profile = { ...unresolvedProfile, locale: resolvedLocale }
  const subscriptionStatus = String(subscriptionRes.data?.status ?? "inactive")
  const rawServerPlan = subscriptionRes.data?.plan
  const serverPlan = rawServerPlan === "pro" || rawServerPlan === "ultra" ? rawServerPlan as PlanTier : "free"
  const subscriptionPlan: PlanTier = subscriptionStatus === "active" || subscriptionStatus === "trialing" ? serverPlan : "free"
  const finalPlan: PlanTier = betaAccess.plan === "ultra" || betaAccess.plan === "pro" ? betaAccess.plan : subscriptionPlan
  const loadedWorkouts = (workoutsRes.data ?? []).map(rowToWorkout)
  const loadedWorkoutTemplates = (workoutTemplatesRes.data ?? []).map(rowToTemplate)
  const loadedChallenges = (challengesRes.data ?? []).map(rowToChallenge)
  const loadedAi = (aiRes.data ?? []).map(rowToAi)
  const allMeals = (mealsRes.data ?? []).map(rowToFood)
  const hydratedBase = {
    ...initialState,
    user: { ...profile, plan: finalPlan },
    settings: { ...rowToSettings(settingsRes.data), locale: resolvedLocale },
    rewardWallet: rowToWallet((walletRes as any).data),
    foods: allMeals.filter((meal) => meal.createdAt >= todayIso),
    mealHistory: allMeals,
    workouts: loadedWorkouts,
    workoutTemplates: loadedWorkoutTemplates,
    providers: providersRes.data?.map(rowToProvider) ?? [],
    healthDailySummaries: (healthSummariesRes.data ?? []).map(rowToHealthSummary),
    challenges: loadedChallenges,
    friends: (friendsRes.data ?? []).map(rowToFriend),
    aiMessages: loadedAi,
    dailyCheckIns: (checkInsRes.data ?? []).map(rowToCheckIn),
    dailyDecisions: (decisionsRes.data ?? []).map(rowToDecision),
    coachActionProposals: (proposalsRes.data ?? []).map(rowToProposal),
    betaAccess,
    events: [],
  } satisfies AppState
  writePlanStatusCache(userId, { hasCompletedOnboarding: Boolean(hydratedBase.user.onboardingDone), hasActivePlan: Boolean(hydratedBase.user.onboardingDone) })
  if (hydratedBase.user.onboardingDone && loadedWorkoutTemplates.length === 0) {
    const starter = createStarterCoreLoop(hydratedBase.user, hydratedBase)
    return { ...hydratedBase, workoutTemplates: [templateFromSession(starter.workouts[0], "onboarding")], challenges: loadedChallenges.length ? hydratedBase.challenges : starter.challenges, aiMessages: loadedAi.length ? hydratedBase.aiMessages : starter.aiMessages } satisfies AppState
  }
  return hydratedBase
}

async function persistAction(supabase: SupabaseClient | null, session: Session | null, action: Action, prev: AppState, next: AppState) {
  if (!supabase || !session || action.type === "hydrate" || action.type === "dismissEvent") return
  const userId = session.user.id
  const persistProfile = ["addFood", "addWorkout", "addCompletedWorkout", "completeWorkout", "addExerciseToWorkout", "updateWorkoutSet", "addFriend", "addChallenge", "syncProvider", "updateProfile", "finishOnboarding", "claimChallenge", "useScanCredit", "addAiMessage", "addAiReply", "reset"].includes(action.type)
  if (persistProfile) {
    writeProfileCache(userId, next.user)
    const profileWrite = await supabase.from("profiles").upsert(profileToRow(userId, next.user), { onConflict: "id" })
    throwDbError("profiles speichern", profileWrite)
  }

  switch (action.type) {
    case "finishOnboarding": {
      const newTemplates = next.workoutTemplates.filter((template) => !prev.workoutTemplates.some((old) => old.id === template.id))
      const newChallenges = next.challenges.filter((c) => !prev.challenges.some((old) => old.id === c.id))
      const newMessages = next.aiMessages.filter((m) => !prev.aiMessages.some((old) => old.id === m.id))
      await Promise.all([
        newTemplates.length ? supabase.from("workout_templates").insert(newTemplates.map((template) => templateToRow(userId, template))) : Promise.resolve(),
        newChallenges.length ? supabase.from("challenges").insert(newChallenges.map((c) => challengeToRow(userId, c))) : Promise.resolve(),
        newMessages.length ? supabase.from("ai_messages").insert(newMessages.map((m) => aiToRow(userId, m))) : Promise.resolve(),
      ])
      break
    }
    case "addFood":
      if (next.foods[0]) {
        const food = next.foods[0]
        const factor = 100 / Math.max(1, food.grams)
        const response = await fetch("/api/meals/confirm", { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${session.access_token}`, "Idempotency-Key": crypto.randomUUID(), ...timeZoneHeaders() }, body: JSON.stringify({ locale: next.settings.locale, mealType: food.meal, dateKey: todayKey(), timezone: runtimeTimeZone(), items: [{ id: food.id, name: food.name, originalName: food.name, brand: food.brand, barcode: food.barcode, grams: food.grams, correctedPer100g: { calories: food.calories * factor, protein: food.protein * factor, carbs: food.carbs * factor, fat: food.fat * factor, fiber: food.fiber * factor, sugar: food.sugar * factor, salt: food.salt * factor, micros: Object.fromEntries(Object.entries(food.micros || {}).map(([key, value]) => [key, Number(value) * factor])) }, availableNutrients: ["calories", "protein", "carbs", "fat", "fiber", "sugar", "salt", ...Object.keys(food.micros || {})] }] }) })
        if (!response.ok) throw new Error("Mahlzeit speichern: Serverfehler")
      }
      break
    case "deleteFood":
      if (!(await fetch(`/api/meals/${encodeURIComponent(action.id)}`, { method: "DELETE", headers: { Authorization: `Bearer ${session.access_token}`, "Idempotency-Key": crypto.randomUUID(), ...timeZoneHeaders() } })).ok) throw new Error("Mahlzeit löschen: Serverfehler")
      break
    case "toggleFoodFavorite": {
      const food = next.mealHistory.find((item) => item.id === action.id)
      if (food) {
        const response = await fetch(`/api/meals/${encodeURIComponent(action.id)}`, { method: "PATCH", headers: { "Content-Type": "application/json", Authorization: `Bearer ${session.access_token}`, "Idempotency-Key": crypto.randomUUID(), ...timeZoneHeaders() }, body: JSON.stringify({ locale: next.settings.locale, favorite: Boolean(food.favorite) }) })
        if (!response.ok) throw new Error("Favorit speichern: Serverfehler")
      }
      break
    }
    case "addWorkout":
      await supabase.from("workouts").insert(workoutToRow(userId, next.workouts[0]))
      break
    case "startWorkout":
      // Session creation is server-only so the safety gate and single-active-session rule cannot be bypassed.
      break
    case "addCompletedWorkout":
      await supabase.from("workouts").insert(workoutToRow(userId, next.workouts[0]))
      await recalculateRemote(session, "workout_completed")
      break
    case "deleteWorkout":
      await supabase.from("workouts").delete().eq("id", action.id).eq("user_id", userId)
      break
    case "completeWorkout":
    case "addExerciseToWorkout":
    case "addSetToExercise":
    case "updateWorkoutSet": {
      const workoutId = action.type === "completeWorkout" ? action.id : action.workoutId
      const workout = next.workouts.find((w) => w.id === workoutId)
      if (workout) await persistWorkoutSession(session, workout)
      break
    }
    case "setWorkoutStatus":
    case "updateWorkoutMetrics": {
      const workout = next.workouts.find((item) => item.id === action.id)
      if (workout) await persistWorkoutSession(session, workout)
      break
    }
    case "createWorkoutTemplate":
    case "duplicateWorkoutTemplate": {
      await persistWorkoutTemplate(session, action.template, "POST")
      break
    }
    case "updateWorkoutTemplate": {
      await persistWorkoutTemplate(session, action.template, "PATCH")
      break
    }
    case "toggleWorkoutTemplateFavorite": {
      const template = next.workoutTemplates.find((item) => item.id === action.id)
      if (template) await persistWorkoutTemplate(session, template, "PATCH")
      break
    }
    case "deleteWorkoutTemplate": {
      const response = await fetch(`/api/workouts/templates/${encodeURIComponent(action.id)}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${session.access_token}`, "Idempotency-Key": crypto.randomUUID() },
      })
      if (!response.ok) throw new Error("Workout-Vorlage konnte nicht gelöscht werden")
      break
    }
    case "addFriend":
      await supabase.from("friends").insert(friendToRow(userId, next.friends[0]))
      break
    case "addChallenge":
      await supabase.from("challenges").insert(challengeToRow(userId, next.challenges[0]))
      break
    case "toggleProvider":
    case "selectProvider":
    case "syncProvider": {
      const provider = next.providers.find((p) => p.id === action.id)
      if (provider) await supabase.from("health_providers").upsert(providerToRow(userId, provider))
      break
    }
    case "updateSettings":
      await supabase.from("settings").upsert(settingsToRow(userId, next.settings))
      if (action.settings.locale) {
        const locale = normalizeLocale(action.settings.locale)
        const profileWrite = await supabase.from("profiles").update({ locale, updated_at: new Date().toISOString() }).eq("id", userId)
        throwDbError("Profilsprache speichern", profileWrite)
        await supabase.auth.updateUser({ data: { locale } }).catch(() => undefined)
      }
      break
    case "claimChallenge":
    case "useScanCredit": {
      await supabase.from("reward_wallets").upsert(walletToRow(userId, next.rewardWallet))
      const changedChallenge = action.type === "claimChallenge" ? next.challenges.find((c) => c.id === action.id) : null
      if (changedChallenge) await supabase.from("challenges").upsert(challengeToRow(userId, changedChallenge))
      break
    }
    case "addAiMessage":
    case "addAiReply": {
      const newMessages = next.aiMessages.slice(prev.aiMessages.length)
      if (newMessages.length) await supabase.from("ai_messages").insert(newMessages.map((m) => aiToRow(userId, m)))
      break
    }
    case "submitDailyCheckIn": {
      const response = await fetch("/api/daily-loop/check-in", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${session.access_token}`, "Idempotency-Key": crypto.randomUUID(), ...timeZoneHeaders() },
        body: JSON.stringify({
          dateKey: action.checkIn.dateKey,
          sleepHours: action.checkIn.sleepHours,
          energy: action.checkIn.energy,
          stress: action.checkIn.stress,
          soreness: action.checkIn.soreness,
          sleepQuality: action.checkIn.sleepQuality,
          sleepRegularity: action.checkIn.sleepRegularity,
          bodyConcerns: action.checkIn.bodyConcerns,
          urgentSignals: action.checkIn.urgentSignals,
          notes: action.checkIn.notes,
          eveningOutcome: action.checkIn.eveningOutcome,
          platform: "web",
          locale: next.settings.locale,
        }),
      })
      if (!response.ok) throw new Error("Check-in speichern: Serverfehler")
      break
    }
    case "refreshDailyDecision": {
      await recalculateRemote(session, "manual_recalculate")
      break
    }
    case "addCoachProposal":
    case "resolveCoachProposal":
      // Coach proposals are created and resolved only by authenticated server routes.
      break
    case "reset":
      if (!(await fetch("/api/meals", { method: "DELETE", headers: { Authorization: `Bearer ${session.access_token}`, "Idempotency-Key": crypto.randomUUID() } })).ok) throw new Error("Mahlzeiten zurücksetzen: Serverfehler")
      await Promise.all([
        supabase.from("workouts").delete().eq("user_id", userId),
        supabase.from("friends").delete().eq("user_id", userId),
        supabase.from("ai_messages").delete().eq("user_id", userId),
        supabase.from("settings").upsert(settingsToRow(userId, next.settings)),
        supabase.from("health_providers").upsert(next.providers.map((p) => providerToRow(userId, p))),
        supabase.from("challenges").delete().eq("user_id", userId),
        supabase.from("reward_wallets").upsert(walletToRow(userId, next.rewardWallet)),
        supabase.from("daily_checkins").delete().eq("user_id", userId),
      ])
      break
  }
}

async function persistWorkoutTemplate(session: Session, template: WorkoutTemplate, method: "POST" | "PATCH") {
  const path = method === "POST" ? "/api/workouts/templates" : `/api/workouts/templates/${encodeURIComponent(template.id)}`
  const response = await fetch(path, {
    method,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${session.access_token}`,
      "Idempotency-Key": crypto.randomUUID(),
      ...timeZoneHeaders(),
    },
    body: JSON.stringify({
      id: method === "POST" ? template.id : undefined,
      name: template.name,
      activityType: template.activityType,
      type: template.type,
      durationMin: template.durationMin,
      exercises: template.exercises,
      favorite: template.favorite,
    }),
  })
  if (!response.ok) throw new Error(method === "POST" ? "Workout-Vorlage konnte nicht gespeichert werden" : "Workout-Vorlage konnte nicht aktualisiert werden")
}

async function persistWorkoutSession(session: Session, workout: WorkoutSession) {
  const response = await fetch(`/api/workouts/sessions/${encodeURIComponent(workout.id)}`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${session.access_token}`,
      "Idempotency-Key": crypto.randomUUID(),
      ...timeZoneHeaders(),
    },
    body: JSON.stringify({
      status: workout.status ?? (workout.completed ? "completed" : "active"),
      progress: workout.progress,
      exercises: workout.exercises,
      elapsedSeconds: workout.elapsedSeconds ?? workout.metrics?.durationSeconds ?? 0,
      metrics: workout.metrics ?? { durationSeconds: workout.elapsedSeconds ?? 0 },
      mutationCreatedAt: orderedWorkoutMutationTimestamp(),
      pausedAt: workout.pausedAt ?? null,
      endedAt: workout.endedAt ?? null,
      completedDayKey: (workout.status === "completed" || workout.completed) ? todayKey(new Date(workout.endedAt ?? Date.now())) : undefined,
      timezone: runtimeTimeZone(),
    }),
  })
  if (!response.ok) throw new Error("Workout-Änderung konnte nicht gespeichert werden")
}

async function recalculateRemote(session: Session, sourceEvent: DailyDecision["sourceEvent"] = "manual_recalculate") {
  try {
    await fetch("/api/recovery/recalculate", { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${session.access_token}`, "Idempotency-Key": crypto.randomUUID(), ...timeZoneHeaders() }, body: JSON.stringify({ dateKey: todayKey(), sourceEvent }) })
  } catch {}
}

export function FitCoreProvider({ children }: { children: ReactNode }) {
  const env = getSupabaseEnv()
  const clientRef = useRef<SupabaseClient | null>(null)
  const liveLoadRef = useRef<{ token: string; promise: Promise<AppState> } | null>(null)
  const [ready, setReady] = useState(false)
  const [authStatus, setAuthStatus] = useState<AuthStatus>(env.ready ? "loading" : "setup")
  const [session, setSession] = useState<Session | null>(null)
  const [authError, setAuthError] = useState("")
  const [sync, setSync] = useState<{ status: "idle" | "saving" | "saved" | "error"; message: string; lastSyncedAt: string }>({ status: "idle", message: "Bereit", lastSyncedAt: "" })
  const [planStatus, setPlanStatus] = useState<PlanStatus>("unknown")
  const [state, setState] = useState<AppState>(() => localizedInitialState("en"))
  const stateRef = useRef(state)

  const commitState = useCallback((next: AppState) => {
    stateRef.current = next
    setState(next)
  }, [])

  useEffect(() => {
    const preferredLocale = readPreferredLocale()
    if (stateRef.current.settings.locale === preferredLocale) return
    commitState({
      ...stateRef.current,
      settings: { ...stateRef.current.settings, locale: preferredLocale },
    })
  }, [commitState])

  const applyOptimisticSessionState = useCallback((currentSession: Session) => {
    const cachedPlan = readPlanStatusCache(currentSession.user.id)
    commitState(reducer(initialState, { type: "hydrate", state: optimisticStateFromSession(currentSession) }))
    setAuthStatus("signed_in")
    setPlanStatus(cachedPlan?.hasCompletedOnboarding && cachedPlan?.hasActivePlan ? "cached" : "unknown")
    setReady(true)
  }, [commitState])

  const loadLiveStateOnce = useCallback((supabase: SupabaseClient, currentSession: Session) => {
    const current = liveLoadRef.current
    if (current?.token === currentSession.access_token) return current.promise
    const promise = loadLiveState(supabase, currentSession)
    liveLoadRef.current = { token: currentSession.access_token, promise }
    void promise.finally(() => {
      if (liveLoadRef.current?.promise === promise) liveLoadRef.current = null
    })
    return promise
  }, [])

  async function reloadLiveData() {
    const supabase = clientRef.current
    if (!supabase) return
    try {
      setAuthError("")
      const { data } = await withTimeout(supabase.auth.getSession(), "Session laden", 3500)
      const currentSession = data.session
      setSession(currentSession)
      if (!currentSession) {
        setAuthStatus("signed_out")
        setPlanStatus("unknown")
        setReady(true)
        return
      }
      applyOptimisticSessionState(currentSession)
      const liveState = await loadLiveStateOnce(supabase, currentSession)
      commitState(reducer(initialState, { type: "hydrate", state: liveState }))
      setPlanStatus("loaded")
    } catch (error) {
      setAuthError(error instanceof Error ? error.message : "Live data failed")
      setAuthStatus(session ? "signed_in" : "signed_out")
      setReady(true)
    }
  }


  useEffect(() => {
    if (!env.ready) {
      setReady(true)
      setAuthStatus("setup")
      return
    }
    const supabase = getSupabaseClient()
    clientRef.current = supabase
    if (!supabase) {
      setReady(true)
      setAuthStatus("setup")
      return
    }

    let alive = true
    ;(async () => {
      try {
        const { data } = await withTimeout(supabase.auth.getSession(), "Session laden")
        if (!alive) return
        if (!data.session) {
          setSession(null)
          setAuthStatus("signed_out")
          setPlanStatus("unknown")
          setReady(true)
          return
        }
        setSession(data.session)
        applyOptimisticSessionState(data.session)
        const liveState = await loadLiveStateOnce(supabase, data.session)
        if (!alive) return
        commitState(reducer(initialState, { type: "hydrate", state: liveState }))
        setPlanStatus("loaded")
      } catch (error) {
        setAuthError(error instanceof Error ? error.message : "Live data failed")
        setAuthStatus("signed_out")
        setReady(true)
      }
    })()

    const { data: sub } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!alive) return
      setSession(nextSession)
      if (!nextSession) {
        setAuthStatus("signed_out")
        setPlanStatus("unknown")
        commitState(localizedInitialState())
        return
      }
      applyOptimisticSessionState(nextSession)
      window.setTimeout(() => {
        void loadLiveStateOnce(supabase, nextSession)
          .then((liveState) => {
            if (!alive) return
            commitState(reducer(initialState, { type: "hydrate", state: liveState }))
            setPlanStatus("loaded")
          })
          .catch((error) => {
            if (!alive) return
            setAuthError(error instanceof Error ? error.message : "Live data failed")
            setAuthStatus("signed_in")
            setReady(true)
          })
      }, 0)
    })

    return () => {
      alive = false
      sub.subscription.unsubscribe()
    }
  }, [applyOptimisticSessionState, commitState, env.ready, loadLiveStateOnce])

  const dispatchAndWait = (action: Action) => {
    const { previous, next } = applyStateCommand(stateRef.current, action, reducer, commitState)
    if (action.type === "finishOnboarding") {
      if (session?.user.id) writePlanStatusCache(session.user.id, { hasCompletedOnboarding: true, hasActivePlan: true })
      setPlanStatus("loaded")
    }
    if (action.type === "reset") {
      if (session?.user.id) writePlanStatusCache(session.user.id, { hasCompletedOnboarding: false, hasActivePlan: false })
      setPlanStatus("loaded")
    }
    const shouldPersist = action.type !== "hydrate" && action.type !== "dismissEvent"
    if (shouldPersist) setSync((current) => ({ status: "saving", message: "Speichern läuft…", lastSyncedAt: current.lastSyncedAt }))
    return persistAction(clientRef.current, session, action, previous, next)
      .then(() => {
        if (shouldPersist) setSync({ status: "saved", message: "Gespeichert", lastSyncedAt: new Date().toLocaleTimeString(next.settings.locale, { hour: "2-digit", minute: "2-digit" }) })
      })
      .catch((error) => {
        const message = error instanceof Error ? error.message : "Sync failed"
        setAuthError(message)
        setSync((current) => ({ status: "error", message, lastSyncedAt: current.lastSyncedAt }))
        throw error
      })
  }
  const dispatch: Dispatch<Action> = (action) => { void dispatchAndWait(action).catch(() => undefined) }

  async function signOut() {
    const supabase = clientRef.current
    if (!supabase) return
    const userId = session?.user.id
    setSession(null)
    setAuthStatus("signed_out")
    setPlanStatus("unknown")
    commitState(localizedInitialState())
    resetProductUser()
    if (userId) clearWebUserData(userId)
    try {
      await supabase.auth.signOut({ scope: "global" })
    } finally {
      await supabase.auth.signOut({ scope: "local" }).catch(() => undefined)
    }
  }

  const targets = useMemo(
    () => calculateDailyTargets(state.user, state.providers, state.settings, state.healthDailySummaries, state.dailyCheckIns),
    [state],
  )
  const stats = useMemo(() => {
    const calories = state.foods.reduce((sum, f) => sum + f.calories, 0)
    const protein = state.foods.reduce((sum, f) => sum + f.protein, 0)
    const carbs = state.foods.reduce((sum, f) => sum + f.carbs, 0)
    const fat = state.foods.reduce((sum, f) => sum + f.fat, 0)
    const fiber = state.foods.reduce((sum, f) => sum + f.fiber, 0)
    const sugar = state.foods.reduce((sum, f) => sum + f.sugar, 0)
    const salt = state.foods.reduce((sum, f) => sum + f.salt, 0)
    const micros = state.foods.reduce<Record<string, number>>((sum, f) => {
      Object.entries(f.micros).forEach(([k, v]) => { sum[k] = (sum[k] ?? 0) + Number(v) })
      return sum
    }, {})
    return { calories, protein, carbs, fat, fiber, sugar, salt, micros, water: state.foods.length ? 2.1 : 0, steps: targets.steps, workoutCount: state.workouts.length, completedWorkouts: state.workouts.filter((w) => w.completed).length }
  }, [state.foods, state.workouts, targets.steps])

  useEffect(() => {
    const locale = normalizeLocale(state.settings.locale || state.user.locale)
    persistLocale(locale)
  }, [state.settings.locale, state.user.locale])

  useLayoutEffect(() => {
    const locale = normalizeLocale(state.settings.locale || state.user.locale)
    document.documentElement.lang = locale
    document.documentElement.dir = "ltr"
    document.documentElement.dataset.kryvioLocale = locale
  }, [state.settings.locale, state.user.locale])

  useEffect(() => {
    if (authStatus !== "signed_in" || !session?.user.id) return
    identifyProductUser(session.user.id, { locale: state.settings.locale, plan: state.user.plan })
  }, [authStatus, session?.user.id, state.settings.locale, state.user.plan])

  const value = { state, targets, stats, dispatch, dispatchAndWait, ready, authStatus, liveMode: env.ready, session, authError, planStatus, sync, signOut, reloadLiveData }
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useFitCore() {
  const ctx = useContext(Ctx)
  if (!ctx) throw new Error("useFitCore must be used inside FitCoreProvider")
  return ctx
}
