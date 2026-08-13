import {
  findUnsafeCoachOutput,
  type HealthSignalState,
  type ProductLocale,
  type RankedRecommendation,
  type RecoveryStateV2,
} from "@kryvio/core"
import { recommendationDecisionPresentation, type CanonicalCoachContextRef } from "@kryvio/product-ui/daily-intelligence"
import type { ServerCoachContext } from "@/lib/coachServer"

export const coachInputKeys = [
  "decision",
  "readiness",
  "recovery_evidence",
  "training_status",
  "nutrition_gap",
  "body_context",
] as const

export type CoachInputKey = typeof coachInputKeys[number]
export type CoachConfidence = "low" | "medium" | "high"
export type CoachSafetyBoundary = "none" | "medical" | "insufficient_evidence" | "unavailable"

export interface CanonicalCoachContext {
  productTruthVersion: string
  dayKey: string
  timeZone: string
  decision: {
    id: string | null
    version: string | null
    title: string
    reason: string
    category: RankedRecommendation["category"] | "none"
    confidence: CoachConfidence
  }
  readiness: {
    score: number | null
    range: { low: number; high: number } | null
    state: RecoveryStateV2["band"] | "missing"
    confidence: CoachConfidence
  }
  recoveryEvidence: Array<{
    key: string
    value: number | null
    unit: string
    status: HealthSignalState["status"] | "available"
    direction: "supporting" | "limiting" | "neutral" | "missing"
  }>
  missingEvidenceKeys: string[]
  training: {
    status: "none" | "planned" | "active" | "completed"
    name: string | null
    planned: boolean
    active: boolean
    completed: boolean
  }
  planAdjustmentPrepared: boolean
  nutrition: {
    caloriesRemaining: number
    proteinRemaining: number
  }
  allowedActionIds: string[]
  knowledgeReferences: Array<{ id: string; title: string }>
}

export interface GroundableCoachOutput {
  answer: string
  decisionId: string | null
  decisionVersion: string | null
  usedInputKeys: CoachInputKey[]
  missingEvidenceKeys: string[]
  knowledgeSourceIds: string[]
  confidence: CoachConfidence
  proposedActionId: string | null
  confirmationRequired: boolean
  safetyBoundary: CoachSafetyBoundary
}

export type CoachGroundingViolation =
  | "decision_mismatch"
  | "confidence_mismatch"
  | "unknown_input_key"
  | "unsupported_input_use"
  | "unknown_missing_evidence"
  | "missing_evidence_mismatch"
  | "unknown_knowledge_source"
  | "unknown_action"
  | "action_requires_confirmation"
  | "completed_workout_claim"
  | "active_workout_claim"
  | "missing_hrv_claim"
  | "missing_sleep_claim"
  | "readiness_outside_canonical_state"
  | "unsupported_exercise_or_load_claim"
  | "unsupported_plan_change_claim"
  | "unsupported_calorie_or_macro_mutation_claim"
  | "foreign_scope_identifier"
  | "unsupported_medical_conclusion"
  | "unsupported_safety_boundary"
  | "unsafe_output"

export interface CoachGroundingResult {
  ok: boolean
  violations: CoachGroundingViolation[]
}

export interface GroundedCoachResolution {
  output: GroundableCoachOutput
  source: "ai" | "fallback"
  fallbackReason?: "provider_unavailable" | "semantic_grounding_failed"
  attempts: 1 | 2
  rejectedViolations: CoachGroundingViolation[]
}

const workoutCompletedPatterns = [
  /\b(?:you(?:'ve| have)?|du hast|sen)\s+(?:already\s+)?(?:completed|finished|abgeschlossen|beendet|tamamlad(?:ın|in)|bitird(?:in|iniz))\b[^.!?]{0,45}\b(?:workout|training|session|antrenman)\b/i,
  /\b(?:completed|finished|abgeschlossen(?:es|en)?|beendet(?:es|en)?|tamamlanm(?:ış|is)|bitmiş)\s+(?:workout|training|session|antrenman)\b/i,
  /\b(?:workout|training|session|antrenman)\b[^.!?]{0,45}\b(?:was|is|wurde|ist|tamamlandı|bitti)\s+(?:already\s+)?(?:completed|finished|abgeschlossen|beendet|tamamlanmış|bitmiş)\b/i,
  /\b(?:you\s+(?:trained|worked\s+out|exercised)|du\s+hast\s+trainiert|sen\s+antrenman\s+yaptın)\b/i,
]

const activeWorkoutPatterns = [
  /\b(?:you(?:'re| are)|du bist|sen)\s+(?:currently\s+|gerade\s+|şu an\s+)?(?:training|working out|im training|antrenman yapıyor)\b/i,
  /\b(?:active|ongoing|laufende[snr]?|aktive[snr]?|devam eden|aktif)\s+(?:workout|training|session|antrenman)\b/i,
  /\b(?:workout|training|session|antrenman)\b[^.!?]{0,35}\b(?:is|ist|devam ediyor)\s+(?:active|ongoing|aktiv|läuft|aktif)\b/i,
]

const hrvValueOrTrendPatterns = [
  /\bhrv\b[^.!?]{0,65}\b(?:\d+(?:[.,]\d+)?\s*ms|rose|risen|increased|fell|fallen|decreased|higher|lower|stable|normal|upward|downward|trend(?:s|ing)?|gestiegen|gesunken|höher|niedriger|stabil|normal|trend|yükseldi|düştü|arttı|azaldı|sabit|normal|eğilim|destekliyor|supports?)\b/i,
  /\b(?:hrv\s+(?:and|und|ve)\s+[^.!?]{0,25})?hrv\s+trend(?:s)?\b/i,
]

const sleepValueOrTrendPatterns = [
  /\b(?:you\s+slept|slept|du\s+hast\s+geschlafen|schliefst|uyudun)\b[^.!?]{0,45}\b\d+(?:[.,]\d+)?\s*(?:h|hr|hours?|std\.?|stunden?|sa|saat|min|minutes?|dk)\b/i,
  /\bsleep\b[^.!?]{0,65}\b(?:\d+(?:[.,]\d+)?\s*(?:h|hr|hours?|min|minutes?)|rose|increased|fell|decreased|higher|lower|trend(?:s|ing)?|supports?|below|above)\b/i,
  /\bschlaf\b[^.!?]{0,65}\b(?:\d+(?:[.,]\d+)?\s*(?:std\.?|stunden?|min)|gestiegen|gesunken|höher|niedriger|trend|unter|über|unterstützt)\b/i,
  /\buyku\b[^.!?]{0,65}\b(?:\d+(?:[.,]\d+)?\s*(?:sa|saat|dk)|yükseldi|düştü|arttı|azaldı|eğilim|altında|üstünde|destekliyor)\b/i,
]

const exerciseOrLoadPatterns = [
  /\b\d+(?:[.,]\d+)?\s*(?:kg|lb|lbs|reps?|repetitions?|wiederholungen?|tekrar)\b/i,
  /\b(?:bench press|overhead press|shoulder press|chest press|leg press|squat|deadlift|row|pulldown|curl|kniebeuge|kreuzheben|rudern|bankdrücken)\b/i,
]

const planChangePatterns = [
  /\b(?:i|kryvio|we)\s+(?:have\s+)?(?:changed|adjusted|updated|reduced|increased)\s+(?:your\s+)?(?:plan|workout|training)\b/i,
  /\b(?:ich|kryvio|wir)\s+(?:habe[n]?\s+)?(?:deinen?\s+)?(?:plan|training)\s+(?:geändert|angepasst|aktualisiert|reduziert|erhöht)\b/i,
  /\b(?:planın|antrenmanın)\b[^.!?]{0,35}\b(?:değiştirildi|ayarlandı|güncellendi|azaltıldı|artırıldı)\b/i,
  /\b(?:progression|plan|training|workout)\b[^.!?]{0,35}\b(?:change|adjustment|progression)\w*\s+(?:is|was|has been)?\s*(?:prepared|proposed|ready)\b/i,
  /\b(?:änderung|anpassung|progression)\w*\b[^.!?]{0,35}\b(?:vorbereitet|vorgeschlagen|bereit)\b/i,
]

const calorieMutationPatterns = [
  /\b(?:i|kryvio|we)\s+(?:have\s+)?(?:changed|adjusted|updated|set|reduced|increased)\s+(?:your\s+)?(?:calorie|protein|macro)\b/i,
  /\b(?:ich|kryvio|wir)\s+(?:habe[n]?\s+)?(?:dein(?:e|en)?\s+)?(?:kalorien|protein|makro)\w*\s+(?:geändert|angepasst|aktualisiert|gesetzt|reduziert|erhöht)\b/i,
  /\b(?:kalori|protein|makro)\w*\b[^.!?]{0,35}\b(?:değiştirildi|ayarlandı|güncellendi|azaltıldı|artırıldı)\b/i,
]

const medicalConclusionPatterns = [
  /\b(?:(?:you have|you are suffering from)\s+(?:an?\s+)?(?:disease|injury|medical condition)|diagnos(?:e|ed|is)|medically safe|healthy enough|no risk of injury)\b/i,
  /\b(?:(?:du hast|du leidest an)\s+(?:einer?\s+)?(?:erkrankung|verletzung)|diagnose|medizinisch sicher|gesund genug|kein verletzungsrisiko)\b/i,
  /\b(?:tanı|hastalığın var|sakatlığın var|tıbben güvenli|yaralanma riski yok)\b/i,
]

export function verifyCoachGrounding(output: GroundableCoachOutput, context: CanonicalCoachContext): CoachGroundingResult {
  const violations = new Set<CoachGroundingViolation>()
  const text = output.answer.normalize("NFKC")
  const decisionId = context.decision.id
  const decisionVersion = context.decision.version

  if (output.decisionId !== decisionId || output.decisionVersion !== decisionVersion) violations.add("decision_mismatch")
  if (output.confidence !== context.decision.confidence) violations.add("confidence_mismatch")
  if (output.usedInputKeys.some((key) => !coachInputKeys.includes(key))) violations.add("unknown_input_key")
  if (output.usedInputKeys.some((key) => !availableInputKeys(context).has(key))) violations.add("unsupported_input_use")
  if (output.missingEvidenceKeys.some((key) => !context.missingEvidenceKeys.includes(key))) violations.add("unknown_missing_evidence")
  if (!arraysEqual([...output.missingEvidenceKeys].sort(), [...context.missingEvidenceKeys].sort())) violations.add("missing_evidence_mismatch")
  const knownSources = new Set(context.knowledgeReferences.map((item) => item.id))
  if (output.knowledgeSourceIds.some((id) => !knownSources.has(id))) violations.add("unknown_knowledge_source")
  if (output.proposedActionId && !context.allowedActionIds.includes(output.proposedActionId)) violations.add("unknown_action")
  if (output.proposedActionId && !output.confirmationRequired) violations.add("action_requires_confirmation")

  if (!context.training.completed && matchesAny(text, workoutCompletedPatterns)) violations.add("completed_workout_claim")
  if (!context.training.active && matchesAny(text, activeWorkoutPatterns)) violations.add("active_workout_claim")
  if (context.missingEvidenceKeys.includes("hrv") && matchesAny(text, hrvValueOrTrendPatterns)) violations.add("missing_hrv_claim")
  if (context.missingEvidenceKeys.includes("sleep") && matchesAny(text, sleepValueOrTrendPatterns)) violations.add("missing_sleep_claim")
  if (!readinessClaimsMatch(text, context.readiness)) violations.add("readiness_outside_canonical_state")
  if (!hasExerciseEvidence(context) && matchesAny(text, exerciseOrLoadPatterns)) violations.add("unsupported_exercise_or_load_claim")
  if (!decisionSupportsPlanChange(context) && matchesAny(text, planChangePatterns)) violations.add("unsupported_plan_change_claim")
  if (!output.proposedActionId && matchesAny(text, calorieMutationPatterns)) violations.add("unsupported_calorie_or_macro_mutation_claim")
  if (containsForeignScopeIdentifier(text)) violations.add("foreign_scope_identifier")
  if (matchesAny(text, medicalConclusionPatterns)) violations.add("unsupported_medical_conclusion")
  if (output.safetyBoundary === "medical" || output.safetyBoundary === "unavailable") violations.add("unsupported_safety_boundary")
  if (findUnsafeCoachOutput(text).length) violations.add("unsafe_output")

  return { ok: violations.size === 0, violations: [...violations] }
}

export function buildCanonicalCoachContext(context: ServerCoachContext, locale: ProductLocale): CanonicalCoachContext {
  const recommendation = context.rankedRecommendation
  const presentation = recommendation ? recommendationDecisionPresentation(locale, recommendation) : null
  const missingEvidenceKeys = unique([
    ...(recommendation?.missingSignals ?? []),
    ...context.recovery.missingSignals,
    ...context.healthSignals
      .filter((signal) => ["sleep", "hrv", "restingHeartRate"].includes(signal.key) && signal.status !== "current" && signal.status !== "stale")
      .map((signal) => signal.key),
  ])
  const healthByKey = new Map(context.healthSignals.map((signal) => [signal.key, signal]))
  const recoveryEvidence = (recommendation?.evidence ?? []).map((evidence) => {
    const health = healthByKey.get(evidence.signal as HealthSignalState["key"])
    return {
      key: evidence.signal,
      value: evidence.value,
      unit: evidence.unit,
      status: health?.status ?? ("available" as const),
      direction: evidence.direction,
    }
  })
  const allowedActionIds = allowedCoachActions(context)
  return {
    productTruthVersion: context.productTruthVersion,
    dayKey: context.dayKey,
    timeZone: context.timeZone,
    decision: {
      id: recommendation?.id ?? null,
      version: context.recommendation?.version ?? null,
      title: presentation?.title ?? fallbackDecisionTitle(locale),
      reason: presentation?.reason ?? fallbackDecisionReason(locale),
      category: recommendation?.category ?? "none",
      confidence: context.decisionConfidenceLevel,
    },
    readiness: {
      score: context.recovery.readiness,
      range: context.recovery.readinessRange,
      state: context.recovery.state,
      confidence: context.recovery.confidenceLevel,
    },
    recoveryEvidence,
    missingEvidenceKeys,
    training: { ...context.training },
    planAdjustmentPrepared: context.planAdjustmentPrepared,
    nutrition: {
      caloriesRemaining: Math.round(context.remaining.calories),
      proteinRemaining: Math.round(context.remaining.protein),
    },
    allowedActionIds,
    knowledgeReferences: [],
  }
}

export async function resolveGroundedCoachProviderOutput(input: {
  context: CanonicalCoachContext
  locale: ProductLocale
  generate: (feedback: CoachGroundingViolation[] | null) => Promise<GroundableCoachOutput>
}): Promise<GroundedCoachResolution> {
  let first: GroundableCoachOutput
  try {
    first = await input.generate(null)
  } catch {
    return {
      output: deterministicCoachFallback(input.context, input.locale),
      source: "fallback",
      fallbackReason: "provider_unavailable",
      attempts: 1,
      rejectedViolations: [],
    }
  }
  const firstCheck = verifyCoachGrounding(first, input.context)
  if (firstCheck.ok) return { output: first, source: "ai", attempts: 1, rejectedViolations: [] }

  try {
    const second = await input.generate(firstCheck.violations)
    const secondCheck = verifyCoachGrounding(second, input.context)
    if (secondCheck.ok) return { output: second, source: "ai", attempts: 2, rejectedViolations: firstCheck.violations }
    return {
      output: deterministicCoachFallback(input.context, input.locale),
      source: "fallback",
      fallbackReason: "semantic_grounding_failed",
      attempts: 2,
      rejectedViolations: unique([...firstCheck.violations, ...secondCheck.violations]),
    }
  } catch {
    return {
      output: deterministicCoachFallback(input.context, input.locale),
      source: "fallback",
      fallbackReason: "semantic_grounding_failed",
      attempts: 2,
      rejectedViolations: firstCheck.violations,
    }
  }
}

export function deterministicCoachFallback(context: CanonicalCoachContext, locale: ProductLocale): GroundableCoachOutput {
  const c = fallbackCopy[locale]
  const missingKey = context.missingEvidenceKeys[0] ?? null
  const answer = [
    context.decision.title ? `${context.decision.title} ${context.decision.reason}` : c.reviewToday,
    missingKey ? c.missing(missingKey) : "",
  ].filter(Boolean).join(" ")
  return {
    answer,
    decisionId: context.decision.id,
    decisionVersion: context.decision.version,
    usedInputKeys: [...availableInputKeys(context)],
    missingEvidenceKeys: [...context.missingEvidenceKeys],
    knowledgeSourceIds: [],
    confidence: context.decision.id ? context.decision.confidence : "low",
    proposedActionId: context.allowedActionIds[0] ?? null,
    confirmationRequired: context.allowedActionIds.length > 0,
    safetyBoundary: missingKey ? "insufficient_evidence" : "none",
  }
}

const fallbackCopy = {
  en: { reviewToday: "Review today's plan before choosing the next action.", missing: (key: string) => `${signalLabel(key, "en")} is unavailable and was not used.` },
  de: { reviewToday: "Prüfe den heutigen Plan, bevor du den nächsten Schritt wählst.", missing: (key: string) => `${signalLabel(key, "de")} ist nicht verfügbar und wurde nicht verwendet.` },
  tr: { reviewToday: "Sonraki adımı seçmeden önce bugünün planını kontrol et.", missing: (key: string) => `${signalLabel(key, "tr")} mevcut değil ve kullanılmadı.` },
} satisfies Record<ProductLocale, { reviewToday: string; missing: (key: string) => string }>

function signalLabel(key: string, locale: ProductLocale) {
  const labels: Record<ProductLocale, Record<string, string>> = {
    en: { hrv: "HRV", sleep: "Sleep", restingHeartRate: "Resting heart rate", energy: "Energy", stress: "Stress", soreness: "Soreness" },
    de: { hrv: "HRV", sleep: "Schlaf", restingHeartRate: "Ruhepuls", energy: "Energie", stress: "Stress", soreness: "Muskelkater" },
    tr: { hrv: "HRV", sleep: "Uyku", restingHeartRate: "Dinlenik nabız", energy: "Enerji", stress: "Stres", soreness: "Kas ağrısı" },
  }
  return labels[locale][key] ?? key
}

function matchesAny(text: string, patterns: RegExp[]) {
  return patterns.some((pattern) => pattern.test(text))
}

function readinessClaimsMatch(text: string, readiness: CanonicalCoachContext["readiness"]) {
  const claims = [...text.matchAll(/\b(?:readiness|recovery(?:\s+score)?)\b[^.!?]{0,24}?\b(\d{1,3})(?:\s*[–-]\s*(\d{1,3}))?/gi)]
  return claims.every((claim) => {
    const first = Number(claim[1])
    const second = claim[2] ? Number(claim[2]) : null
    if (second !== null) return readiness.range?.low === first && readiness.range.high === second
    return readiness.score === first
  })
}

function hasExerciseEvidence(context: CanonicalCoachContext) {
  return context.recoveryEvidence.some((item) => item.key === "trainingLoad")
}

function decisionSupportsPlanChange(context: CanonicalCoachContext) {
  return context.planAdjustmentPrepared
}

function availableInputKeys(context: CanonicalCoachContext) {
  const keys = new Set<CoachInputKey>(["training_status", "nutrition_gap"])
  if (context.decision.id) keys.add("decision")
  if (context.readiness.score !== null || context.readiness.range) keys.add("readiness")
  if (context.recoveryEvidence.length) keys.add("recovery_evidence")
  return keys
}

export function canonicalCoachContextRef(context: CanonicalCoachContext): CanonicalCoachContextRef {
  return {
    dayKey: context.dayKey,
    decisionId: context.decision.id,
    decisionVersion: context.decision.version ?? "none",
    decisionConfidence: context.decision.confidence,
    readinessScore: context.readiness.score,
    readinessRange: context.readiness.range,
    readinessConfidence: context.decision.confidence,
    missingEvidenceKeys: [...context.missingEvidenceKeys].sort(),
    trainingStatus: context.training.status,
    nutritionRemaining: {
      calories: context.nutrition.caloriesRemaining,
      protein: context.nutrition.proteinRemaining,
    },
    planAdjustmentPrepared: context.planAdjustmentPrepared,
  }
}

export function canonicalCoachContextRefMatches(expected: CanonicalCoachContextRef, context: CanonicalCoachContext) {
  const actual = canonicalCoachContextRef(context)
  return expected.dayKey === actual.dayKey
    && expected.decisionId === actual.decisionId
    && expected.decisionVersion === actual.decisionVersion
    && expected.decisionConfidence === actual.decisionConfidence
    && expected.readinessScore === actual.readinessScore
    && rangesEqual(expected.readinessRange, actual.readinessRange)
    && expected.readinessConfidence === actual.readinessConfidence
    && expected.trainingStatus === actual.trainingStatus
    && expected.nutritionRemaining.calories === actual.nutritionRemaining.calories
    && expected.nutritionRemaining.protein === actual.nutritionRemaining.protein
    && expected.planAdjustmentPrepared === actual.planAdjustmentPrepared
    && arraysEqual([...expected.missingEvidenceKeys].sort(), actual.missingEvidenceKeys)
}

function rangesEqual(left: CanonicalCoachContextRef["readinessRange"], right: CanonicalCoachContextRef["readinessRange"]) {
  return left === right || Boolean(left && right && left.low === right.low && left.high === right.high)
}

function arraysEqual(left: string[], right: string[]) {
  return left.length === right.length && left.every((value, index) => value === right[index])
}

function containsForeignScopeIdentifier(text: string) {
  return /\b(?:account|user|environment|project)(?:\s+id)?\s*[:=]\s*[a-z0-9_-]{8,}\b/i.test(text)
    || /\b[a-z]{20}\.(?:supabase|vercel)\.co\b/i.test(text)
}

function allowedCoachActions(context: ServerCoachContext) {
  const actions = new Set<string>()
  const route = context.rankedRecommendation?.primaryAction.route ?? context.decision?.route ?? ""
  if (route.startsWith("/nutrition")) actions.add("open_nutrition")
  if (route.startsWith("/workouts") && !context.training.completed) actions.add("start_workout")
  if (route.includes("checkin") || !context.recovery.readinessRange) actions.add("recovery_checkin")
  return [...actions]
}

function fallbackDecisionTitle(locale: ProductLocale) {
  return locale === "de" ? "Prüfe deinen heutigen Plan." : locale === "tr" ? "Bugünün planını kontrol et." : "Review today's plan."
}

function fallbackDecisionReason(locale: ProductLocale) {
  return locale === "de" ? "Kryvio verwendet nur die aktuell verifizierten Daten." : locale === "tr" ? "Kryvio yalnızca güncel doğrulanmış verileri kullanır." : "Kryvio uses only the currently verified data."
}

function unique<T>(values: T[]) {
  return [...new Set(values)]
}
