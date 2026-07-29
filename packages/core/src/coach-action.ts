import type { EnergyExpenditureState } from "./expenditure"

export const PRODUCTIVE_COACH_ACTION_RULE_VERSION = "coach-calorie-target-v1" as const
export const PRODUCTIVE_COACH_ACTION_RESULT_VERSION = 1 as const

export type ProductiveCoachActionStatus =
  | "proposed"
  | "confirmed"
  | "applied"
  | "undone"
  | "rejected"
  | "stale"
  | "failed"

export type ProductiveCoachActionType = "adjust_calorie_target"
export type CoachActionEnvironment = "production" | "preview" | "development" | "test" | "local"

export interface CanonicalCoachRecommendation {
  id: string
  version: string
  dateKey: string
  category: string
  ruleVersion: string
  modelVersion: string | null
  generatedAt: string
  expiresAt: string
}

export interface CalorieTargetSnapshot {
  caloriesTarget: number
}

export interface ProductiveCoachActionContract {
  actionId: string
  userId: string
  environment: CoachActionEnvironment
  recommendationId: string
  recommendationVersion: string
  recommendationDateKey: string
  ruleVersion: string
  modelVersion: string | null
  recommendationGeneratedAt: string
  actionPolicyVersion: typeof PRODUCTIVE_COACH_ACTION_RULE_VERSION
  actionType: ProductiveCoachActionType
  beforeSnapshot: CalorieTargetSnapshot
  proposedAfterSnapshot: CalorieTargetSnapshot
  createdAt: string
  expiresAt: string
  confirmationRequired: true
  status: ProductiveCoachActionStatus
  idempotencyKey: string
  requestId: string
  appliedAt: string | null
  undoneAt: string | null
  resultVersion: number
  reasonKey: "energy_expenditure_target_delta"
  sourceVersion: EnergyExpenditureState["algorithmVersion"]
  sourceCalculatedAt: string
  sourcePreviousTdee: number
  sourceEstimatedTdee: number
}

export interface ProductiveCoachActionResult {
  actionId: string
  proposalId: string
  status: ProductiveCoachActionStatus
  actionType: ProductiveCoachActionType
  route: "/nutrition"
  beforeSnapshot: CalorieTargetSnapshot
  afterSnapshot: CalorieTargetSnapshot
  appliedAt: string | null
  undoneAt: string | null
  resultVersion: number
  replayed: boolean
}

export type BuildCalorieTargetActionInput = {
  userId: string
  environment: CoachActionEnvironment
  requestId: string
  recommendation: CanonicalCoachRecommendation | null
  profile: {
    age: number
    caloriesTarget: number
  }
  expenditure: Pick<
    EnergyExpenditureState,
    "dateKey" | "status" | "estimatedTdee" | "previousTdee" | "confidence" | "algorithmVersion" | "calculatedAt"
  > | null
  safetyClear: boolean
  now?: Date | string | number
}

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
const MAX_TARGET_DELTA = 75
const MIN_TARGET = 1_200
const MAX_TARGET = 5_000
const MAX_SOURCE_AGE_MS = 36 * 60 * 60 * 1_000
const MAX_FUTURE_SKEW_MS = 5 * 60 * 1_000

export function buildCalorieTargetCoachAction(input: BuildCalorieTargetActionInput): ProductiveCoachActionContract | null {
  const now = new Date(input.now ?? Date.now())
  const recommendation = input.recommendation
  const expenditure = input.expenditure
  if (
    !input.safetyClear
    || !UUID_PATTERN.test(input.userId)
    || !UUID_PATTERN.test(input.requestId)
    || !recommendation
    || !expenditure
    || recommendation.category !== "nutrition"
    || recommendation.dateKey !== expenditure.dateKey
    || input.profile.age < 18
    || expenditure.status !== "adapting"
    || (expenditure.confidence !== "medium" && expenditure.confidence !== "high")
  ) return null

  const createdAt = now.toISOString()
  const expiresAtMs = Date.parse(recommendation.expiresAt)
  const calculatedAtMs = Date.parse(expenditure.calculatedAt)
  if (
    !Number.isFinite(expiresAtMs)
    || expiresAtMs <= now.getTime()
    || !Number.isFinite(calculatedAtMs)
    || calculatedAtMs > now.getTime() + MAX_FUTURE_SKEW_MS
    || now.getTime() - calculatedAtMs > MAX_SOURCE_AGE_MS
  ) return null

  const currentTarget = safeInteger(input.profile.caloriesTarget)
  const estimatedTdee = safeInteger(expenditure.estimatedTdee)
  const previousTdee = safeInteger(expenditure.previousTdee)
  if (!withinTargetBounds(currentTarget) || !withinTargetBounds(estimatedTdee) || !withinTargetBounds(previousTdee)) return null

  const delta = estimatedTdee - previousTdee
  if (delta === 0 || Math.abs(delta) > MAX_TARGET_DELTA) return null
  const proposedTarget = currentTarget + delta
  if (!withinTargetBounds(proposedTarget)) return null

  return {
    actionId: `coach-${recommendation.id}`,
    userId: input.userId,
    environment: input.environment,
    recommendationId: recommendation.id,
    recommendationVersion: recommendation.version,
    recommendationDateKey: recommendation.dateKey,
    ruleVersion: recommendation.ruleVersion,
    modelVersion: recommendation.modelVersion,
    recommendationGeneratedAt: recommendation.generatedAt,
    actionPolicyVersion: PRODUCTIVE_COACH_ACTION_RULE_VERSION,
    actionType: "adjust_calorie_target",
    beforeSnapshot: { caloriesTarget: currentTarget },
    proposedAfterSnapshot: { caloriesTarget: proposedTarget },
    createdAt,
    expiresAt: recommendation.expiresAt,
    confirmationRequired: true,
    status: "proposed",
    idempotencyKey: input.requestId,
    requestId: input.requestId,
    appliedAt: null,
    undoneAt: null,
    resultVersion: 0,
    reasonKey: "energy_expenditure_target_delta",
    sourceVersion: expenditure.algorithmVersion,
    sourceCalculatedAt: expenditure.calculatedAt,
    sourcePreviousTdee: previousTdee,
    sourceEstimatedTdee: estimatedTdee,
  }
}

function safeInteger(value: number | null) {
  return typeof value === "number" && Number.isFinite(value) ? Math.round(value) : Number.NaN
}

function withinTargetBounds(value: number) {
  return Number.isFinite(value) && value >= MIN_TARGET && value <= MAX_TARGET
}
