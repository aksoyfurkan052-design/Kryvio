import { describe, expect, it } from "vitest"
import { formatSupplementDose, normalizeSupplementDose } from "./supplements"

describe("V41 supplement dose", () => {
  it("keeps amount and unit structured", () => {
    expect(normalizeSupplementDose(5, "g")).toEqual({ amount: 5, unit: "g" })
    expect(formatSupplementDose(5, "g")).toBe("5 g")
    expect(formatSupplementDose(250, "mcg")).toBe("250 mcg")
  })

  it("rejects invalid or out-of-range amounts", () => {
    expect(normalizeSupplementDose(0, "mg")).toBeNull()
    expect(normalizeSupplementDose(Number.NaN, "g")).toBeNull()
    expect(normalizeSupplementDose(100_001, "mcg")).toBeNull()
  })
})
