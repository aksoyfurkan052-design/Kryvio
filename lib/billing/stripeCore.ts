export type StripePlan = "pro" | "ultra"
export type BillingLocale = "de" | "en" | "tr"
export type StripeEnvironmentKey = "production" | "preview" | "development" | "test" | "local"

export type StripePriceConfiguration = {
  pro?: Array<string | undefined>
  ultra?: Array<string | undefined>
}

export function planForConfiguredStripePrice(priceId: string | null | undefined, prices: StripePriceConfiguration): StripePlan | null {
  if (!priceId) return null
  const matches: StripePlan[] = []
  if (uniqueConfiguredPrices(prices.pro).has(priceId)) matches.push("pro")
  if (uniqueConfiguredPrices(prices.ultra).has(priceId)) matches.push("ultra")
  return matches.length === 1 ? matches[0] : null
}

export function stripeWebhookEventAllowed(input: {
  livemode: boolean
  releaseMode?: string
  vercelEnv?: string
  nodeEnv?: string
  testMode?: string
  productionMode?: string
}) {
  const environment = String(input.vercelEnv || input.nodeEnv || "development").trim().toLowerCase()
  if (environment === "production") {
    return input.livemode && input.releaseMode === "paid" && input.productionMode === "enabled"
  }
  return !input.livemode && input.testMode === "enabled"
}

export function stripeEnvironmentKey(input: {
  livemode: boolean
  vercelEnv?: string
  nodeEnv?: string
}): StripeEnvironmentKey {
  if (input.livemode) return "production"
  const vercelEnv = String(input.vercelEnv || "").trim().toLowerCase()
  if (vercelEnv === "preview") return "preview"
  if (vercelEnv === "development") return "development"
  const nodeEnv = String(input.nodeEnv || "").trim().toLowerCase()
  if (nodeEnv === "test") return "test"
  if (nodeEnv === "development") return "development"
  return "local"
}

export function normalizeBillingLocale(value: unknown): BillingLocale {
  const locale = String(value || "").trim().toLowerCase().split(/[-_]/)[0]
  return locale === "de" || locale === "tr" ? locale : "en"
}

export function formatStripeAmount(amountMinor: number, currency: string, locale: BillingLocale) {
  const localeTag = locale === "de" ? "de-AT" : locale === "tr" ? "tr-TR" : "en"
  try {
    return new Intl.NumberFormat(localeTag, {
      style: "currency",
      currency: currency.toUpperCase(),
    }).format(amountMinor / 100)
  } catch {
    return `${(amountMinor / 100).toFixed(2)} ${currency.toUpperCase()}`
  }
}

function uniqueConfiguredPrices(values: Array<string | undefined> | undefined) {
  return new Set((values ?? []).map((value) => value?.trim()).filter((value): value is string => Boolean(value)))
}
