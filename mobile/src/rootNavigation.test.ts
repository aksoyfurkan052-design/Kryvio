import { describe, expect, it, vi } from "vitest"
import { ROOT_TAB_IDS, RootNavigationScheduler, accountNavigation, rootNavigation, selectRootNavigation, type RootTabId } from "./rootNavigation"

describe("atomic root navigation", () => {
  it("keeps route, active tab, title and content aligned for all 20 directional switches", () => {
    let transitions = 0
    for (const from of ROOT_TAB_IDS) {
      for (const to of ROOT_TAB_IDS) {
        if (from === to) continue
        transitions += 1
        const next = selectRootNavigation(rootNavigation(from), to)
        expect(next).toEqual({
          surface: "root",
          route: `/root/${to}`,
          tabId: to,
          titleKey: to === "recovery" ? "recoveryNav" : to,
          contentKey: `root:${to}`,
        })
      }
    }
    expect(transitions).toBe(20)
  })

  it("keeps the exact current object for a duplicate tap", () => {
    const current = rootNavigation("coach")
    expect(selectRootNavigation(current, "coach")).toBe(current)
  })

  it("coalesces rapid taps so only the last valid root tab commits", () => {
    const frames: FrameRequestCallback[] = []
    const schedule = vi.fn((callback: FrameRequestCallback) => {
      frames.push(callback)
      return frames.length
    })
    const commit = vi.fn<(tabId: RootTabId) => void>()
    const scheduler = new RootNavigationScheduler(schedule, vi.fn())

    scheduler.request("recovery", commit)
    scheduler.request("coach", commit)
    scheduler.request("nutrition", commit)
    expect(schedule).toHaveBeenCalledTimes(1)
    frames[0](0)
    expect(commit).toHaveBeenCalledTimes(1)
    expect(commit).toHaveBeenCalledWith("nutrition")
  })

  it("keeps the Window receiver for the default frame scheduler", () => {
    const frames: FrameRequestCallback[] = []
    const request = vi.fn(function (this: typeof globalThis, callback: FrameRequestCallback) {
      if (this !== globalThis) throw new TypeError("Illegal invocation")
      frames.push(callback)
      return 17
    })
    const cancel = vi.fn(function (this: typeof globalThis, _handle: number) {
      if (this !== globalThis) throw new TypeError("Illegal invocation")
    })
    vi.stubGlobal("requestAnimationFrame", request)
    vi.stubGlobal("cancelAnimationFrame", cancel)

    try {
      const commit = vi.fn<(tabId: RootTabId) => void>()
      const scheduler = new RootNavigationScheduler()
      scheduler.request("recovery", commit)
      expect(request).toHaveBeenCalledTimes(1)
      frames[0](0)
      expect(commit).toHaveBeenCalledWith("recovery")

      scheduler.request("coach", commit)
      scheduler.cancel()
      expect(cancel).toHaveBeenCalledWith(17)
    } finally {
      vi.unstubAllGlobals()
    }
  })

  it("cancels a pending root change when account detail navigation wins", () => {
    const frames: FrameRequestCallback[] = []
    const cancel = vi.fn()
    const commit = vi.fn<(tabId: RootTabId) => void>()
    const scheduler = new RootNavigationScheduler((callback) => { frames.push(callback); return 42 }, cancel)
    scheduler.request("coach", commit)
    scheduler.cancel()
    expect(cancel).toHaveBeenCalledWith(42)
    expect(accountNavigation("coach")).toMatchObject({ surface: "account", tabId: null, contentKey: "account", returnTabId: "coach" })
  })

  it("returns account detail navigation to the root tab that opened it", () => {
    for (const tabId of ROOT_TAB_IDS) {
      const account = accountNavigation(tabId)
      expect(rootNavigation(account.returnTabId)).toBe(rootNavigation(tabId))
    }
  })

  it("Today to Recovery to Coach ends in one coherent Coach snapshot", () => {
    const afterRecovery = selectRootNavigation(rootNavigation("today"), "recovery")
    const afterCoach = selectRootNavigation(afterRecovery, "coach")
    expect(afterCoach).toEqual(rootNavigation("coach"))
  })

  it("keeps all fields coherent through fifty sequential root transitions", () => {
    let current = rootNavigation("today")
    const sequence = Array.from({ length: 50 }, (_, index) => ROOT_TAB_IDS[(index + 1) % ROOT_TAB_IDS.length])
    for (const tabId of sequence) {
      current = selectRootNavigation(current, tabId) as typeof current
      expect(current).toEqual(rootNavigation(tabId))
    }
  })
})
