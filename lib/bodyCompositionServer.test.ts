import { describe, expect, it, vi } from "vitest"

vi.mock("server-only", () => ({}))

import {
  bodyCompositionApiFailure,
  bodyCompositionMeasurementFromRow,
  bodyCompositionMeasurementsFromRows,
  bodyCompositionRequestSchema,
  bodyCompositionRpcInput,
} from "./bodyCompositionServer"

const requestId = "00000000-0000-4000-8000-000000000001"
const measuredAt = "2026-07-31T08:30:00.000Z"

describe("body composition server boundary", () => {
  it("accepts a sourced measurement and rejects unknown fields", () => {
    const input = { bodyFatPercent: 18.4, measuredAt, source: "smart_scale_bia" as const }
    expect(bodyCompositionRequestSchema.safeParse(input).success).toBe(true)
    expect(bodyCompositionRequestSchema.safeParse({ ...input, accountId: requestId }).success).toBe(false)
  })

  it("derives confidence and estimate status on the server", () => {
    expect(bodyCompositionRpcInput({ userId: requestId, environment: "preview", requestId, payload: {
      bodyFatPercent: 18.4, measuredAt, source: "dexa",
    } })).toMatchObject({
      p_user_id: requestId,
      p_environment_key: "preview",
      p_idempotency_key: requestId,
      p_confidence_class: "high",
      p_is_estimate: false,
    })
  })

  it("maps private database rows to the public contract", () => {
    const measurement = bodyCompositionMeasurementFromRow({
      id: requestId,
      user_id: requestId,
      environment_key: "preview",
      body_fat_percent: "18.40",
      measured_at: measuredAt,
      source: "manual_estimate",
      device_provider: null,
      note: null,
      confidence_class: "low",
      is_estimate: true,
      request_id: requestId,
      idempotency_key: requestId,
      request_payload: {},
      created_at: measuredAt,
      updated_at: measuredAt,
    })
    expect(measurement.bodyFatPercent).toBe(18.4)
    expect(measurement.accountId).toBe(requestId)
  })

  it("selects the latest save when measurements share the same measured time", () => {
    const olderId = "00000000-0000-4000-8000-000000000002"
    const newerId = "00000000-0000-4000-8000-000000000003"
    const row = (id: string, bodyFatPercent: string, createdAt: string) => ({
      id,
      user_id: requestId,
      environment_key: "preview",
      body_fat_percent: bodyFatPercent,
      measured_at: measuredAt,
      source: "manual_estimate",
      device_provider: null,
      note: null,
      confidence_class: "low",
      is_estimate: true,
      request_id: id,
      idempotency_key: id,
      created_at: createdAt,
      updated_at: createdAt,
    })

    const measurements = bodyCompositionMeasurementsFromRows([
      row(olderId, "20.10", "2026-07-31T08:31:00.000Z"),
      row(newerId, "20.20", "2026-07-31T08:32:00.000Z"),
    ])

    expect(measurements.map((measurement) => measurement.bodyFatPercent)).toEqual([20.2, 20.1])
  })

  it("maps an unapplied additive schema without leaking database details", () => {
    expect(bodyCompositionApiFailure({ code: "42P01", message: "private database detail" })).toEqual({
      error: "body_composition_contract_unavailable",
      status: 503,
    })
    expect(bodyCompositionApiFailure({ message: "host private detail" })).toEqual({ error: "body_composition_unavailable", status: 500 })
  })
})
