import { describe, expect, it, vi } from "vitest"
import { buildTemplate, templatePayloadSchema } from "@/lib/workoutApi"

vi.mock("server-only", () => ({}))

describe("workout API contracts", () => {
  it("preserves a client id for an idempotent template write", () => {
    const payload = templatePayloadSchema.parse({
      id: "template-client-123",
      name: "Full body",
      activityType: "strength",
      type: "Full Body",
      durationMin: 45,
      exercises: [],
      favorite: false,
    })
    expect(buildTemplate(payload).id).toBe("template-client-123")
  })

  it("rejects unsafe template ids", () => {
    expect(() => templatePayloadSchema.parse({
      id: "../other-account",
      name: "Invalid",
      activityType: "strength",
      type: "Full Body",
      durationMin: 45,
      exercises: [],
      favorite: false,
    })).toThrow()
  })
})
