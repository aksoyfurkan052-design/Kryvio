import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { FoodScanRequestIdentity } from "./foodScanRequest"

afterEach(() => {
  vi.unstubAllGlobals()
})

describe("Food Scan request identity", () => {
  beforeEach(() => {
    let sequence = 0
    vi.stubGlobal("crypto", { randomUUID: () => `request-${++sequence}` })
  })

  it("keeps one idempotency key while the same captured image is retried", () => {
    const identity = new FoodScanRequestIdentity()
    expect(identity.forImage("data:image/png;base64,one")).toBe("request-1")
    expect(identity.forImage("data:image/png;base64,one")).toBe("request-1")
    expect(identity.forImage("data:image/png;base64,two")).toBe("request-2")
  })

  it("rotates the identity after the flow is closed", () => {
    const identity = new FoodScanRequestIdentity()
    expect(identity.forImage("data:image/png;base64,one")).toBe("request-1")
    identity.clear()
    expect(identity.forImage("data:image/png;base64,one")).toBe("request-2")
  })
})
