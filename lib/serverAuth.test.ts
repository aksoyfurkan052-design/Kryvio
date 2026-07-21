import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

const mocks = vi.hoisted(() => ({
  createClient: vi.fn(),
  getSupabaseAdmin: vi.fn(),
}))

vi.mock("server-only", () => ({}))
vi.mock("@supabase/supabase-js", () => ({ createClient: mocks.createClient }))
vi.mock("@/lib/supabaseAdmin", () => ({ getSupabaseAdmin: mocks.getSupabaseAdmin }))

import { authenticateRequest } from "@/lib/serverAuth"

describe("authenticateRequest MFA assurance", () => {
  const getUser = vi.fn()
  const getAuthenticatorAssuranceLevel = vi.fn()

  beforeEach(() => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://example.supabase.co"
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = "sb_publishable_test"
    getUser.mockResolvedValue({ data: { user: { id: "owner-id", email: "owner@example.com" } }, error: null })
    getAuthenticatorAssuranceLevel.mockResolvedValue({ data: { currentLevel: "aal2", nextLevel: "aal2" }, error: null })
    mocks.createClient.mockReturnValue({ auth: { getUser, mfa: { getAuthenticatorAssuranceLevel } } })
    mocks.getSupabaseAdmin.mockReturnValue({
      from: () => ({ select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: { status: "owner" }, error: null }) }) }) }),
    })
  })

  afterEach(() => vi.clearAllMocks())

  it("passes the verified bearer JWT into the server-side AAL check", async () => {
    const request = new Request("https://kryvio.app/api/app/bootstrap", {
      headers: { Authorization: "Bearer aal2-access-token" },
    })

    const context = await authenticateRequest(request)

    expect(getUser).toHaveBeenCalledWith("aal2-access-token")
    expect(getAuthenticatorAssuranceLevel).toHaveBeenCalledWith("aal2-access-token")
    expect(context?.security.currentLevel).toBe("aal2")
  })

  it("rejects an owner AAL1 token outside the enrollment bootstrap path", async () => {
    getAuthenticatorAssuranceLevel.mockResolvedValue({ data: { currentLevel: "aal1", nextLevel: "aal2" }, error: null })
    const request = new Request("https://kryvio.app/api/health/summaries", {
      headers: { Authorization: "Bearer aal1-access-token" },
    })

    await expect(authenticateRequest(request)).resolves.toBeNull()
  })
})
