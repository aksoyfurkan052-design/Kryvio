import type {
  ConnectionStateSnapshot,
  EntitlementSnapshot,
  HealthSignalState,
  NotificationStateSnapshot,
  ProductTruthSnapshot,
  RecoveryStateV2,
  SyncStatus,
} from "./contracts"
import type { ProductCapabilities } from "./entitlements"
import type { PlanAdjustment, RankedRecommendation } from "./intelligence"
import { normalizeSupportedLocale } from "./locale"
import type { NutritionTodayV4 } from "./nutrition"
import { createDayContext, type DayContext } from "./day-key"
import type { BmiSnapshot, BodyCompositionMeasurement, DerivedBodyComposition, EnergyModelSnapshot } from "./body-composition"
import type { AdaptiveTrainingPlan } from "./adaptive-training"
import type { TrainingProfile, TrainingSetupReceipt } from "./training-profile"

const SIGNAL_ORDER: HealthSignalState["key"][] = [
  "sleep",
  "hrv",
  "restingHeartRate",
  "steps",
  "activeEnergy",
  "weight",
  "workouts",
]

export interface BuildProductTruthInput {
  dayContext?: DayContext
  currentUser: { id: string; displayName?: string | null }
  profile: Record<string, unknown> | null
  locale: unknown
  capabilities: ProductCapabilities
  entitlement: EntitlementSnapshot
  nutritionToday: NutritionTodayV4
  currentCheckin: Record<string, unknown> | null
  currentWorkout: Record<string, unknown> | null
  readiness: RecoveryStateV2 | null
  recommendations: RankedRecommendation[]
  planAdjustments?: PlanAdjustment[]
  healthSignals: HealthSignalState[]
  syncDiagnostics?: SyncStatus[]
  notificationState?: Partial<NotificationStateSnapshot>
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

export function selectPrimaryRecommendation(recommendations: RankedRecommendation[]): RankedRecommendation | null {
  return recommendations
    .filter((item) => item.state === "active")
    .slice()
    .sort((left, right) => left.rank - right.rank || right.priorityScore - left.priorityScore || left.id.localeCompare(right.id))[0] ?? null
}

export function selectImportantHealthSignals(signals: HealthSignalState[], limit = 6): HealthSignalState[] {
  const byKey = new Map(signals.map((signal) => [signal.key, signal]))
  return SIGNAL_ORDER.map((key) => byKey.get(key)).filter((signal): signal is HealthSignalState => Boolean(signal)).slice(0, Math.max(0, limit))
}

export function buildConnectionState(signals: HealthSignalState[], sync: SyncStatus[] = []): ConnectionStateSnapshot {
  const currentSignals = signals.filter((signal) => signal.status === "current").length
  const staleSignals = signals.filter((signal) => signal.status === "stale").length
  const missingSignals = signals.filter((signal) => signal.status === "missing").length
  const permissionRequiredSignals = signals.filter((signal) => signal.status === "permission_required").length
  const errorSignals = signals.filter((signal) => signal.status === "error").length
  const status: ConnectionStateSnapshot["status"] = errorSignals > 0 || sync.some((item) => item.phase === "error")
    ? "error"
    : permissionRequiredSignals > 0
      ? "permission_required"
      : staleSignals > 0 && currentSignals === 0
        ? "stale"
        : currentSignals === 0
          ? "missing"
          : staleSignals > 0 || missingSignals > 0
            ? "partial"
            : "current"

  return {
    status,
    signalCount: signals.length,
    currentSignals,
    staleSignals,
    missingSignals,
    permissionRequiredSignals,
    errorSignals,
    sync: [...sync],
  }
}

export function buildProductTruth(input: BuildProductTruthInput): ProductTruthSnapshot {
  const result: ProductTruthSnapshot = {
    payloadVersion: 8,
    dayContext: input.dayContext ?? createDayContext({ now: input.lastUpdatedAt, timeZone: "UTC" }),
    currentUser: { id: input.currentUser.id, displayName: input.currentUser.displayName?.trim() || null },
    profile: input.profile,
    locale: normalizeSupportedLocale(input.locale),
    capabilities: input.capabilities,
    currentPlan: input.entitlement.plan,
    subscriptionState: input.entitlement.status,
    nutritionToday: input.nutritionToday,
    currentCheckin: input.currentCheckin,
    currentWorkout: input.currentWorkout,
    readiness: input.readiness,
    recommendation: selectPrimaryRecommendation(input.recommendations),
    planAdjustments: (input.planAdjustments ?? []).filter((adjustment) => adjustment.status === "proposed"),
    importantSignals: selectImportantHealthSignals(input.healthSignals),
    connectionState: buildConnectionState(input.healthSignals, input.syncDiagnostics),
    notificationState: {
      morningBriefingEnabled: Boolean(input.notificationState?.morningBriefingEnabled),
      morningBriefingTime: normalizeTime(input.notificationState?.morningBriefingTime),
      runtimePermission: input.notificationState?.runtimePermission ?? "unknown",
    },
    lastUpdatedAt: input.lastUpdatedAt,
  }
  if (input.bodyComposition) result.bodyComposition = input.bodyComposition
  if (input.adaptiveTraining) result.adaptiveTraining = input.adaptiveTraining
  return result
}

function normalizeTime(value: unknown) {
  const time = typeof value === "string" ? value.slice(0, 5) : ""
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(time) ? time : null
}
