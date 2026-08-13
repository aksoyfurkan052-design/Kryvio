import {
  confidenceView,
  createReadinessView,
  formatMetric,
  formatNumber,
  formatRelativeAge,
  formatTime,
  hourAt,
  localizedWorkoutName,
  normalizeRecommendationCandidate,
  type DashboardViewModel,
  type HealthSignalState,
  type IntelligenceActivityItem,
  type ProductLocale,
  type ProductTruthSnapshot,
  type RankedRecommendation,
  type RecommendationEvidence,
  type TrustConfidenceLevel,
  type WorkoutDisplayMetadata,
} from "@kryvio/core"
import { dailyCopy, type DayPeriod } from "./daily-copy"
import { buildReadinessMeterView, type ReadinessMeterViewModel } from "./readiness-meter"
import { prioritizeTodaySignals } from "./signal-priority"

export const MORNING_BRIEFING_VERSION = "part5-v1"

export interface BriefingReceipt {
  briefingVersion: string
  dayKey: string
  recommendationVersion: string
  viewedAt: string | null
  skippedAt: string | null
  questionDismissedAt: string | null
}

export type BriefingLaunchReason = "automatic" | "notification" | "explicit"
export type BriefingPresentationMode = "full" | "compact" | "update"

export interface DailyDecisionViewModel {
  source: "product_truth" | "repair_state"
  recommendationId: string | null
  recommendationVersion: string
  category: RankedRecommendation["category"] | "data"
  title: string
  reason: string
  actionLabel: string
  route: string
  generatedAt: string | null
}

export interface CanonicalCoachContextRef {
  dayKey: string
  decisionId: string | null
  decisionVersion: string
  decisionConfidence: TrustConfidenceLevel
  readinessScore: number | null
  readinessRange: { low: number; high: number } | null
  readinessConfidence: TrustConfidenceLevel
  missingEvidenceKeys: string[]
  trainingStatus: "none" | "planned" | "active" | "completed"
  nutritionRemaining: { calories: number; protein: number }
  planAdjustmentPrepared: boolean
}

export type ReadinessSummaryViewModel = ReadinessMeterViewModel

export interface EvidenceRowViewModel {
  key: string
  label: string
  value: string
  detail: string
  status: "supporting" | "limiting" | "neutral" | "missing"
  repairAction: HealthSignalState["repairAction"]
}

export interface DecisionEvidenceViewModel {
  recommendationId: string | null
  recommendationVersion: string
  category: DailyDecisionViewModel["category"]
  title: string
  reason: string
  confidence: TrustConfidenceLevel
  confidenceLabel: string
  generatedAt: string
  evidence: EvidenceRowViewModel[]
  unused: EvidenceRowViewModel[]
  missing: EvidenceRowViewModel[]
  permissionAttention: number
  availableSignals: number
  usedSignals: number
}

export interface DailyPlanRowViewModel {
  id: "nutrition" | "training" | "checkin" | "supplements"
  label: string
  status: string
  detail: string | null
  route: string
  tone: "neutral" | "current" | "attention"
}

export interface SignalViewModel {
  key: HealthSignalState["key"]
  label: string
  value: string
  status: string
  freshness: string
  source: string | null
  repairAction: HealthSignalState["repairAction"]
}

export interface PreparedActivityViewModel {
  id: string
  title: string
  detail: string
  occurredAt: string
  route: string | null
  reopensBriefing: boolean
}

export interface BriefingPreparationStepViewModel {
  id: "health" | "recovery" | "checkin" | "nutrition" | "training" | "decision"
  label: string
  state: "complete" | "attention"
  detail: string | null
}

export interface DailyIntelligenceViewModel {
  locale: ProductLocale
  dayKey: string
  period: DayPeriod
  greeting: string
  coachContextRef: CanonicalCoachContextRef
  decision: DailyDecisionViewModel
  readiness: ReadinessSummaryViewModel
  recoveryHero: RecoveryHeroViewModel
  evidence: DecisionEvidenceViewModel
  recoveryDrivers: EvidenceRowViewModel[]
  dailyPlan: DailyPlanRowViewModel[]
  primarySignals: SignalViewModel[]
  secondarySignals: SignalViewModel[]
  prepared: PreparedActivityViewModel[]
  preparationSteps: BriefingPreparationStepViewModel[]
  briefingQuestion: { title: string; body: string; route: string } | null
  adaptiveExperience: boolean
  lastUpdatedAt: string
}

export interface RecoveryHeroViewModel {
  recommendationTitle: string
  recommendationReason: string
  actionLabel: string | null
  route: string | null
  usesDailyDecision: boolean
}

export interface BuildDailyIntelligenceInput {
  truth: ProductTruthSnapshot
  presentationLocale?: ProductLocale
  dashboard?: DashboardViewModel | null
  workoutTemplates?: WorkoutDisplayMetadata[]
  workoutDisplayLocale?: ProductLocale
  supplements?: { completed: number; total: number }
  intelligenceActivity?: IntelligenceActivityItem[]
  now?: Date | string | number
  questionDismissed?: boolean
}

export function recommendationVersion(recommendation: RankedRecommendation | null | undefined) {
  if (!recommendation) return "none"
  return [recommendation.id, recommendation.ruleVersion, recommendation.modelVersion ?? "rules", recommendation.generatedAt].join(":")
}

export function parseBriefingReceipt(value: unknown): BriefingReceipt | null {
  if (typeof value !== "string" || !value) return null
  try {
    const parsed = JSON.parse(value) as Partial<BriefingReceipt>
    if (parsed.briefingVersion !== MORNING_BRIEFING_VERSION || typeof parsed.dayKey !== "string" || typeof parsed.recommendationVersion !== "string") return null
    return {
      briefingVersion: parsed.briefingVersion,
      dayKey: parsed.dayKey,
      recommendationVersion: parsed.recommendationVersion,
      viewedAt: typeof parsed.viewedAt === "string" ? parsed.viewedAt : null,
      skippedAt: typeof parsed.skippedAt === "string" ? parsed.skippedAt : null,
      questionDismissedAt: typeof parsed.questionDismissedAt === "string" ? parsed.questionDismissedAt : null,
    }
  } catch {
    return null
  }
}

export function createBriefingReceipt(input: {
  dayKey: string
  recommendationVersion: string
  action: "viewed" | "skipped" | "question_dismissed"
  now?: Date | string | number
  previous?: BriefingReceipt | null
}): BriefingReceipt {
  const timestamp = new Date(input.now ?? Date.now()).toISOString()
  const sameVersion = input.previous?.briefingVersion === MORNING_BRIEFING_VERSION
    && input.previous.dayKey === input.dayKey
    && input.previous.recommendationVersion === input.recommendationVersion
  const previous = sameVersion ? input.previous : null
  return {
    briefingVersion: MORNING_BRIEFING_VERSION,
    dayKey: input.dayKey,
    recommendationVersion: input.recommendationVersion,
    viewedAt: input.action === "viewed" ? timestamp : previous?.viewedAt ?? null,
    skippedAt: input.action === "skipped" ? timestamp : previous?.skippedAt ?? null,
    questionDismissedAt: input.action === "question_dismissed" ? timestamp : previous?.questionDismissedAt ?? null,
  }
}

export function resolveBriefingPresentationMode(input: {
  dayKey: string
  receipt: BriefingReceipt | null
  significantPreparation: boolean
}): BriefingPresentationMode {
  if (input.significantPreparation) return "update"
  const seenToday = input.receipt?.briefingVersion === MORNING_BRIEFING_VERSION
    && input.receipt.dayKey === input.dayKey
    && Boolean(input.receipt.viewedAt || input.receipt.skippedAt)
  return seenToday ? "compact" : "full"
}

export function shouldPresentBriefing(input: {
  reason: BriefingLaunchReason
  enabled: boolean
  dayKey: string
  recommendationVersion: string
  receipt: BriefingReceipt | null
  activeWorkout?: boolean
  blockingOverlay?: boolean
  significantPreparation?: boolean
}) {
  if (input.activeWorkout || input.blockingOverlay) return false
  if (input.reason === "explicit" || input.reason === "notification") return true
  if (!input.enabled) return false
  if (!input.receipt || input.receipt.briefingVersion !== MORNING_BRIEFING_VERSION || input.receipt.dayKey !== input.dayKey) return true
  if (input.receipt.recommendationVersion !== input.recommendationVersion) return Boolean(input.significantPreparation)
  return false
}

export function hasUnseenBriefingPreparation(items: PreparedActivityViewModel[], receipt: BriefingReceipt | null) {
  const reopeningItems = items.filter((item) => item.reopensBriefing)
  if (!reopeningItems.length) return false
  const lastSeenAt = [receipt?.viewedAt, receipt?.skippedAt].filter((value): value is string => Boolean(value)).sort().at(-1)
  if (!lastSeenAt) return true
  const lastSeen = Date.parse(lastSeenAt)
  if (!Number.isFinite(lastSeen)) return true
  return reopeningItems.some((item) => {
    const occurredAt = Date.parse(item.occurredAt)
    return Number.isFinite(occurredAt) && occurredAt > lastSeen
  })
}

export function buildDailyIntelligenceView(input: BuildDailyIntelligenceInput): DailyIntelligenceViewModel {
  const { truth } = input
  const locale = input.presentationLocale ?? truth.locale
  const workoutDisplayLocale = input.workoutDisplayLocale ?? locale
  const c = dailyCopy(locale)
  const now = input.now ?? truth.lastUpdatedAt
  const period = dayPeriod(now, truth.dayContext.timeZone)
  const firstName = firstNameFromDisplayName(truth.currentUser.displayName)
  const recommendation = truth.recommendation ? normalizeRecommendationCandidate(truth.recommendation) as RankedRecommendation : null
  const readiness = createReadinessView(truth.readiness)
  const confidence = recommendation
    ? confidenceView(recommendation.confidence, {
        context: "adaptive",
        coverage: readiness.coverage,
        freshness: readiness.freshness,
        insufficientData: readiness.insufficientData,
      })
    : readiness.confidence
  const decision = buildDecision(locale, truth, recommendation)
  const decisionEvidence = buildEvidence(locale, truth, recommendation, decision, confidence.level)
  const readinessView = buildReadinessMeterView({
    readiness,
    locale,
    confidence: confidence.level,
    updatedAt: truth.lastUpdatedAt,
  })
  const priority = prioritizeTodaySignals(truth.importantSignals, 3, recommendation)
  const adaptiveExperience = truth.capabilities.recommendationEvidence
  const questionAvailable = !truth.currentCheckin
    && !input.questionDismissed
    && (truth.capabilities.bodyCheckIn || recommendation?.primaryAction.route.includes("checkin"))

  const coachContextRef = buildCanonicalCoachContextRef({
    truth,
    dashboard: input.dashboard,
    recommendation,
    decision,
    decisionConfidence: confidence.level,
    readiness: readinessView,
  })

  return {
    locale,
    dayKey: truth.dayContext.dayKey,
    period,
    greeting: c.greetings[period](firstName),
    coachContextRef,
    decision,
    readiness: readinessView,
    recoveryHero: buildRecoveryHeroView(locale, decision, readinessView),
    evidence: decisionEvidence,
    recoveryDrivers: buildRecoveryDrivers(locale, truth),
    dailyPlan: buildDailyPlan(workoutDisplayLocale, truth, input.dashboard, input.workoutTemplates, input.supplements),
    primarySignals: priority.primary.map((signal) => signalView(locale, signal)),
    secondarySignals: priority.secondary.map((signal) => signalView(locale, signal)),
    prepared: adaptiveExperience ? buildPrepared(locale, truth, input.intelligenceActivity ?? []) : [],
    preparationSteps: buildPreparationSteps(locale, truth, input.dashboard),
    briefingQuestion: questionAvailable ? { title: c.briefingQuestion, body: c.briefingQuestionBody, route: "/recovery?checkin=1" } : null,
    adaptiveExperience,
    lastUpdatedAt: truth.lastUpdatedAt,
  }
}

function buildCanonicalCoachContextRef(input: {
  truth: ProductTruthSnapshot
  dashboard?: DashboardViewModel | null
  recommendation: RankedRecommendation | null
  decision: DailyDecisionViewModel
  decisionConfidence: TrustConfidenceLevel
  readiness: ReadinessSummaryViewModel
}): CanonicalCoachContextRef {
  const activeStatus = String(input.truth.currentWorkout?.status ?? "")
  const trainingStatus: CanonicalCoachContextRef["trainingStatus"] = activeStatus === "active" || activeStatus === "paused"
    ? "active"
    : input.dashboard?.habits.trainingCompleted
      ? "completed"
      : input.dashboard?.nextWorkout || input.recommendation?.category === "training"
        ? "planned"
        : "none"
  const healthMissing = input.truth.importantSignals
    .filter((signal) => ["sleep", "hrv", "restingHeartRate"].includes(signal.key) && signal.status !== "current" && signal.status !== "stale")
    .map((signal) => signal.key)
  const missingEvidenceKeys = [...new Set([
    ...(input.recommendation?.missingSignals ?? []),
    ...(input.truth.readiness?.missingSignals ?? []),
    ...healthMissing,
  ])].sort()

  return {
    dayKey: input.truth.dayContext.dayKey,
    decisionId: input.decision.recommendationId,
    decisionVersion: input.decision.recommendationVersion,
    decisionConfidence: input.decisionConfidence,
    readinessScore: input.readiness.score,
    readinessRange: input.readiness.rangeMin === null || input.readiness.rangeMax === null
      ? null
      : { low: input.readiness.rangeMin, high: input.readiness.rangeMax },
    readinessConfidence: input.readiness.confidence,
    missingEvidenceKeys,
    trainingStatus,
    nutritionRemaining: {
      calories: Math.max(0, Math.round(input.truth.nutritionToday.remaining.calories)),
      protein: Math.max(0, Math.round(input.truth.nutritionToday.remaining.protein)),
    },
    planAdjustmentPrepared: input.truth.planAdjustments.length > 0,
  }
}

function buildRecoveryHeroView(locale: ProductLocale, decision: DailyDecisionViewModel, readiness: ReadinessSummaryViewModel): RecoveryHeroViewModel {
  const decisionAppliesToRecovery = decision.category === "recovery"
    || decision.category === "training"
    || decision.category === "data"
    || decision.category === "safety"
  const recoveryAction = dailyCopy(locale).recoveryActions[readiness.visualZone]

  return {
    recommendationTitle: decisionAppliesToRecovery ? decision.title : recoveryAction,
    recommendationReason: decisionAppliesToRecovery ? decision.reason : readiness.guidance,
    actionLabel: decisionAppliesToRecovery ? decision.actionLabel : null,
    route: decisionAppliesToRecovery ? decision.route : null,
    usesDailyDecision: decisionAppliesToRecovery,
  }
}

function buildRecoveryDrivers(locale: ProductLocale, truth: ProductTruthSnapshot): EvidenceRowViewModel[] {
  const byKey = new Map(truth.importantSignals.map((signal) => [signal.key, signal]))
  const orderedKeys: HealthSignalState["key"][] = ["sleep", "hrv", "restingHeartRate", "workouts"]

  return orderedKeys
    .map((key) => byKey.get(key))
    .filter((signal): signal is HealthSignalState => Boolean(signal))
    .map((signal) => recoveryDriverRow(locale, signal))
    .slice(0, 4)
}

function recoveryDriverRow(locale: ProductLocale, signal: HealthSignalState): EvidenceRowViewModel {
  const c = dailyCopy(locale)
  const missing = signal.status === "missing" || signal.status === "permission_required" || signal.status === "error"
  return {
    key: signal.key,
    label: signalLabel(locale, signal.key),
    value: formatHealthSignal(locale, signal),
    detail: [
      c.signalStatus[signal.status],
      signal.ageHours === null ? "" : formatRelativeAge(signal.ageHours, locale),
      signal.source ? evidenceSourceLabel(locale, signal.source) : "",
    ].filter(Boolean).join(" / "),
    status: missing ? "missing" : signal.status === "current" ? "supporting" : "neutral",
    repairAction: signal.repairAction,
  }
}

function dayPeriod(value: Date | string | number, timeZone: string): DayPeriod {
  const hour = hourAt(value, timeZone)
  return hour < 12 ? "morning" : hour < 18 ? "afternoon" : "evening"
}

function firstNameFromDisplayName(value: string | null) {
  return value?.trim().split(/\s+/)[0] ?? ""
}

function buildDecision(locale: ProductLocale, truth: ProductTruthSnapshot, recommendation: RankedRecommendation | null): DailyDecisionViewModel {
  const c = dailyCopy(locale)
  if (!recommendation) {
    const needsConnection = truth.connectionState.status === "missing" || truth.connectionState.status === "permission_required" || truth.connectionState.status === "error"
    return {
      source: "repair_state",
      recommendationId: null,
      recommendationVersion: "none",
      category: "data",
      title: c.noDecisionTitle,
      reason: c.noDecisionBody,
      actionLabel: c.checkData,
      route: needsConnection ? "/connect" : "/recovery?checkin=1",
      generatedAt: null,
    }
  }

  const { title, reason } = recommendationDecisionPresentation(locale, recommendation)

  return {
    source: "product_truth",
    recommendationId: recommendation.id,
    recommendationVersion: recommendationVersion(recommendation),
    category: recommendation.category,
    title,
    reason,
    actionLabel: decisionActionLabel(locale, recommendation.primaryAction.route, recommendation.category),
    route: recommendation.primaryAction.route,
    generatedAt: recommendation.generatedAt,
  }
}

export function recommendationDecisionPresentation(locale: ProductLocale, recommendation: RankedRecommendation) {
  const c = dailyCopy(locale)
  const protein = recommendation.evidence.find((item) => item.signal === "protein" && item.value !== null)
  const calories = recommendation.evidence.find((item) => item.signal === "calories" && item.value !== null)
  const title = decisionTitle(locale, recommendation, Boolean(protein), Boolean(calories))
  const reason = protein?.value !== null && protein
    ? c.decisionReasons.protein(formatMetric(Math.max(0, protein.value), "g", locale, { maximumFractionDigits: 0 }))
    : calories?.value !== null && calories
      ? c.decisionReasons.calories(formatMetric(Math.max(0, calories.value), "kcal", locale, { maximumFractionDigits: 0 }))
      : localizedRecommendationReason(locale, recommendation)
  return { title, reason }
}

function decisionTitle(locale: ProductLocale, recommendation: RankedRecommendation, hasProtein: boolean, hasCalories: boolean) {
  const c = dailyCopy(locale)
  if (recommendation.category === "nutrition") return hasProtein ? c.decisionTitles.protein : hasCalories ? c.decisionTitles.calories : c.decisionTitles.nutrition
  if (recommendation.category === "training") {
    if (recommendation.summaryKey === "reasonControlledTraining" || recommendation.summaryKey === "reasonSleepLow" || recommendation.summaryKey === "reasonStressHigh" || recommendation.summaryKey === "reasonSorenessHigh") return c.decisionTitles.trainingControlled
    if (recommendation.summaryKey === "reasonReadyProgress" || recommendation.summaryKey === "reasonSleepSupport") return c.decisionTitles.trainingReady
    return c.decisionTitles.training
  }
  if (recommendation.category === "recovery") return c.decisionTitles.recovery
  if (recommendation.category === "safety") return c.decisionTitles.safety
  if (recommendation.category === "data") return recommendation.primaryAction.route.startsWith("/connect") ? c.decisionTitles.connect : c.decisionTitles.checkin
  return c.decisionTitles.routine
}

function decisionActionLabel(locale: ProductLocale, route: string, category: RankedRecommendation["category"]) {
  const actions = dailyCopy(locale).actions
  if (route.startsWith("/nutrition")) return actions.nutrition
  if (route.startsWith("/workouts")) return actions.training
  if (route.startsWith("/connect")) return actions.connect
  if (route.includes("checkin")) return actions.checkin
  if (route.startsWith("/recovery")) return actions.recovery
  return category === "nutrition" ? actions.nutrition : category === "training" ? actions.training : category === "recovery" ? actions.recovery : actions.routine
}

function localizedRecommendationReason(locale: ProductLocale, recommendation: RankedRecommendation) {
  const reasons: Record<ProductLocale, Record<string, string>> = {
    en: {
      reasonSleepSupport: "Your sleep supports today's plan.",
      reasonSleepLow: "Limited sleep points to a controlled day.",
      reasonStressHigh: "Your check-in shows elevated stress.",
      reasonStressStable: "Your reported stress is in the middle range.",
      reasonSorenessHigh: "High soreness limits today's load.",
      reasonCheckInMissing: "A short check-in closes the most important data gap.",
      reasonRecoveryPriority: "Recovery and mobility take priority today.",
      reasonNutritionGap: "Your remaining target is the next useful nutrition action.",
      reasonReadyProgress: "The available signals support controlled progression.",
      reasonControlledTraining: "Controlled training fits better than maximum load today.",
      decisionEvidenceSummary: "This decision uses the verified signals currently available.",
    },
    de: {
      reasonSleepSupport: "Dein Schlaf unterstützt den heutigen Plan.",
      reasonSleepLow: "Wenig Schlaf spricht heute für eine kontrollierte Belastung.",
      reasonStressHigh: "Dein Check-in zeigt erhöhten Stress.",
      reasonStressStable: "Dein gemeldeter Stress liegt im mittleren Bereich.",
      reasonSorenessHigh: "Starker Muskelkater begrenzt heute die Belastung.",
      reasonCheckInMissing: "Ein kurzer Check-in schließt die wichtigste Datenlücke.",
      reasonRecoveryPriority: "Erholung und Mobility haben heute Vorrang.",
      reasonNutritionGap: "Dein verbleibendes Ziel ist der nächste sinnvolle Ernährungsschritt.",
      reasonReadyProgress: "Die verfügbaren Signale erlauben kontrollierten Fortschritt.",
      reasonControlledTraining: "Kontrolliertes Training passt heute besser als maximale Belastung.",
      decisionEvidenceSummary: "Diese Entscheidung verwendet die aktuell verfügbaren, verifizierten Signale.",
    },
    tr: {
      reasonSleepSupport: "Uykun bugünkü planı destekliyor.",
      reasonSleepLow: "Sınırlı uyku bugün kontrollü bir yüke işaret ediyor.",
      reasonStressHigh: "Check-in yüksek stres gösteriyor.",
      reasonStressStable: "Bildirdiğin stres orta aralıkta.",
      reasonSorenessHigh: "Yüksek kas ağrısı bugünkü yükü sınırlıyor.",
      reasonCheckInMissing: "Kısa bir check-in en önemli veri boşluğunu kapatır.",
      reasonRecoveryPriority: "Bugün toparlanma ve mobility öncelikli.",
      reasonNutritionGap: "Kalan hedefin sıradaki anlamlı beslenme adımı.",
      reasonReadyProgress: "Mevcut sinyaller kontrollü ilerlemeyi destekliyor.",
      reasonControlledTraining: "Bugün kontrollü antrenman maksimum yükten daha uygun.",
      decisionEvidenceSummary: "Bu karar güncel doğrulanmış sinyalleri kullanır.",
    },
  }
  return reasons[locale][recommendation.summaryKey] ?? reasons[locale].decisionEvidenceSummary
}

function buildEvidence(locale: ProductLocale, truth: ProductTruthSnapshot, recommendation: RankedRecommendation | null, decision: DailyDecisionViewModel, confidence: TrustConfidenceLevel): DecisionEvidenceViewModel {
  const c = dailyCopy(locale)
  const healthByKey = new Map(truth.importantSignals.map((signal) => [signal.key, signal]))
  const evidence = recommendation?.evidence.map((item) => evidenceRow(locale, item, healthByKey.get(item.signal as HealthSignalState["key"]))) ?? []
  const missing = (recommendation?.missingSignals ?? []).map((key) => {
    const health = healthByKey.get(key as HealthSignalState["key"])
    return {
      key,
      label: signalLabel(locale, key),
      value: c.signalStatus[health?.status ?? "missing"],
      detail: health?.source ? evidenceSourceLabel(locale, health.source) : "",
      status: "missing" as const,
      repairAction: health?.repairAction ?? (key === "sleep" || key === "hrv" || key === "restingHeartRate" ? "connect_health" : null),
    }
  })
  const canonicalKeys = new Set([...evidence, ...missing].map((row) => row.key))
  const unused = recommendation && evidence.length > 0
    ? truth.importantSignals
        .filter((signal) => !canonicalKeys.has(signal.key) && (signal.status === "current" || signal.status === "stale"))
        .map((signal) => unusedEvidenceRow(locale, signal))
        .slice(0, 3)
    : []
  return {
    recommendationId: decision.recommendationId,
    recommendationVersion: decision.recommendationVersion,
    category: decision.category,
    title: decision.title,
    reason: decision.reason,
    confidence,
    confidenceLabel: c.confidenceLevels[confidence],
    generatedAt: decision.generatedAt ? formatTime(decision.generatedAt, locale) : formatTime(truth.lastUpdatedAt, locale),
    evidence,
    unused,
    missing,
    permissionAttention: truth.connectionState.permissionRequiredSignals,
    availableSignals: truth.connectionState.currentSignals + truth.connectionState.staleSignals,
    usedSignals: evidence.length,
  }
}

function evidenceRow(locale: ProductLocale, evidence: RecommendationEvidence, health?: HealthSignalState): EvidenceRowViewModel {
  return {
    key: evidence.signal,
    label: signalLabel(locale, evidence.signal),
    value: evidenceValue(locale, evidence),
    detail: [health ? dailyCopy(locale).signalStatus[health.status] : "", health?.ageHours ? formatRelativeAge(health.ageHours, locale) : "", evidenceSourceLabel(locale, health?.source ?? evidence.source)].filter(Boolean).join(" · "),
    status: evidence.direction,
    repairAction: health?.repairAction ?? null,
  }
}

function unusedEvidenceRow(locale: ProductLocale, signal: HealthSignalState): EvidenceRowViewModel {
  const c = dailyCopy(locale)
  return {
    key: signal.key,
    label: signalLabel(locale, signal.key),
    value: formatHealthSignal(locale, signal),
    detail: [
      c.signalStatus[signal.status],
      signal.ageHours === null ? "" : formatRelativeAge(signal.ageHours, locale),
      signal.source ? evidenceSourceLabel(locale, signal.source) : "",
    ].filter(Boolean).join(" / "),
    status: "neutral",
    repairAction: null,
  }
}

function evidenceValue(locale: ProductLocale, evidence: RecommendationEvidence) {
  if (evidence.value === null) return dailyCopy(locale).signalStatus.missing
  if (evidence.signal === "sleep") return formatSleepDuration(evidence.value, locale)
  if (evidence.signal === "hrv") return formatMetric(evidence.value, "ms", locale)
  if (evidence.signal === "restingHeartRate") return formatMetric(evidence.value, "bpm", locale, { maximumFractionDigits: 0 })
  if (evidence.signal === "steps") return formatMetric(evidence.value, "steps", locale, { maximumFractionDigits: 0 })
  if (evidence.signal === "activeEnergy" || evidence.signal === "calories") return formatMetric(evidence.value, "kcal", locale, { maximumFractionDigits: 0 })
  if (evidence.signal === "weight") return formatMetric(evidence.value, "kg", locale, { maximumFractionDigits: 1 })
  if (evidence.signal === "protein") return formatMetric(evidence.value, "g", locale, { maximumFractionDigits: 0 })
  return formatNumber(evidence.value, locale, { maximumFractionDigits: 1 })
}

function buildDailyPlan(locale: ProductLocale, truth: ProductTruthSnapshot, dashboard?: DashboardViewModel | null, workoutTemplates?: WorkoutDisplayMetadata[], supplements?: { completed: number; total: number }): DailyPlanRowViewModel[] {
  const c = dailyCopy(locale)
  const rows: DailyPlanRowViewModel[] = []
  const nutrition = truth.nutritionToday
  const proteinRemaining = Math.max(0, nutrition.remaining.protein)
  const caloriesRemaining = Math.max(0, nutrition.remaining.calories)
  rows.push({
    id: "nutrition",
    label: c.plan.nutrition,
    status: nutrition.targets.protein > 0 && proteinRemaining > 0
      ? c.planStatus.proteinRemaining(formatMetric(proteinRemaining, "g", locale, { maximumFractionDigits: 0 }))
      : nutrition.targets.calories > 0 && caloriesRemaining > 0
        ? c.planStatus.caloriesRemaining(formatMetric(caloriesRemaining, "kcal", locale, { maximumFractionDigits: 0 }))
        : nutrition.consumed.calories > 0 ? c.planStatus.nutritionReady : c.planStatus.noMeal,
    detail: null,
    route: "/nutrition",
    tone: nutrition.consumed.calories > 0 ? "current" : "attention",
  })
  const adjustmentCount = truth.planAdjustments.filter((item) => item.area === "workout_volume" || item.area === "workout_intensity" || item.area === "exercise" || item.area === "mobility").length
  const nextWorkout = dashboard?.nextWorkout
  const nextTemplate = nextWorkout
    ? workoutTemplates?.find((template) => String(template.id ?? "") === nextWorkout.id)
    : null
  const workoutDisplaySource = truth.currentWorkout ?? nextTemplate ?? nextWorkout
  const workoutName = workoutDisplaySource ? localizedWorkoutName(workoutDisplaySource, locale) : null
  rows.push({
    id: "training",
    label: c.plan.training,
    status: workoutName ?? c.planStatus.workoutMissing,
    detail: adjustmentCount ? c.planStatus.adjustmentCount(adjustmentCount) : truth.currentWorkout ? c.planStatus.workoutActive : dashboard?.nextWorkout ? c.planStatus.workoutOpen : null,
    route: "/workouts",
    tone: adjustmentCount ? "attention" : truth.currentWorkout ? "current" : "neutral",
  })
  if (truth.capabilities.bodyCheckIn || truth.currentCheckin) {
    rows.push({
      id: "checkin",
      label: c.plan.checkin,
      status: truth.currentCheckin ? c.planStatus.checkinDone : c.planStatus.checkinOpen,
      detail: null,
      route: "/recovery?checkin=1",
      tone: truth.currentCheckin ? "current" : "attention",
    })
  }
  if (truth.capabilities.supplements) {
    const completed = Math.max(0, supplements?.completed ?? 0)
    const total = Math.max(0, supplements?.total ?? 0)
    rows.push({
      id: "supplements",
      label: c.plan.supplements,
      status: total ? c.planStatus.supplements(completed, total) : c.planStatus.supplementsEmpty,
      detail: null,
      route: "/supplements",
      tone: total > 0 && completed < total ? "attention" : "neutral",
    })
  }
  return rows
}

function signalView(locale: ProductLocale, signal: HealthSignalState): SignalViewModel {
  const c = dailyCopy(locale)
  return {
    key: signal.key,
    label: c.signalNames[signal.key],
    value: signal.value === null ? c.signalStatus[signal.status] : formatHealthSignal(locale, signal),
    status: c.signalStatus[signal.status],
    freshness: signal.status === "stale" && signal.ageHours !== null ? formatRelativeAge(signal.ageHours, locale) : c.signalStatus[signal.status],
    source: signal.source ? evidenceSourceLabel(locale, signal.source) : null,
    repairAction: signal.repairAction,
  }
}

function formatHealthSignal(locale: ProductLocale, signal: HealthSignalState) {
  if (signal.value === null) return dailyCopy(locale).signalStatus[signal.status]
  if (signal.key === "sleep") return formatSleepDuration(signal.value, locale)
  if (signal.unit === "sessions") return formatNumber(signal.value, locale, { maximumFractionDigits: 0 })
  return formatMetric(signal.value, signal.unit, locale, { maximumFractionDigits: signal.unit === "kg" || signal.unit === "ms" ? 1 : 0 })
}

function formatSleepDuration(totalMinutes: number, locale: ProductLocale) {
  const rounded = Math.max(0, Math.round(totalMinutes))
  const hours = Math.floor(rounded / 60)
  const minutes = rounded % 60
  const numberLocale = locale === "de" ? "de-DE" : locale === "tr" ? "tr-TR" : "en-US"
  const parts = []
  if (hours) parts.push(new Intl.NumberFormat(numberLocale, { style: "unit", unit: "hour", unitDisplay: "short", maximumFractionDigits: 0 }).format(hours))
  if (minutes || !hours) parts.push(new Intl.NumberFormat(numberLocale, { style: "unit", unit: "minute", unitDisplay: "short", maximumFractionDigits: 0 }).format(minutes))
  return parts.join(" ")
}

function buildPrepared(locale: ProductLocale, truth: ProductTruthSnapshot, activity: IntelligenceActivityItem[]): PreparedActivityViewModel[] {
  const c = dailyCopy(locale)
  const items: PreparedActivityViewModel[] = []
  if (truth.planAdjustments.length) {
    items.push({
      id: `adjustments:${truth.planAdjustments.map((item) => item.id).sort().join(":")}`,
      title: c.prepared.planAdjustment,
      detail: c.planStatus.adjustmentCount(truth.planAdjustments.length),
      occurredAt: truth.planAdjustments.map((item) => item.createdAt).sort().at(-1) ?? truth.lastUpdatedAt,
      route: truth.planAdjustments.some((item) => item.area === "calories" || item.area === "protein") ? "/nutrition" : "/workouts",
      reopensBriefing: true,
    })
  }
  for (const item of activity) {
    if (!withinDay(item.occurredAt, truth.dayContext.startAt, truth.dayContext.endAt)) continue
    if (item.kind === "plan_adjustment" && items.some((candidate) => candidate.id.startsWith("adjustments:") && candidate.id.includes(item.id.replace(/^adjustment:/, "")))) continue
    const title = preparedActivityTitle(locale, item)
    items.push({
      id: item.id,
      title,
      detail: item.kind === "recommendation" ? c.prepared.recommendation : title,
      occurredAt: item.occurredAt,
      route: item.action?.route ?? null,
      // Weekly review timestamps can be refreshed by a sync even when the
      // report itself did not change. Keep the activity visible without
      // reopening a briefing the user already saw or skipped.
      reopensBriefing: item.kind !== "weekly_review",
    })
  }
  return items.sort((left, right) => Date.parse(right.occurredAt) - Date.parse(left.occurredAt)).slice(0, 3)
}

function preparedActivityTitle(locale: ProductLocale, item: IntelligenceActivityItem) {
  const prepared = dailyCopy(locale).prepared
  if (item.kind === "plan_adjustment") return prepared.planAdjustment
  if (item.kind === "weekly_review") return prepared.weeklyReview
  if (item.trigger === "health_sync") return prepared.healthSync
  if (item.trigger === "check_in") return prepared.checkin
  if (item.trigger === "meal") return prepared.meal
  if (item.trigger === "workout") return prepared.workout
  if (item.trigger === "supplement") return prepared.supplement
  return prepared.recommendation
}

function withinDay(value: string, start: string, end: string) {
  const timestamp = Date.parse(value)
  return Number.isFinite(timestamp) && timestamp >= Date.parse(start) && timestamp < Date.parse(end)
}

function buildPreparationSteps(locale: ProductLocale, truth: ProductTruthSnapshot, dashboard?: DashboardViewModel | null): BriefingPreparationStepViewModel[] {
  const c = dailyCopy(locale)
  const steps: BriefingPreparationStepViewModel[] = []
  if (truth.connectionState.signalCount > 0 || truth.connectionState.sync.length > 0) {
    const status = truth.connectionState.status
    const detail = status === "partial" || status === "stale"
      ? c.staleTitle
      : status === "missing"
        ? c.signalStatus.missing
        : status === "permission_required"
          ? c.signalStatus.permission_required
          : status === "error"
            ? c.signalStatus.error
            : null
    steps.push({ id: "health", label: c.preparation.health, state: status === "current" ? "complete" : "attention", detail })
  }
  if (truth.readiness) {
    const needsAttention = truth.readiness.insufficientData || truth.readiness.freshness === "stale" || truth.readiness.freshness === "missing"
    const detail = truth.readiness.freshness === "stale"
      ? c.signalStatus.stale
      : needsAttention
        ? c.readinessMeter.moreDataRequired
        : null
    steps.push({ id: "recovery", label: c.preparation.recovery, state: needsAttention ? "attention" : "complete", detail })
  }
  if (truth.currentCheckin) steps.push({ id: "checkin", label: c.preparation.checkin, state: "complete", detail: null })
  if (truth.nutritionToday) steps.push({ id: "nutrition", label: c.preparation.nutrition, state: "complete", detail: null })
  if (truth.currentWorkout || dashboard?.nextWorkout) steps.push({ id: "training", label: c.preparation.training, state: "complete", detail: null })
  if (truth.recommendation) steps.push({ id: "decision", label: c.preparation.decision, state: "complete", detail: null })
  return steps
}

function signalLabel(locale: ProductLocale, key: string) {
  const c = dailyCopy(locale)
  const health = c.signalNames[key as HealthSignalState["key"]]
  if (health) return health
  const extra: Record<ProductLocale, Record<string, string>> = {
    en: { energy: "Energy", stress: "Stress", soreness: "Soreness", trainingLoad: "Training load", calories: "Calories", protein: "Protein" },
    de: { energy: "Energie", stress: "Stress", soreness: "Muskelkater", trainingLoad: "Trainingslast", calories: "Kalorien", protein: "Protein" },
    tr: { energy: "Enerji", stress: "Stres", soreness: "Kas ağrısı", trainingLoad: "Antrenman yükü", calories: "Kalori", protein: "Protein" },
  }
  return extra[locale][key] ?? key
}

function evidenceSourceLabel(locale: ProductLocale, source: string) {
  const normalized = source.trim().toLowerCase().replace(/[\s-]+/g, "_")
  const labels = dailyCopy(locale).sourceNames as Record<string, string>
  return labels[normalized] ?? source.replace(/[_-]+/g, " ").replace(/\b\w/g, (character) => character.toUpperCase())
}
