import "server-only"

import { z } from "zod"
import {
  bodyCompositionSourceConfidence,
  isEstimatedBodyCompositionSource,
  type BodyCompositionMeasurement,
  type BodyCompositionSource,
} from "@kryvio/core"

const bodyCompositionSourceSchema = z.enum([
  "manual_estimate",
  "smart_scale_bia",
  "skinfold_caliper",
  "dexa",
  "professional_measurement",
  "other",
  "unknown",
])

export const bodyCompositionRequestSchema = z.object({
  bodyFatPercent: z.number().finite().min(2).max(75),
  measuredAt: z.string().datetime({ offset: true }),
  source: bodyCompositionSourceSchema,
  deviceProvider: z.string().trim().max(120).nullable().optional(),
  note: z.string().trim().max(500).nullable().optional(),
}).strict()

const bodyCompositionRowSchema = z.object({
  id: z.string().uuid(),
  user_id: z.string().uuid(),
  environment_key: z.enum(["production", "preview", "development", "test", "local"]),
  body_fat_percent: z.coerce.number().min(2).max(75),
  measured_at: z.string().datetime({ offset: true }),
  source: bodyCompositionSourceSchema,
  device_provider: z.string().max(120).nullable(),
  note: z.string().max(500).nullable(),
  confidence_class: z.enum(["low", "medium", "high"]),
  is_estimate: z.boolean(),
  request_id: z.string().uuid(),
  idempotency_key: z.string().min(8).max(128),
  created_at: z.string().datetime({ offset: true }),
  updated_at: z.string().datetime({ offset: true }),
}).passthrough()

export function bodyCompositionRpcInput(input: {
  userId: string
  environment: BodyCompositionMeasurement["environment"]
  requestId: string
  payload: z.infer<typeof bodyCompositionRequestSchema>
}) {
  const source = input.payload.source as BodyCompositionSource
  return {
    p_user_id: input.userId,
    p_environment_key: input.environment,
    p_request_id: input.requestId,
    p_idempotency_key: input.requestId,
    p_body_fat_percent: input.payload.bodyFatPercent,
    p_measured_at: input.payload.measuredAt,
    p_source: source,
    p_device_provider: input.payload.deviceProvider?.trim() || null,
    p_note: input.payload.note?.trim() || null,
    p_confidence_class: bodyCompositionSourceConfidence(source),
    p_is_estimate: isEstimatedBodyCompositionSource(source),
  }
}

export function bodyCompositionMeasurementFromRow(value: unknown): BodyCompositionMeasurement {
  const row = bodyCompositionRowSchema.parse(value)
  return {
    id: row.id,
    accountId: row.user_id,
    environment: row.environment_key,
    bodyFatPercent: row.body_fat_percent,
    measuredAt: row.measured_at,
    source: row.source,
    deviceProvider: row.device_provider,
    note: row.note,
    confidenceClass: row.confidence_class,
    isEstimate: row.is_estimate,
    requestId: row.request_id,
    idempotencyKey: row.idempotency_key,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

export function bodyCompositionMeasurementsFromRows(value: unknown): BodyCompositionMeasurement[] {
  return z.array(bodyCompositionRowSchema).parse(value)
    .map(bodyCompositionMeasurementFromRow)
    .sort((left, right) => (
      right.measuredAt.localeCompare(left.measuredAt)
      || right.createdAt.localeCompare(left.createdAt)
      || right.id.localeCompare(left.id)
    ))
}

export type BodyCompositionApiFailure = { error: string; status: number }

export function bodyCompositionApiFailure(error: unknown): BodyCompositionApiFailure {
  const code = typeof error === "object" && error && "code" in error ? String((error as { code?: unknown }).code ?? "") : ""
  const message = typeof error === "object" && error && "message" in error ? String((error as { message?: unknown }).message ?? "") : ""
  if (code === "42P01" || code === "PGRST205") return { error: "body_composition_contract_unavailable", status: 503 }
  if (message.includes("idempotency_key_reused_with_different_payload")) return { error: "idempotency_conflict", status: 409 }
  if (message.includes("invalid_body_composition_input")) return { error: "invalid_body_composition", status: 400 }
  return { error: "body_composition_unavailable", status: 500 }
}

export function isOptionalBodyCompositionSchemaError(error: unknown) {
  return bodyCompositionApiFailure(error).error === "body_composition_contract_unavailable"
}
