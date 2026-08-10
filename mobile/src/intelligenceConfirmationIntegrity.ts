import { OfflineExecutionError, type OfflineOperation } from "@kryvio/core"

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
const versionPattern = /^[A-Za-z0-9][A-Za-z0-9:._-]*$/

type ConfirmationBody = {
  requestId: string
  expectedDecisionVersion: number
  expectedRecommendationVersion: string | null
  mode: "confirm"
  choiceId: "apply_progression"
}

type ConfirmationPayload = {
  decisionId: string
  recommendationId: string | null
  recommendationVersion: string | null
  expectedDecisionVersion: number
  policyVersion: string
  modelVersion: string | null
  expiresAt: string
  dayKey: string
  timezone: string
  payloadHash: string
  integrityHash: string
  idempotencyKey: string
  body: ConfirmationBody
}

type ConfirmationPayloadWithoutIntegrityHash = Omit<ConfirmationPayload, "integrityHash">

type ConfirmationQueueIntegrityInput = {
  operationId: string
  operationType: "intelligence_confirmation"
  userId: string
  environment: string
  projectId: string
  idempotencyKey: string
  payload: ConfirmationPayloadWithoutIntegrityHash
}

const payloadKeys = [
  "body", "dayKey", "decisionId", "expectedDecisionVersion", "expiresAt", "idempotencyKey",
  "integrityHash", "modelVersion", "payloadHash", "policyVersion", "recommendationId", "recommendationVersion", "timezone",
].sort()
const bodyKeys = ["choiceId", "expectedDecisionVersion", "expectedRecommendationVersion", "mode", "requestId"].sort()

export async function intelligenceConfirmationPayloadHash(body: ConfirmationBody) {
  return sha256Canonical(body)
}

export async function intelligenceConfirmationQueueIntegrityHash(input: ConfirmationQueueIntegrityInput) {
  return sha256Canonical(input)
}

export async function assertQueuedIntelligenceConfirmationIntegrity(operation: OfflineOperation) {
  try {
    if (operation.operationType !== "intelligence_confirmation") throw new Error("operation_type")
    const payload = strictRecord(operation.payload, payloadKeys)
    const body = strictRecord(payload.body, bodyKeys)
    const decisionId = requiredUuid(payload.decisionId)
    const requestId = requiredUuid(body.requestId)
    const idempotencyKey = requiredString(payload.idempotencyKey, 180)
    const expectedDecisionVersion = positiveInteger(payload.expectedDecisionVersion)
    const recommendationVersion = optionalVersion(payload.recommendationVersion)
    const expectedRecommendationVersion = optionalVersion(body.expectedRecommendationVersion)

    if (operation.id !== `intelligence-confirmation:${decisionId}`) throw new Error("operation_id")
    if (operation.idempotencyKey !== idempotencyKey || idempotencyKey !== requestId) throw new Error("idempotency")
    if (positiveInteger(body.expectedDecisionVersion) !== expectedDecisionVersion) throw new Error("decision_version")
    if (expectedRecommendationVersion !== recommendationVersion) throw new Error("recommendation_version")
    if (body.mode !== "confirm" || body.choiceId !== "apply_progression") throw new Error("choice")
    if (payload.recommendationId !== null) requiredUuid(payload.recommendationId)
    optionalVersion(payload.modelVersion)
    requiredString(payload.policyVersion, 180)
    requiredString(payload.timezone, 100)
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(payload.dayKey))) throw new Error("day_key")
    if (!Number.isFinite(Date.parse(String(payload.expiresAt)))) throw new Error("expiry")
    const storedHash = requiredString(payload.payloadHash, 64)
    if (!/^[a-f0-9]{64}$/.test(storedHash)) throw new Error("payload_hash")
    if (await intelligenceConfirmationPayloadHash(body as ConfirmationBody) !== storedHash) throw new Error("payload_hash")
    const storedIntegrityHash = requiredString(payload.integrityHash, 64)
    if (!/^[a-f0-9]{64}$/.test(storedIntegrityHash)) throw new Error("integrity_hash")
    const { integrityHash: _integrityHash, ...payloadWithoutIntegrityHash } = payload
    const expectedIntegrityHash = await intelligenceConfirmationQueueIntegrityHash({
      operationId: operation.id,
      operationType: operation.operationType,
      userId: operation.userId,
      environment: operation.environment,
      projectId: operation.projectId,
      idempotencyKey: operation.idempotencyKey,
      payload: payloadWithoutIntegrityHash as unknown as ConfirmationPayloadWithoutIntegrityHash,
    })
    if (expectedIntegrityHash !== storedIntegrityHash) throw new Error("integrity_hash")
    return payload as unknown as ConfirmationPayload
  } catch {
    throw new OfflineExecutionError("invalid_request", false)
  }
}

function strictRecord(value: unknown, expectedKeys: string[]) {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("record")
  const record = value as Record<string, unknown>
  const keys = Object.keys(record).sort()
  if (keys.length !== expectedKeys.length || keys.some((key, index) => key !== expectedKeys[index])) throw new Error("fields")
  return record
}

function requiredString(value: unknown, maximum: number) {
  if (typeof value !== "string" || !value.trim() || value.length > maximum) throw new Error("string")
  return value
}

function requiredUuid(value: unknown) {
  const text = requiredString(value, 64)
  if (!uuidPattern.test(text)) throw new Error("uuid")
  return text
}

function positiveInteger(value: unknown) {
  if (!Number.isInteger(value) || Number(value) < 1 || Number(value) > 1_000_000) throw new Error("integer")
  return Number(value)
}

function optionalVersion(value: unknown) {
  if (value === null) return null
  const text = requiredString(value, 180)
  if (!versionPattern.test(text)) throw new Error("version")
  return text
}

function canonicalClientJson(value: unknown): string {
  if (value === null || typeof value !== "object") return JSON.stringify(value)
  if (Array.isArray(value)) return `[${value.map(canonicalClientJson).join(",")}]`
  const row = value as Record<string, unknown>
  return `{${Object.keys(row).sort().map((key) => `${JSON.stringify(key)}:${canonicalClientJson(row[key])}`).join(",")}}`
}

async function sha256Canonical(value: unknown) {
  const bytes = new TextEncoder().encode(canonicalClientJson(value))
  const digest = await crypto.subtle.digest("SHA-256", bytes)
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("")
}
