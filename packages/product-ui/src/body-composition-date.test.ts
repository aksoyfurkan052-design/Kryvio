import { describe, expect, it } from "vitest"
import { bodyCompositionDateToIso } from "./body-composition-date"

describe("body composition date conversion", () => {
  it("does not turn a same-day morning entry into a future measurement", () => {
    const now = new Date("2026-08-15T08:47:00.000Z")

    expect(bodyCompositionDateToIso("2026-08-15", now)).toBe(now.toISOString())
  })

  it("keeps a valid earlier calendar day before the current instant", () => {
    const now = new Date("2026-08-15T15:00:00.000Z")
    const measuredAt = bodyCompositionDateToIso("2026-08-14", now)

    expect(Date.parse(measuredAt)).toBeLessThan(now.getTime())
  })

  it("falls back to the current instant for an invalid calendar date", () => {
    const now = new Date("2026-08-15T15:00:00.000Z")

    expect(bodyCompositionDateToIso("2026-02-30", now)).toBe(now.toISOString())
  })
})
