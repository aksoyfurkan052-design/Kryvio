import { describe, expect, it } from "vitest"
import { StartupMetricRecorder } from "./startupMetrics"

describe("StartupMetricRecorder", () => {
  it("measures every requested milestone from real marks", () => {
    let now = 100
    const recorder = new StartupMetricRecorder({ now: () => now })
    recorder.start()
    now = 130
    recorder.mark("app_shell")
    now = 180
    recorder.mark("bootstrap_start")
    now = 240
    recorder.mark("first_meaningful_content")
    now = 250
    recorder.mark("today_decision")
    now = 265
    recorder.mark("interactive")
    now = 300
    recorder.mark("bootstrap_end")

    expect(recorder.snapshot()).toEqual({
      time_to_app_shell: 30,
      time_to_first_meaningful_content: 140,
      time_to_today_decision: 150,
      time_to_interactive: 165,
      bootstrap_network_duration: 120,
    })
  })

  it("does not overwrite first-start marks during Strict Mode rerenders", () => {
    let now = 10
    const recorder = new StartupMetricRecorder({ now: () => now })
    recorder.start()
    now = 20
    recorder.start()
    now = 30
    recorder.mark("app_shell")
    now = 90
    recorder.mark("app_shell")
    expect(recorder.snapshot().time_to_app_shell).toBe(20)
  })
})
