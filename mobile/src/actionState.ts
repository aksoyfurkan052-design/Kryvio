export type ActionPhase =
  | "idle"
  | "validating"
  | "pending"
  | "success"
  | "error"
  | "cancelled"
  | "timed_out"

export type ActionStateEvent = {
  actionId: string
  requestId: string
  phase: ActionPhase
  result?: "success" | "error" | "cancelled" | "timed_out"
}

type ActionObserver = (event: ActionStateEvent) => void
type IdFactory = () => string

export class ActionGate {
  private readonly flights = new Map<string, Promise<unknown>>()

  constructor(
    private readonly observe?: ActionObserver,
    private readonly createId: IdFactory = defaultId,
  ) {}

  run<T>(actionId: string, operation: () => Promise<T>): Promise<T> {
    const existing = this.flights.get(actionId)
    if (existing) return existing as Promise<T>

    const requestId = this.createId()
    this.observe?.({ actionId, requestId, phase: "validating" })
    const promise = Promise.resolve()
      .then(() => {
        this.observe?.({ actionId, requestId, phase: "pending" })
        return operation()
      })
      .then(
        (value) => {
          this.observe?.({ actionId, requestId, phase: "success", result: "success" })
          return value
        },
        (error: unknown) => {
          const result = classifyActionFailure(error)
          this.observe?.({ actionId, requestId, phase: result === "timed_out" ? "timed_out" : result, result })
          throw error
        },
      )
      .finally(() => {
        if (this.flights.get(actionId) === promise) {
          this.flights.delete(actionId)
          this.observe?.({ actionId, requestId, phase: "idle" })
        }
      })

    this.flights.set(actionId, promise)
    return promise
  }

  active(actionId: string) {
    return this.flights.get(actionId) ?? null
  }

  pending(actionId?: string) {
    return actionId ? this.flights.has(actionId) : this.flights.size > 0
  }
}

type PendingWrite<T, R> = {
  value: T
  write: (value: T) => Promise<R>
  listeners: Array<{ resolve: (value: R) => void; reject: (error: unknown) => void }>
}

export class LatestWriteQueue<T, R> {
  private running = false
  private queued: PendingWrite<T, R> | null = null

  enqueue(value: T, write: (value: T) => Promise<R>): Promise<R> {
    const result = new Promise<R>((resolve, reject) => {
      if (this.queued) {
        this.queued.value = value
        this.queued.write = write
        this.queued.listeners.push({ resolve, reject })
      } else {
        this.queued = { value, write, listeners: [{ resolve, reject }] }
      }
    })
    void this.drain()
    return result
  }

  pending() {
    return this.running || this.queued !== null
  }

  private async drain() {
    if (this.running) return
    this.running = true
    try {
      while (this.queued) {
        const current = this.queued
        this.queued = null
        try {
          const value = await current.write(current.value)
          current.listeners.forEach((listener) => listener.resolve(value))
        } catch (error) {
          current.listeners.forEach((listener) => listener.reject(error))
        }
      }
    } finally {
      this.running = false
    }
  }
}

function classifyActionFailure(error: unknown): "error" | "cancelled" | "timed_out" {
  const message = error instanceof Error ? error.message : String(error)
  if (/cancel/i.test(message)) return "cancelled"
  if (/timeout|timed.?out/i.test(message)) return "timed_out"
  return "error"
}

function defaultId() {
  return typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
    ? crypto.randomUUID()
    : `request-${Date.now()}-${Math.random().toString(16).slice(2)}`
}
