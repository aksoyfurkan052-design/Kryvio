import { performance } from "node:perf_hooks"

export type TimedOperationResult<T> = {
  value: T
  durationMs: number
}

export function performanceNow() {
  return performance.now()
}

export async function timedOperation<T>(operation: () => Promise<T>): Promise<TimedOperationResult<T>> {
  const startedAt = performanceNow()
  const value = await operation()
  return { value, durationMs: performanceNow() - startedAt }
}

export function serverTiming(name: string, durationMs: number) {
  return `${name};dur=${Math.max(0, durationMs).toFixed(2)}`
}
