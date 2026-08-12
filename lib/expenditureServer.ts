import "server-only"

import { addDaysToDayKey, dayBoundsUtc, dayKeyAt, estimateEnergyExpenditure, estimateRestingEnergy, type BodyWeightEntry, type EnergyExpenditureState, type NutritionDay } from "@kryvio/core"
import type { AuthenticatedRequest } from "@/lib/serverAuth"
import { getSupabaseAdmin } from "@/lib/supabaseAdmin"

export async function recalculateEnergyExpenditure(context: AuthenticatedRequest, dateKey = dayKeyAt(new Date(), context.timeZone)): Promise<EnergyExpenditureState | null> {
  const admin = getSupabaseAdmin()
  if (!admin) return null
  const sinceDateKey = addDaysToDayKey(dateKey, -30)
  const sinceIso = dayBoundsUtc(sinceDateKey, context.timeZone).start.toISOString()
  const [profile, weightRows, meals, previous] = await Promise.all([
    context.supabase.from("profiles").select("weight_kg,height_cm,age,sex,activity_level,calories_target,created_at,updated_at").eq("id", context.user.id).maybeSingle(),
    context.supabase.from("body_weight_entries").select("id,date_key,measured_at,weight_kg,source,source_record_id").eq("user_id", context.user.id).gte("date_key", sinceDateKey).order("measured_at"),
    context.supabase.from("meals").select("calories,created_at").eq("user_id", context.user.id).gte("created_at", sinceIso).order("created_at"),
    context.supabase.from("energy_expenditure_states").select("estimated_tdee").eq("user_id", context.user.id).lt("date_key", dateKey).order("date_key", { ascending: false }).limit(1).maybeSingle(),
  ])
  if (profile.error || weightRows.error || meals.error || previous.error || !profile.data) return null

  let weights = (weightRows.data ?? []).map(rowToBodyWeight)
  if (!weights.length && Number(profile.data.weight_kg || 0) >= 30) {
    const measuredAt = String(profile.data.updated_at || profile.data.created_at || new Date().toISOString())
    const seed = {
      user_id: context.user.id,
      date_key: dayKeyAt(measuredAt, context.timeZone),
      measured_at: measuredAt,
      weight_kg: Number(profile.data.weight_kg),
      source: "profile",
      source_record_id: "profile:initial",
      timezone: context.timeZone,
      measurement_method: "profile",
    }
    const inserted = await admin.from("body_weight_entries").upsert(seed, { onConflict: "user_id,source,source_record_id" }).select("id,date_key,measured_at,weight_kg,source,source_record_id").maybeSingle()
    if (inserted.data) weights = [rowToBodyWeight(inserted.data)]
  }

  const nutritionDays = groupNutritionDays(meals.data ?? [], Number(profile.data.calories_target || 0), context.timeZone)
  const state = estimateEnergyExpenditure({
    dateKey,
    weights,
    nutritionDays,
    profileEstimate: profileMaintenanceEstimate(profile.data),
    previousState: previous.data ? { estimatedTdee: Number(previous.data.estimated_tdee || 0) || null } : null,
  })
  const row = {
    user_id: context.user.id,
    date_key: state.dateKey,
    status: state.status,
    estimated_tdee: state.estimatedTdee,
    previous_tdee: state.previousTdee,
    trend_weight_kg: state.trendWeightKg,
    trend_rate_kg_per_day: state.trendRateKgPerDay,
    confidence: state.confidence,
    coverage: state.coverage,
    weight_days: state.weightDays,
    complete_nutrition_days: state.completeNutritionDays,
    elapsed_days: state.elapsedDays,
    reasons: state.reasons,
    algorithm_version: state.algorithmVersion,
    calculated_at: state.calculatedAt,
  }
  const saved = await admin.from("energy_expenditure_states").upsert(row, { onConflict: "user_id,date_key" })
  return saved.error ? null : state
}

export function rowToBodyWeight(row: Record<string, unknown>): BodyWeightEntry {
  return {
    id: String(row.id || ""),
    dateKey: String(row.date_key),
    measuredAt: String(row.measured_at),
    weightKg: Number(row.weight_kg),
    source: String(row.source) as BodyWeightEntry["source"],
    sourceRecordId: row.source_record_id ? String(row.source_record_id) : null,
  }
}

export function rowToEnergyExpenditure(row: Record<string, unknown> | null | undefined): EnergyExpenditureState | null {
  if (!row) return null
  return {
    dateKey: String(row.date_key),
    status: row.status as EnergyExpenditureState["status"],
    estimatedTdee: row.estimated_tdee === null ? null : Number(row.estimated_tdee),
    previousTdee: row.previous_tdee === null ? null : Number(row.previous_tdee),
    trendWeightKg: row.trend_weight_kg === null ? null : Number(row.trend_weight_kg),
    trendRateKgPerDay: row.trend_rate_kg_per_day === null ? null : Number(row.trend_rate_kg_per_day),
    confidence: row.confidence as EnergyExpenditureState["confidence"],
    coverage: Number(row.coverage || 0),
    weightDays: Number(row.weight_days || 0),
    completeNutritionDays: Number(row.complete_nutrition_days || 0),
    elapsedDays: Number(row.elapsed_days || 0),
    reasons: Array.isArray(row.reasons) ? row.reasons.map(String) : [],
    algorithmVersion: "v42.1",
    calculatedAt: String(row.calculated_at),
  }
}

function groupNutritionDays(rows: Array<Record<string, unknown>>, caloriesTarget: number, timeZone: string): NutritionDay[] {
  const totals = new Map<string, number>()
  for (const row of rows) {
    let dateKey: string
    try { dateKey = dayKeyAt(String(row.created_at || ""), timeZone) } catch { continue }
    totals.set(dateKey, (totals.get(dateKey) ?? 0) + Number(row.calories || 0))
  }
  const lower = Math.max(800, caloriesTarget > 0 ? caloriesTarget * 0.65 : 800)
  const upper = caloriesTarget > 0 ? Math.min(8_000, caloriesTarget * 1.65) : 8_000
  return [...totals.entries()].map(([day, calories]) => ({ dateKey: day, calories, complete: calories >= lower && calories <= upper }))
}

function profileMaintenanceEstimate(profile: Record<string, unknown>) {
  const weight = Number(profile.weight_kg || 0)
  const height = Number(profile.height_cm || 0)
  const age = Number(profile.age || 0)
  if (!weight || !height || !age) return Number(profile.calories_target || 2_200)
  const sex = profile.sex === "male" || profile.sex === "female" || profile.sex === "other" ? profile.sex : null
  const resting = estimateRestingEnergy({ age, sex, heightCm: height, weightKg: weight })
  if (resting.estimatedKcal === null) return Number(profile.calories_target || 2_200)
  const factors: Record<string, number> = { low: 1.25, medium: 1.45, high: 1.65, very_high: 1.85 }
  return Math.round(resting.estimatedKcal * (factors[String(profile.activity_level)] ?? 1.45))
}

export function currentActiveFuel(health: Record<string, unknown> | null | undefined) {
  const value = Math.max(0, Number(health?.active_energy_kcal || health?.activeEnergyKcal || 0))
  return { currentKcal: Math.min(600, Math.round(value)), capKcal: 600 as const, source: value > 0 ? "health" as const : "none" as const }
}

export function recentDateKey(daysAgo: number, timeZone = "UTC") { return addDaysToDayKey(dayKeyAt(new Date(), timeZone), -daysAgo) }
