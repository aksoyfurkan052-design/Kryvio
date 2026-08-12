import "server-only"

import type { SupabaseClient } from "@supabase/supabase-js"
import {
  buildEnergyModelSnapshot,
  calculateBmiSnapshot,
  deriveBodyComposition,
  estimateRestingEnergy,
  type BodyWeightEntry,
  type EnergyExpenditureState,
  type ProductTruthSnapshot,
} from "@kryvio/core"
import { adaptiveTrainingPlanFromSnapshot, trainingProfileFromSnapshot, trainingReceiptFromRow } from "@/lib/adaptiveTrainingServer"
import { bodyCompositionMeasurementFromRow } from "@/lib/bodyCompositionServer"
import type { UsageEnvironment } from "@/lib/ai/usagePolicy"

type BodyTruth = NonNullable<ProductTruthSnapshot["bodyComposition"]>
type TrainingTruth = NonNullable<ProductTruthSnapshot["adaptiveTraining"]>

export function buildBodyCompositionTruth(input: {
  schemaAvailable: boolean
  profile: Record<string, unknown> | null
  latestWeight: BodyWeightEntry | null
  currentMeasurement: BodyTruth["currentMeasurement"]
  observedExpenditure: EnergyExpenditureState | null
  calculatedAt: string
}): BodyTruth {
  const profile = input.profile ?? {}
  const weightKg = input.latestWeight?.weightKg ?? finite(profile.weight_kg ?? profile.weightKg)
  const heightCm = finite(profile.height_cm ?? profile.heightCm)
  const age = finite(profile.age)
  const sex = profile.sex === "male" || profile.sex === "female" || profile.sex === "other" ? profile.sex : null
  const derived = weightKg !== null && input.currentMeasurement
    ? deriveBodyComposition(weightKg, input.currentMeasurement)
    : null
  const restingEnergy = estimateRestingEnergy({ age, sex, heightCm, weightKg, composition: derived, calculatedAt: input.calculatedAt })
  return {
    schemaAvailable: input.schemaAvailable,
    weightKg,
    heightCm,
    weightMeasuredAt: input.latestWeight?.measuredAt ?? null,
    currentMeasurement: input.currentMeasurement,
    bmi: calculateBmiSnapshot({ weightKg, heightCm, age }),
    derived,
    energyModel: buildEnergyModelSnapshot({
      restingEnergy,
      observedExpenditure: input.observedExpenditure,
      nutritionTargetKcal: finite(profile.calories_target ?? profile.caloriesTarget),
    }),
  }
}

export async function loadBodyTrainingTruth(input: {
  admin: SupabaseClient
  userId: string
  environment: UsageEnvironment
  profile: Record<string, unknown> | null
  latestWeight: BodyWeightEntry | null
  observedExpenditure: EnergyExpenditureState | null
  calculatedAt: string
}): Promise<{ bodyComposition: BodyTruth; adaptiveTraining: TrainingTruth }> {
  const [measurement, profile, plan, receipt] = await Promise.all([
    input.admin.from("body_composition_measurements").select("*").eq("user_id", input.userId).eq("environment_key", input.environment).order("measured_at", { ascending: false }).order("created_at", { ascending: false }).limit(1).maybeSingle(),
    input.admin.from("training_profiles").select("profile_snapshot").eq("user_id", input.userId).eq("environment_key", input.environment).eq("status", "active").maybeSingle(),
    input.admin.from("training_plan_versions").select("output_snapshot").eq("user_id", input.userId).eq("environment_key", input.environment).eq("status", "active").maybeSingle(),
    input.admin.from("training_setup_receipts").select("*").eq("user_id", input.userId).eq("environment_key", input.environment).maybeSingle(),
  ])
  const errors = [measurement.error, profile.error, plan.error, receipt.error].filter(Boolean)
  const schemaUnavailable = errors.some(optionalSchemaError)
  if (errors.length && !schemaUnavailable) throw new Error("body_training_truth_unavailable")

  let currentMeasurement: BodyTruth["currentMeasurement"] = null
  let trainingProfile: TrainingTruth["profile"] = null
  let activePlan: TrainingTruth["activePlan"] = null
  let trainingReceipt: TrainingTruth["receipt"] = null
  if (!schemaUnavailable) {
    try {
      currentMeasurement = measurement.data ? bodyCompositionMeasurementFromRow(measurement.data) : null
      trainingProfile = profile.data ? trainingProfileFromSnapshot(profile.data.profile_snapshot) : null
      activePlan = plan.data ? adaptiveTrainingPlanFromSnapshot(plan.data.output_snapshot) : null
      trainingReceipt = receipt.data ? trainingReceiptFromRow(receipt.data) : null
    } catch {
      throw new Error("body_training_truth_contract_invalid")
    }
  }
  return {
    bodyComposition: buildBodyCompositionTruth({
      schemaAvailable: !schemaUnavailable,
      profile: input.profile,
      latestWeight: input.latestWeight,
      currentMeasurement,
      observedExpenditure: input.observedExpenditure,
      calculatedAt: input.calculatedAt,
    }),
    adaptiveTraining: {
      schemaAvailable: !schemaUnavailable,
      profile: trainingProfile,
      activePlan,
      receipt: trainingReceipt,
    },
  }
}

function optionalSchemaError(error: unknown) {
  if (!error || typeof error !== "object") return false
  const code = "code" in error ? String((error as { code?: unknown }).code ?? "") : ""
  return code === "42P01" || code === "PGRST205"
}

function finite(value: unknown) {
  const number = Number(value)
  return Number.isFinite(number) && number > 0 ? number : null
}
