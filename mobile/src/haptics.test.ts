import { describe, expect, it, vi } from "vitest"
import { semanticHapticPattern, triggerSemanticHaptic } from "./haptics"

describe("semantic mobile haptics", () => {
  it("uses short, fixed semantic patterns", () => {
    expect(semanticHapticPattern("selection")).toBe(8)
    expect(semanticHapticPattern("success")).toEqual([12, 36, 18])
    expect(semanticHapticPattern("warning")).toEqual([18, 48, 18])
  })

  it("does nothing outside the native app", () => {
    const vibrate = vi.fn(() => true)
    expect(triggerSemanticHaptic("selection", { native: false, vibrator: { vibrate } })).toBe(false)
    expect(vibrate).not.toHaveBeenCalled()
  })

  it("never throws when vibration is unavailable or rejected", () => {
    expect(triggerSemanticHaptic("success", { native: true, vibrator: null })).toBe(false)
    expect(triggerSemanticHaptic("warning", { native: true, vibrator: { vibrate: () => { throw new Error("blocked") } } })).toBe(false)
  })
})
