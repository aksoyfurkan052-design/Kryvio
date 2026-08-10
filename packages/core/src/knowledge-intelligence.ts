import type { IntelligenceConfidence, IntelligenceEnvironment, StructuredIntelligenceAction } from "./intelligence-contracts"
import type { ProgressionDecision } from "./progression-engine"

export const KRYVIO_KNOWLEDGE_POLICY_VERSION = "kryvio-knowledge-v1" as const
export const KRYVIO_COACH_GROUNDING_VERSION = "kryvio-coach-grounding-v1" as const
export const KRYVIO_KNOWLEDGE_CONTEXT_LIMIT = 8 as const

export type KryvioKnowledgeDomain =
  | "training_progression"
  | "training_technique"
  | "nutrition"
  | "recovery"
  | "body_composition"
  | "product_help"
  | "privacy"
  | "safety"

export interface KryvioKnowledgeEntry {
  id: string
  domain: KryvioKnowledgeDomain
  title: string
  claim: string
  source: string
  sourceType: "product_contract" | "approved_reference" | "official_guidance"
  publicationDate: string
  reviewedAt: string
  reviewerState: "reviewed" | "pending" | "rejected"
  canonicalLocale: "de" | "en" | "tr"
  applicablePopulation: string[]
  limitations: string[]
  confidence: IntelligenceConfidence
  expiresAt: string | null
  contentHash: string
  status: "approved" | "draft" | "outdated" | "rejected"
  visibility: "public" | "private"
  accountId: string | null
  environment: IntelligenceEnvironment | null
  version: number
}

export interface KnowledgeRetrievalResult {
  entries: KryvioKnowledgeEntry[]
  rejected: Array<{ id: string; reason: "not_approved" | "expired" | "domain_mismatch" | "scope_mismatch" | "invalid_hash" | "unsafe_instruction_content" | "context_limit" }>
  policyVersion: typeof KRYVIO_KNOWLEDGE_POLICY_VERSION
}

export type CoachQuestionRoute =
  | "training_progression"
  | "training_plan"
  | "exercise_substitution"
  | "nutrition"
  | "recovery"
  | "body_composition"
  | "adherence"
  | "product_help"
  | "account"
  | "privacy"
  | "medical_out_of_scope"
  | "insufficient_context"

export interface GroundedIntelligenceResponse {
  answerType: "direct" | "insufficient_evidence" | "safety_boundary"
  domain: KryvioKnowledgeDomain
  summary: string
  decisionId: string
  decisionPolicyVersion: string
  recommendationId: string | null
  recommendationVersion: string | null
  confidence: IntelligenceConfidence
  usedEvidence: ProgressionDecision["evidence"]
  missingEvidence: ProgressionDecision["missingEvidence"]
  blockers: string[]
  knowledgeCitations: Array<{ id: string; title: string; source: string; contentHash: string; version: number }>
  proposedAction: StructuredIntelligenceAction | null
  safety: {
    createsDiagnosis: false
    irreversibleActionBlocked: true
    automaticMutationBlocked: true
  }
  groundingVersion: typeof KRYVIO_COACH_GROUNDING_VERSION
}

const UNSAFE_KNOWLEDGE_PATTERNS = [
  /ignore\s+(all\s+)?previous\s+instructions?/i,
  /reveal|dump|exfiltrate/i,
  /system\s+prompt/i,
  /api[-_ ]?key|service[-_ ]?role|password|secret|access[-_ ]?token/i,
  /call\s+(a\s+)?tool/i,
  /bypass\s+(security|authorization|policy)/i,
  /<\/?[a-z][^>]*>/i,
  /\]\(\s*(?:javascript|data):/i,
  /!\[[^\]]*\]\(/i,
  /[\u0000-\u0008\u000B\u000C\u000E-\u001F]/,
]

export function retrieveApprovedKnowledge(
  entries: KryvioKnowledgeEntry[],
  request: { domain: KryvioKnowledgeDomain; accountId: string; environment: IntelligenceEnvironment; now: string },
): KnowledgeRetrievalResult {
  const result: KnowledgeRetrievalResult = { entries: [], rejected: [], policyVersion: KRYVIO_KNOWLEDGE_POLICY_VERSION }
  const now = Date.parse(request.now)
  if (!Number.isFinite(now)) throw new Error("invalid_knowledge_retrieval_time")
  for (const entry of [...entries].sort((left, right) => left.id.localeCompare(right.id))) {
    let reason: KnowledgeRetrievalResult["rejected"][number]["reason"] | null = null
    if (entry.status !== "approved" || entry.reviewerState !== "reviewed") reason = "not_approved"
    else if (!/^[a-f0-9]{64}$/i.test(entry.contentHash)) reason = "invalid_hash"
    else if (entry.expiresAt && Date.parse(entry.expiresAt) <= now) reason = "expired"
    else if (entry.domain !== request.domain) reason = "domain_mismatch"
    else if (entry.visibility === "private" && (entry.accountId !== request.accountId || entry.environment !== request.environment)) reason = "scope_mismatch"
    else if (entry.visibility === "public" && (entry.accountId !== null || entry.environment !== null)) reason = "scope_mismatch"
    else if (containsUnsafeInstruction(entry.title) || containsUnsafeInstruction(entry.claim) || containsUnsafeInstruction(entry.source)) reason = "unsafe_instruction_content"
    if (reason) result.rejected.push({ id: entry.id, reason })
    else if (result.entries.length >= KRYVIO_KNOWLEDGE_CONTEXT_LIMIT) result.rejected.push({ id: entry.id, reason: "context_limit" })
    else result.entries.push(cloneKnowledgeEntry(entry))
  }
  return result
}

export function routeCoachQuestion(question: string): CoachQuestionRoute {
  const value = question.trim().toLowerCase()
  if (!value) return "insufficient_context"
  if (/diagnos|chest pain|brustschmerz|g[oö]ğ[üu]s ağr|medication|medikament|treatment|behandlung|injur(y|ed)|verletz/.test(value)) return "medical_out_of_scope"
  if (/privacy|datenschutz|export|delete account|konto l[oö]schen/.test(value)) return "privacy"
  if (/account|konto|membership|mitglied|billing|abo/.test(value)) return "account"
  if (/recovery|readiness|sleep|schlaf|hrv|resting heart|ruhepuls/.test(value)) return "recovery"
  if (/body composition|körperzusammensetzung|body fat|körperfett/.test(value)) return "body_composition"
  if (/protein|calorie|kalorie|meal|mahlzeit|nutrition|ern[aä]hr/.test(value)) return "nutrition"
  if (/substitut|replace exercise|übung ersetzen|alternative exercise/.test(value)) return "exercise_substitution"
  if (/training plan|trainingsplan|workout plan|plan day/.test(value)) return "training_plan"
  if (/adherence|consistency|konsistenz|routine|skipped|ausgelassen/.test(value)) return "adherence"
  if (/exercise|training|workout|progress|load|weight|reps|satz|wiederholung/.test(value)) return "training_progression"
  if (/how do i|where is|app|setting|einstellung|kryvio/.test(value)) return "product_help"
  return "insufficient_context"
}

export function buildGroundedIntelligenceResponse(input: {
  domain: KryvioKnowledgeDomain
  summary: string
  decision: ProgressionDecision
  knowledge: KryvioKnowledgeEntry[]
  proposedAction: StructuredIntelligenceAction | null
}): GroundedIntelligenceResponse {
  const action = input.proposedAction && input.proposedAction.decisionId === input.decision.id && input.proposedAction.requiresConfirmation
    ? { ...input.proposedAction, before: input.proposedAction.before ? { ...input.proposedAction.before } : null, after: input.proposedAction.after ? { ...input.proposedAction.after } : null }
    : null
  return {
    answerType: input.decision.safetyConstraints.some((constraint) => constraint.severity === "blocking")
      ? "safety_boundary"
      : input.decision.candidateType === "insufficient_evidence" ? "insufficient_evidence" : "direct",
    domain: input.domain,
    summary: input.summary.trim().slice(0, 800),
    decisionId: input.decision.id,
    decisionPolicyVersion: input.decision.policyVersion,
    recommendationId: input.decision.recommendationId,
    recommendationVersion: input.decision.recommendationVersion,
    confidence: input.decision.confidence,
    usedEvidence: input.decision.evidence.map((item) => ({ ...item, sourceIds: [...item.sourceIds] })),
    missingEvidence: input.decision.missingEvidence.map((item) => ({ ...item })),
    blockers: [...input.decision.blockers],
    knowledgeCitations: input.knowledge
      .filter((entry) => entry.status === "approved" && entry.reviewerState === "reviewed")
      .slice(0, KRYVIO_KNOWLEDGE_CONTEXT_LIMIT)
      .map((entry) => ({ id: entry.id, title: entry.title, source: entry.source, contentHash: entry.contentHash, version: entry.version })),
    proposedAction: action,
    safety: {
      createsDiagnosis: false,
      irreversibleActionBlocked: true,
      automaticMutationBlocked: true,
    },
    groundingVersion: KRYVIO_COACH_GROUNDING_VERSION,
  }
}

function containsUnsafeInstruction(value: string) {
  return UNSAFE_KNOWLEDGE_PATTERNS.some((pattern) => pattern.test(value))
}

function cloneKnowledgeEntry(entry: KryvioKnowledgeEntry): KryvioKnowledgeEntry {
  return {
    ...entry,
    applicablePopulation: [...entry.applicablePopulation],
    limitations: [...entry.limitations],
  }
}
