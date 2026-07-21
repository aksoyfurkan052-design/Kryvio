import { describe, expect, it } from "vitest"
import { confidenceLabel } from "./trust-display"

describe("confidenceLabel", () => {
  it("localizes qualitative AI confidence without exposing a percent", () => {
    expect(confidenceLabel("de", 1, { context: "ai_estimate" })).toBe("Hoch")
    expect(confidenceLabel("en", 0.6, { context: "ai_estimate" })).toBe("Medium")
    expect(confidenceLabel("tr", 0.2, { context: "ai_estimate" })).toBe("Düşük")
  })
})
