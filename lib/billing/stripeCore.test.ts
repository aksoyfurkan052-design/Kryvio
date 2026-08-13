import { describe, expect, it } from "vitest"
import { formatStripeAmount, normalizeBillingLocale, planForConfiguredStripePrice, stripeEnvironmentKey, stripeWebhookEventAllowed } from "./stripeCore"

describe("Stripe release security", () => {
  it("maps only an unambiguous configured provider price", () => {
    const prices = { pro: ["price_pro_month"], ultra: ["price_ultra_month"] }
    expect(planForConfiguredStripePrice("price_pro_month", prices)).toBe("pro")
    expect(planForConfiguredStripePrice("price_ultra_month", prices)).toBe("ultra")
    expect(planForConfiguredStripePrice("price_unknown", prices)).toBeNull()
    expect(planForConfiguredStripePrice("price_shared", { pro: ["price_shared"], ultra: ["price_shared"] })).toBeNull()
  })

  it("normalizes supported locales without trusting arbitrary input", () => {
    expect(normalizeBillingLocale("de-AT")).toBe("de")
    expect(normalizeBillingLocale("tr_TR")).toBe("tr")
    expect(normalizeBillingLocale("fr-FR")).toBe("en")
  })

  it("formats provider amounts with the requested supported locale", () => {
    expect(formatStripeAmount(999, "eur", "de")).toMatch(/9,99/)
    expect(formatStripeAmount(999, "eur", "en")).toMatch(/9\.99/)
    expect(formatStripeAmount(2799, "eur", "tr")).toMatch(/27,99/)
  })

  it("rejects live events until the paid production gate is explicit", () => {
    expect(stripeWebhookEventAllowed({ livemode: true, vercelEnv: "production", releaseMode: "paid", productionMode: "disabled" })).toBe(false)
    expect(stripeWebhookEventAllowed({ livemode: true, vercelEnv: "production", releaseMode: "public_beta", productionMode: "enabled" })).toBe(false)
    expect(stripeWebhookEventAllowed({ livemode: true, vercelEnv: "production", releaseMode: "paid", productionMode: "enabled" })).toBe(true)
  })

  it("accepts only test events in an explicitly enabled non-production environment", () => {
    expect(stripeWebhookEventAllowed({ livemode: false, vercelEnv: "preview", testMode: "enabled" })).toBe(true)
    expect(stripeWebhookEventAllowed({ livemode: true, vercelEnv: "preview", testMode: "enabled" })).toBe(false)
    expect(stripeWebhookEventAllowed({ livemode: false, vercelEnv: "preview", testMode: "disabled" })).toBe(false)
  })

  it("binds provider events to one explicit runtime environment", () => {
    expect(stripeEnvironmentKey({ livemode: true, vercelEnv: "production" })).toBe("production")
    expect(stripeEnvironmentKey({ livemode: false, vercelEnv: "preview" })).toBe("preview")
    expect(stripeEnvironmentKey({ livemode: false, vercelEnv: "development" })).toBe("development")
    expect(stripeEnvironmentKey({ livemode: false, nodeEnv: "test" })).toBe("test")
    expect(stripeEnvironmentKey({ livemode: false, nodeEnv: "production" })).toBe("local")
  })
})
