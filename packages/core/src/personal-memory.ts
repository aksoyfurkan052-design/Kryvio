import type { IntelligenceConfidence, IntelligenceEnvironment } from "./intelligence-contracts"

export const PERSONAL_MEMORY_SCHEMA_VERSION = 1 as const
export const PERSONAL_MEMORY_POLICY_VERSION = "kryvio-personal-memory-v1" as const

export type PersonalMemoryClass =
  | "declared"
  | "observed"
  | "inferred"
  | "preference"
  | "constraint"
  | "temporary"
  | "historical"
  | "rejected_inference"

export type PersonalMemoryCategory =
  | "training"
  | "nutrition"
  | "recovery"
  | "body_composition"
  | "adherence"
  | "product"
  | "locale"
  | "units"

export type PersonalMemoryValue =
  | { kind: "boolean"; value: boolean }
  | { kind: "number"; value: number; unit: string | null }
  | { kind: "string"; value: string }
  | { kind: "enum"; value: string }
  | { kind: "string_list"; value: string[] }

export type PersonalMemorySource = {
  kind: "explicit_user" | "authoritative_profile" | "canonical_events" | "confirmed_outcome" | "user_correction"
  referenceId: string | null
}

export interface PersonalMemoryEntry {
  id: string
  accountId: string
  environment: IntelligenceEnvironment
  memoryClass: PersonalMemoryClass
  category: PersonalMemoryCategory
  key: string
  value: PersonalMemoryValue
  source: PersonalMemorySource
  evidenceIds: string[]
  confidence: IntelligenceConfidence
  status: "active" | "rejected" | "expired" | "forgotten" | "superseded"
  createdAt: string
  updatedAt: string
  expiresAt: string | null
  reviewAt: string | null
  userEditable: boolean
  userVisible: boolean
  sensitivity: "private" | "sensitive"
  policyVersion: typeof PERSONAL_MEMORY_POLICY_VERSION
  schemaVersion: typeof PERSONAL_MEMORY_SCHEMA_VERSION
}

export type DeclaredUserFact = PersonalMemoryEntry & { memoryClass: "declared" }
export type InferredUserTrait = PersonalMemoryEntry & {
  memoryClass: "observed" | "inferred" | "preference" | "temporary" | "historical" | "rejected_inference"
}

export type CreatePersonalMemoryInput = Omit<
  PersonalMemoryEntry,
  "status" | "updatedAt" | "policyVersion" | "schemaVersion"
> & {
  status?: PersonalMemoryEntry["status"]
  updatedAt?: string
}

export function createPersonalMemoryEntry(input: CreatePersonalMemoryInput): PersonalMemoryEntry {
  assertStableIdentifier(input.id, "memory_id")
  assertStableIdentifier(input.accountId, "account_id")
  assertMemoryKey(input.key)
  assertIsoDate(input.createdAt, "created_at")
  if (input.expiresAt) assertIsoDate(input.expiresAt, "expires_at")
  if (input.reviewAt) assertIsoDate(input.reviewAt, "review_at")
  assertMemoryValue(input.value)
  if (input.memoryClass === "declared" && input.source.kind !== "explicit_user" && input.source.kind !== "authoritative_profile" && input.source.kind !== "user_correction") {
    throw new Error("declared_memory_requires_authoritative_source")
  }
  if (input.memoryClass !== "declared" && input.source.kind === "canonical_events" && input.evidenceIds.length === 0) {
    throw new Error("inferred_memory_requires_evidence")
  }
  return {
    id: input.id,
    accountId: input.accountId,
    environment: input.environment,
    memoryClass: input.memoryClass,
    category: input.category,
    key: input.key,
    value: cloneMemoryValue(input.value),
    source: { ...input.source },
    evidenceIds: uniqueStableIds(input.evidenceIds),
    confidence: input.memoryClass === "declared" ? "high" : input.confidence,
    status: input.status ?? "active",
    createdAt: input.createdAt,
    updatedAt: input.updatedAt ?? input.createdAt,
    expiresAt: input.expiresAt,
    reviewAt: input.reviewAt,
    userEditable: input.userEditable,
    userVisible: input.userVisible,
    sensitivity: input.sensitivity,
    policyVersion: PERSONAL_MEMORY_POLICY_VERSION,
    schemaVersion: PERSONAL_MEMORY_SCHEMA_VERSION,
  }
}

export function updatePersonalMemoryEntry(
  entry: PersonalMemoryEntry,
  update: {
    value?: PersonalMemoryValue
    evidenceIds?: string[]
    confidence?: IntelligenceConfidence
    expiresAt?: string | null
    reviewAt?: string | null
    updatedAt: string
  },
): PersonalMemoryEntry {
  assertIsoDate(update.updatedAt, "updated_at")
  if (Date.parse(update.updatedAt) < Date.parse(entry.updatedAt)) throw new Error("stale_memory_update")
  if (update.value) assertMemoryValue(update.value)
  if (update.expiresAt) assertIsoDate(update.expiresAt, "expires_at")
  if (update.reviewAt) assertIsoDate(update.reviewAt, "review_at")
  return {
    ...entry,
    value: update.value ? cloneMemoryValue(update.value) : cloneMemoryValue(entry.value),
    evidenceIds: update.evidenceIds ? uniqueStableIds(update.evidenceIds) : [...entry.evidenceIds],
    confidence: entry.memoryClass === "declared" ? "high" : update.confidence ?? entry.confidence,
    expiresAt: update.expiresAt === undefined ? entry.expiresAt : update.expiresAt,
    reviewAt: update.reviewAt === undefined ? entry.reviewAt : update.reviewAt,
    updatedAt: update.updatedAt,
  }
}

export function correctPersonalMemoryEntry(
  entry: PersonalMemoryEntry,
  correction: { correctionId: string; value: PersonalMemoryValue; correctedAt: string },
): { rejectedOriginal: PersonalMemoryEntry; corrected: DeclaredUserFact } {
  const rejectedOriginal = rejectPersonalMemoryInference(entry, correction.correctedAt)
  const corrected = createPersonalMemoryEntry({
    id: correction.correctionId,
    accountId: entry.accountId,
    environment: entry.environment,
    memoryClass: "declared",
    category: entry.category,
    key: entry.key,
    value: correction.value,
    source: { kind: "user_correction", referenceId: entry.id },
    evidenceIds: [entry.id],
    confidence: "high",
    createdAt: correction.correctedAt,
    expiresAt: null,
    reviewAt: null,
    userEditable: true,
    userVisible: true,
    sensitivity: entry.sensitivity,
  }) as DeclaredUserFact
  return { rejectedOriginal, corrected }
}

export function rejectPersonalMemoryInference(entry: PersonalMemoryEntry, rejectedAt: string): PersonalMemoryEntry {
  if (entry.memoryClass === "declared") throw new Error("declared_fact_cannot_be_rejected_as_inference")
  assertIsoDate(rejectedAt, "rejected_at")
  return {
    ...entry,
    memoryClass: "rejected_inference",
    status: "rejected",
    confidence: "low",
    updatedAt: rejectedAt,
    reviewAt: null,
    expiresAt: null,
  }
}

export function expirePersonalMemoryEntries(entries: PersonalMemoryEntry[], now: string): PersonalMemoryEntry[] {
  assertIsoDate(now, "now")
  const nowMs = Date.parse(now)
  return entries.map((entry) => entry.status === "active" && entry.expiresAt && Date.parse(entry.expiresAt) <= nowMs
    ? { ...entry, status: "expired", updatedAt: now }
    : { ...entry, evidenceIds: [...entry.evidenceIds], value: cloneMemoryValue(entry.value) })
}

export function resetPersonalization(
  entries: PersonalMemoryEntry[],
  input: { resetAt: string; preserveDeclared: boolean },
): PersonalMemoryEntry[] {
  assertIsoDate(input.resetAt, "reset_at")
  return entries.map((entry) => {
    if (input.preserveDeclared && (entry.memoryClass === "declared" || entry.memoryClass === "constraint")) return { ...entry }
    if (entry.status === "superseded") return { ...entry }
    return { ...entry, status: "forgotten", updatedAt: input.resetAt }
  })
}

export function personalMemoryForScope(
  entries: PersonalMemoryEntry[],
  accountId: string,
  environment: IntelligenceEnvironment,
): PersonalMemoryEntry[] {
  return entries.filter((entry) => entry.accountId === accountId && entry.environment === environment)
}

export function personalMemoryForCoach(
  entries: PersonalMemoryEntry[],
  accountId: string,
  environment: IntelligenceEnvironment,
): PersonalMemoryEntry[] {
  return personalMemoryForScope(entries, accountId, environment)
    .filter((entry) => entry.status === "active" && entry.userVisible)
    .filter((entry) => entry.value.kind !== "string")
    .map((entry) => ({ ...entry, value: cloneMemoryValue(entry.value), evidenceIds: [...entry.evidenceIds], source: { ...entry.source } }))
}

export function isDeclaredUserFact(entry: PersonalMemoryEntry): entry is DeclaredUserFact {
  return entry.memoryClass === "declared"
}

export function isInferredUserTrait(entry: PersonalMemoryEntry): entry is InferredUserTrait {
  return ["observed", "inferred", "preference", "temporary", "historical", "rejected_inference"].includes(entry.memoryClass)
}

function assertMemoryValue(value: PersonalMemoryValue) {
  if (value.kind === "number" && (!Number.isFinite(value.value) || Math.abs(value.value) > 1_000_000)) throw new Error("invalid_memory_number")
  if ((value.kind === "string" || value.kind === "enum") && (!value.value.trim() || value.value.length > 240)) throw new Error("invalid_memory_string")
  if (value.kind === "string_list" && (value.value.length > 40 || value.value.some((item) => !item.trim() || item.length > 120))) throw new Error("invalid_memory_list")
}

function cloneMemoryValue(value: PersonalMemoryValue): PersonalMemoryValue {
  return value.kind === "string_list" ? { ...value, value: [...value.value] } : { ...value }
}

function uniqueStableIds(values: string[]) {
  const result: string[] = []
  for (const value of values) {
    assertStableIdentifier(value, "evidence_id")
    if (!result.includes(value)) result.push(value)
  }
  return result.slice(0, 100)
}

function assertMemoryKey(value: string) {
  if (!/^[a-z0-9][a-z0-9_.-]{1,119}$/.test(value)) throw new Error("invalid_memory_key")
}

function assertStableIdentifier(value: string, field: string) {
  if (!/^[a-zA-Z0-9][a-zA-Z0-9:._-]{2,179}$/.test(value)) throw new Error(`invalid_${field}`)
}

function assertIsoDate(value: string, field: string) {
  if (!value || !Number.isFinite(Date.parse(value))) throw new Error(`invalid_${field}`)
}
