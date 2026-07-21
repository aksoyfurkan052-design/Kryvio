import { describe, expect, it } from "vitest"
import { mapCatalogProduct } from "./billing"

describe("native Play Billing catalog mapping", () => {
  it("maps store-localized products without hardcoded prices", () => {
    expect(mapCatalogProduct({
      productId: "kryvio_pro",
      title: "Kryvio Pro",
      name: "Pro",
      basePlanId: "monthly",
      offerToken: "offer-token",
      formattedPrice: "9,99 €",
      priceCurrencyCode: "EUR",
      priceAmountMicros: 9_990_000,
      billingPeriod: "P1M",
    })).toMatchObject({ plan: "pro", formattedPrice: "9,99 €", priceAmountMicros: 9_990_000 })
  })

  it("rejects unknown products and unsupported billing periods", () => {
    const base = { title: "Unknown", name: "Unknown", basePlanId: "weekly", offerToken: "token", formattedPrice: "$1", priceCurrencyCode: "USD", priceAmountMicros: 1_000_000 }
    expect(mapCatalogProduct({ ...base, productId: "other", billingPeriod: "P1M" })).toBeNull()
    expect(mapCatalogProduct({ ...base, productId: "kryvio_ultra", billingPeriod: "P1W" })).toBeNull()
  })
})
