import { describe, expect, it } from "vitest"
import { buildHealthDashboardSnapshot } from "./health"

describe("V41 health dashboard snapshot", () => {
  it("merges the freshest valid value for each signal", () => {
    const snapshot = buildHealthDashboardSnapshot([
      {
        date_key: "2026-07-13",
        sleep_minutes: 0,
        hrv_ms: null,
        resting_heart_rate: 0,
        steps: 8_240,
        active_energy_kcal: 310,
        source: "health_connect",
        source_updated_at: "2026-07-13T10:00:00.000Z",
      },
      {
        date_key: "2026-07-12",
        sleep_minutes: 452,
        hrv_ms: 61,
        hrv_method: "rmssd",
        resting_heart_rate: 52,
        steps: 6_100,
        source: "health_connect",
        source_updated_at: "2026-07-13T07:10:00.000Z",
      },
    ], new Date("2026-07-13T11:00:00.000Z"))

    expect(snapshot).toMatchObject({
      sleep_minutes: 452,
      hrv_ms: 61,
      hrv_method: "rmssd",
      resting_heart_rate: 52,
      steps: 8_240,
      active_energy_kcal: 310,
      available_signals: 5,
      has_data: true,
    })
  })

  it("does not present zero placeholders as synchronized measurements", () => {
    const snapshot = buildHealthDashboardSnapshot([
      { date_key: "2026-07-13", sleep_minutes: 0, hrv_ms: 0, resting_heart_rate: 0, steps: 0 },
    ], new Date("2026-07-13T11:00:00.000Z"))

    expect(snapshot.sleep_minutes).toBeNull()
    expect(snapshot.hrv_ms).toBeNull()
    expect(snapshot.resting_heart_rate).toBeNull()
    expect(snapshot.steps).toBeNull()
    expect(snapshot.has_data).toBe(false)
  })
})
