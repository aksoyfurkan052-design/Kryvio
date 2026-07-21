import { describe, expect, it } from "vitest"
import { addDaysToDayKey, createDayContext, dayBoundsUtc, dayKeyAt, normalizeTimeZone, resolveDayKey } from "./day-key"

describe("timezone-aware day keys", () => {
  it("resolves the same instant for Vienna and UTC without changing history", () => {
    const instant = "2026-07-19T22:30:00.000Z"
    expect(dayKeyAt(instant, "UTC")).toBe("2026-07-19")
    expect(dayKeyAt(instant, "Europe/Vienna")).toBe("2026-07-20")
    expect(resolveDayKey({ explicitDayKey: "2026-07-19", now: instant, timeZone: "Europe/Vienna" })).toBe("2026-07-19")
  })

  it("uses 23- and 25-hour bounds across Vienna DST transitions", () => {
    const spring = dayBoundsUtc("2026-03-29", "Europe/Vienna")
    expect(spring.start.toISOString()).toBe("2026-03-28T23:00:00.000Z")
    expect(spring.end.toISOString()).toBe("2026-03-29T22:00:00.000Z")
    expect(spring.end.getTime() - spring.start.getTime()).toBe(23 * 60 * 60 * 1000)

    const autumn = dayBoundsUtc("2026-10-25", "Europe/Vienna")
    expect(autumn.start.toISOString()).toBe("2026-10-24T22:00:00.000Z")
    expect(autumn.end.toISOString()).toBe("2026-10-25T23:00:00.000Z")
    expect(autumn.end.getTime() - autumn.start.getTime()).toBe(25 * 60 * 60 * 1000)
  })

  it("rolls over at local midnight and handles timezone changes", () => {
    expect(dayKeyAt("2026-07-19T21:59:59.999Z", "Europe/Vienna")).toBe("2026-07-19")
    expect(dayKeyAt("2026-07-19T22:00:00.000Z", "Europe/Vienna")).toBe("2026-07-20")
    expect(dayKeyAt("2026-07-19T22:00:00.000Z", "America/New_York")).toBe("2026-07-19")
  })

  it("keeps an offline operation on its original day after midnight", () => {
    const queued = createDayContext({ now: "2026-07-19T21:55:00.000Z", timeZone: "Europe/Vienna" })
    const replayed = createDayContext({ explicitDayKey: queued.dayKey, now: "2026-07-19T22:10:00.000Z", timeZone: "Europe/Vienna" })
    expect(queued.dayKey).toBe("2026-07-19")
    expect(replayed.dayKey).toBe("2026-07-19")
  })

  it("validates zones and calendar arithmetic", () => {
    expect(normalizeTimeZone("invalid/zone")).toBe("UTC")
    expect(addDaysToDayKey("2026-12-31", 1)).toBe("2027-01-01")
  })
})
