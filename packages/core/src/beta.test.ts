import { describe, expect, it } from "vitest"
import { createIntroState, normalizeBetaAccess, publicAccess, shouldShowSignatureIntro } from "./beta"

describe("closed beta contracts", () => {
  it("grants active invite rows without treating them as Stripe purchases", () => {
    expect(normalizeBetaAccess({ status: "accepted", plan: "ultra", expires_at: "2026-08-01T00:00:00.000Z" }, new Date("2026-07-10T00:00:00.000Z"))).toMatchObject({
      granted: true,
      status: "accepted",
      plan: "ultra",
      source: "invite",
    })
  })

  it("fails closed for missing and expired invites", () => {
    expect(normalizeBetaAccess(null, new Date("2026-07-10T00:00:00.000Z")).granted).toBe(false)
    expect(normalizeBetaAccess({ status: "invited", plan: "ultra", expires_at: "2026-07-01T00:00:00.000Z" }, new Date("2026-07-10T00:00:00.000Z"))).toMatchObject({ granted: false, status: "expired" })
  })

  it("represents public access without granting a paid plan", () => {
    expect(publicAccess()).toEqual({ granted: true, status: "public", plan: "free", source: "public" })
    expect(normalizeBetaAccess({ status: "public" })).toEqual({ granted: true, status: "public", plan: "free", source: "public" })
  })

  it("shows the signature intro only once per release and respects reduced motion", () => {
    expect(shouldShowSignatureIntro(createIntroState("v35", null, false))).toBe(true)
    expect(shouldShowSignatureIntro(createIntroState("v35", "v35", false))).toBe(false)
    expect(shouldShowSignatureIntro(createIntroState("v35", null, true))).toBe(false)
  })
})

