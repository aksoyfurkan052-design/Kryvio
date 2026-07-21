import { describe, expect, it } from "vitest"
import { hasSupportedImageSignature } from "./imageSecurity"

describe("image signature validation", () => {
  it("accepts supported image magic bytes", () => {
    expect(hasSupportedImageSignature(new Uint8Array([0xff, 0xd8, 0xff, 0x00]))).toBe(true)
    expect(hasSupportedImageSignature(new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]))).toBe(true)
    expect(hasSupportedImageSignature(new Uint8Array([82, 73, 70, 70, 0, 0, 0, 0, 87, 69, 66, 80]))).toBe(true)
  })

  it("rejects MIME-spoofed and truncated data", () => {
    expect(hasSupportedImageSignature(new TextEncoder().encode("<script>alert(1)</script>"))).toBe(false)
    expect(hasSupportedImageSignature(new Uint8Array([0xff, 0xd8]))).toBe(false)
    expect(hasSupportedImageSignature(new Uint8Array([82, 73, 70, 70]))).toBe(false)
  })
})
