import type { FoodVisual, MealCoachFeedback, NutritionToday, NutritionTodayV4, NutrientAmounts, NutrientKey, NutrientProfile } from "./nutrition"
import type { SupportedLocale } from "./locale"
import type { BodyWeightEntry, EnergyExpenditureState } from "./expenditure"
import type { BmiSnapshot, BodyCompositionMeasurement, DerivedBodyComposition, EnergyModelSnapshot } from "./body-composition"
import type { AdaptiveTrainingPlan } from "./adaptive-training"
import type { TrainingProfile, TrainingSetupReceipt } from "./training-profile"
import type { AiQuotaSnapshot, ProductCapabilities } from "./entitlements"
import type { BillingCatalog } from "./billing"
import type { IntelligenceActivityItem, PersonalBaseline, PlanAdjustment, RankedRecommendation, WeeklyReview } from "./intelligence"
import type { DayContext } from "./day-key"

export type ProductLocale = SupportedLocale

export type AppRoute =
  | "today"
  | "nutrition"
  | "training"
  | "recovery"
  | "coach"
  | "community"
  | "devices"
  | "premium"
  | "profile"
  | "settings"

export type SyncPhase = "idle" | "syncing" | "current" | "offline" | "blocked" | "error"

export type SyncErrorCode =
  | "permission_required"
  | "provider_unavailable"
  | "network_unavailable"
  | "upgrade_required"
  | "stale_data"
  | "unknown"

export interface SyncStatus {
  phase: SyncPhase
  source: string
  permission: "not_requested" | "partial" | "granted" | "denied"
  lastSyncedAt?: string
  freshnessHours?: number
  errorCode?: SyncErrorCode
  pendingOperations: number
}

export interface CalibrationProgress {
  validDays: number
  personalizationDays: number
  fullBaselineDays: number
  personalized: boolean
  percent: number
  availableSignals: string[]
  confidence: number
}

export interface EntitlementSnapshot {
  plan: "free" | "pro" | "ultra"
  status: "inactive" | "pending" | "trialing" | "active" | "grace_period" | "past_due" | "on_hold" | "canceled" | "expired"
  cookbook: boolean
  deviceSync: boolean
  adaptiveMobility: boolean
  aiRecipes: boolean
}

export type BetaAccessStatus = "owner" | "invited" | "accepted" | "public" | "expired" | "denied"

export interface BetaAccess {
  granted: boolean
  status: BetaAccessStatus
  plan: "free" | "pro" | "ultra"
  source: "owner" | "invite" | "public" | "none"
  expiresAt?: string
  acceptedAt?: string
  mfaRequired?: boolean
  assuranceLevel?: "aal1" | "aal2"
}

export type BetaFeedbackCategory = "bug" | "idea" | "confusing" | "praise"

export interface BetaFeedback {
  id: string
  category: BetaFeedbackCategory
  message: string
  screenshotPath?: string
  platform: "web" | "android" | "ios"
  appVersion: string
  route: string
  locale: ProductLocale
  createdAt: string
}

export interface IntroState {
  version: string
  seenVersion: string | null
  reducedMotion: boolean
}

export interface ExerciseMedia {
  id: string
  exerciseName: string
  aliases: string[]
  status: "awaiting_footage" | "ready"
  videoUrl: string | null
  posterUrl: string | null
  objectPath: string
  durationSeconds: number
  cues: Record<ProductLocale, string[]>
}

export interface ScoreRange {
  low: number
  high: number
}

export interface RecoveryStateV2 {
  dateKey: string
  readiness: number | null
  readinessRange: ScoreRange | null
  forecastRange: ScoreRange | null
  confidence: number
  confidenceLevel: "low" | "medium" | "high"
  inputCoverage: number
  freshness: "current" | "aging" | "stale" | "missing"
  insufficientData: boolean
  band: "recovery" | "balanced" | "ready"
  baselineDays: number
  dataAgeHours: number | null
  reasons: string[]
  missingSignals: Array<"sleep" | "hrv" | "restingHeartRate" | "energy" | "stress" | "soreness">
  signalScores: Record<string, number>
}

export interface DailyDecisionV2 {
  id: string
  dateKey: string
  action: "nutrition" | "training" | "recovery"
  primaryAction: string
  route: string
  reasons: string[]
  alternatives: string[]
  confidence: number
  confidenceLevel: "low" | "medium" | "high"
  createdAt: string
}

export interface BetaReviewState {
  eligible: boolean
  day: number
  completed: boolean
}

export interface WeeklyReviewSnapshot {
  workouts: number
  mealsLogged: number
  checkIns: number
  consistency: number
  focus: "connect_health" | "check_in" | "nutrition" | "training" | "consistency"
}

export interface StarterState {
  required: boolean
  templateCreated: boolean
  nextAction: "connect_health" | "check_in" | "open_training" | "log_meal"
}

export interface BootstrapPayloadV2 {
  version: 2
  generatedAt: string
  profile: Record<string, unknown> | null
  settings: Record<string, unknown> | null
  entitlement: EntitlementSnapshot
  betaAccess: BetaAccess
  exerciseMedia: ExerciseMedia[]
  meals: Array<Record<string, unknown>>
  mealHistory: Array<Record<string, unknown>>
  templates: Array<Record<string, unknown>>
  workouts: Array<Record<string, unknown>>
  activeSession: Record<string, unknown> | null
  health: Record<string, unknown> | null
  healthHistory: Array<Record<string, unknown>>
  recovery: Record<string, unknown> | null
  recoveryHistory: Array<Record<string, unknown>>
  checkIn: Record<string, unknown> | null
  checkIns: Array<Record<string, unknown>>
  decision: Record<string, unknown> | null
  decisions: Array<Record<string, unknown>>
  device: Record<string, unknown> | null
  devices: Array<Record<string, unknown>>
  coachProposals: Array<Record<string, unknown>>
  weeklyReview: WeeklyReviewSnapshot
  betaReview: BetaReviewState
  starter: StarterState
}

export interface BootstrapPayloadV3 extends Omit<BootstrapPayloadV2, "version"> {
  version: 3
  nutritionToday: NutritionToday
  mealReviews: Array<Record<string, unknown>>
}

export type SupplementTemplateKey = "creatine" | "vitamin_d" | "protein_powder" | "custom"
export type SupplementLogStatus = "taken" | "skipped"
export type SupplementDoseUnit = "mg" | "g" | "mcg"

export interface SupplementRoutineDraft {
  id: string
  templateKey: SupplementTemplateKey
  name: string
  doseLabel: string
  doseAmount: number | null
  doseUnit: SupplementDoseUnit
  reminderTime: string
  reminderEnabled: boolean
  active: boolean
}

export interface SupplementRoutine extends SupplementRoutineDraft {
  timezone: string
  sortOrder: number
  createdAt: string
  updatedAt: string
}

export interface SupplementLog {
  id: string
  routineId: string
  dateKey: string
  status: SupplementLogStatus
  actedAt: string
  timezone: string
}

export interface SupplementToday {
  routine: SupplementRoutine
  log: SupplementLog | null
}

export interface OnboardingCalibrationSnapshot {
  version: number
  completedAt: string | null
  phasesCompleted: number
  healthDataConsent: boolean
  healthDataConsentVersion: string | null
  healthDataConsentedAt: string | null
  healthDataConsentWithdrawnAt: string | null
  wearableDataConsent?: boolean
  wearableDataConsentVersion?: string | null
  wearableDataConsentedAt?: string | null
  wearableDataConsentWithdrawnAt?: string | null
}

export interface HealthConsentSnapshot {
  granted: boolean
  version: string | null
  consentedAt: string | null
  withdrawnAt: string | null
}

export interface OnboardingCompletion {
  completed: true
  templateCreated: boolean
  targets: Record<"calories" | "protein" | "carbs" | "fat", number>
  supplementCount: number
}

export interface BootstrapPayloadV4 extends Omit<BootstrapPayloadV3, "version" | "nutritionToday"> {
  version: 4
  nutritionToday: NutritionTodayV4
  onboarding: OnboardingCalibrationSnapshot | null
  supplements: SupplementRoutine[]
  supplementToday: SupplementToday[]
}

export interface BootstrapPayloadV5 extends Omit<BootstrapPayloadV4, "version"> {
  version: 5
  healthConsent: HealthConsentSnapshot
  wearableConsent: HealthConsentSnapshot
  weightHistory: BodyWeightEntry[]
  energyExpenditure: EnergyExpenditureState | null
  activeEnergyFuel: { currentKcal: number; capKcal: 600; source: "health" | "none" }
}

export type AnalyticsRange = "7d" | "30d" | "90d"
export type TrendMetric = "weight" | "expenditure" | "sleep" | "hrv" | "restingHeartRate" | "readiness" | "trainingLoad"

export interface TrendPoint {
  dateKey: string
  value: number | null
  complete: boolean
}

export interface TrendSeries {
  metric: TrendMetric
  unit: "kg" | "kcal" | "min" | "ms" | "bpm" | "score" | "load"
  points: TrendPoint[]
  current: number | null
  previous: number | null
  delta: number | null
  coverage: number
  status: "ready" | "partial" | "empty"
}

export type HealthSignalStatus = "current" | "stale" | "missing" | "permission_required" | "error"

export interface HealthSignalState {
  key: "sleep" | "hrv" | "restingHeartRate" | "steps" | "activeEnergy" | "weight" | "workouts"
  status: HealthSignalStatus
  value: number | null
  unit: "min" | "ms" | "bpm" | "steps" | "kcal" | "kg" | "sessions"
  source: string | null
  updatedAt: string | null
  ageHours: number | null
  repairAction: "connect_health" | "grant_permission" | "sync_now" | "add_weight" | null
}

export interface LegalGateState {
  required: boolean
  accepted: boolean
  acceptedAt: string | null
  termsVersion: string
  privacyVersion: string
  wellnessVersion: string
  missing: Array<"terms" | "privacy" | "wellness">
}

export interface QuickAddAction {
  id: "food_scan" | "barcode" | "weight" | "check_in" | "training"
  route: string
  available: boolean
}

export interface AiCapabilityState {
  coach: "ready" | "fallback" | "unavailable"
  foodScan: "ready" | "fallback" | "unavailable"
  checkedAt: string
  errorCode: "model_unavailable" | "gateway_unavailable" | "configuration_missing" | null
}

export interface DashboardViewModel {
  decision: DailyDecisionV2 | null
  recovery: RecoveryStateV2 | null
  healthSignals: HealthSignalState[]
  calories: { consumed: number; target: number; remaining: number }
  macros: {
    protein: { consumed: number; target: number; remaining: number }
    carbs: { consumed: number; target: number; remaining: number }
    fat: { consumed: number; target: number; remaining: number }
  }
  nextWorkout: { id: string; name: string; durationMinutes: number; route: string } | null
  habits: { checkIn: boolean; nutritionLogged: boolean; trainingCompleted: boolean; supplementsCompleted: number; supplementsTotal: number }
}

export interface AnalyticsPayload {
  range: AnalyticsRange
  generatedAt: string
  series: Record<TrendMetric, TrendSeries>
}

export interface BootstrapPayloadV6 extends Omit<BootstrapPayloadV5, "version"> {
  version: 6
  legal: LegalGateState
  dashboard: DashboardViewModel
  healthSignals: HealthSignalState[]
  compactTrends: AnalyticsPayload
}

export interface BootstrapPayloadV7 extends Omit<BootstrapPayloadV6, "version"> {
  version: 7
  capabilities: ProductCapabilities
  aiQuota: AiQuotaSnapshot
  recommendations: RankedRecommendation[]
  intelligenceActivity: IntelligenceActivityItem[]
  baselineSummary: PersonalBaseline[]
  weeklyIntelligence: WeeklyReview | null
  billingCatalog: BillingCatalog
  syncDiagnostics: SyncStatus[]
}

export type NotificationPermissionState = "unknown" | "not_requested" | "granted" | "denied"

export interface NotificationStateSnapshot {
  morningBriefingEnabled: boolean
  morningBriefingTime: string | null
  runtimePermission: NotificationPermissionState
}

export interface ConnectionStateSnapshot {
  status: "current" | "partial" | "stale" | "missing" | "permission_required" | "error"
  signalCount: number
  currentSignals: number
  staleSignals: number
  missingSignals: number
  permissionRequiredSignals: number
  errorSignals: number
  sync: SyncStatus[]
}

export interface CurrentUserSnapshot {
  id: string
  displayName: string | null
}

export interface ProductTruthSnapshot {
  payloadVersion: 8
  dayContext: DayContext
  currentUser: CurrentUserSnapshot
  profile: Record<string, unknown> | null
  locale: SupportedLocale
  capabilities: ProductCapabilities
  currentPlan: EntitlementSnapshot["plan"]
  subscriptionState: EntitlementSnapshot["status"]
  nutritionToday: NutritionTodayV4
  currentCheckin: Record<string, unknown> | null
  currentWorkout: Record<string, unknown> | null
  readiness: RecoveryStateV2 | null
  recommendation: RankedRecommendation | null
  planAdjustments: PlanAdjustment[]
  importantSignals: HealthSignalState[]
  connectionState: ConnectionStateSnapshot
  notificationState: NotificationStateSnapshot
  bodyComposition?: {
    schemaAvailable: boolean
    weightKg: number | null
    heightCm: number | null
    weightMeasuredAt: string | null
    currentMeasurement: BodyCompositionMeasurement | null
    bmi: BmiSnapshot
    derived: DerivedBodyComposition | null
    energyModel: EnergyModelSnapshot
  }
  adaptiveTraining?: {
    schemaAvailable: boolean
    profile: TrainingProfile | null
    activePlan: AdaptiveTrainingPlan | null
    receipt: TrainingSetupReceipt | null
  }
  lastUpdatedAt: string
}

export interface BootstrapPayloadV8 extends Omit<BootstrapPayloadV7, "version"> {
  version: 8
  truth: ProductTruthSnapshot
}

export type BootstrapPayload = BootstrapPayloadV2 | BootstrapPayloadV3 | BootstrapPayloadV4 | BootstrapPayloadV5 | BootstrapPayloadV6 | BootstrapPayloadV7 | BootstrapPayloadV8

export type FoodClarificationType = "portion_size" | "total_weight" | "hidden_ingredients"

export type FoodComponentEvidence = "visible" | "likely_hidden" | "user_confirmed"
export type FoodComponentRole = "protein" | "plant" | "carb" | "fat" | "sauce" | "mixed"

export interface FoodComponent {
  id: string
  name: string
  evidence: FoodComponentEvidence
  role: FoodComponentRole
  estimatedGrams: number
  gramsRange: ScoreRange
  confidence: number
  visual: FoodVisual
}

export interface FoodAssumption {
  id: string
  ingredientKey: "added_oil" | "sauce"
  name: string
  reason: string
  question: string
  options: Array<{ id: string; label: string; grams: number }>
}

export interface MealCompositionInsight {
  key: "high_added_oil" | "protein_present" | "low_protein_density" | "low_plant_coverage" | "balanced_composition"
  tone: "positive" | "neutral" | "caution"
  message: string
  value?: number
}

export interface FoodScanResultV2 {
  items: Array<{
    name: string
    canonicalName?: string
    estimatedGrams: number
    gramsRange: ScoreRange
    portionConfidence: number
    confidence: number
    hiddenIngredientsLikely: boolean
    uncertaintyReasons: string[]
    reference?: {
      sourceFoodId: string
      source: "recent" | "local" | "open_food_facts" | "usda"
      sourceLabel: string
      quality: "verified" | "good" | "limited"
      per100g: Record<"calories" | "protein" | "carbs" | "fat" | "fiber" | "sugar" | "salt", number>
      micros?: NutrientAmounts["micros"]
      availableNutrients?: NutrientKey[]
      nutrientProfile?: NutrientProfile
      referenceToken?: string
      visual?: FoodVisual
    }
    referenceToken?: string
    visual?: FoodVisual
    componentId?: string
    evidence?: FoodComponentEvidence
    role?: FoodComponentRole
    calories: number
    protein: number
    carbs: number
    fat: number
  }>
  summary: string
  warnings: string[]
  confidence: number
  imageQuality: "good" | "dark" | "blurry" | "no_food" | "unsupported"
  needsRetake: boolean
  clarification: { type: FoodClarificationType; question: string; options: string[] } | null
  source: "ai" | "fallback"
  locale: ProductLocale
  generatedAt: string
  fallbackReason?: string
}

export interface FoodScanResultV3 extends FoodScanResultV2 {
  version: 3
  dishName: string
  components: FoodComponent[]
  assumption: FoodAssumption | null
  compositionInsights: MealCompositionInsight[]
  visual?: FoodVisual
}

export interface MealConfirmationResponse {
  saved: number
  meals: Array<Record<string, unknown>>
  reviewId: string
  nutritionToday: NutritionToday
  feedback: MealCoachFeedback
  decision: Record<string, unknown> | null
}

export interface CapturedPhoto {
  dataUrl: string
  format: "jpeg" | "png" | "webp"
  width?: number
  height?: number
}

export interface PlatformCapabilities {
  platform: "web" | "android" | "ios"
  camera: {
    captureFood(source?: "camera" | "gallery"): Promise<CapturedPhoto>
  }
  browser: {
    open(url: string): Promise<void>
    close(): Promise<void>
  }
  notifications: {
    permission(): Promise<"granted" | "denied" | "prompt">
    scheduleMorningBriefing(time: string, locale: ProductLocale): Promise<void>
    cancelMorningBriefing(): Promise<void>
    scheduleSupplementReminders(routines: SupplementRoutine[], locale: ProductLocale): Promise<void>
    cancelSupplementReminders(): Promise<void>
    onAction(handler: (route: string) => void): Promise<() => void>
  }
  lifecycle: {
    onDeepLink(handler: (url: string) => void): Promise<() => void>
    onResume(handler: () => void): Promise<() => void>
  }
  storage: StoragePort
}

export interface StoragePort {
  get(key: string): Promise<string | null>
  set(key: string, value: string): Promise<void>
  remove(key: string): Promise<void>
}

export type OfflineOperationType = "meal_upsert" | "workout_update" | "health_summary_upsert" | "supplement_log" | "check_in_upsert" | "training_adaptation_resolve" | "training_adaptation_revert" | "intelligence_confirmation"

export type OfflineOperationError = "retry_failed" | "retry_exhausted" | "unauthorized" | "conflict" | "expired" | "stale" | "safety_blocked" | "invalid_request"

export interface OfflineOperation<T = unknown> {
  id: string
  userId: string
  environment: string
  projectId: string
  schemaVersion: 2
  createdAt: string
  updatedAt: string
  idempotencyKey: string
  operationType: OfflineOperationType
  payload: T
  retryCount: number
  lastError: OfflineOperationError | null
  nextRetryAt: string | null
}

export interface KryvioRepository {
  bootstrap(accessToken: string, locale: ProductLocale): Promise<BootstrapPayload>
  execute(operation: OfflineOperation, accessToken: string): Promise<unknown>
}
