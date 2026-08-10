import type {
  IntelligenceConfidence,
  IntelligenceDomain,
  IntelligenceEnvironment,
  IntelligenceInputReference,
  MissingEvidence,
  SafetyConstraint,
} from "./intelligence-contracts"
import type { ExerciseResponseProfile } from "./progression-engine"
import {
  isDeclaredUserFact,
  isInferredUserTrait,
  personalMemoryForScope,
  type DeclaredUserFact,
  type InferredUserTrait,
  type PersonalMemoryEntry,
} from "./personal-memory"

export const KRYVIO_INTELLIGENCE_SCHEMA_VERSION = 1 as const
export const KRYVIO_INTELLIGENCE_POLICY_VERSION = "kryvio-intelligence-v1" as const

export interface IntelligenceDecision {
  id: string
  accountId: string
  environment: IntelligenceEnvironment
  domain: IntelligenceDomain
  candidateType: string
  titleKey: string
  nextActionKey: string
  relevance: number
  urgency: number
  actionability: number
  confidence: IntelligenceConfidence
  safetyPriority: boolean
  usedInputs: IntelligenceInputReference[]
  missingEvidence: MissingEvidence[]
  safetyConstraints: SafetyConstraint[]
  generatedAt: string
  expiresAt: string
  policyVersion: string
  modelVersion: string | null
  shadow: boolean
  userConfirmationRequired: boolean
  reversible: boolean
}

export interface KryvioIntelligenceSnapshot {
  schemaVersion: typeof KRYVIO_INTELLIGENCE_SCHEMA_VERSION
  policyVersion: typeof KRYVIO_INTELLIGENCE_POLICY_VERSION
  accountId: string
  environment: IntelligenceEnvironment
  generatedAt: string
  sourceEventCursor: string | null
  declaredFacts: DeclaredUserFact[]
  inferredTraits: InferredUserTrait[]
  exerciseResponseProfiles: ExerciseResponseProfile[]
  adherenceProfile: { status: "not_computed"; evidenceIds: string[] }
  recoveryProfile: { status: "canonical_product_truth_only"; evidenceIds: string[] }
  nutritionProfile: { status: "canonical_product_truth_only"; evidenceIds: string[] }
  preferences: PersonalMemoryEntry[]
  currentDecisions: IntelligenceDecision[]
  missingEvidence: MissingEvidence[]
  safetyConstraints: SafetyConstraint[]
  confidence: {
    level: IntelligenceConfidence
    decisionScoped: true
    reasonKeys: string[]
  }
}

export function rankIntelligenceDecisions(decisions: IntelligenceDecision[], now: string): IntelligenceDecision[] {
  const timestamp = Date.parse(now)
  if (!Number.isFinite(timestamp)) throw new Error("invalid_intelligence_rank_time")
  return decisions
    .filter((decision) => Number.isFinite(Date.parse(decision.expiresAt)) && Date.parse(decision.expiresAt) > timestamp)
    .map(cloneDecision)
    .sort((left, right) => {
      if (left.safetyPriority !== right.safetyPriority) return left.safetyPriority ? -1 : 1
      const scoreDelta = decisionScore(right) - decisionScore(left)
      if (scoreDelta !== 0) return scoreDelta
      const generatedDelta = right.generatedAt.localeCompare(left.generatedAt)
      return generatedDelta || left.id.localeCompare(right.id)
    })
}

export function buildKryvioIntelligenceSnapshot(input: {
  accountId: string
  environment: IntelligenceEnvironment
  generatedAt: string
  sourceEventCursor: string | null
  memory: PersonalMemoryEntry[]
  exerciseProfiles: ExerciseResponseProfile[]
  currentDecisions: IntelligenceDecision[]
  missingEvidence: MissingEvidence[]
  safetyConstraints: SafetyConstraint[]
}): KryvioIntelligenceSnapshot {
  if (!input.accountId.trim()) throw new Error("account_id_required")
  if (!Number.isFinite(Date.parse(input.generatedAt))) throw new Error("invalid_snapshot_time")
  const memory = personalMemoryForScope(input.memory, input.accountId, input.environment)
    .filter((entry) => entry.status === "active")
    .sort((left, right) => left.key.localeCompare(right.key) || left.id.localeCompare(right.id))
  const decisions = rankIntelligenceDecisions(
    input.currentDecisions.filter((decision) => decision.accountId === input.accountId && decision.environment === input.environment),
    input.generatedAt,
  )
  const profiles = input.exerciseProfiles
    .filter((profile) => profile.accountId === input.accountId && profile.environment === input.environment)
    .sort((left, right) => left.exerciseIdentity.identityKey.localeCompare(right.exerciseIdentity.identityKey))
  const missingEvidence = [...input.missingEvidence].sort((left, right) => left.code.localeCompare(right.code))
  const requiredMissing = missingEvidence.filter((item) => item.required)
  const confidence = requiredMissing.length > 0
    ? "low"
    : decisions[0]?.confidence ?? (profiles.length > 0 ? "medium" : "low")
  return {
    schemaVersion: KRYVIO_INTELLIGENCE_SCHEMA_VERSION,
    policyVersion: KRYVIO_INTELLIGENCE_POLICY_VERSION,
    accountId: input.accountId,
    environment: input.environment,
    generatedAt: input.generatedAt,
    sourceEventCursor: input.sourceEventCursor,
    declaredFacts: memory.filter(isDeclaredUserFact).map((entry) => cloneMemory(entry) as DeclaredUserFact),
    inferredTraits: memory.filter(isInferredUserTrait).map((entry) => cloneMemory(entry) as InferredUserTrait),
    exerciseResponseProfiles: profiles.map(cloneProfile),
    adherenceProfile: { status: "not_computed", evidenceIds: [] },
    recoveryProfile: { status: "canonical_product_truth_only", evidenceIds: [] },
    nutritionProfile: { status: "canonical_product_truth_only", evidenceIds: [] },
    preferences: memory.filter((entry) => entry.memoryClass === "preference").map(cloneMemory),
    currentDecisions: decisions,
    missingEvidence,
    safetyConstraints: input.safetyConstraints.map((item) => ({ ...item })),
    confidence: {
      level: confidence,
      decisionScoped: true,
      reasonKeys: requiredMissing.map((item) => item.detailKey),
    },
  }
}

function decisionScore(decision: IntelligenceDecision) {
  const confidenceWeight = decision.confidence === "high" ? 1 : decision.confidence === "medium" ? 0.65 : 0.3
  const completedPenalty = decision.candidateType === "completed" || decision.candidateType === "resolved" ? 1 : 0
  return clamp(decision.relevance) * 0.4
    + clamp(decision.urgency) * 0.3
    + clamp(decision.actionability) * 0.2
    + confidenceWeight * 0.1
    - completedPenalty
}

function clamp(value: number) {
  return Number.isFinite(value) ? Math.max(0, Math.min(1, value)) : 0
}

function cloneDecision(decision: IntelligenceDecision): IntelligenceDecision {
  return {
    ...decision,
    usedInputs: decision.usedInputs.map((item) => ({ ...item })),
    missingEvidence: decision.missingEvidence.map((item) => ({ ...item })),
    safetyConstraints: decision.safetyConstraints.map((item) => ({ ...item })),
  }
}

function cloneMemory(entry: PersonalMemoryEntry): PersonalMemoryEntry {
  return {
    ...entry,
    value: entry.value.kind === "string_list" ? { ...entry.value, value: [...entry.value.value] } : { ...entry.value },
    source: { ...entry.source },
    evidenceIds: [...entry.evidenceIds],
  }
}

function cloneProfile(profile: ExerciseResponseProfile): ExerciseResponseProfile {
  return {
    ...profile,
    exerciseIdentity: { ...profile.exerciseIdentity },
    evidenceSessionIds: [...profile.evidenceSessionIds],
    evidenceOutcomeIds: [...profile.evidenceOutcomeIds],
    rejectedOutcomeIds: [...profile.rejectedOutcomeIds],
  }
}
