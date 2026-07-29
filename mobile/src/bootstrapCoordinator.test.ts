import { describe, expect, it, vi } from "vitest"
import { BootstrapCoordinator } from "./bootstrapCoordinator"

function deferred<T>() {
  let resolve!: (value: T) => void
  let reject!: (error: unknown) => void
  const promise = new Promise<T>((resolvePromise, rejectPromise) => {
    resolve = resolvePromise
    reject = rejectPromise
  })
  return { promise, resolve, reject }
}

describe("BootstrapCoordinator", () => {
  it("shows cache while a slow network request stays in flight", async () => {
    const network = deferred<string>()
    const onCache = vi.fn()
    const coordinator = new BootstrapCoordinator()
    const result = coordinator.run({
      key: "token-a",
      readCache: async () => "cached Today",
      loadNetwork: () => network.promise,
      isCurrent: () => true,
      onCache,
    })

    await Promise.resolve()
    await Promise.resolve()
    expect(onCache).toHaveBeenCalledWith("cached Today")
    network.resolve("fresh Today")
    await expect(result).resolves.toBe("fresh Today")
  })

  it("uses one flight for Strict Mode and repeated initial callers", async () => {
    const network = deferred<string>()
    const readCache = vi.fn(async () => null)
    const loadNetwork = vi.fn(() => network.promise)
    const coordinator = new BootstrapCoordinator()
    const input = { key: "token-a", readCache, loadNetwork, isCurrent: () => true, onCache: vi.fn() }

    const first = coordinator.run(input)
    const second = coordinator.run(input)
    expect(first).toBe(second)
    network.resolve("fresh")
    await Promise.all([first, second])
    expect(readCache).toHaveBeenCalledTimes(1)
    expect(loadNetwork).toHaveBeenCalledTimes(1)
  })

  it("keeps cache available when offline, timeout, or server loading fails", async () => {
    for (const code of ["offline", "timeout", "server_error"]) {
      const onCache = vi.fn()
      const coordinator = new BootstrapCoordinator()
      const error = Object.assign(new Error(code), { code })
      const result = coordinator.run({
        key: code,
        readCache: async () => "last known Today",
        loadNetwork: async () => { throw error },
        isCurrent: () => true,
        onCache,
      })
      await expect(result).rejects.toBe(error)
      expect(onCache).toHaveBeenCalledWith("last known Today")
    }
  })

  it("does not apply a cache after the account token is no longer current", async () => {
    const coordinator = new BootstrapCoordinator()
    const onCache = vi.fn()
    const network = deferred<string>()
    const result = coordinator.run({
      key: "token-a",
      readCache: async () => "account-a",
      loadNetwork: () => network.promise,
      isCurrent: () => false,
      onCache,
    })
    await Promise.resolve()
    expect(onCache).not.toHaveBeenCalled()
    network.resolve("account-b")
    await result
  })

  it("does not flash stale cache when fresh data wins first", async () => {
    const cache = deferred<string | null>()
    const onCache = vi.fn()
    const coordinator = new BootstrapCoordinator()
    const result = coordinator.run({
      key: "token-a",
      readCache: () => cache.promise,
      loadNetwork: async () => "fresh Today",
      isCurrent: () => true,
      onCache,
    })
    await Promise.resolve()
    cache.resolve("stale Today")
    await expect(result).resolves.toBe("fresh Today")
    expect(onCache).not.toHaveBeenCalled()
  })
})
