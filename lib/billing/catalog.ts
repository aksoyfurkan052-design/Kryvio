import "server-only"

import { unavailableBillingCatalog, type BillingCatalog, type BillingCatalogItem } from "@kryvio/core"
import { paymentsEnabledForCurrentEnvironment } from "@/lib/beta"
import { formatStripeAmount, normalizeBillingLocale, type BillingLocale } from "@/lib/billing/stripeCore"
import { getStripe, stripePriceId } from "@/lib/stripeServer"

export async function getBillingCatalog(provider: "stripe" | "google_play", locale: BillingLocale = "en"): Promise<BillingCatalog> {
  if (provider === "google_play") {
    const enabled = paymentsEnabledForCurrentEnvironment("google_play")
    return {
      provider: "google_play",
      status: enabled ? "ready" : "locked",
      productionPurchasesEnabled: enabled,
      products: [],
      fetchedAt: new Date().toISOString(),
      errorCode: enabled ? "native_catalog_required" : "closed_beta_locked",
    }
  }

  const stripe = getStripe()
  const configured = [
    { plan: "pro" as const, period: "P1M" as const, id: stripePriceId("pro", "monthly") },
    { plan: "pro" as const, period: "P1Y" as const, id: stripePriceId("pro", "yearly") },
    { plan: "ultra" as const, period: "P1M" as const, id: stripePriceId("ultra", "monthly") },
    { plan: "ultra" as const, period: "P1Y" as const, id: stripePriceId("ultra", "yearly") },
  ].filter((item): item is typeof item & { id: string } => Boolean(item.id))
  if (!stripe || !configured.length) return unavailableBillingCatalog("stripe", "configuration_missing")

  try {
    const prices = await Promise.all(configured.map(async (item) => ({ item, price: await stripe.prices.retrieve(item.id) })))
    const enabled = paymentsEnabledForCurrentEnvironment()
    const products: BillingCatalogItem[] = prices
      .filter(({ price }) => price.type === "recurring" && price.unit_amount !== null)
      .map(({ item, price }) => ({
        plan: item.plan,
        provider: "stripe",
        productId: price.id,
        basePlanId: null,
        offerToken: null,
        title: item.plan === "pro" ? "Kryvio Pro" : "Kryvio Ultra",
        formattedPrice: formatStripeAmount(price.unit_amount ?? 0, price.currency, locale),
        priceCurrencyCode: price.currency.toUpperCase(),
        priceAmountMicros: (price.unit_amount ?? 0) * 10_000,
        billingPeriod: item.period,
        available: Boolean(price.active && enabled),
      }))
    return {
      provider: "stripe",
      status: enabled ? "ready" : "locked",
      productionPurchasesEnabled: enabled,
      products,
      fetchedAt: new Date().toISOString(),
      errorCode: enabled ? null : "closed_beta_locked",
    }
  } catch {
    return unavailableBillingCatalog("stripe", "store_unavailable")
  }
}

export function billingProviderFromRequest(request: Request): "stripe" | "google_play" {
  const requested = new URL(request.url).searchParams.get("provider")
  const platform = request.headers.get("x-kryvio-platform")
  return requested === "google_play" || platform === "android" ? "google_play" : "stripe"
}

export function billingLocaleFromRequest(request: Request): BillingLocale {
  const requested = new URL(request.url).searchParams.get("locale")
  return normalizeBillingLocale(requested || request.headers.get("accept-language"))
}
