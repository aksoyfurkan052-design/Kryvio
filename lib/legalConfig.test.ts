import { beforeAll, describe, expect, it, vi } from "vitest"

vi.mock("server-only", () => ({}))

let getPublicLegalConfig: typeof import("./legalConfig").getPublicLegalConfig
let assertLegalReleaseReady: typeof import("./legalConfig").assertLegalReleaseReady
let getActiveLegalProcessors: typeof import("./legalConfig").getActiveLegalProcessors

beforeAll(async () => {
  const legalConfigModule = await import("./legalConfig")
  getPublicLegalConfig = legalConfigModule.getPublicLegalConfig
  assertLegalReleaseReady = legalConfigModule.assertLegalReleaseReady
  getActiveLegalProcessors = legalConfigModule.getActiveLegalProcessors
})

describe("legal release configuration", () => {
  it("allows an incomplete closed beta but exposes every missing public field", () => {
    const config = getPublicLegalConfig({ KRYVIO_RELEASE_MODE: "closed_beta" })
    expect(config.releaseReady).toBe(true)
    expect(config.configured).toBe(false)
    expect(config.missingRequiredFields).toContain("KRYVIO_LEGAL_OPERATOR_NAME")
  })

  it("blocks public or paid release when operator details are incomplete", () => {
    const config = getPublicLegalConfig({ KRYVIO_RELEASE_MODE: "paid" })
    expect(config.releaseReady).toBe(false)
    expect(() => assertLegalReleaseReady(config)).toThrow(/legal_configuration_incomplete/)
  })

  it("does not treat the closed-beta support fallback as an explicit public contact", () => {
    const config = getPublicLegalConfig({
      KRYVIO_RELEASE_MODE: "public_beta",
      KRYVIO_LEGAL_OPERATOR_NAME: "Test Operator",
      KRYVIO_LEGAL_ADDRESS_LINE1: "Test Street 1",
      KRYVIO_LEGAL_POSTAL_CODE: "1010",
      KRYVIO_LEGAL_CITY: "Vienna",
      KRYVIO_LEGAL_COUNTRY: "Austria",
    })
    expect(config.publicEmail).toBe("support@kryvio.app")
    expect(config.releaseReady).toBe(false)
    expect(config.missingRequiredFields).toContain("KRYVIO_LEGAL_PUBLIC_EMAIL")
  })

  it("accepts a complete public configuration and detects configured processors", () => {
    const env = {
      KRYVIO_RELEASE_MODE: "public_beta",
      KRYVIO_LEGAL_OPERATOR_NAME: "Test Operator",
      KRYVIO_LEGAL_ADDRESS_LINE1: "Test Street 1",
      KRYVIO_LEGAL_POSTAL_CODE: "1010",
      KRYVIO_LEGAL_CITY: "Vienna",
      KRYVIO_LEGAL_COUNTRY: "Austria",
      KRYVIO_LEGAL_PUBLIC_EMAIL: "legal@example.test",
      NEXT_PUBLIC_POSTHOG_KEY: "configured",
      USDA_FDC_API_KEY: "configured",
    }
    const config = getPublicLegalConfig(env)
    expect(config.releaseReady).toBe(true)
    expect(config.configured).toBe(true)
    expect(getActiveLegalProcessors(env)).toEqual(expect.arrayContaining(["Supabase", "Vercel Hosting", "PostHog", "USDA FoodData Central"]))
  })
})
