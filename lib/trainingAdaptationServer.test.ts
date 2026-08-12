import { describe, expect, it, vi } from "vitest"

vi.mock("server-only", () => ({}))
import {
  postWorkoutResolutionRequestSchema,
  postWorkoutReviewRequestSchema,
  trainingAdaptationFailure,
  trainingAdaptationPayloadHash,
} from "@/lib/trainingAdaptationServer"

const request = {
  workoutId: "workout-1234",
  planId: "plan-1234",
  planVersion: 3,
  sessionId: "session-1234",
  feedback: {
    difficulty: "comfortable" as const,
    technique: "controlled" as const,
    movementConcern: false,
    energy: "normal" as const,
  },
}

describe("training adaptation server contract", () => {
  it("accepts the bounded review contract", () => {
    expect(postWorkoutReviewRequestSchema.safeParse(request).success).toBe(true)
  })

  it("rejects identity and environment fields supplied by a client", () => {
    expect(postWorkoutReviewRequestSchema.safeParse({
      ...request,
      userId: "foreign-account",
      environment: "production",
    }).success).toBe(false)
  })

  it("requires a canonical review version before resolution", () => {
    expect(postWorkoutResolutionRequestSchema.safeParse({
      ...request,
      reviewVersion: "not-a-hash",
      resolution: "accepted",
    }).success).toBe(false)
  })

  it("hashes semantically identical object key orders identically", () => {
    expect(trainingAdaptationPayloadHash({ b: 2, nested: { y: 2, x: 1 }, a: 1 }))
      .toBe(trainingAdaptationPayloadHash({ a: 1, nested: { x: 1, y: 2 }, b: 2 }))
  })

  it("maps an idempotency conflict to a stable public 409", () => {
    const failure = trainingAdaptationFailure({ message: "idempotency_key_reused_with_different_payload" })
    expect(failure).toMatchObject({ code: "idempotency_conflict", status: 409 })
  })

  it("maps a missing migration contract to a temporary service error", () => {
    const failure = trainingAdaptationFailure({ message: "PGRST202 v54_record_training_adaptation_event" })
    expect(failure).toMatchObject({ code: "training_adaptation_contract_unavailable", status: 503 })
  })
})
