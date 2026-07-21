import { describe, expect, it } from "vitest"
import { supplementGlyph } from "./supplement-icons"

describe("supplement icon resolver", () => {
  it("keeps built-in routines visually distinct", () => {
    expect(supplementGlyph("creatine", "Creatine")).toBe("creatine")
    expect(supplementGlyph("vitamin_d", "Vitamin D")).toBe("vitaminD")
    expect(supplementGlyph("protein_powder", "Whey")).toBe("proteinPowder")
  })

  it("recognizes common custom supplement categories in DE, EN and TR", () => {
    expect(supplementGlyph("custom", "Omega-3 Fischöl")).toBe("supplementOmega3")
    expect(supplementGlyph("custom", "Magnesium")).toBe("minerals")
    expect(supplementGlyph("custom", "Kolajen")).toBe("collagen")
    expect(supplementGlyph("custom", "Pre Workout Booster")).toBe("preWorkout")
    expect(supplementGlyph("custom", "Vitamin drops")).toBe("supplementDrops")
  })
})
