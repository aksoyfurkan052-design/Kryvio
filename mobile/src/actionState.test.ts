import { describe, expect, it, vi } from "vitest"
import { ActionGate, LatestWriteQueue } from "./actionState"

describe("ActionGate", () => {
  it("shares one request for rapid duplicate actions and unlocks deterministically", async () => {
    let release: ((value: string) => void) | undefined
    const operation = vi.fn(() => new Promise<string>((resolve) => { release = resolve }))
    const events: string[] = []
    const gate = new ActionGate((event) => events.push(event.phase), () => "request-1")

    const first = gate.run("meal-save", operation)
    const second = gate.run("meal-save", operation)

    expect(first).toBe(second)
    await Promise.resolve()
    expect(operation).toHaveBeenCalledOnce()
    expect(gate.pending("meal-save")).toBe(true)
    release?.("saved")
    await expect(first).resolves.toBe("saved")
    expect(gate.pending("meal-save")).toBe(false)
    expect(events).toEqual(["validating", "pending", "success", "idle"])
  })

  it("reports timeout and cancellation without leaving the action locked", async () => {
    const events: string[] = []
    const gate = new ActionGate((event) => events.push(`${event.phase}:${event.result ?? ""}`), () => "request-2")

    await expect(gate.run("scan", async () => { throw new Error("scan_timeout") })).rejects.toThrow("scan_timeout")
    await expect(gate.run("scan", async () => { throw new Error("scan_cancelled") })).rejects.toThrow("scan_cancelled")

    expect(gate.pending()).toBe(false)
    expect(events).toContain("timed_out:timed_out")
    expect(events).toContain("cancelled:cancelled")
  })
})

describe("LatestWriteQueue", () => {
  it("serializes writes and coalesces queued snapshots to the latest value", async () => {
    let releaseFirst: (() => void) | undefined
    const writes: number[] = []
    const queue = new LatestWriteQueue<number, number>()
    const writer = vi.fn(async (value: number) => {
      writes.push(value)
      if (value === 1) await new Promise<void>((resolve) => { releaseFirst = resolve })
      return value
    })

    const first = queue.enqueue(1, writer)
    const second = queue.enqueue(2, writer)
    const third = queue.enqueue(3, writer)
    releaseFirst?.()

    await expect(first).resolves.toBe(1)
    await expect(second).resolves.toBe(3)
    await expect(third).resolves.toBe(3)
    expect(writes).toEqual([1, 3])
    expect(queue.pending()).toBe(false)
  })
})
