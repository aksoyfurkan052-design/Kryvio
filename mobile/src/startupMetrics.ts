export type StartupMetricName =
  | "time_to_app_shell"
  | "time_to_first_meaningful_content"
  | "time_to_today_decision"
  | "time_to_interactive"
  | "bootstrap_network_duration"

type StartupMark = "app_start" | "app_shell" | "first_meaningful_content" | "today_decision" | "interactive" | "bootstrap_start" | "bootstrap_end"

type Clock = { now(): number }

export class StartupMetricRecorder {
  private readonly marks = new Map<StartupMark, number>()

  constructor(private readonly clock: Clock = performance) {}

  start(at = this.clock.now()) {
    if (!this.marks.has("app_start")) this.marks.set("app_start", at)
    return this.snapshot()
  }

  mark(name: StartupMark) {
    if (!this.marks.has(name)) this.marks.set(name, this.clock.now())
    return this.snapshot()
  }

  snapshot(): Partial<Record<StartupMetricName, number>> {
    return compact({
      time_to_app_shell: this.duration("app_start", "app_shell"),
      time_to_first_meaningful_content: this.duration("app_start", "first_meaningful_content"),
      time_to_today_decision: this.duration("app_start", "today_decision"),
      time_to_interactive: this.duration("app_start", "interactive"),
      bootstrap_network_duration: this.duration("bootstrap_start", "bootstrap_end"),
    })
  }

  private duration(start: StartupMark, end: StartupMark) {
    const startAt = this.marks.get(start)
    const endAt = this.marks.get(end)
    return startAt === undefined || endAt === undefined ? undefined : Math.max(0, endAt - startAt)
  }
}

const recorder = new StartupMetricRecorder()

export function startStartupMeasurement() {
  recorder.start(typeof performance === "undefined" ? undefined : 0)
  publish(recorder.snapshot())
}

export function markStartup(name: StartupMark) {
  const snapshot = recorder.mark(name)
  publish(snapshot)
  return snapshot
}

export function startupMetricSnapshot() {
  return recorder.snapshot()
}

function compact(input: Record<StartupMetricName, number | undefined>) {
  return Object.fromEntries(Object.entries(input).filter((entry): entry is [StartupMetricName, number] => entry[1] !== undefined))
}

function publish(snapshot: Partial<Record<StartupMetricName, number>>) {
  if (typeof window === "undefined") return
  Object.defineProperty(window, "__KRYVIO_STARTUP_METRICS__", {
    configurable: true,
    enumerable: false,
    value: Object.freeze({ ...snapshot }),
    writable: false,
  })
}
