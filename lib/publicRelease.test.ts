import { describe, expect, it } from "vitest"
import { isIndexablePublicRelease, publicReleaseMode, publicReleaseOrigin } from "./publicRelease"

describe("public release metadata", () => {
  it("keeps closed beta and unknown builds out of search indexing", () => {
    expect(isIndexablePublicRelease("closed_beta")).toBe(false)
    expect(isIndexablePublicRelease(undefined)).toBe(false)
    expect(isIndexablePublicRelease("public_beta")).toBe(true)
    expect(isIndexablePublicRelease("paid")).toBe(true)
  })

  it("normalizes unknown release modes to closed beta", () => {
    expect(publicReleaseMode(undefined)).toBe("closed_beta")
    expect(publicReleaseMode("preview")).toBe("closed_beta")
    expect(publicReleaseMode("public_beta")).toBe("public_beta")
    expect(publicReleaseMode("paid")).toBe("paid")
  })

  it("accepts only an HTTPS public origin", () => {
    expect(publicReleaseOrigin("https://app.example.test/path")).toBe("https://app.example.test")
    expect(publicReleaseOrigin("http://localhost:3000")).toBe("https://kryvio-v24-adaptive-i18n.vercel.app")
  })
})
