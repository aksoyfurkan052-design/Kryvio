import { describe, expect, it } from "vitest"
import { validateProfileDraft } from "@/lib/profileValidation"

const valid = {
  name: "Test User",
  age: 30,
  heightCm: 178,
  weightKg: 80,
  targetWeightKg: 76,
  trainingExperienceMonths: 24,
}

describe("validateProfileDraft", () => {
  it("accepts a complete adult profile", () => {
    expect(validateProfileDraft(valid)).toBeNull()
  })

  it("rejects invalid or non-finite body values", () => {
    expect(validateProfileDraft({ ...valid, weightKg: Number.NaN })).toBe("weightKg")
    expect(validateProfileDraft({ ...valid, age: 17 })).toBe("age")
    expect(validateProfileDraft({ ...valid, heightCm: 240 })).toBe("heightCm")
  })
})
