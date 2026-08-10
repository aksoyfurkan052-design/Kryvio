import { describe, expect, it, vi } from "vitest"

vi.mock("server-only", () => ({}))

import {
  trainingAdaptationFailure,
  trainingAdaptationPayloadHash,
} from "./trainingAdaptationPersistence"

describe("training adaptation persistence boundary", () => {
  it("keeps canonical hashes stable across object-key order", () => {
    expect(trainingAdaptationPayloadHash({ b: 2, nested: { y: 2, x: 1 }, a: 1 }))
      .toBe(trainingAdaptationPayloadHash({ a: 1, nested: { x: 1, y: 2 }, b: 2 }))
  })

  it("preserves stable conflict and unavailable error mapping", () => {
    expect(trainingAdaptationFailure({ message: "idempotency_key_reused_with_different_payload" }))
      .toMatchObject({ code: "idempotency_conflict", status: 409 })
    expect(trainingAdaptationFailure({ message: "PGRST202 v54_record_training_adaptation_event" }))
      .toMatchObject({ code: "training_adaptation_contract_unavailable", status: 503 })
  })
})
