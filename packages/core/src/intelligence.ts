export type SignalKey =
  | "sleep"
  | "hrv"
  | "restingHeartRate"
  | "steps"
  | "activeEnergy"
  | "weight"
  | "trainingLoad"
  | "energy"
  | "stress"
  | "soreness"
  | "calories"
  | "protein"

export type SignalFreshness = "current" | "aging" | "stale" | "missing"
export type SignalQuality = "low" | "medium" | "high"

export interface SignalEvidence {
  key: SignalKey
  value: number | null
  unit: string
  source: string
  method: string | null
  measuredAt: string | null
  importedAt: string | null
  freshness: SignalFreshness
  quality: SignalQuality
  available: boolean
  permission: "not_required" | "not_requested" | "partial" | "granted" | "denied"
}

export interface PersonalBaseline {
  signal: SignalKey
  unit: string
  method: string | null
  windowDays: 28
  sampleCount: number
  center: number | null
  normalLow: number | null
  normalHigh: number | null
  status: "insufficient" | "personalizing" | "ready"
  calculatedAt: string
  version: "v47.1"
}

export interface RecommendationEvidence {
  signal: SignalKey
  value: number | null
  unit: string
  direction: "supporting" | "limiting" | "neutral" | "missing"
  summaryKey: string
  source: string
  measuredAt: string | null
}

export type RecommendationCategory = "safety" | "data" | "recovery" | "training" | "nutrition" | "routine"
export type RecommendationState = "active" | "completed" | "dismissed" | "expired" | "superseded"

export interface RecommendationAction {
  id: string
  route: string
  labelKey: string
  requiresConfirmation: boolean
}

export interface RecommendationCandidate {
  id: string
  triggerEvent: IntelligenceEvent
  category: RecommendationCategory
  titleKey: string
  summaryKey: string
  evidence: RecommendationEvidence[]
  missingSignals: SignalKey[]
  confidence: number
  relevance: number
  urgency: number
  actionability: number
  safety: boolean
  state: RecommendationState
  primaryAction: RecommendationAction
  secondaryAction?: RecommendationAction
  generatedAt: string
  expiresAt: string
  ruleVersion: string
  modelVersion?: string
}

export interface RankedRecommendation extends RecommendationCandidate {
  priorityScore: number
  rank: number
}

export interface PlanAdjustment {
  id: string
  recommendationId: string | null
  area: "calories" | "protein" | "workout_volume" | "workout_intensity" | "exercise" | "mobility"
  previousValue: unknown
  proposedValue: unknown
  reasonKeys: string[]
  source: "rule" | "coach"
  status: "proposed" | "accepted" | "rejected" | "reverted"
  requiresConfirmation: true
  reversible: boolean
  createdAt: string
  resolvedAt: string | null
}

export type IntelligenceEvent = "bootstrap" | "meal" | "weight" | "workout" | "check_in" | "health_sync" | "supplement"
export type IntelligenceScope = "nutrition" | "decision" | "meal_feedback" | "expenditure" | "long_term_insights" | "training_load" | "recovery" | "weekly_review" | "training_suggestion" | "baselines" | "health_diagnostics" | "routine"

export type IntelligenceActivityKind = "recommendation" | "plan_adjustment" | "weekly_review"
export type IntelligenceActivityTrigger = IntelligenceEvent | "coach_action" | "weekly_review"

export interface IntelligenceActivityItem {
  id: string
  kind: IntelligenceActivityKind
  trigger: IntelligenceActivityTrigger
  occurredAt: string
  titleKey: string
  summaryKey: string
  category: RecommendationCategory | null
  evidence: RecommendationEvidence[]
  missingSignals: SignalKey[]
  confidence: number | null
  action: RecommendationAction | null
  area: PlanAdjustment["area"] | null
  state: RecommendationState | PlanAdjustment["status"] | "generated"
  reversible: boolean
}

export interface WeeklyReviewInsight {
  key: string
  direction: "positive" | "attention" | "neutral"
  evidence: Array<{ metric: string; value: number; denominator?: number }>
}

export interface WeeklyReview {
  periodStart: string
  periodEnd: string
  coverage: number
  insufficientData: boolean
  focus: "build_data" | "nutrition" | "training" | "recovery" | "consistency"
  headlineKey: string
  insights: WeeklyReviewInsight[]
  generatedAt: string
  version: "v47.1"
}

export interface IntelligenceRefreshResult {
  event: IntelligenceEvent
  refreshedScopes: IntelligenceScope[]
  recommendations: RankedRecommendation[]
  primaryRecommendation: RankedRecommendation | null
  weeklyReview: WeeklyReview | null
  activity: IntelligenceActivityItem[]
  generatedAt: string
  idempotentReplay: boolean
}

const categoryWeight: Record<RecommendationCategory, number> = {
  safety: 900,
  data: 520,
  recovery: 480,
  training: 420,
  nutrition: 380,
  routine: 240,
}

const invalidationMap: Record<IntelligenceEvent, IntelligenceScope[]> = {
  bootstrap: ["baselines", "recovery", "nutrition", "decision", "health_diagnostics", "routine", "weekly_review"],
  meal: ["nutrition", "decision", "meal_feedback"],
  weight: ["expenditure", "long_term_insights"],
  workout: ["training_load", "recovery", "decision", "weekly_review"],
  check_in: ["recovery", "decision", "training_suggestion"],
  health_sync: ["baselines", "recovery", "decision", "health_diagnostics"],
  supplement: ["routine", "weekly_review"],
}

type RecommendationPolicy = {
  titleKeys: readonly string[]
  summaryKeys: readonly string[]
  evidenceSignals: readonly SignalKey[]
  route: RegExp
  defaultTitleKey: string
  defaultSummaryKey: string
  defaultAction: RecommendationAction
}

const recommendationPolicies: Record<RecommendationCategory, RecommendationPolicy> = {
  safety: {
    titleKeys: ["decisionPauseTraining"],
    summaryKeys: ["decisionEvidenceSummary"],
    evidenceSignals: ["sleep", "hrv", "restingHeartRate", "trainingLoad", "energy", "stress", "soreness"],
    route: /^\/(?:recovery|dashboard)(?:[/?#].*)?$/,
    defaultTitleKey: "decisionPauseTraining",
    defaultSummaryKey: "decisionEvidenceSummary",
    defaultAction: { id: "open_recovery", route: "/recovery?checkin=1", labelKey: "decisionPauseTraining", requiresConfirmation: false },
  },
  data: {
    titleKeys: ["decisionCheckIn", "decisionConnectHealth"],
    summaryKeys: ["reasonCheckInMissing", "decisionEvidenceSummary"],
    evidenceSignals: ["sleep", "hrv", "restingHeartRate", "steps", "activeEnergy", "energy", "stress", "soreness"],
    route: /^\/(?:recovery|dashboard|connect)(?:[/?#].*)?$/,
    defaultTitleKey: "decisionCheckIn",
    defaultSummaryKey: "reasonCheckInMissing",
    defaultAction: { id: "open_recovery", route: "/recovery?checkin=1", labelKey: "decisionCheckIn", requiresConfirmation: false },
  },
  recovery: {
    titleKeys: ["decisionRecover"],
    summaryKeys: ["reasonRecoveryPriority", "reasonSleepLow", "reasonStressHigh", "reasonSorenessHigh", "decisionEvidenceSummary"],
    evidenceSignals: ["sleep", "hrv", "restingHeartRate", "trainingLoad", "energy", "stress", "soreness"],
    route: /^\/(?:recovery|workouts)(?:[/?#].*)?$/,
    defaultTitleKey: "decisionRecover",
    defaultSummaryKey: "reasonRecoveryPriority",
    defaultAction: { id: "open_recovery", route: "/recovery", labelKey: "decisionRecover", requiresConfirmation: false },
  },
  training: {
    titleKeys: ["decisionTrain"],
    summaryKeys: ["reasonReadyProgress", "reasonControlledTraining", "reasonSleepSupport", "reasonSleepLow", "reasonStressStable", "reasonStressHigh", "reasonSorenessHigh", "decisionEvidenceSummary"],
    evidenceSignals: ["sleep", "hrv", "restingHeartRate", "trainingLoad", "energy", "stress", "soreness"],
    route: /^\/workouts(?:[/?#].*)?$/,
    defaultTitleKey: "decisionTrain",
    defaultSummaryKey: "reasonControlledTraining",
    defaultAction: { id: "open_training", route: "/workouts", labelKey: "decisionTrain", requiresConfirmation: false },
  },
  nutrition: {
    titleKeys: ["decisionFuel"],
    summaryKeys: ["reasonNutritionGap", "decisionEvidenceSummary"],
    evidenceSignals: ["calories", "protein"],
    route: /^\/nutrition(?:[/?#].*)?$/,
    defaultTitleKey: "decisionFuel",
    defaultSummaryKey: "reasonNutritionGap",
    defaultAction: { id: "open_nutrition", route: "/nutrition", labelKey: "decisionFuel", requiresConfirmation: false },
  },
  routine: {
    titleKeys: ["decisionReviewToday"],
    summaryKeys: ["decisionEvidenceSummary"],
    evidenceSignals: ["sleep", "hrv", "restingHeartRate", "steps", "activeEnergy", "weight", "trainingLoad", "energy", "stress", "soreness", "calories", "protein"],
    route: /^\/(?:dashboard|supplements)(?:[/?#].*)?$/,
    defaultTitleKey: "decisionReviewToday",
    defaultSummaryKey: "decisionEvidenceSummary",
    defaultAction: { id: "open_dashboard", route: "/dashboard", labelKey: "decisionReviewToday", requiresConfirmation: false },
  },
}

export type RecommendationIntegrityIssue =
  | "title_category_mismatch"
  | "summary_category_mismatch"
  | "evidence_category_mismatch"
  | "action_route_mismatch"
  | "action_label_mismatch"

export function recommendationIntegrityIssues(candidate: RecommendationCandidate): RecommendationIntegrityIssue[] {
  const policy = recommendationPolicies[candidate.category]
  const issues: RecommendationIntegrityIssue[] = []
  if (!policy.titleKeys.includes(candidate.titleKey)) issues.push("title_category_mismatch")
  if (!policy.summaryKeys.includes(candidate.summaryKey)) issues.push("summary_category_mismatch")
  if (candidate.evidence.some((item) => !policy.evidenceSignals.includes(item.signal))) issues.push("evidence_category_mismatch")
  if (!policy.route.test(candidate.primaryAction.route)) issues.push("action_route_mismatch")
  if (!policy.titleKeys.includes(candidate.primaryAction.labelKey)) issues.push("action_label_mismatch")
  return issues
}

export function normalizeRecommendationCandidate(candidate: RecommendationCandidate): RecommendationCandidate {
  const policy = recommendationPolicies[candidate.category]
  const titleKey = policy.titleKeys.includes(candidate.titleKey) ? candidate.titleKey : policy.defaultTitleKey
  const summaryKey = policy.summaryKeys.includes(candidate.summaryKey) ? candidate.summaryKey : policy.defaultSummaryKey
  const routeIsValid = policy.route.test(candidate.primaryAction.route)
  const labelIsValid = policy.titleKeys.includes(candidate.primaryAction.labelKey)
  const primaryAction = routeIsValid && labelIsValid
    ? candidate.primaryAction
    : {
        ...policy.defaultAction,
        requiresConfirmation: candidate.primaryAction.requiresConfirmation,
      }

  return {
    ...candidate,
    titleKey,
    summaryKey,
    evidence: candidate.evidence.filter((item) => policy.evidenceSignals.includes(item.signal)),
    primaryAction,
  }
}

function unitInterval(value: number) {
  if (!Number.isFinite(value)) return 0
  return Math.min(1, Math.max(0, value))
}

export function recommendationPriority(candidate: RecommendationCandidate) {
  const safety = candidate.safety || candidate.category === "safety" ? 100_000 : 0
  return Math.round(
    safety
      + categoryWeight[candidate.category]
      + unitInterval(candidate.relevance) * 300
      + unitInterval(candidate.urgency) * 220
      + unitInterval(candidate.confidence) * 120
      + unitInterval(candidate.actionability) * 100,
  )
}

export function rankRecommendations(candidates: RecommendationCandidate[], now = new Date()): RankedRecommendation[] {
  const nowTime = now.getTime()
  return candidates
    .map(normalizeRecommendationCandidate)
    .filter((candidate) => candidate.state === "active" && Date.parse(candidate.expiresAt) > nowTime)
    .map((candidate, originalIndex) => ({ candidate, originalIndex, priorityScore: recommendationPriority(candidate) }))
    .sort((left, right) => right.priorityScore - left.priorityScore || Date.parse(right.candidate.generatedAt) - Date.parse(left.candidate.generatedAt) || left.originalIndex - right.originalIndex)
    .map(({ candidate, priorityScore }, index) => ({ ...candidate, priorityScore, rank: index + 1 }))
}

export function invalidationScopesForEvent(event: IntelligenceEvent): IntelligenceScope[] {
  return [...invalidationMap[event]]
}

export function buildIntelligenceActivity(input: {
  recommendations: RankedRecommendation[]
  adjustments?: PlanAdjustment[]
  weeklyReviews?: WeeklyReview[]
  limit?: number
}): IntelligenceActivityItem[] {
  const items: IntelligenceActivityItem[] = []
  let previousRecommendation = ""

  for (const recommendation of [...input.recommendations].sort((left, right) => Date.parse(left.generatedAt) - Date.parse(right.generatedAt))) {
    const fingerprint = recommendationActivityFingerprint(recommendation)
    if (fingerprint === previousRecommendation) continue
    previousRecommendation = fingerprint
    items.push({
      id: `recommendation:${recommendation.id}`,
      kind: "recommendation",
      trigger: recommendation.triggerEvent,
      occurredAt: recommendation.generatedAt,
      titleKey: recommendation.titleKey,
      summaryKey: recommendation.summaryKey,
      category: recommendation.category,
      evidence: recommendation.evidence,
      missingSignals: recommendation.missingSignals,
      confidence: unitInterval(recommendation.confidence),
      action: recommendation.primaryAction,
      area: null,
      state: recommendation.state,
      reversible: false,
    })
  }

  for (const adjustment of input.adjustments ?? []) {
    if (adjustment.status !== "accepted" && adjustment.status !== "reverted") continue
    items.push({
      id: `adjustment:${adjustment.id}`,
      kind: "plan_adjustment",
      trigger: adjustment.source === "coach" ? "coach_action" : "check_in",
      occurredAt: adjustment.resolvedAt ?? adjustment.createdAt,
      titleKey: `activityAdjustment.${adjustment.area}`,
      summaryKey: adjustment.reasonKeys[0] ?? "decisionEvidenceSummary",
      category: null,
      evidence: [],
      missingSignals: [],
      confidence: null,
      action: adjustmentAction(adjustment.area),
      area: adjustment.area,
      state: adjustment.status,
      reversible: adjustment.status === "accepted" && adjustment.reversible,
    })
  }

  for (const review of input.weeklyReviews ?? []) {
    items.push({
      id: `weekly:${review.periodStart}:${review.periodEnd}`,
      kind: "weekly_review",
      trigger: "weekly_review",
      occurredAt: review.generatedAt,
      titleKey: review.headlineKey,
      summaryKey: review.insufficientData ? "weeklyBuildData" : "weeklyKeepConsistency",
      category: null,
      evidence: [],
      missingSignals: [],
      confidence: review.coverage,
      action: { id: "open_weekly_review", route: "/recovery?view=weekly", labelKey: "openWeeklyReview", requiresConfirmation: false },
      area: null,
      state: "generated",
      reversible: false,
    })
  }

  return items
    .filter((item) => Number.isFinite(Date.parse(item.occurredAt)))
    .sort((left, right) => Date.parse(right.occurredAt) - Date.parse(left.occurredAt))
    .slice(0, Math.max(0, input.limit ?? 8))
}

export function buildPersonalBaseline(input: {
  signal: SignalKey
  unit: string
  method: string | null
  points: Array<{ dateKey: string; value: number | null }>
  calculatedAt?: string
}): PersonalBaseline {
  const values = input.points
    .filter((point) => /^\d{4}-\d{2}-\d{2}$/.test(point.dateKey) && typeof point.value === "number" && Number.isFinite(point.value))
    .sort((a, b) => a.dateKey.localeCompare(b.dateKey))
    .slice(-28)
    .map((point) => point.value as number)
  const center = values.length ? median(values) : null
  const deviations = center === null ? [] : values.map((value) => Math.abs(value - center))
  const mad = deviations.length ? median(deviations) : null
  const robustSpread = center === null || mad === null ? null : Math.max(Math.abs(center) * 0.01, mad * 1.4826)
  const status: PersonalBaseline["status"] = values.length < 7 ? "insufficient" : values.length < 28 ? "personalizing" : "ready"

  return {
    signal: input.signal,
    unit: input.unit,
    method: input.method,
    windowDays: 28,
    sampleCount: values.length,
    center,
    normalLow: center === null || robustSpread === null ? null : round(center - robustSpread),
    normalHigh: center === null || robustSpread === null ? null : round(center + robustSpread),
    status,
    calculatedAt: input.calculatedAt ?? new Date().toISOString(),
    version: "v47.1",
  }
}

export function buildWeeklyReview(input: {
  periodStart: string
  periodEnd: string
  nutritionDays: number
  proteinTargetDays: number
  workoutsCompleted: number
  workoutsPlanned: number
  checkInDays: number
  eligibleDays: number
  generatedAt?: string
}): WeeklyReview {
  const eligibleDays = Math.max(1, Math.round(input.eligibleDays))
  const coverage = unitInterval((Math.min(input.nutritionDays, eligibleDays) + Math.min(input.checkInDays, eligibleDays)) / (eligibleDays * 2))
  const insufficientData = coverage < 0.5
  const insights: WeeklyReviewInsight[] = []

  if (!insufficientData) {
    if (input.nutritionDays > 0 && input.proteinTargetDays / input.nutritionDays >= 0.7) {
      insights.push({ key: "weeklyProteinConsistency", direction: "positive", evidence: [{ metric: "protein_target_days", value: input.proteinTargetDays, denominator: input.nutritionDays }] })
    }
    if (input.workoutsPlanned > 0 && input.workoutsCompleted / input.workoutsPlanned < 0.6) {
      insights.push({ key: "weeklyTrainingGap", direction: "attention", evidence: [{ metric: "workouts_completed", value: input.workoutsCompleted, denominator: input.workoutsPlanned }] })
    }
  }

  const focus: WeeklyReview["focus"] = insufficientData
    ? "build_data"
    : input.nutritionDays < 4
      ? "nutrition"
      : input.workoutsPlanned > 0 && input.workoutsCompleted / input.workoutsPlanned < 0.6
        ? "training"
        : input.checkInDays < 4
          ? "recovery"
          : "consistency"

  return {
    periodStart: input.periodStart,
    periodEnd: input.periodEnd,
    coverage: round(coverage),
    insufficientData,
    focus,
    headlineKey: insufficientData ? "weeklyBuildData" : insights[0]?.key ?? "weeklyKeepConsistency",
    insights,
    generatedAt: input.generatedAt ?? new Date().toISOString(),
    version: "v47.1",
  }
}

function median(values: number[]) {
  const sorted = [...values].sort((a, b) => a - b)
  const midpoint = Math.floor(sorted.length / 2)
  return sorted.length % 2 ? sorted[midpoint] : (sorted[midpoint - 1] + sorted[midpoint]) / 2
}

function recommendationActivityFingerprint(recommendation: RankedRecommendation) {
  return JSON.stringify({
    category: recommendation.category,
    titleKey: recommendation.titleKey,
    summaryKey: recommendation.summaryKey,
    route: recommendation.primaryAction.route,
    evidence: recommendation.evidence.map(({ signal, value, unit, direction, source }) => ({ signal, value, unit, direction, source })),
    missingSignals: [...recommendation.missingSignals].sort(),
  })
}

function adjustmentAction(area: PlanAdjustment["area"]): RecommendationAction {
  const nutrition = area === "calories" || area === "protein"
  const route = nutrition ? "/nutrition" : area === "mobility" ? "/recovery" : "/workouts"
  return {
    id: nutrition ? "open_nutrition" : area === "mobility" ? "open_recovery" : "open_training",
    route,
    labelKey: nutrition ? "openNutrition" : area === "mobility" ? "openRecovery" : "openTraining",
    requiresConfirmation: false,
  }
}

function round(value: number) {
  return Math.round(value * 100) / 100
}
