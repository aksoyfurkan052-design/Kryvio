import { describe, expect, it } from "vitest"
import { formatDate, formatMetric, formatNumber, formatRelativeAge } from "./format"

describe("localized product formatting", () => {
  it("uses the requested decimal separator and grouping", () => {
    expect(formatNumber(90.5, "de")).toBe("90,5")
    expect(formatNumber(11586, "de")).toBe("11.586")
    expect(formatNumber(11586, "en")).toBe("11,586")
  })

  it("keeps values and units together", () => {
    expect(formatMetric(90, "kg", "de")).toBe("90\u00a0kg")
    expect(formatMetric(null, "ms", "en")).toBe("—")
  })

  it("formats dates and relative age without browser-locale inference", () => {
    expect(formatDate("2026-07-17T12:00:00Z", "de", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "UTC" })).toBe("17.07.2026")
    expect(formatRelativeAge(72, "en")).toContain("3 days ago")
  })
})
