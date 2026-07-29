import { afterEach, describe, expect, it, vi } from "vitest"
import { configureQaRuntimeControls, installKryvioQaRuntime, QaEventBuffer } from "./qaRuntime"

afterEach(() => {
  configureQaRuntimeControls(null)
  vi.unstubAllGlobals()
})

describe("QA runtime event buffer", () => {
  it("keeps only bounded, privacy-safe structural events", () => {
    const buffer = new QaEventBuffer()
    for (let index = 0; index < 520; index += 1) {
      buffer.append({
        at: index,
        kind: "click",
        route: "/root/today",
        screenId: "today",
        actionId: "today-primary",
        overlayStack: [],
        trusted: true,
      })
    }

    const events = buffer.snapshot()
    expect(events).toHaveLength(500)
    expect(events[0].sequence).toBe(21)
    expect(events.at(-1)).toMatchObject({
      route: "/root/today",
      screenId: "today",
      actionId: "today-primary",
    })
    expect(JSON.stringify(events)).not.toMatch(/email|weight|meal|health|token|image/i)
  })

  it("returns copies and clears without leaking mutable state", () => {
    const buffer = new QaEventBuffer()
    buffer.append({ at: 1, kind: "navigation", route: "/root/today", screenId: "today", actionId: "root-navigation", navigationTarget: "coach", overlayStack: ["sheet"] })
    const snapshot = buffer.snapshot()
    snapshot[0].overlayStack.push("mutated")
    expect(buffer.snapshot()[0].overlayStack).toEqual(["sheet"])
    buffer.clear()
    expect(buffer.snapshot()).toEqual([])
  })

  it("exposes only configured QA queue and test-clock controls", async () => {
    const listeners = new Map<string, EventListener>()
    const documentMock = {
      addEventListener: (name: string, listener: EventListener) => listeners.set(name, listener),
      removeEventListener: (name: string) => listeners.delete(name),
      querySelector: () => null,
      querySelectorAll: () => [],
      elementsFromPoint: () => [],
    }
    vi.stubGlobal("window", {})
    vi.stubGlobal("document", documentMock)
    configureQaRuntimeControls({
      offlineQueue: async () => ({ count: 1, operations: [{ operationType: "check_in_upsert", ownerScopeMatches: true, environmentScopeMatches: true, projectScopeMatches: true, idempotencyKeyPresent: true, dayKey: "2026-07-27", retryCount: 0, terminal: "pending" }] }),
      testClock: async () => ({ active: false, instant: null }),
      setTestClock: async (instant) => ({ active: true, instant }),
      clearTestClock: async () => ({ active: false, instant: null }),
    })
    const uninstall = installKryvioQaRuntime(true)
    const api = (window as Window).__KRYVIO_QA_RUNTIME__!
    expect(await api.offlineQueue()).toMatchObject({ count: 1, operations: [expect.objectContaining({ operationType: "check_in_upsert" })] })
    expect(await api.setTestClock("2026-07-28T00:02:00.000Z")).toEqual({ active: true, instant: "2026-07-28T00:02:00.000Z" })
    expect(JSON.stringify(await api.offlineQueue())).not.toMatch(/token|email|notes|userId|projectId/)
    uninstall()
  })
})
