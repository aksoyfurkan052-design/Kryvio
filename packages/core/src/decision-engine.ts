import type {
  IntelligenceConfidence,
  IntelligenceEnvironment,
  IntelligenceInputReference,
  MissingEvidence,
  SafetyConstraint,
} from "./intelligence-contracts"
import { lowerIntelligenceConfidence } from "./intelligence-contracts"
import { rankIntelligenceDecisions, type IntelligenceDecision } from "./intelligence-v1"
import type { ProgressionDecision } from "./progression-engine"

export const CROSS_DOMAIN_DECISION_POLICY_VERSION = "kryvio-cross-domain-decisions-v1" as const

export interface CanonicalNutritionDecisionContext {
  accountId: string
  environment: IntelligenceEnvironment
  generatedAt: string
  expiresAt: string
  recommendationId: string | null
  recommendationVersion: string | null
  proteinRemainingGrams: number | null
  caloriesRemainingKcal: number | null
  freshness: "current" | "aging" | "stale" | "missing"
  evidence: IntelligenceInputReference[]
  missingEvidence: MissingEvidence[]
}

export interface CanonicalRecoveryDecisionContext {
  accountId: string
  environment: IntelligenceEnvironment
  generatedAt: string
  expiresAt: string
  recommendationId: string | null
  recommendationVersion: string | null
  statusKey: string
  nextActionKey: string
  confidence: IntelligenceConfidence
  readinessScore: number | null
  readinessRange: { lower: number; upper: number } | null
  evidence: IntelligenceInputReference[]
  missingEvidence: MissingEvidence[]
  safetyConstraints: SafetyConstraint[]
}

export interface CrossDomainDecisionSet {
  decisions: IntelligenceDecision[]
  primaryDecision: IntelligenceDecision | null
  generatedAt: string
  policyVersion: typeof CROSS_DOMAIN_DECISION_POLICY_VERSION
  changesCalorieTarget: false
  automaticallyMutatesPlan: false
}

export function buildNutritionIntelligenceDecision(context: CanonicalNutritionDecisionContext): IntelligenceDecision {
  let candidateType = "review_nutrition"
  let titleKey = "intelligence.nutrition.review"
  let nextActionKey = "intelligence.nutrition.open"
  let confidence: IntelligenceConfidence = context.evidence.length >= 2 ? "high" : "medium"
  const requiredMissing = context.missingEvidence.some((item) => item.required)
  if (context.freshness === "missing" || context.proteinRemainingGrams === null || context.caloriesRemainingKcal === null) {
    candidateType = "insufficient_evidence"
    titleKey = "intelligence.nutrition.missing_data"
    confidence = "low"
  } else if (context.freshness === "stale") {
    candidateType = "refresh_nutrition_data"
    titleKey = "intelligence.nutrition.refresh"
    confidence = "low"
  } else if (context.proteinRemainingGrams > 0) {
    candidateType = "close_protein_gap"
    titleKey = "intelligence.nutrition.close_protein_gap"
    nextActionKey = "intelligence.nutrition.log_meal"
  } else if (context.caloriesRemainingKcal > 0) {
    candidateType = "review_remaining_energy"
    titleKey = "intelligence.nutrition.review_remaining_energy"
  } else {
    candidateType = "nutrition_complete"
    titleKey = "intelligence.nutrition.complete"
    nextActionKey = "intelligence.daily.review"
  }
  if (context.freshness === "aging") confidence = lowerIntelligenceConfidence(confidence)
  if (requiredMissing) confidence = "low"
  return {
    id: scopedDecisionId(context.accountId, context.environment, "nutrition", context.recommendationId, context.recommendationVersion, context.generatedAt),
    accountId: context.accountId,
    environment: context.environment,
    domain: "nutrition",
    candidateType,
    titleKey,
    nextActionKey,
    relevance: candidateType === "close_protein_gap" ? 0.82 : candidateType === "insufficient_evidence" ? 0.68 : 0.5,
    urgency: candidateType === "close_protein_gap" ? 0.62 : 0.4,
    actionability: candidateType === "nutrition_complete" ? 0.2 : 0.9,
    confidence,
    safetyPriority: false,
    usedInputs: context.evidence.map((item) => ({ ...item })),
    missingEvidence: context.missingEvidence.map((item) => ({ ...item })),
    safetyConstraints: [],
    generatedAt: context.generatedAt,
    expiresAt: context.expiresAt,
    policyVersion: CROSS_DOMAIN_DECISION_POLICY_VERSION,
    modelVersion: null,
    shadow: false,
    userConfirmationRequired: false,
    reversible: false,
  }
}

export function buildRecoveryIntelligenceDecision(context: CanonicalRecoveryDecisionContext): IntelligenceDecision {
  const requiredMissing = context.missingEvidence.some((item) => item.required)
  const blocking = context.safetyConstraints.some((item) => item.severity === "blocking")
  return {
    id: scopedDecisionId(context.accountId, context.environment, "recovery", context.recommendationId, context.recommendationVersion, context.generatedAt),
    accountId: context.accountId,
    environment: context.environment,
    domain: "recovery",
    candidateType: blocking ? "safety_review" : requiredMissing ? "insufficient_evidence" : "follow_canonical_recovery_recommendation",
    titleKey: context.statusKey,
    nextActionKey: context.nextActionKey,
    relevance: blocking ? 1 : 0.78,
    urgency: blocking ? 1 : 0.64,
    actionability: 0.75,
    confidence: blocking || requiredMissing ? "low" : context.confidence,
    safetyPriority: blocking,
    usedInputs: context.evidence.map((item) => ({ ...item })),
    missingEvidence: context.missingEvidence.map((item) => ({ ...item })),
    safetyConstraints: context.safetyConstraints.map((item) => ({ ...item })),
    generatedAt: context.generatedAt,
    expiresAt: context.expiresAt,
    policyVersion: CROSS_DOMAIN_DECISION_POLICY_VERSION,
    modelVersion: null,
    shadow: false,
    userConfirmationRequired: false,
    reversible: false,
  }
}

export function progressionDecisionAsIntelligenceDecision(decision: ProgressionDecision): IntelligenceDecision {
  return {
    id: decision.id,
    accountId: decision.accountId,
    environment: decision.environment,
    domain: "training",
    candidateType: decision.candidateType,
    titleKey: `intelligence.progression.title.${decision.candidateType}`,
    nextActionKey: decision.userConfirmationRequired ? "intelligence.progression.review_change" : "intelligence.training.open",
    relevance: decision.candidateType === "review_technique" ? 0.94 : decision.candidateType === "insufficient_evidence" ? 0.56 : 0.76,
    urgency: decision.candidateType === "review_technique" ? 0.94 : 0.55,
    actionability: decision.candidateType === "insufficient_evidence" ? 0.4 : 0.86,
    confidence: decision.confidence,
    safetyPriority: decision.safetyConstraints.some((item) => item.severity === "blocking"),
    usedInputs: decision.usedSessions.map((id) => ({ id, kind: "workout_session", observedAt: null, freshness: "current" })),
    missingEvidence: decision.missingEvidence.map((item) => ({ ...item })),
    safetyConstraints: decision.safetyConstraints.map((item) => ({ ...item })),
    generatedAt: decision.generatedAt,
    expiresAt: decision.expiresAt,
    policyVersion: decision.policyVersion,
    modelVersion: decision.modelVersion,
    shadow: false,
    userConfirmationRequired: decision.userConfirmationRequired,
    reversible: decision.reversible,
  }
}

export function orchestrateCrossDomainDecisions(input: {
  accountId: string
  environment: IntelligenceEnvironment
  generatedAt: string
  decisions: IntelligenceDecision[]
}): CrossDomainDecisionSet {
  const scoped = input.decisions.filter((decision) => decision.accountId === input.accountId && decision.environment === input.environment)
  const ranked = rankIntelligenceDecisions(scoped, input.generatedAt)
  return {
    decisions: ranked,
    primaryDecision: ranked[0] ?? null,
    generatedAt: input.generatedAt,
    policyVersion: CROSS_DOMAIN_DECISION_POLICY_VERSION,
    changesCalorieTarget: false,
    automaticallyMutatesPlan: false,
  }
}

function scopedDecisionId(accountId: string, environment: IntelligenceEnvironment, domain: string, recommendationId: string | null, recommendationVersion: string | null, generatedAt: string) {
  const value = [accountId, environment, domain, recommendationId ?? "none", recommendationVersion ?? "none", generatedAt].join("|")
  let hash = 2166136261
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index)
    hash = Math.imul(hash, 16777619)
  }
  return `decision:${domain}:${(hash >>> 0).toString(16).padStart(8, "0")}`
}
