import type { Session } from "@supabase/supabase-js"
import {
  dayKeyAt,
  KryvioApiError,
  runtimeTimeZone,
  type TrainingAdaptationEvent,
} from "@kryvio/core"
import { currentAccountStorageScope } from "./accountScope"
import {
  intelligenceConfirmationPayloadHash,
  intelligenceConfirmationQueueIntegrityHash,
} from "./intelligenceConfirmationIntegrity"
import { persistOrQueue } from "./offline"

export type MobileIntelligenceDecisionReference = {
  id: string
  resultVersion: number
  recommendationId?: string | null
  recommendationVersion?: string | null
  policyVersion: string
  modelVersion?: string | null
  expiresAt: string
}

export async function confirmMobileIntelligenceDecision(
  session: Session,
  decision: MobileIntelligenceDecisionReference,
  requestId: string = crypto.randomUUID(),
) {
  const timezone = runtimeTimeZone()
  const body = {
    requestId,
    expectedDecisionVersion: decision.resultVersion,
    expectedRecommendationVersion: decision.recommendationVersion ?? null,
    mode: "confirm" as const,
    choiceId: "apply_progression" as const,
  }
  const payloadHash = await intelligenceConfirmationPayloadHash(body)
  const operationId = `intelligence-confirmation:${decision.id}`
  const scope = currentAccountStorageScope(session.user.id)
  const confirmationPayload = {
    decisionId: decision.id,
    recommendationId: decision.recommendationId ?? null,
    recommendationVersion: decision.recommendationVersion ?? null,
    expectedDecisionVersion: decision.resultVersion,
    policyVersion: decision.policyVersion,
    modelVersion: decision.modelVersion ?? null,
    expiresAt: decision.expiresAt,
    dayKey: dayKeyAt(new Date(), timezone),
    timezone,
    payloadHash,
    idempotencyKey: requestId,
    body,
  }
  const integrityHash = await intelligenceConfirmationQueueIntegrityHash({
    operationId,
    operationType: "intelligence_confirmation",
    ...scope,
    idempotencyKey: requestId,
    payload: confirmationPayload,
  })
  const result = await persistOrQueue({
    id: operationId,
    operationType: "intelligence_confirmation",
    idempotencyKey: requestId,
    createdAt: new Date().toISOString(),
    payload: { ...confirmationPayload, integrityHash },
  }, session)
  if (result.queued) return { queued: true as const, result: null }
  const responsePayload = result.value as {
    result?: {
      status: "applied"
      replayed: boolean
      event: TrainingAdaptationEvent
      resultVersion: number
    }
  }
  if (!responsePayload.result) throw new KryvioApiError("invalid_response")
  return { queued: false as const, result: responsePayload.result }
}
