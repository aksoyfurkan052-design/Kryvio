import { describe, expect, it } from "vitest"
import { bodyConcernSchema, recoverySafetyInputSchema, safetyInputFromRow } from "@/lib/recoverySafety"

const validConcern = {
  id: "right-knee",
  region: "right_knee",
  symptom: "joint_concern",
  intensity: 4,
  duration: "one_to_three_days",
  trend: "stable",
  suddenEvent: false,
  movementRestricted: false,
  visibleSwellingOrDeformity: false,
  numbnessOrWeakness: false,
}

describe("recovery safety validation", () => {
  it("accepts a strictly structured body concern", () => {
    expect(bodyConcernSchema.safeParse(validConcern).success).toBe(true)
  })

  it("rejects unknown regions and medical free-form fields", () => {
    expect(bodyConcernSchema.safeParse({ ...validConcern, region: "internal_organ" }).success).toBe(false)
    expect(bodyConcernSchema.safeParse({ ...validConcern, diagnosis: "strain" }).success).toBe(false)
  })

  it("falls back to empty safe input for invalid stored data", () => {
    expect(safetyInputFromRow({ body_concerns: [{ region: "unknown" }], urgent_signals: ["made_up"] })).toEqual({ bodyConcerns: [], urgentSignals: [] })
  })

  it("deduplicates at the domain layer while keeping the API input bounded", () => {
    const parsed = recoverySafetyInputSchema.parse({ bodyConcerns: [validConcern], urgentSignals: ["chest_pain"] })
    expect(parsed.bodyConcerns).toHaveLength(1)
    expect(parsed.urgentSignals).toEqual(["chest_pain"])
  })
})
