import type {
  DashboardViewModel,
  IntelligenceActivityItem,
  ProductTruthSnapshot,
  StoragePort,
  WorkoutDisplayMetadata,
} from "@kryvio/core"
import { hasCompleteCalibration } from "@kryvio/core"
import type { MobileData } from "./api"
import { accountStorageKey, type AccountStorageScope } from "./accountScope"

const CACHE_VERSION = 1 as const
const CACHE_PREFIX = "kryvio-mobile-today-cache-v1"

export type CachedTodayPayload = {
  truth: ProductTruthSnapshot
  dashboard: DashboardViewModel
  workoutTemplates: WorkoutDisplayMetadata[]
  supplements: { completed: number; total: number }
  intelligenceActivity: IntelligenceActivityItem[]
}

export type MobileTodayCache = {
  schemaVersion: typeof CACHE_VERSION
  userId: string
  storedAt: string
  requiresAal2: boolean
  payload: CachedTodayPayload
}

export function mobileTodayCacheKey(scope: AccountStorageScope) {
  return accountStorageKey(CACHE_PREFIX, scope)
}

export function createMobileTodayCache(userId: string, data: MobileData, storedAt = new Date().toISOString()): MobileTodayCache | null {
  if (
    !userId
    || data.mfaRequired
    || !data.betaAccess.granted
    || !data.legal.accepted
    || !hasCompleteCalibration(data.profile)
    || data.truth.currentUser.id !== userId
  ) return null

  return {
    schemaVersion: CACHE_VERSION,
    userId,
    storedAt,
    requiresAal2: data.betaAccess.source === "owner",
    payload: {
      truth: data.truth,
      dashboard: data.dashboard,
      workoutTemplates: data.templates.map(compactWorkoutMetadata),
      supplements: {
        completed: data.supplementToday.filter((item) => item.log !== null).length,
        total: data.supplementToday.length,
      },
      intelligenceActivity: data.intelligenceActivity,
    },
  }
}

export async function writeMobileTodayCache(storage: StoragePort, scope: AccountStorageScope, data: MobileData, storedAt?: string) {
  const cache = createMobileTodayCache(scope.userId, data, storedAt)
  if (!cache) {
    await storage.remove(mobileTodayCacheKey(scope))
    return
  }
  await storage.set(mobileTodayCacheKey(scope), JSON.stringify(cache))
}

export async function readMobileTodayCache(storage: StoragePort, scope: AccountStorageScope): Promise<MobileTodayCache | null> {
  const key = mobileTodayCacheKey(scope)
  const raw = await storage.get(key)
  if (!raw) return null

  try {
    const parsed = JSON.parse(raw) as unknown
    if (!isValidCache(parsed, scope.userId)) throw new Error("invalid_mobile_today_cache")
    return parsed
  } catch {
    await storage.remove(key).catch(() => undefined)
    return null
  }
}

export async function clearMobileTodayCache(storage: StoragePort, scope: AccountStorageScope) {
  await storage.remove(mobileTodayCacheKey(scope))
}

function compactWorkoutMetadata(template: MobileData["templates"][number]): WorkoutDisplayMetadata {
  return {
    id: template.id,
    templateId: template.id,
    source: "source" in template ? template.source : undefined,
    name: template.name,
    systemTemplateKey: "systemTemplateKey" in template ? template.systemTemplateKey : undefined,
    system_template_key: "system_template_key" in template ? template.system_template_key : undefined,
    displayNameKey: "displayNameKey" in template ? template.displayNameKey : undefined,
    display_name_key: "display_name_key" in template ? template.display_name_key : undefined,
  }
}

function isValidCache(value: unknown, userId: string): value is MobileTodayCache {
  if (!isRecord(value) || value.schemaVersion !== CACHE_VERSION || value.userId !== userId) return false
  if (typeof value.storedAt !== "string" || Number.isNaN(new Date(value.storedAt).getTime())) return false
  if (typeof value.requiresAal2 !== "boolean" || !isRecord(value.payload)) return false
  const payload = value.payload
  if (!isRecord(payload.truth) || payload.truth.payloadVersion !== 8) return false
  if (!isRecord(payload.truth.currentUser) || payload.truth.currentUser.id !== userId) return false
  if (!isRecord(payload.dashboard) || !Array.isArray(payload.workoutTemplates)) return false
  if (!isRecord(payload.supplements) || !Number.isFinite(payload.supplements.completed) || !Number.isFinite(payload.supplements.total)) return false
  return Array.isArray(payload.intelligenceActivity)
}

function isRecord(value: unknown): value is Record<string, any> {
  return typeof value === "object" && value !== null
}
