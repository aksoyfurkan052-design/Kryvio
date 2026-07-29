import { describe, expect, it, vi } from "vitest"
import { handoffBarcodeScanToManualLookup } from "./barcodeFallback"

describe("manual barcode handoff", () => {
  it("cancels and settles the camera flight before running the first manual lookup", async () => {
    const order: string[] = []
    let settleScan: (() => void) | undefined
    const activeScan = new Promise<void>((resolve) => { settleScan = resolve })
    const cancel = vi.fn(async () => {
      order.push("cancel")
      settleScan?.()
    })
    const lookup = vi.fn(async () => {
      order.push("lookup")
      return "product"
    })

    await expect(handoffBarcodeScanToManualLookup(activeScan, cancel, lookup)).resolves.toBe("product")
    expect(cancel).toHaveBeenCalledOnce()
    expect(lookup).toHaveBeenCalledOnce()
    expect(order).toEqual(["cancel", "lookup"])
  })

  it("continues after the native scan reports its expected cancellation", async () => {
    const lookup = vi.fn(async () => "product")
    await expect(handoffBarcodeScanToManualLookup(
      Promise.reject(new Error("scan_cancelled")),
      async () => undefined,
      lookup,
    )).resolves.toBe("product")
    expect(lookup).toHaveBeenCalledOnce()
  })
})
