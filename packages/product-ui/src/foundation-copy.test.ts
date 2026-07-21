import { describe, expect, it } from "vitest"
import { foundationCopy, getFoundationCopy } from "./foundation-copy"

describe("foundation copy", () => {
  it("falls back to English for an unsupported or missing locale", () => {
    expect(getFoundationCopy(undefined)).toBe(foundationCopy.en)
    expect(getFoundationCopy("fr")).toBe(foundationCopy.en)
  })

  it("keeps navigation, quick add and shared status copy complete in every supported locale", () => {
    for (const locale of ["en", "de", "tr"] as const) {
      const copy = getFoundationCopy(locale)
      expect(Object.keys(copy.navigation)).toEqual(["today", "nutrition", "training", "recovery", "coach", "account"])
      expect(Object.keys(copy.quickAdd)).toEqual(["title", "food", "barcode", "weight", "checkin", "training"])
      expect(copy.quickAdd.food.title.length).toBeGreaterThan(3)
      expect(copy.quickAdd.food.detail.length).toBeGreaterThan(3)
      expect(copy.common.auth.createAccount.length).toBeGreaterThan(3)
      expect(Object.keys(copy.common.sync)).toEqual([
        "title",
        "queue",
        "source",
        "permission",
        "granted",
        "partial",
        "denied",
        "notRequested",
      ])
      expect(copy.common.sync.notRequested.length).toBeGreaterThan(3)
      expect(copy.common.onboarding.invalid.length).toBeGreaterThan(10)
      expect(copy.common.weight.title.length).toBeGreaterThan(3)
    }
  })

  it("does not contain common UTF-8 decoding artifacts", () => {
    const serialized = JSON.stringify(foundationCopy)
    expect(serialized).not.toMatch(/[ÃÂ�]/)
  })
})
