export type BillingProvider = "stripe" | "google_play" | "none"
export type BillingPeriod = "P1M" | "P1Y"
export type BillingCatalogStatus = "ready" | "locked" | "unavailable"

export interface BillingCatalogItem {
  plan: "pro" | "ultra"
  provider: Exclude<BillingProvider, "none">
  productId: string
  basePlanId: string | null
  offerToken: string | null
  title: string
  formattedPrice: string
  priceCurrencyCode: string | null
  priceAmountMicros: number | null
  billingPeriod: BillingPeriod
  available: boolean
}

export interface BillingCatalog {
  provider: BillingProvider
  status: BillingCatalogStatus
  productionPurchasesEnabled: boolean
  products: BillingCatalogItem[]
  fetchedAt: string
  errorCode: "configuration_missing" | "store_unavailable" | "native_catalog_required" | "closed_beta_locked" | null
}

export type BillingPurchaseState = "idle" | "loading" | "pending" | "verifying" | "active" | "canceled" | "failed" | "unavailable"

export interface BillingPurchaseResult {
  state: BillingPurchaseState
  provider: BillingProvider
  plan: "free" | "pro" | "ultra"
  status: "inactive" | "pending" | "trialing" | "active" | "grace_period" | "on_hold" | "canceled" | "expired"
  acknowledged: boolean
  entitlementUpdated: boolean
  currentPeriodEnd: string | null
  errorCode: "invalid_purchase" | "account_conflict" | "verification_failed" | "store_unavailable" | "production_locked" | null
}

export function unavailableBillingCatalog(provider: BillingProvider, errorCode: BillingCatalog["errorCode"], now = new Date()): BillingCatalog {
  return {
    provider,
    status: errorCode === "closed_beta_locked" ? "locked" : "unavailable",
    productionPurchasesEnabled: false,
    products: [],
    fetchedAt: now.toISOString(),
    errorCode,
  }
}
