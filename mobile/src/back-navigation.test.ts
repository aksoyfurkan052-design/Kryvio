import { beforeEach, describe, expect, it, vi } from "vitest"
import { readFileSync } from "node:fs"
import { resolve } from "node:path"
import { NativeBackDispatcher } from "./back-navigation"

describe("native back dispatcher", () => {
  let dispatcher: NativeBackDispatcher

  beforeEach(() => { dispatcher = new NativeBackDispatcher() })

  it("closes a picker before camera, sheet, modal and detail navigation", async () => {
    const calls: string[] = []
    dispatcher.register("detail", () => { calls.push("detail") })
    dispatcher.register("modal", () => { calls.push("modal") })
    dispatcher.register("sheet", () => { calls.push("sheet") })
    dispatcher.register("camera", () => { calls.push("camera") })
    dispatcher.register("picker", () => { calls.push("picker") })
    expect(dispatcher.activeLayer()).toBe("picker")
    await dispatcher.dispatch()
    expect(calls).toEqual(["picker"])
  })

  it("uses the most recently mounted handler within one layer", async () => {
    const first = vi.fn()
    const second = vi.fn()
    dispatcher.register("sheet", first)
    dispatcher.register("sheet", second)
    await dispatcher.dispatch()
    expect(second).toHaveBeenCalledOnce()
    expect(first).not.toHaveBeenCalled()
  })

  it("does not dispatch twice while a handler is still resolving", async () => {
    let release: (() => void) | undefined
    dispatcher.register("camera", () => new Promise<void>((resolve) => { release = resolve }))
    const first = dispatcher.dispatch()
    expect(await dispatcher.dispatch()).toBe(true)
    release?.()
    expect(await first).toBe(true)
  })

  it("returns false when no overlay or detail handler is active", async () => {
    expect(await dispatcher.dispatch()).toBe(false)
  })

  it("exposes the native barcode cancel control to overlay-aware Back handling", () => {
    const app = readFileSync(resolve(process.cwd(), "mobile/src/App.tsx"), "utf8")
    expect(app).toContain('data-kryvio-action="barcode:cancel" data-kryvio-overlay-close="true"')
  })
})

