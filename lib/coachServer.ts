import "server-only"

import type { AuthenticatedRequest } from "@/lib/serverAuth"
import type { DietPreference, MealType } from "@/lib/types"
import { assessRecoverySafety, createDayContext, hourAt, type RecoverySafetyAssessment } from "@kryvio/core"
import { safetyInputFromRow } from "@/lib/recoverySafety"
import { recommendationRefFromRow, type CanonicalRecommendationRef } from "@/lib/coachActionResolution"

export type ServerCoachContext = {
  dayKey: string
  profile: { goal: string; dietPreference: DietPreference; foodAllergies: string[] }
  today: { calories: number; protein: number; carbs: number; fat: number; fiber: number }
  targets: { calories: number; protein: number; carbs: number; fat: number }
  remaining: { calories: number; protein: number }
  recovery: { readinessRange: { low: number; high: number } | null; confidence: string; reasons: string[] }
  training: { status: "none" | "planned" | "active" | "completed"; name: string | null }
  decision: { action: string; route: string; reasons: string[] } | null
  recommendation: CanonicalRecommendationRef | null
  safety: RecoverySafetyAssessment
}

export async function loadServerCoachContext(context: AuthenticatedRequest): Promise<ServerCoachContext> {
  const day = createDayContext({ timeZone: context.timeZone })
  const dateKey = day.dayKey
  const [profile, meals, recovery, workouts, decision, checkIn, recommendation] = await Promise.all([
    context.supabase.from("profiles").select("goal,diet_preference,food_allergies,calories_target,protein_target,carbs_target,fat_target").eq("id", context.user.id).maybeSingle(),
    context.supabase.from("meals").select("calories,protein,carbs,fat,fiber").eq("user_id", context.user.id).gte("created_at", day.startAt).lt("created_at", day.endAt),
    context.supabase.from("recovery_daily_states").select("readiness_low,readiness_high,confidence_level,reasons").eq("user_id", context.user.id).eq("date_key", dateKey).maybeSingle(),
    context.supabase.from("workouts").select("name,status,created_at").eq("user_id", context.user.id).gte("created_at", day.startAt).lt("created_at", day.endAt).order("created_at", { ascending: false }).limit(20),
    context.supabase.from("daily_decisions").select("action,route,reasons").eq("user_id", context.user.id).eq("date_key", dateKey).maybeSingle(),
    context.supabase.from("daily_checkins").select("*").eq("user_id", context.user.id).eq("date_key", dateKey).maybeSingle(),
    context.supabase.from("recommendations").select("id,date_key,rule_version,model_version,generated_at").eq("user_id", context.user.id).eq("date_key", dateKey).eq("state", "active").order("rank", { ascending: true }).limit(1).maybeSingle(),
  ])
  if ([profile, meals, recovery, workouts, decision, checkIn, recommendation].some((result) => result.error)) throw new Error("coach_context_failed")
  const totals = (meals.data ?? []).reduce((sum, row) => ({
    calories: sum.calories + Number(row.calories || 0),
    protein: sum.protein + Number(row.protein || 0),
    carbs: sum.carbs + Number(row.carbs || 0),
    fat: sum.fat + Number(row.fat || 0),
    fiber: sum.fiber + Number(row.fiber || 0),
  }), { calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 })
  const active = (workouts.data ?? []).find((row) => row.status === "active" || row.status === "paused")
  const completed = (workouts.data ?? []).find((row) => row.status === "completed")
  const planned = (workouts.data ?? []).find((row) => row.status === "planned")
  const training = active ? { status: "active" as const, name: String(active.name) }
    : planned ? { status: "planned" as const, name: String(planned.name) }
      : completed ? { status: "completed" as const, name: String(completed.name) }
        : { status: "none" as const, name: null }
  const caloriesTarget = Number(profile.data?.calories_target || 0)
  const proteinTarget = Number(profile.data?.protein_target || 0)
  const carbsTarget = Number(profile.data?.carbs_target || 0)
  const fatTarget = Number(profile.data?.fat_target || 0)
  const low = recovery.data?.readiness_low
  const high = recovery.data?.readiness_high
  const safety = assessRecoverySafety(checkIn.data ? safetyInputFromRow(checkIn.data) : { bodyConcerns: [], urgentSignals: [] })
  return {
    dayKey: dateKey,
    profile: {
      goal: String(profile.data?.goal || "Performance"),
      dietPreference: (profile.data?.diet_preference || "normal") as DietPreference,
      foodAllergies: Array.isArray(profile.data?.food_allergies) ? profile.data.food_allergies.map(String) : [],
    },
    today: totals,
    targets: { calories: caloriesTarget, protein: proteinTarget, carbs: carbsTarget, fat: fatTarget },
    remaining: { calories: Math.max(0, caloriesTarget - totals.calories), protein: Math.max(0, proteinTarget - totals.protein) },
    recovery: {
      readinessRange: low === null || low === undefined || high === null || high === undefined ? null : { low: Number(low), high: Number(high) },
      confidence: String(recovery.data?.confidence_level || "low"),
      reasons: Array.isArray(recovery.data?.reasons) ? recovery.data.reasons.map(String).slice(0, 3) : [],
    },
    training,
    decision: decision.data ? { action: String(decision.data.action), route: String(decision.data.route), reasons: Array.isArray(decision.data.reasons) ? decision.data.reasons.map(String).slice(0, 3) : [] } : null,
    recommendation: recommendationRefFromRow(recommendation.data as Record<string, unknown> | null),
    safety,
  }
}

export function normalizeMealType(value: unknown, timeZone = "UTC"): MealType {
  return value === "Frühstück" || value === "Mittagessen" || value === "Abendessen" || value === "Snacks" ? value : defaultMealType(timeZone)
}

function defaultMealType(timeZone: string): MealType {
  const hour = hourAt(new Date(), timeZone)
  if (hour < 11) return "Frühstück"
  if (hour < 16) return "Mittagessen"
  if (hour < 21) return "Abendessen"
  return "Snacks"
}
