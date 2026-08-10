export type IntelligenceEnvironment = "production" | "preview" | "development" | "test" | "local"
export type IntelligenceConfidence = "low" | "medium" | "high"

export type IntelligenceDomain =
  | "training"
  | "nutrition"
  | "recovery"
  | "body_composition"
  | "adherence"
  | "daily_planning"
  | "community"
  | "product_help"
  | "account"
  | "privacy"
  | "safety"

export interface IntelligenceInputReference {
  id: string
  kind:
    | "declared_fact"
    | "memory"
    | "workout_session"
    | "workout_set"
    | "nutrition_state"
    | "health_signal"
    | "profile"
    | "recovery_state"
    | "nutrition_phase"
    | "recommendation"
    | "knowledge"
    | "outcome"
  observedAt: string | null
  freshness: "current" | "aging" | "stale" | "not_applicable"
}

export interface MissingEvidence {
  code: string
  domain: IntelligenceDomain
  required: boolean
  detailKey: string
}

export interface SafetyConstraint {
  code: string
  domain: IntelligenceDomain
  severity: "informational" | "blocking"
  sourceId: string | null
  detailKey: string
  createsDiagnosis: false
}

export interface StructuredIntelligenceAction {
  id: string
  decisionId: string
  type: string
  route: string
  before: Record<string, unknown> | null
  after: Record<string, unknown> | null
  requiresConfirmation: true
  reversible: boolean
}

export interface KnowledgeReference {
  id: string
  title: string
  source: string
  contentHash: string
  version: number
}

export interface IntelligenceDecisionPresentation {
  domain: IntelligenceDomain
  candidateType: string
  titleKey: string | null
  nextActionKey: string | null
  effect: "next_session" | "plan_change" | "informational"
  before: Record<string, unknown> | null
  after: Record<string, unknown> | null
  reversible: boolean
  expiresAt: string
}

export interface KryvioIntelligenceResponse {
  answerType: "decision" | "explanation" | "question" | "insufficient_evidence" | "safety_boundary"
  summary: string
  decisionId: string | null
  recommendationId: string | null
  recommendationVersion: string | null
  usedInputs: IntelligenceInputReference[]
  missingEvidence: MissingEvidence[]
  knowledgeSources: KnowledgeReference[]
  confidence: IntelligenceConfidence
  decision: IntelligenceDecisionPresentation | null
  userConfirmationRequired: boolean
  proposedAction: StructuredIntelligenceAction | null
  safety: {
    medicalBoundaryApplied: boolean
    sensitiveDataExcluded: boolean
    irreversibleActionBlocked: boolean
  }
}

export function lowerIntelligenceConfidence(
  level: IntelligenceConfidence,
  steps = 1,
): IntelligenceConfidence {
  const levels: IntelligenceConfidence[] = ["low", "medium", "high"]
  return levels[Math.max(0, levels.indexOf(level) - Math.max(0, Math.floor(steps)))]
}

export function confidenceForEvidenceCount(count: number): IntelligenceConfidence {
  if (count >= 4) return "high"
  if (count >= 2) return "medium"
  return "low"
}
