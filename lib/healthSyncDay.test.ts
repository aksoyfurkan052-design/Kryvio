import { describe, expect, it } from "vitest"
import { currentHealthSyncDayKey } from "./healthSyncDay"

describe("currentHealthSyncDayKey", () => {
  it("uses the authenticated user timezone instead of the newest uploaded record date", () => {
    const now = new Date("2026-07-20T21:13:00.000Z")

    expect(currentHealthSyncDayKey("Europe/Istanbul", now)).toBe("2026-07-21")
    expect(currentHealthSyncDayKey("Europe/Vienna", now)).toBe("2026-07-20")
  })
})
