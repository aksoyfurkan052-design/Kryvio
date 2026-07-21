import type { StoragePort } from "@kryvio/core"
import { accountStorageKey, type AccountStorageScope } from "./accountScope"

export const LEGACY_HEALTH_RETRY_KEY = "kryvio-health-sync-queue-v1"
export const LEGACY_WEIGHT_RETRY_KEY = "kryvio-health-weight-queue-v1"
const HEALTH_RETRY_PREFIX = "kryvio-health-retry-v2"
const WEIGHT_RETRY_PREFIX = "kryvio-weight-retry-v2"

type LegacyStorage = Pick<Storage, "removeItem">

type RetryEnvelope<T> = {
  schemaVersion: 2
  owner: AccountStorageScope
  updatedAt: string
  items: T[]
}

export class HealthRetryStore<HealthItem = unknown, WeightItem = unknown> {
  private readonly healthKey: string
  private readonly weightKey: string
  private readonly now: () => Date
  private readonly legacyStorage?: LegacyStorage

  constructor(
    private readonly storage: StoragePort,
    private readonly owner: AccountStorageScope,
    options: { now?: () => Date; legacyStorage?: LegacyStorage } = {},
  ) {
    this.healthKey = accountStorageKey(HEALTH_RETRY_PREFIX, owner)
    this.weightKey = accountStorageKey(WEIGHT_RETRY_PREFIX, owner)
    this.now = options.now ?? (() => new Date())
    this.legacyStorage = options.legacyStorage
  }

  async readHealth(): Promise<HealthItem[]> {
    return this.read<HealthItem>(this.healthKey)
  }

  async readWeights(): Promise<WeightItem[]> {
    return this.read<WeightItem>(this.weightKey)
  }

  async writeHealth(items: HealthItem[]): Promise<void> {
    await this.write(this.healthKey, items)
  }

  async writeWeights(items: WeightItem[]): Promise<void> {
    await this.write(this.weightKey, items)
  }

  async clear(): Promise<void> {
    const results = await Promise.allSettled([this.storage.remove(this.healthKey), this.storage.remove(this.weightKey)])
    if (results.some((result) => result.status === "rejected")) throw new Error("secure_retry_cleanup_failed")
  }

  async discardLegacy(): Promise<void> {
    if (!this.legacyStorage) return
    this.legacyStorage.removeItem(LEGACY_HEALTH_RETRY_KEY)
    this.legacyStorage.removeItem(LEGACY_WEIGHT_RETRY_KEY)
  }

  private async read<T>(key: string): Promise<T[]> {
    const raw = await this.storage.get(key)
    if (!raw) return []
    let parsed: RetryEnvelope<T>
    try {
      parsed = JSON.parse(raw) as RetryEnvelope<T>
    } catch {
      await this.storage.remove(key)
      return []
    }
    if (!validEnvelope(parsed) || !sameOwner(parsed.owner, this.owner)) {
      await this.storage.remove(key)
      return []
    }
    return parsed.items
  }

  private async write<T>(key: string, items: T[]): Promise<void> {
    const envelope: RetryEnvelope<T> = {
      schemaVersion: 2,
      owner: this.owner,
      updatedAt: this.now().toISOString(),
      items,
    }
    await this.storage.set(key, JSON.stringify(envelope))
  }
}

function validEnvelope(value: unknown): value is RetryEnvelope<unknown> {
  if (!value || typeof value !== "object") return false
  const envelope = value as Partial<RetryEnvelope<unknown>>
  return envelope.schemaVersion === 2
    && Boolean(envelope.owner && typeof envelope.owner === "object")
    && typeof envelope.updatedAt === "string"
    && Array.isArray(envelope.items)
}

function sameOwner(left: AccountStorageScope, right: AccountStorageScope) {
  return left.userId === right.userId && left.environment === right.environment && left.projectId === right.projectId
}
