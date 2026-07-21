import { describe, expect, it, vi } from "vitest"
import { executeAtomicLogout } from "./logoutController"

function dependencies(overrides: Partial<Parameters<typeof executeAtomicLogout>[0]> = {}) {
  return {
    invalidateMemory: vi.fn(),
    stopAuthRefresh: vi.fn(),
    clearOfflineQueue: vi.fn(async () => undefined),
    clearHealthRetries: vi.fn(async () => undefined),
    clearAccountPreferences: vi.fn(async () => undefined),
    cancelMorningBriefing: vi.fn(async () => undefined),
    cancelSupplementReminders: vi.fn(async () => undefined),
    clearTemporaryFiles: vi.fn(async () => undefined),
    signOutRemote: vi.fn(async () => undefined),
    signOutLocal: vi.fn(async () => undefined),
    ...overrides,
  }
}

describe("executeAtomicLogout", () => {
  it("invalidates visible account state before asynchronous cleanup starts", async () => {
    const order: string[] = []
    const deps = dependencies({
      invalidateMemory: vi.fn(() => { order.push("memory") }),
      clearOfflineQueue: vi.fn(async () => { order.push("queue") }),
      signOutRemote: vi.fn(async () => { order.push("remote") }),
      signOutLocal: vi.fn(async () => { order.push("local") }),
    })

    await executeAtomicLogout(deps)

    expect(order[0]).toBe("memory")
    expect(order).toContain("queue")
    expect(order.at(-1)).toBe("local")
  })

  it("clears queues and cancels account reminders", async () => {
    const deps = dependencies()

    const result = await executeAtomicLogout(deps)

    expect(deps.clearOfflineQueue).toHaveBeenCalledOnce()
    expect(deps.clearHealthRetries).toHaveBeenCalledOnce()
    expect(deps.cancelMorningBriefing).toHaveBeenCalledOnce()
    expect(deps.cancelSupplementReminders).toHaveBeenCalledOnce()
    expect(result.cleanupErrors).toEqual([])
  })

  it("always removes the local auth session when remote sign-out fails", async () => {
    const deps = dependencies({ signOutRemote: vi.fn(async () => { throw new Error("network details") }) })

    const result = await executeAtomicLogout(deps)

    expect(deps.signOutLocal).toHaveBeenCalledOnce()
    expect(result.cleanupErrors).toContain("remote_sign_out_failed")
    expect(JSON.stringify(result)).not.toContain("network details")
  })

  it("continues remaining cleanup steps when one cleanup fails", async () => {
    const deps = dependencies({ clearHealthRetries: vi.fn(async () => { throw new Error("keystore unavailable") }) })

    const result = await executeAtomicLogout(deps)

    expect(deps.clearOfflineQueue).toHaveBeenCalledOnce()
    expect(deps.clearAccountPreferences).toHaveBeenCalledOnce()
    expect(deps.cancelSupplementReminders).toHaveBeenCalledOnce()
    expect(deps.signOutLocal).toHaveBeenCalledOnce()
    expect(result.cleanupErrors).toContain("health_retry_cleanup_failed")
    expect(JSON.stringify(result)).not.toContain("keystore unavailable")
  })
})
