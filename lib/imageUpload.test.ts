import sharp from "sharp"
import { beforeAll, describe, expect, it, vi } from "vitest"

vi.mock("server-only", () => ({}))

let sanitizeImageBytes: typeof import("./imageUpload").sanitizeImageBytes

beforeAll(async () => {
  sanitizeImageBytes = (await import("./imageUpload")).sanitizeImageBytes
})

describe("image sanitization", () => {
  it("decodes, bounds, rotates, re-encodes, and strips source metadata", async () => {
    const input = await sharp({ create: { width: 20, height: 10, channels: 3, background: "#66d9e8" } })
      .png()
      .withMetadata({ orientation: 6 })
      .toBuffer()
    const output = await sanitizeImageBytes(input, { maxPixels: 1_000, maxDimension: 16 })
    const metadata = await sharp(output).metadata()
    expect(metadata.format).toBe("jpeg")
    expect(Math.max(metadata.width ?? 0, metadata.height ?? 0)).toBeLessThanOrEqual(16)
    expect(metadata.exif).toBeUndefined()
  })

  it("rejects spoofed bytes", async () => {
    await expect(sanitizeImageBytes(new TextEncoder().encode("not an image"))).rejects.toThrow("invalid_image")
  })
})
