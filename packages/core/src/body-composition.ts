import type { EnergyExpenditureState } from "./expenditure"

export const BODY_COMPOSITION_POLICY_VERSION = "kryvio-body-composition-v1" as const
export const RESTING_ENERGY_POLICY_VERSION = "kryvio-resting-energy-v1" as const

export type BodyCompositionSource =
  | "manual_estimate"
  | "smart_scale_bia"
  | "skinfold_caliper"
  | "dexa"
  | "professional_measurement"
  | "other"
  | "unknown"

export type BodyCompositionConfidence = "low" | "medium" | "high"
export type BodyCompositionEnvironment = "production" | "preview" | "development" | "test" | "local"

export interface BodyCompositionMeasurement {
  id: string
  accountId: string
  environment: BodyCompositionEnvironment
  bodyFatPercent: number
  measuredAt: string
  source: BodyCompositionSource
  deviceProvider: string | null
  note: string | null
  confidenceClass: BodyCompositionConfidence
  isEstimate: boolean
  requestId: string
  idempotencyKey: string
  createdAt: string
  updatedAt: string
}

export interface BodyCompositionMeasurementInput {
  bodyFatPercent: number
  measuredAt: string
  source: BodyCompositionSource
  deviceProvider?: string | null
  note?: string | null
  requestId: string
  idempotencyKey: string
}

export interface BodyCompositionValidation {
  valid: boolean
  errors: Array<"body_fat_out_of_range" | "measurement_date_invalid" | "source_required" | "note_too_long" | "request_id_required" | "idempotency_key_required">
  warnings: Array<"extreme_low_value" | "extreme_high_value" | "minor_conservative_mode" | "unknown_source">
}

export interface BmiSnapshot {
  value: number | null
  status: "available" | "missing_height" | "missing_weight" | "age_unknown_no_adult_interpretation" | "minor_no_adult_interpretation" | "invalid"
  adultBand: "below_reference" | "reference_range" | "above_reference" | "well_above_reference" | null
  policyVersion: typeof BODY_COMPOSITION_POLICY_VERSION
}

export interface DerivedBodyComposition {
  weightKg: number
  bodyFatPercent: number
  estimatedFatMassKg: number
  estimatedLeanMassKg: number
  source: BodyCompositionSource
  confidence: BodyCompositionConfidence
  measuredAt: string
  isEstimate: boolean
  policyVersion: typeof BODY_COMPOSITION_POLICY_VERSION
}

export type RestingEnergyMethod = "mifflin_st_jeor" | "mifflin_with_lean_mass_check"

export interface RestingEnergyEstimate {
  estimatedKcal: number | null
  standardEstimateKcal: number | null
  leanMassEstimateKcal: number | null
  method: RestingEnergyMethod
  confidence: BodyCompositionConfidence
  status: "ready" | "missing_inputs" | "minor_conservative_mode" | "composition_disagreement"
  usedInputs: Array<"age" | "height" | "weight" | "sex" | "lean_mass">
  reasons: Array<"standard_formula" | "body_composition_cross_check" | "body_composition_not_reliable" | "estimates_disagree" | "adult_formula_not_applied" | "sex_input_approximated">
  calculatedAt: string
  policyVersion: typeof RESTING_ENERGY_POLICY_VERSION
}

export interface EnergyModelSnapshot {
  restingEnergy: RestingEnergyEstimate
  observedExpenditure: EnergyExpenditureState | null
  nutritionTargetKcal: number | null
  authority: "observed_expenditure" | "profile_estimate" | "unavailable"
  targetMutationRequired: false
}

const SOURCE_CONFIDENCE: Record<BodyCompositionSource, BodyCompositionConfidence> = {
  manual_estimate: "low",
  smart_scale_bia: "medium",
  skinfold_caliper: "medium",
  dexa: "high",
  professional_measurement: "high",
  other: "low",
  unknown: "low",
}

export function bodyCompositionSourceConfidence(source: BodyCompositionSource, consistentRepeatCount = 1): BodyCompositionConfidence {
  const base = SOURCE_CONFIDENCE[source]
  if (base === "medium" && consistentRepeatCount >= 3) return "high"
  return base
}

export function isEstimatedBodyCompositionSource(source: BodyCompositionSource) {
  return source !== "dexa" && source !== "professional_measurement"
}

export function validateBodyCompositionMeasurement(input: BodyCompositionMeasurementInput, age?: number | null, now = new Date().toISOString()): BodyCompositionValidation {
  const errors: BodyCompositionValidation["errors"] = []
  const warnings = bodyCompositionValueWarnings(input.bodyFatPercent, age)
  if (!Number.isFinite(input.bodyFatPercent) || input.bodyFatPercent < 2 || input.bodyFatPercent > 75) errors.push("body_fat_out_of_range")
  const measuredTime = Date.parse(input.measuredAt)
  const currentTime = validDate(now) ? Date.parse(now) : Date.now()
  if (!validDate(input.measuredAt) || measuredTime > currentTime + 5 * 60_000) errors.push("measurement_date_invalid")
  if (!input.source) errors.push("source_required")
  if ((input.note ?? "").trim().length > 500) errors.push("note_too_long")
  if (!validOperationKey(input.requestId)) errors.push("request_id_required")
  if (!validOperationKey(input.idempotencyKey)) errors.push("idempotency_key_required")
  if (input.source === "unknown") warnings.push("unknown_source")
  return { valid: errors.length === 0, errors, warnings }
}

export function bodyCompositionValueWarnings(bodyFatPercent: number, age?: number | null): BodyCompositionValidation["warnings"] {
  const warnings: BodyCompositionValidation["warnings"] = []
  if (Number.isFinite(bodyFatPercent) && bodyFatPercent >= 2 && bodyFatPercent < 5) warnings.push("extreme_low_value")
  if (Number.isFinite(bodyFatPercent) && bodyFatPercent > 60 && bodyFatPercent <= 75) warnings.push("extreme_high_value")
  if (typeof age === "number" && age < 18) warnings.push("minor_conservative_mode")
  return warnings
}

export function calculateBmiSnapshot(input: { weightKg?: number | null; heightCm?: number | null; age?: number | null }): BmiSnapshot {
  if (!finiteInRange(input.heightCm, 80, 260)) return { value: null, status: input.heightCm == null ? "missing_height" : "invalid", adultBand: null, policyVersion: BODY_COMPOSITION_POLICY_VERSION }
  if (!finiteInRange(input.weightKg, 20, 500)) return { value: null, status: input.weightKg == null ? "missing_weight" : "invalid", adultBand: null, policyVersion: BODY_COMPOSITION_POLICY_VERSION }
  const meters = Number(input.heightCm) / 100
  const value = round(Number(input.weightKg) / (meters * meters), 1)
  if (!finiteInRange(input.age, 1, 120)) return { value, status: "age_unknown_no_adult_interpretation", adultBand: null, policyVersion: BODY_COMPOSITION_POLICY_VERSION }
  if (typeof input.age === "number" && input.age < 18) return { value, status: "minor_no_adult_interpretation", adultBand: null, policyVersion: BODY_COMPOSITION_POLICY_VERSION }
  const adultBand = value < 18.5 ? "below_reference" : value < 25 ? "reference_range" : value < 30 ? "above_reference" : "well_above_reference"
  return { value, status: "available", adultBand, policyVersion: BODY_COMPOSITION_POLICY_VERSION }
}

export function deriveBodyComposition(weightKg: number, measurement: Pick<BodyCompositionMeasurement, "bodyFatPercent" | "source" | "confidenceClass" | "measuredAt" | "isEstimate">): DerivedBodyComposition | null {
  if (!finiteInRange(weightKg, 20, 500) || !finiteInRange(measurement.bodyFatPercent, 2, 75) || !validDate(measurement.measuredAt)) return null
  const estimatedFatMassKg = Number(weightKg) * (measurement.bodyFatPercent / 100)
  return {
    weightKg: round(Number(weightKg), 2),
    bodyFatPercent: round(measurement.bodyFatPercent, 1),
    estimatedFatMassKg: round(estimatedFatMassKg, 2),
    estimatedLeanMassKg: round(Number(weightKg) - estimatedFatMassKg, 2),
    source: measurement.source,
    confidence: measurement.confidenceClass,
    measuredAt: measurement.measuredAt,
    isEstimate: measurement.isEstimate,
    policyVersion: BODY_COMPOSITION_POLICY_VERSION,
  }
}

export function estimateRestingEnergy(input: {
  age?: number | null
  sex?: "male" | "female" | "other" | null
  heightCm?: number | null
  weightKg?: number | null
  composition?: DerivedBodyComposition | null
  calculatedAt?: string
}): RestingEnergyEstimate {
  const calculatedAt = validDate(input.calculatedAt) ? String(input.calculatedAt) : new Date().toISOString()
  const missing = !finiteInRange(input.age, 1, 120) || !finiteInRange(input.heightCm, 80, 260) || !finiteInRange(input.weightKg, 20, 500) || !input.sex
  if (missing) return emptyRestingEnergy("missing_inputs", calculatedAt)
  if (Number(input.age) < 18) return emptyRestingEnergy("minor_conservative_mode", calculatedAt, ["adult_formula_not_applied"])

  const sexOffset = input.sex === "male" ? 5 : input.sex === "female" ? -161 : -78
  const standard = 10 * Number(input.weightKg) + 6.25 * Number(input.heightCm) - 5 * Number(input.age) + sexOffset
  const base: RestingEnergyEstimate = {
    estimatedKcal: Math.round(standard),
    standardEstimateKcal: Math.round(standard),
    leanMassEstimateKcal: null,
    method: "mifflin_st_jeor",
    confidence: input.sex === "other" ? "low" : "medium",
    status: "ready",
    usedInputs: ["age", "height", "weight", "sex"],
    reasons: input.sex === "other" ? ["standard_formula", "sex_input_approximated"] : ["standard_formula"],
    calculatedAt,
    policyVersion: RESTING_ENERGY_POLICY_VERSION,
  }
  const composition = input.composition
  if (!composition || composition.confidence === "low") {
    if (composition) base.reasons.push("body_composition_not_reliable")
    return base
  }

  const leanEstimate = 370 + 21.6 * composition.estimatedLeanMassKg
  const relativeDifference = Math.abs(leanEstimate - standard) / Math.max(1, standard)
  if (relativeDifference > 0.15) {
    return {
      ...base,
      leanMassEstimateKcal: Math.round(leanEstimate),
      confidence: "low",
      status: "composition_disagreement",
      reasons: ["standard_formula", "body_composition_cross_check", "estimates_disagree"],
    }
  }

  return {
    ...base,
    estimatedKcal: Math.round((standard + leanEstimate) / 2),
    leanMassEstimateKcal: Math.round(leanEstimate),
    method: "mifflin_with_lean_mass_check",
    confidence: composition.confidence === "high" ? "high" : "medium",
    usedInputs: [...base.usedInputs, "lean_mass"],
    reasons: ["standard_formula", "body_composition_cross_check"],
  }
}

export function buildEnergyModelSnapshot(input: {
  restingEnergy: RestingEnergyEstimate
  observedExpenditure?: EnergyExpenditureState | null
  nutritionTargetKcal?: number | null
}): EnergyModelSnapshot {
  const observedExpenditure = input.observedExpenditure ?? null
  const observedReady = observedExpenditure?.estimatedTdee != null && observedExpenditure.status !== "calibrating"
  return {
    restingEnergy: input.restingEnergy,
    observedExpenditure,
    nutritionTargetKcal: finiteInRange(input.nutritionTargetKcal, 800, 8_000) ? Math.round(Number(input.nutritionTargetKcal)) : null,
    authority: observedReady ? "observed_expenditure" : input.restingEnergy.estimatedKcal != null ? "profile_estimate" : "unavailable",
    targetMutationRequired: false,
  }
}

export function roundRestingEnergyForDisplay(value: number | null | undefined) {
  return typeof value === "number" && Number.isFinite(value) ? Math.round(value / 10) * 10 : null
}

function emptyRestingEnergy(status: RestingEnergyEstimate["status"], calculatedAt: string, reasons: RestingEnergyEstimate["reasons"] = []): RestingEnergyEstimate {
  return {
    estimatedKcal: null,
    standardEstimateKcal: null,
    leanMassEstimateKcal: null,
    method: "mifflin_st_jeor",
    confidence: "low",
    status,
    usedInputs: [],
    reasons,
    calculatedAt,
    policyVersion: RESTING_ENERGY_POLICY_VERSION,
  }
}

function finiteInRange(value: unknown, minimum: number, maximum: number) {
  return typeof value === "number" && Number.isFinite(value) && value >= minimum && value <= maximum
}

function validDate(value: unknown) {
  return typeof value === "string" && value.length > 0 && Number.isFinite(Date.parse(value))
}

function validOperationKey(value: unknown) {
  return typeof value === "string" && /^[a-zA-Z0-9][a-zA-Z0-9:_-]{7,127}$/.test(value)
}

function round(value: number, digits: number) {
  const factor = 10 ** digits
  return Math.round(value * factor) / factor
}
